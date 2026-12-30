import { and, count, eq, gt, lt } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { applications, uploads } from "@/db/schema";
import { application, maxBytes, partSize, questionSet, videoSizeError } from "@/lib/application";
import { bucket, hash, isOwnRequest, json, videoKey } from "@/lib/server";
import { inspectVideo } from "@/lib/videos";

const hour = 3_600_000;
type Upload = typeof uploads.$inferSelect;
const expired = () => json({error:"Your session timed out. Please try sending your application again.",restart:true},410);
const bad = () => json({error:"Please check your details, answers and consent before sending."},400);
const busy = () => json({error:"We couldn’t finish saving. Keep this page open and try again."},503);
const finish = application.extend({
  // Forms opened before the question change omit this and use the original set.
  questionSet: z.literal(questionSet).optional(),
  consent: z.literal(true),
  etags: z.array(z.string().min(1).max(512)).max(Math.ceil(maxBytes/partSize)),
});

async function readBytes(request:Request, limit:number) {
  const reader = request.body?.getReader();
  if (!reader || Number(request.headers.get("content-length")) > limit) return null;
  const result = new Uint8Array(limit);
  let used = 0;
  while (true) {
    const {value,done} = await reader.read();
    if (done) return result.subarray(0,used);
    if (used + value.length > limit) {
      await reader.cancel();
      return null;
    }
    result.set(value,used);
    used += value.length;
  }
}

async function getUpload(request:Request) {
  const token = request.headers.get("x-upload-token");
  if (!token || token.length !== 36) return null;
  return getDb().select().from(uploads).where(and(eq(uploads.tokenHash,await hash(token)),
    gt(uploads.created,Date.now()-2*hour))).get();
}

async function receipt(id:string) {
  return getDb().select({id:applications.id}).from(applications).where(eq(applications.id,id)).get();
}

async function clearUpload(row:Upload) {
  // Keep completed applications intact, even if a client lost its receipt and retried.
  if (row.uploadId && !(await receipt(row.id))) {
    const key = videoKey(row.id);
    await bucket().resumeMultipartUpload(key,row.uploadId).abort().catch(() => {});
    await bucket().delete(key);
  }
  await getDb().delete(uploads).where(eq(uploads.id,row.id));
}

async function start(request:Request, bytes:number) {
  if (!Number.isSafeInteger(bytes) || bytes < 0) return bad();
  if (bytes > maxBytes) return json({error:videoSizeError},413);
  const db = getDb();
  const created = Date.now();
  const old = await db.select().from(uploads).where(lt(uploads.created,created-2*hour)).limit(4);
  for (const row of old) await clearUpload(row);
  const ip = request.headers.get("cf-connecting-ip");
  const source = ip ? await hash(Math.floor(created/hour) + ":" + ip) : "anonymous";
  const recent = gt(uploads.created,created-hour);
  const total = await db.select({n:count()}).from(uploads).where(recent).get();
  const personal = ip && await db.select({n:count()}).from(uploads).where(and(recent,eq(uploads.source,source))).get();
  if ((total && total.n >= 150) || (personal && personal.n >= 15)) {
    return json({error:"We’re getting lots of applications. Please try again a little later."},429);
  }
  const id = crypto.randomUUID();
  const token = crypto.randomUUID();
  // A ticket also makes written-only submissions safe to retry, without creating a video.
  const multi = bytes > 0 ? await bucket().createMultipartUpload(videoKey(id)) : null;
  try {
    await db.insert(uploads).values({id,tokenHash:await hash(token),uploadId:multi?.uploadId ?? "",bytes,created,source});
  } catch (error) {
    await multi?.abort();
    throw error;
  }
  return json({token});
}

// A ticket can upload numbered pieces to one random key. It never grants read access.
export async function PUT(request:Request) {
  if (!isOwnRequest(request)) return bad();
  try {
    const row = await getUpload(request);
    if (!row?.bytes || await receipt(row.id)) return expired();
    const n = Number(request.headers.get("x-part-number"));
    if (!Number.isInteger(n) || n < 1 || n > Math.ceil(row.bytes/partSize)) return bad();
    const expected = Math.min(partSize,row.bytes-(n-1)*partSize);
    const part = await readBytes(request,expected);
    if (!part || part.length !== expected) return bad();
    const upload = bucket().resumeMultipartUpload(videoKey(row.id),row.uploadId);
    const {etag} = await upload.uploadPart(n,part);
    return json({etag});
  } catch { return busy(); }
}

export async function POST(request:Request) {
  if (!isOwnRequest(request)) return bad();
  try {
    const raw = await readBytes(request,64_000);
    if (!raw) return bad();
    let body;
    try { body = JSON.parse(new TextDecoder().decode(raw)); } catch { return bad(); }
    if (body?.action === "start") return await start(request,body.bytes);
    const row = await getUpload(request);
    if (!row) return expired();
    const existing = await receipt(row.id);
    if (existing) return json(existing);
    const parsed = finish.safeParse(body);
    if (!parsed.success || parsed.data.etags.length !== Math.ceil(row.bytes/partSize)) return bad();
    const {etags} = parsed.data;
    const answers = {...application.parse(parsed.data), questionSet:parsed.data.questionSet ?? "intro"};
    if (row.bytes === 0) {
      await getDb().insert(applications).values({
        ...answers, id:row.id, consentAt:Date.now(), duration:0, contentType:"",
      }).onConflictDoNothing();
      return json({id:row.id});
    }
    const key = videoKey(row.id);
    // Reuse a completed file if the connection failed between completion and the database write.
    const object = await bucket().head(key) ??
      await bucket().resumeMultipartUpload(key,row.uploadId).complete(
        etags.map((etag,i) => ({partNumber:i+1,etag})));
    if (object.size !== row.bytes) {
      await clearUpload(row);
      return json({error:"The whole video didn’t arrive. Please try sending again.",restart:true},409);
    }
    const video = await inspectVideo(key,object.size);
    if ("error" in video) {
      await clearUpload(row);
      return json({error:video.error,reselect:true},422);
    }
    await getDb().insert(applications).values({
      ...answers, id:row.id, consentAt:Date.now(), duration:video.duration, contentType:video.contentType,
    }).onConflictDoNothing();
    return json({id:row.id});
  } catch { return busy(); }
}

export async function DELETE(request:Request) {
  if (!isOwnRequest(request)) return bad();
  try {
    const row = await getUpload(request);
    if (row && !await receipt(row.id)) await clearUpload(row);
    return json({ok:true});
  } catch { return busy(); }
}
