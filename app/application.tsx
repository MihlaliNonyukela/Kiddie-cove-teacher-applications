"use client";
import Image from "next/image";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { Check, CircleCheck, LockKeyhole, Mail, Phone, UserRound, Video, Wifi } from "lucide-react";
import { details, teaching, questions, prompt, limit, type Answers } from "@/lib/application";
import { canSave, clearDraft, empty, hasAnswers, loadDraft, saveDraft } from "@/lib/draft";
import { discard, SendError, submit, type Upload } from "@/lib/upload";
import Guide from "./guide";
import VideoChoice, { type Clip } from "./video";

const contacts = [
  {id:"name",label:"Full name",example:"Your first and last name",type:"text",autocomplete:"name",max:120,Icon:UserRound},
  {id:"phone",label:"Phone number",example:"Your contact number",type:"tel",autocomplete:"tel",max:32,Icon:Phone},
  {id:"email",label:"Email address",example:"you@example.com",type:"email",autocomplete:"email",max:254,Icon:Mail},
] as const;

function Steps({step}:{step:number}) {
  return <ol className="steps" aria-label="Application progress">
    {["About you","Teaching","Review"].map((title,i)=>
      <li key={title} aria-current={i === step ? "step" : undefined} className={i < step?"complete":""}>
        <span>{i < step ? <Check size={18} strokeWidth={3} aria-label="Complete"/> : i+1}</span>
        {title}
      </li>)}
  </ol>;
}

function Intro() {
  return <section className="intro">
    <div className="welcome">
      <h1>Come teach at <br/><span>Kiddie Cove!<svg viewBox="0 0 354 19" preserveAspectRatio="none" aria-hidden="true">
        <path d="M3 12 Q120 -5 306 5 L351 10 Q359 19 340 16 Q148 6 6 19 Q-2 18 3 12Z" fill="currentColor"/>
      </svg></span></h1>
      <p>We’d love to hear about your experience and how you’d handle two classroom situations. You can add a video of up to <strong>3 minutes</strong>.</p>
    </div>
    <Image unoptimized loading="eager" className="hero-art" width="1080" height="720" src="/storytime.webp" alt="A teacher reading a story with two little learners"/>
  </section>;
}

