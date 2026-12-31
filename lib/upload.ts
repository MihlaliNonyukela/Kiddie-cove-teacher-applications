import { type Answers, partSize, questionSet } from "./application";

export type Upload = {file:File|null; token?:string; etags:string[]; submissionId?:string};
const path = "/api/apply";
const headers = {"x-kiddie-cove":"apply"};
const networkError = "The connection was interrupted. Your answers are still here. Please try sending again.";
export class SendError extends Error {
  constructor(message:string, public readonly reselect=false) { super(message); }
}

async function post(upload:Upload, data:unknown) {
  const response = await fetch(path,{
    method:"POST",
    headers:{...headers,"Content-Type":"application/json","x-upload-token":upload.token ?? ""},
    body:JSON.stringify(data),
  });
  const result = await response.json() as {error?:string; restart?:boolean; reselect?:boolean; token?:string; id?:string};
  if (!response.ok) {
    if (result.restart || result.reselect) { upload.token=undefined; upload.etags=[]; }
    throw new SendError(result.error || networkError,!!result.reselect);
  }
  return result;
}

function sendPart(upload:Upload, part:Blob, onProgress:(sent:number)=>void) {
  return new Promise<string>((resolve,reject) => {
    const req = new XMLHttpRequest();
    req.open("PUT",path);
    req.timeout = 180000;
    req.setRequestHeader("x-kiddie-cove","apply");
    req.setRequestHeader("x-upload-token",upload.token!);
    req.setRequestHeader("x-part-number",String(upload.etags.length+1));
    req.responseType = "json";
    req.upload.onprogress = e => onProgress(e.loaded);
    req.onerror = req.ontimeout = () => reject(new Error(networkError));
    req.onload = () => {
      if (req.status === 200 && req.response?.etag) return resolve(req.response.etag);
      if (req.response?.restart) { upload.token=undefined; upload.etags=[]; }
      const message = req.status === 413 ? "That upload was too large. Try a smaller recording." : req.response?.error;
      reject(req.status >= 400 && req.status < 500
        ? new SendError(message || networkError,req.status===413) : new Error(networkError));
    };
    req.send(part);
  });
}

async function sendWritten(upload:Upload, answers:Answers) {
  // Keep the same ID when someone retries, so Python saves only one copy.
  upload.submissionId ??= crypto.randomUUID();
  const response = await fetch("/python/applications",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({...answers,questionSet,consent:true,submissionId:upload.submissionId}),
  });
  if (response.status === 422) throw new SendError("Please check your details and answers before sending.");
  if (!response.ok) throw new SendError(networkError);
  const receipt = await response.json() as {id:string};
  return receipt.id;
}

const videosReady = false; // Change this once Python can accept videos.
export async function submit(upload:Upload, answers:Answers, progress:(percent:number)=>void) {
    if (!upload.file) return sendWritten(upload,answers);
  if (!videosReady) throw new SendError("Videos can’t be sent yet. Remove the video to send just your answers.");
  
  if (!upload.token) {
    const start = await post(upload,{action:"start",bytes:upload.file?.size ?? 0});
    if (!start.token) throw new SendError(networkError);
    upload.token = start.token;
  }
  const file = upload.file;
  while (file && upload.etags.length*partSize < file.size) {
    const from = upload.etags.length*partSize;
    const part = file.slice(from,from+partSize);
    for (let attempt=0; ; attempt++) {
      try {
        const etag = await sendPart(upload,part,sent => progress(Math.min(99,Math.floor((from+sent)*100/file.size))));
        upload.etags.push(etag);
        break;
      } catch (error) {
        if (error instanceof SendError || attempt === 2) throw error;
        await new Promise(resolve => setTimeout(resolve,1000*(attempt+1)));
      }
    }
  }
  if (file) progress(100);
  const receipt = await post(upload,{...answers,questionSet,consent:true,etags:upload.etags});
  if (typeof receipt.id !== "string") throw new SendError(networkError);
  return receipt.id;
}

export function discard(upload:Upload | null) {
  if (!upload?.token) return;
  void fetch(path,{method:"DELETE",headers:{...headers,"x-upload-token":upload.token}}).catch(()=>{});
}
