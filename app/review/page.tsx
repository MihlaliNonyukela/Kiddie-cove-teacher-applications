import Image from "next/image";
import Link from "next/link";
import { chatGPTSignInPath, chatGPTSignOutPath } from "@/app/chatgpt-auth";
import { reviewer } from "@/lib/server";
import Inbox from "./inbox";
import "../review.css";

export const dynamic = "force-dynamic";
export const metadata = { title:"Applications | Kiddie Cove" };

export default async function Review() {
  const access = await reviewer();
  return <main className="review">
    <header className="topbar">
      <div className="brand"><Image unoptimized loading="eager" width="98" height="78" src="/kiddie-cove.webp" alt="Kiddie Cove Pre-school"/>
        <span>Teacher applications</span>
      </div>
      {access!=="anonymous" && <a href={chatGPTSignOutPath("/review")} target="_top">Sign out</a>}
    </header>
    {access==="owner" ? <Inbox/> : <div className="paper access">
      <h1>Reviewer sign-in</h1>
      <p>{access==="anonymous" ? "Sign in with the Kiddie Cove reviewer account to see applications." :
        "This account doesn’t have access. Sign out and use the school’s reviewer account."}</p>
      {access==="anonymous" && <a className="primary" href={chatGPTSignInPath("/review")} target="_top">Sign in with ChatGPT</a>}
      <Link href="/">Go to the candidate form</Link>
    </div>}
  </main>;
}
