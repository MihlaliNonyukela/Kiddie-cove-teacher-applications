"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { lengthLabel, reviewQuestions, type Submission } from "@/lib/application";
import { Copy, Inbox as InboxIcon, Mail, RefreshCw, Trash2 } from "lucide-react";

const date = new Intl.DateTimeFormat("en-ZA",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Johannesburg"});
const ref = (id:string) => "KC-"+id.slice(0,8).toUpperCase();


type Saved = Pick<Submission,"id"|"name"|"phone"|"experience"|"play"|"support">
  & {email:string|null; question_set:string; consent_at:string; invited_at:string|null};
type Entry = Submission & {invitedAt:number|null};
function toSubmission({question_set,consent_at,invited_at,email,...saved}:Saved):Entry {
  return {...saved,email:email ?? "",questionSet:question_set,consentAt:Date.parse(consent_at),
    invitedAt:invited_at ? Date.parse(invited_at) : null,contentType:"",duration:0};
}

// Opens a ready-written email in the reviewer's own email app.
function invitation(entry:Entry) {
  const subject = "Interview invitation from Kiddie Cove Pre-school";
  const body = [
    `Dear ${entry.name},`,
    "Thank you for applying to teach at Kiddie Cove Pre-school. We would like to invite you to an interview.",
    "Please reply with a few days and times that suit you.",
    "Kind regards,\r\nKiddie Cove Pre-school",
  ].join("\r\n\r\n");
  return `mailto:${encodeURIComponent(entry.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function Inbox() {
  const [entries,setEntries] = useState<Entry[]>([]);
  const [selected,setSelected] = useState("");
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [removing,setRemoving] = useState(false);
    const [inviting,setInviting] = useState(false);
  const [copied,setCopied] = useState("");
  const confirm = useRef<HTMLDialogElement>(null);
  const detail = useRef<HTMLElement>(null);
  const current = entries.find(item=>item.id===selected);

  const load = useCallback(()=>fetch("/python/applications",{cache:"no-store"}).then(async res=>{
    if (!res.ok) throw new Error();
    const result = await res.json() as {applications:Saved[]};
    const saved = result.applications.map(toSubmission);
    setEntries(saved);
    setSelected(id=>saved.some(item=>item.id===id)? id : saved[0]?.id ?? "");
  }).catch(()=>{
    setEntries([]);setError("We couldn’t load applications. Try refreshing or sign in again.");
  }).finally(()=>setLoading(false)),[]);
  useEffect(()=>{void load();},[load]);

  function reload() {
    setError("");setLoading(true);
    return load();
  }

  async function invite() {
    if (!current || inviting) return;
    setInviting(true);setError("");
    try {
      const res = await fetch("/python/applications/"+current.id+"/invite",{method:"PUT"});
      if (!res.ok) throw new Error();
      await load();
      if (current.email) window.location.assign(invitation(current));
    } catch {
      setError("Couldn’t save the invitation. Refresh and try again.");
    } finally {setInviting(false);}
  }

  
  async function remove() {
    if (!current || removing) return;
    setRemoving(true);
    try {
            const res = await fetch("/python/applications/"+current.id,{method:"DELETE"});
      if (!res.ok) throw new Error();
      confirm.current?.close();
      await reload();
    } catch {
      confirm.current?.close();setError("Couldn’t confirm removal. Refresh to check the application.");
    } finally {setRemoving(false);}
  }
  async function copy(){
    const url = window.location.origin+"/";
    try {await navigator.clipboard.writeText(url);setCopied("Candidate link copied");}
    catch {setCopied(url);}
  }
  return <section className="inbox">
    <div className="manage">
      <h1>Applications</h1>
      <button className="guide-trigger" onClick={()=>void reload()} disabled={loading||removing}><RefreshCw size={17}/>Refresh</button>
      <button className="primary row" onClick={()=>void copy()}><Copy size={18}/> Copy candidate link</button>
    </div>
    {copied && <p className="copy-result" role="status">{copied}</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {loading && <p role="status">Loading applications…</p>}
    {!loading && !error && entries.length===0 && <div className="paper access">
      <InboxIcon size={42} color="var(--teal)"/>
      <h2>No applications yet</h2>
      <p>Share the candidate link. You’ll see contact details, answers and any video the candidate includes.</p>
    </div>}
    {!!entries.length && <div className="review-grid">
      <aside>
        <h3>{entries.length} {entries.length===1?"application":"applications"} · Newest first</h3>
        <div className="entry-list">{entries.map(item=><button key={item.id} aria-pressed={item.id===selected}
          onClick={()=>{setSelected(item.id);requestAnimationFrame(()=>detail.current?.focus());}}>
          <strong>{item.name}</strong>
                    <span>{date.format(item.consentAt)}</span><small>{ref(item.id)}{item.invitedAt && " · Invited"}</small>
        </button>)}</div>
      </aside>
      {current && <article className="paper entry" key={current.id} tabIndex={-1} ref={detail}>
        <h2>{current.name}</h2>
        <p>{date.format(current.consentAt)} SAST · {ref(current.id)}</p>
        <div className="contact">
          {current.phone && <a href={"tel:"+current.phone.replace(/[^+0-9]/g,"")}>{current.phone}</a>}
          {current.email && <a href={"mailto:"+encodeURIComponent(current.email)}>{current.email}</a>}
        </div>
        {current.invitedAt && <p role="status"><strong>Invited to interview</strong> · {date.format(current.invitedAt)}</p>}
        {current.invitedAt && current.email && <p><a href={invitation(current)}>Open the invitation email again</a></p>}
        {!current.email && <p className="small">No email address given. Phone this applicant to arrange the interview.</p>}
        {current.contentType ? <>
          <h3>Video introduction · {lengthLabel(current.duration)}</h3>
          <video aria-label="Candidate introduction" key={current.id} controls playsInline preload="metadata"
            src={"/api/review?video="+current.id}/>
          <a className="download" href={"/api/review?video="+current.id}
            download={ref(current.id)+(current.contentType==="video/webm"?".webm":current.contentType==="video/quicktime"?".mov":".mp4")}>Download video</a>
        </> : <p className="small">No video included.</p>}
        {reviewQuestions(current.questionSet).map(q=><div key={q.id}><h3>{q.title}</h3><p>{current[q.id]}</p></div>)}
                <div className="entry-actions">
          {!current.invitedAt && <button className="primary" disabled={inviting} onClick={()=>void invite()}><Mail size={18}/>Invite to interview</button>}
          <button className="delete" onClick={()=>confirm.current?.showModal()}><Trash2 size={18}/>Delete application</button>
        </div>
      </article>}
    </div>}
    <dialog ref={confirm} aria-labelledby="delete-title" className="guide">
      <h2 id="delete-title">Delete this application?</h2>
      <p className="lead">This will permanently delete {current?.name}’s application{current?.contentType && " and video"} from the inbox.</p>
      <div className="actions">
        <button className="secondary" autoFocus disabled={removing} onClick={()=>confirm.current?.close()}>Cancel</button>
        <button className="primary danger" disabled={removing} onClick={()=>void remove()}>Delete permanently</button>
      </div>
    </dialog>
  </section>;
}