export default function Application() {
  const [step,setStep] = useState(0);
  const [values,setValues] = useState<Answers>(empty);
  const [errors,setErrors] = useState<Partial<Record<keyof Answers,string>>>({});
  const [clip,setClip] = useState<Clip|null>(null);
  const [checking,setChecking] = useState(false);
  const [consent,setConsent] = useState(false);
  const [problem,setProblem] = useState("");
  const [progress,setProgress] = useState<number|null>(null);
  const [receipt,setReceipt] = useState("");
  const [saving,setSaving] = useState<boolean|null>(null); // null until any saved answers have loaded
  const [restored,setRestored] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const upload = useRef<Upload|null>(null);
  const lock = useRef(false);
  const sending = progress !== null;
  const answered = hasAnswers(values);
  const unsaved = !receipt && (!!clip || sending || (answered && !saving));

  useEffect(()=>{
    const frame = requestAnimationFrame(()=>{
      const draft = loadDraft();
      if (draft) {setValues(draft.values);setStep(draft.step);setRestored(true);}
      setSaving(canSave());
    });
    return ()=>cancelAnimationFrame(frame);
  },[]);

  useEffect(()=>{
    if (!saving) return;
    if (hasAnswers(values)) saveDraft(step,values);
    else clearDraft();
  },[saving,step,values]);

  useEffect(()=>{
    if (!unsaved) return;
    function leaving(event:BeforeUnloadEvent) {event.preventDefault();event.returnValue=true;}
    window.addEventListener("beforeunload",leaving);
    return ()=>window.removeEventListener("beforeunload",leaving);
  },[unsaved]);

  useEffect(()=>()=>{if (clip) URL.revokeObjectURL(clip.url);},[clip]);

  function goto(next:number) {
    setProblem("");setErrors({});setRestored(false);setStep(next);
    requestAnimationFrame(()=>{
      form.current?.querySelector("h2")?.focus({preventScroll:true});
      window.scrollTo({top:0});
    });
  }
  function field(id:keyof Answers,value:string) {
    setValues(old=>({...old,[id]:value}));
    setErrors(old=>({...old,[id]:undefined}));
  }
  function choose(video:Clip|null) {
    discard(upload.current);
    upload.current = video ? {file:video.file,etags:[]} : null;
    setClip(video);setProblem("");setConsent(false);
  }
  function startOver() {
    if (!window.confirm("Clear your answers and start again?")) return;
    clearDraft();
    choose(null);setValues(empty);
    goto(0);
  }
  async function advance(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || checking || receipt) return;
    if (step < 2) {
      const result = (step===0 ? details : teaching).safeParse(values);
      if (!result.success) {
        const messages:Partial<Record<keyof Answers,string>>={};
        for (const issue of result.error.issues) messages[issue.path[0] as keyof Answers] = issue.message;
        setErrors(messages);
        document.getElementById(Object.keys(messages)[0])?.focus();
        return;
      }
      goto(step+1);
      return;
    }
    if (!consent) return setProblem("Please confirm that Kiddie Cove may review your application.");
    upload.current ??= {file:null,etags:[]};
    lock.current = true;
    setProblem("");setProgress(0);
    try {
      const id = await submit(upload.current,values,setProgress);
      upload.current = null;
      setReceipt(id.slice(0,8).toUpperCase());
      setValues(empty);setClip(null);setConsent(false);
      goto(3);
    } catch(error) {
      if (error instanceof SendError && error.reselect) choose(null);
      setProblem(error instanceof SendError ? error.message : "We couldn’t confirm your submission. Your answers are still here. Please try again.");
    } finally {setProgress(null);lock.current=false;}
  }

  return <div className={"site stage-"+step}>
    <header className="topbar">
      <div className="brand">
        <Image unoptimized loading="eager" width="98" height="78" src="/kiddie-cove.webp" alt="Kiddie Cove Pre-school"/>
        <span>Teacher application</span>
      </div>
      <Guide/>
    </header>
    <main className="layout">
      <Intro/>
      <form className="paper" method="post" ref={form} onSubmit={advance} noValidate aria-label="Teacher application">
        {receipt ? <div className="thanks" role="status">
          <span className="tick"><CircleCheck size={48}/></span>
          <h2 tabIndex={-1}>Thank you for applying!</h2>
          <p>We’ve received your application. Kiddie Cove will contact you if you’re invited for an interview.</p>
          <p className="reference">Your reference <strong>KC-{receipt}</strong></p>
          <p className="small">You can save this reference and close the page.</p>
        </div> : <>
          <Steps step={step}/>
          {restored && <p role="status" className="restored">Welcome back! Your answers are still here. If you’d added a video, please choose it again.</p>}
          {step === 0 && <>
            <h2 tabIndex={-1}>Let’s meet you</h2>
            <p className="lead">We’ll need your phone number to contact you about an interview.</p>
            <div className="fields">
              {contacts.map(({id,label,example,type,autocomplete,max,Icon})=>
                <div key={id} className="field">
                  <label htmlFor={id}>{label}{id==="email" && <span className="optional"> (optional)</span>}</label>
                  <div className="input-wrap">
                    <Icon aria-hidden="true" size={20}/>
                    <input id={id} name={id} type={type} autoComplete={autocomplete} required={id!=="email"}
                      maxLength={max} placeholder={example} value={values[id]} onChange={e=>field(id,e.target.value)}
                      aria-invalid={!!errors[id]} aria-describedby={errors[id]?id+"-error":undefined}/>
                  </div>
                  {errors[id] && <p id={id+"-error"} role="alert" className="error">{errors[id]}</p>}
                </div>)}
            </div>
          </>}
          {step === 1 && <>
            <h2 tabIndex={-1}>Working with children</h2>
            <p className="lead">If you’ve faced a similar situation, tell us what you tried and how it went. Leave out children’s names and personal details.</p>
            <div className="fields">
              {questions.map(({id,title,detail,example})=><div key={id} className="field">
                <label htmlFor={id}>{title}</label>
                <p id={id+"-detail"}>{detail}</p>
                <textarea id={id} name={id} rows={3} required maxLength={limit} value={values[id]}
                  placeholder={"For example, "+example} onChange={e=>field(id,e.target.value)}
                  aria-invalid={!!errors[id]} aria-describedby={id+"-detail"+(errors[id]?" "+id+"-error":"")}/>
                {values[id].length > limit-150 && <span className="small count">{limit-values[id].length} characters left</span>}
                {errors[id] && <p role="alert" className="error" id={id+"-error"}>{errors[id]}</p>}
              </div>)}
            </div>
          </>}
          {step === 2 && <>
            <h2 tabIndex={-1}>Review &amp; send</h2>
            <p className="lead">{clip ? "Your video is ready to send with your answers." : "You can apply with just your answers."}</p>
            <details className="review-details">
              <summary>Check your details and answers</summary>
              <h3>{values.name}</h3>
              <p>{values.phone.trim()}{values.email.trim() && " · "+values.email.trim()}</p>
              <button type="button" disabled={sending||checking} onClick={()=>goto(0)}>Edit contact details</button>
              {questions.map(q=><Fragment key={q.id}><h3>{q.title} {q.detail}</h3><p>{values[q.id]}</p></Fragment>)}
              <button type="button" disabled={sending||checking} onClick={()=>goto(1)}>Edit answers</button>
            </details>
            <div className="prompt">
              <span><Video size={19} aria-hidden="true"/> Optional video · Up to 3 minutes</span>
              <strong>{prompt}</strong>
              <p>A video helps us get to know you and may improve your chances of an interview. Please film only yourself.</p>
              {!clip && <p className="data-note"><Wifi size={18} aria-hidden="true"/><span>Sending a video can use up to 300 MB of data. Use Wi-Fi if you can.</span></p>}
            </div>
            <VideoChoice clip={clip} change={choose} checking={checking} onCheck={setChecking} disabled={sending} problem={setProblem}/>
            {clip && <p className="data-note"><Wifi size={18} aria-hidden="true"/><span>Sending this video will use about {Math.ceil(clip.file.size/1e6)} MB of data. Use Wi-Fi if you can, or remove the video to send just your answers.</span></p>}
            <label className="consent">
              <input type="checkbox" required checked={consent} disabled={sending}
                onChange={e=>{setConsent(e.target.checked);setProblem("");}}/>
              <span>I agree that Kiddie Cove may store and review my application{clip && ", including my video,"} and contact me about an interview.</span>
            </label>
            {problem && <p role="alert" className="error notice">{problem}</p>}
            {sending && <div className="progress" role="status">
              {clip ? <>
                <progress aria-label="Video upload" value={progress} max={100}/>
                <span>{progress===100?"Checking your video and saving…":"Uploading your video · "+progress+"%"}</span>
              </> : <span>Saving your application…</span>}
              <p className="small">Please keep this page open.</p>
            </div>}
          </>}
          <div className="actions">
            {step>0 && <button type="button" className="secondary" disabled={checking||sending} onClick={()=>goto(step-1)}>Back</button>}
            <button className="primary" type="submit" disabled={checking||sending}>
              {step===0?"Continue to questions":step===1?"Continue to review":sending?"Sending…":clip?"Send application":"Send without video"}
            </button>
          </div>
          <p className="private"><LockKeyhole size={16}/>Only Kiddie Cove’s reviewer can see your application.</p>
          {saving && answered && <p className="saved">Your answers are saved on this device until you send them.{" "}
            <button type="button" disabled={checking||sending} onClick={startOver}>Clear answers</button></p>}
        </>}
      </form>
    </main>
  </div>;
}
