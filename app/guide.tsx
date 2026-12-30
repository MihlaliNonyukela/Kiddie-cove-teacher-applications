"use client";
import { useRef } from "react";
import { CircleHelp, X, Video, MessagesSquare, UserRound } from "lucide-react";

export default function Guide() {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="guide-trigger" onClick={()=>dialog.current?.showModal()}>
      <CircleHelp size={20}/> How it works
    </button>
    <dialog ref={dialog} className="guide" aria-labelledby="guide-title">
      <div className="row between">
        <h2 id="guide-title">How it works</h2>
        <button type="button" className="round" aria-label="Close guide" onClick={()=>dialog.current?.close()}><X/></button>
      </div>
      <div className="guide-item"><UserRound/><div><h3>About you</h3><p>Enter your name and phone number. Your email address is optional. No account or CV needed.</p></div></div>
      <div className="guide-item"><MessagesSquare/><div><h3>Teaching</h3><p>Describe your experience with children, then tell us how you’d handle two classroom situations. Examples from work, training or home are welcome. Leave out children’s names and personal details.</p></div></div>
      <div className="guide-item"><Video/><div><h3>Optional video</h3><p>You can apply with your answers alone. To add a video, record just yourself on your phone, then choose the file. Up to 3 minutes and 300 MB. MP4, MOV or WebM. Sending a video uses data, so use Wi-Fi if you can.</p></div></div>
      <p className="small">You can go back to change anything. Your answers are saved on this device for up to 7 days, so you can close the page and come back. Videos aren’t saved. We only receive your application when you send it.</p>
      <details>
        <summary>Privacy and other ways to apply</summary>
        <p>Kiddie Cove uses your details, answers and any video you include to consider you for a teaching interview and to contact you. Access to submissions is restricted to the school’s reviewer.</p>
        <p>Until you send your application, your answers are kept only in this browser. On a shared device, use “Clear answers” below the form if you stop before sending.</p>
        <p>To request a correction, removal or another way to introduce yourself, contact the person who shared this link. Include your reference if you’ve already applied.</p>
      </details>
      <button type="button" className="primary" onClick={()=>dialog.current?.close()}>Got it</button>
    </dialog>
  </>;
}
