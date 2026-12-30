import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { applications, uploads } from "@/db/schema";
import { bucket, isOwnRequest, json, privateHeaders, reviewer, videoKey } from "@/lib/server";

export const dynamic = "force-dynamic";

const forbidden = () => json({error:"Please sign in with the reviewer account."},403);
const missing = () => json({error:"This application is no longer available."},404);

export async function GET(request:Request) {
  if (await reviewer() !== "owner") return forbidden();
  const id = new URL(request.url).searchParams.get("video");
  const db = getDb();
  if (id === null) {
    const entries = await db.select().from(applications).orderBy(desc(applications.consentAt));
    return json({entries});
  }
  const entry = await db.select({type:applications.contentType}).from(applications)
    .where(eq(applications.id,id)).get();
  if (!entry?.type) return missing();

  // Support seeking on mobile without loading the whole video into memory.
  const key = videoKey(id);
  const head = await bucket().head(key);
  if (!head) return missing();
  const size = head.size;
  const header = request.headers.get("range");
  let start = 0;
  let end = size-1;
  if (header) {
    const parts = /^bytes=(\d*)-(\d*)$/.exec(header);
    if (parts?.[1]) {
      start = Number(parts[1]);
      if (parts[2]) end = Math.min(end,Number(parts[2]));
    } else if (parts?.[2]) start = Math.max(0,size-Number(parts[2]));
    else start = size;
    if (start > end || start >= size) {
      return new Response(null,{status:416,headers:{...privateHeaders,"Content-Range":"bytes */"+size}});
    }
  }
  const length = end-start+1;
  const object = await bucket().get(key,{range:{offset:start,length}});
  if (!object) return missing();
  return new Response(object.body,{
    status:header ? 206 : 200,
    headers:{
      ...privateHeaders,
      "Content-Type":entry.type,
      "Content-Disposition":"inline",
      "Accept-Ranges":"bytes",
      "Content-Length":String(length),
      "Cross-Origin-Resource-Policy":"same-origin",
      "Content-Security-Policy":"default-src 'none'; media-src 'self'; frame-ancestors 'none'",
      ...(header ? {"Content-Range":"bytes "+start+"-"+end+"/"+size} : {}),
    },
  });
}

export async function DELETE(request:Request) {
  if (!isOwnRequest(request) || await reviewer() !== "owner") return forbidden();
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return missing();
  const db = getDb();
  const exists = await db.select({contentType:applications.contentType}).from(applications).where(eq(applications.id,id)).get();
  if (!exists) return missing();
  if (exists.contentType) await bucket().delete(videoKey(id));
  await db.batch([db.delete(uploads).where(eq(uploads.id,id)),db.delete(applications).where(eq(applications.id,id))]);
  return json({deleted:true});
}
