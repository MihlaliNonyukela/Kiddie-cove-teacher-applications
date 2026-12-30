import { z } from "zod";

export const questionSet = "classroom";
export const questions = [
  {
    id: "experience",
    title: "What experience do you have with young children?",
    detail: "Include their ages, how long you worked with them and what you did each day.",
    example: "I spent a year leading games for children aged 4.",
  },
  {
    id: "play",
    title: "Two children want the same toy. One pushes the other.",
    detail: "What would you do first, and what would you say to each child?",
    example: "I’d first check that both children are safe.",
  },
  {
    id: "support",
    title: "A child cries at drop-off every morning and won’t join in.",
    detail: "How would you help them settle in? What would you discuss with their family?",
    example: "I’d ask their family what comforts them at home.",
  },
] as const;

// Older applications used these same answer fields for different questions.
const introQuestions = [
  {id:"experience", title:"How have you helped young children?"},
  {id:"play", title:"What game would you play to help children learn?"},
  {id:"support", title:"How would you help a child who misses home?"},
] as const;

export function reviewQuestions(set:string) {
  return set === questionSet
    ? questions.map(q => ({id:q.id, title:q.title+" "+q.detail}))
    : introQuestions;
}

export const prompt = "Why should we invite you for an interview?";
export const limit = 1000;
export const maxBytes = 300_000_000;
export const partSize = 6 * 1024 * 1024;
export const maxSeconds = 180;
export const videoLengthError = "Your video is over 3 minutes. Please trim it to 3 minutes or less and choose it again.";
export const videoSizeError = "This file is larger than 300 MB. Try saving it at 720p and choose it again.";
export const videoReadError = "We couldn’t read that video. Try an MP4, MOV or WebM file that plays on your device.";
export const details = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(120),
  phone: z.string().trim().min(1, "Please enter your phone number.").max(32)
    .refine(v => !v || (/^\+?[\d ().-]+$/.test(v) && /^\d{7,15}$/.test(v.replace(/\D/g, ""))),
      "Please enter a valid phone number."),
  email: z.string().trim().max(254)
    .refine(v => !v || z.string().email().safeParse(v).success, "Please enter a valid email address.")
    .default(""),
});
const answer = z.string().trim().min(1, "Please write a short answer.").max(limit);
export const teaching = z.object({experience:answer, play:answer, support:answer});
export const application = details.merge(teaching);
export type Answers = z.infer<typeof application>;
export type Submission = Answers & {id:string; questionSet:string; contentType:string; duration:number; consentAt:number};

export function lengthLabel(seconds:number) {
  const whole = Math.round(seconds);
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}
