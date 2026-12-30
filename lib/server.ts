import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";

export function bucket() {
  if (!env.BUCKET) throw new Error("Video storage unavailable");
  return env.BUCKET;
}
export const videoKey = (id:string) => "applications/" + id;

export async function reviewer() {
  const user = await getChatGPTUser();
  if (!user) return "anonymous";
  const email = env.REVIEWER_EMAIL?.trim().toLowerCase();
  return email && user.email.toLowerCase() === email ? "owner" : "denied";
}

export const privateHeaders = {
  "Cache-Control":"private, no-store",
  "X-Content-Type-Options":"nosniff",
  "X-Robots-Tag":"noindex, nofollow",
};
export function json(body:unknown, status = 200) {
  return Response.json(body, {status, headers:privateHeaders});
}

export function isOwnRequest(request:Request) {
  const origin = request.headers.get("origin");
  // The custom header also forces cross-origin scripts to pass a CORS preflight.
  return request.headers.get("x-kiddie-cove") === "apply" &&
    (!origin || origin === new URL(request.url).origin) &&
    request.headers.get("sec-fetch-site") !== "cross-site";
}

export async function hash(value:string) {
  const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("");
}
