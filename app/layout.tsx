import type { Metadata, Viewport } from "next";
import { Figtree, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import RegisterSw from "./register-sw";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", preload: false });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", preload: false });

// Applies the saved theme and font to every page before it paints (chosen in the landing footer, B-47).
const THEME = `try{var d=document.documentElement,m=localStorage.getItem("al-mode")||"system",f=localStorage.getItem("al-font");d.dataset.mode=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light";if(f)d.dataset.font=f}catch(e){}`;

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const TITLE = "AushadhiLens: check medicine prices, recalls and bills";
const DESC = "Find the medicine bills worth checking. Compare a price with the HIB rate, look up recalled batches, report a problem and review bills, in English and Nepali.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESC,
  applicationName: "AushadhiLens",
  keywords: ["medicine prices", "HIB 2081", "DDA recall", "Nepal", "hospital procurement", "औषधि"],
  openGraph: { title: TITLE, description: DESC, siteName: "AushadhiLens", type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
  appleWebApp: { capable: true, title: "AushadhiLens", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#085946" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${figtree.variable} ${jakarta.variable} ${mono.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>{children}<RegisterSw /></body>
    </html>
  );
}
