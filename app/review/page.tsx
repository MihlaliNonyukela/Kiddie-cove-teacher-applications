import Image from "next/image";
import Inbox from "./inbox";
import "../review.css";

export const metadata = { title:"Applications | Kiddie Cove" };

export default function Review() {
  return <main className="review">
    <header className="topbar">
      <div className="brand"><Image unoptimized loading="eager" width="98" height="78" src="/kiddie-cove.webp" alt="Kiddie Cove Pre-school"/>
        <span>Teacher applications</span>
      </div>
    </header>
    <Inbox/>
  </main>;
}