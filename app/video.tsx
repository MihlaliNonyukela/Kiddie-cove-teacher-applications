"use client";
import { useEffect, useRef, useState } from "react";
import { Upload, RefreshCw, Trash2, CircleCheck } from "lucide-react";
import { maxBytes, maxSeconds, lengthLabel, videoLengthError, videoReadError, videoSizeError } from "@/lib/application";

// Only an object URL is used here. No video leaves the device until Send.
async function checkVideo(file:File) {
  if (file.size > maxBytes) throw new Error(videoSizeError);
  if (file.size === 0 || !/\.(mp4|m4v|mov|webm)$/i.test(file.name)) throw new Error(videoReadError);
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  video.playsInline = true;
  try {
    return await new Promise<number>((resolve,reject) => {
      const timer = window.setTimeout(()=>fail(videoReadError),15000);
      function fail(message:string) {clearTimeout(timer);reject(new Error(message));}
      video.onloadedmetadata = () => {
        // A few WebM recorders write duration only at the end of the file.
        if (video.duration === Infinity) {video.currentTime = 1e9; return;}
        finish();
      };
      function finish() {
        if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth) return fail(videoReadError);
        if (video.duration > maxSeconds) return fail(videoLengthError);
        clearTimeout(timer);
        resolve(video.duration);
      }
      video.onseeked = finish;
      video.onerror = () => fail(videoReadError);
      video.src = url;
    });
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

export type Clip = {file:File; duration:number; url:string};

export default function VideoChoice({clip,change,checking,onCheck,disabled,problem}:{
  clip:Clip|null; change:(clip:Clip|null)=>void; checking:boolean;
  onCheck:(value:boolean)=>void; disabled:boolean; problem:(text:string)=>void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [drag,setDrag] = useState(false);
  const active = useRef(true);
  useEffect(()=>{active.current=true;return ()=>{active.current=false;};},[]);
  async function choose(file?:File) {
    if (!file || disabled || checking) return;
    onCheck(true);
    problem("");
    try {
      const duration = await checkVideo(file);
      if (active.current) change({file,duration,url:URL.createObjectURL(file)});
    } catch(error) {
      if (active.current) problem((error instanceof Error ? error.message : videoReadError) +
        (clip ? " Your previous video is still selected." : ""));
    } finally {
      if (active.current) onCheck(false);
    }
  }
  return <div className="video-choice">
    <input type="file" ref={input} hidden aria-label="Introduction video"
      accept="video/mp4,video/quicktime,video/webm,.mov,.mp4,.webm,.m4v"
      disabled={disabled || checking}
      onChange={e=>{void choose(e.target.files?.[0]);e.target.value="";}}/>
    {clip ? <>
      <video key={clip.url} src={clip.url} controls playsInline preload="metadata" aria-label="Your video preview"/>
      <div className="clip-bar">
        <span><CircleCheck size={19}/> {lengthLabel(clip.duration)} · {clip.file.size < 100000 ? Math.ceil(clip.file.size/1000)+" KB" : (clip.file.size/1e6).toFixed(1)+" MB"}</span>
        <button type="button" disabled={disabled||checking} onClick={()=>input.current?.click()}><RefreshCw size={16}/>Replace</button>
        <button type="button" aria-label="Remove video" disabled={disabled||checking} onClick={()=>change(null)}><Trash2 size={18}/></button>
      </div>
    </> : <button type="button" className={"dropzone"+(drag?" dragging":"")} disabled={disabled||checking}
      onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)}
      onDrop={e=>{e.preventDefault();setDrag(false);void choose(e.dataTransfer.files[0]);}}
      onClick={()=>input.current?.click()}>
      <span className="upload-icon"><Upload size={26}/></span>
      <strong>Choose a video</strong>
      <span className="desktop-hint">or drag and drop it here</span>
      <span className="small">MP4, MOV or WebM · Up to 300 MB</span>
    </button>}
    {checking && <p role="status" className="small">Checking your video…</p>}
  </div>;
}
