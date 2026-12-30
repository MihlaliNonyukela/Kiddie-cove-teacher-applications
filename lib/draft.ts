import { details, limit, teaching, type Answers } from "./application";

// Unsent answers stay in this browser only. Videos are too large to keep here.
const key = "kiddie-cove-application";
const maxAge = 7 * 24 * 60 * 60 * 1000;
export const empty:Answers = {name:"",email:"",phone:"",experience:"",play:"",support:""};
export type Draft = {step:number; values:Answers};

export const hasAnswers = (values:Answers) => Object.values(values).some(v=>v.trim());

export function canSave() {
  try {
    localStorage.setItem(key+"-test","1");
    localStorage.removeItem(key+"-test");
    return true;
  } catch {return false;}
}

export function saveDraft(step:number, values:Answers) {
  try {localStorage.setItem(key,JSON.stringify({step,values,savedAt:Date.now()}));} catch {}
}

export function clearDraft() {
  try {localStorage.removeItem(key);} catch {}
}

export function loadDraft():Draft|null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!saved) return null;
    const age = Date.now()-saved.savedAt;
    const values = {...empty};
    for (const id of Object.keys(empty) as (keyof Answers)[]) {
      if (typeof saved.values?.[id] === "string") values[id] = saved.values[id].slice(0,limit);
    }
    if (!(age < maxAge) || !hasAnswers(values)) {clearDraft();return null;}
    // Never reopen past a step that still needs an answer.
    const furthest = !details.safeParse(values).success ? 0 : !teaching.safeParse(values).success ? 1 : 2;
    return {step:Math.min(furthest,Math.max(0,Math.trunc(Number(saved.step)) || 0)),values};
  } catch {clearDraft();return null;}
}
