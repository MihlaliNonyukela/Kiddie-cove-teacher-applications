import type { Metadata } from "next";
import "@fontsource-variable/nunito";
import "@fontsource-variable/fredoka";
import "./globals.css";

export const metadata: Metadata = {
  title: "Teach at Kiddie Cove",
  description: "Introduce yourself to Kiddie Cove Pre-school and apply for a teaching interview.",
  openGraph: {
    title: "Teach at Kiddie Cove",
    description: "Tell Kiddie Cove about your experience and how you’d handle two classroom situations. A short video is optional.",
    images: [{url: "https://teach-at-kiddie-cove.minorgala128.chatgpt.site/storytime.webp",width:1080,height:720}],
  },
  icons: { icon: "/kiddie-cove.webp" },
  robots: {index:false,follow:false},
  referrer:"no-referrer",
};

export default function RootLayout({children}: {children:React.ReactNode}) {
  return <html lang="en-ZA"><body>{children}</body></html>;
}
