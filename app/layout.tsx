import type { Metadata } from "next";
import { Figtree, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", preload: false });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", preload: false });

// Applies the saved theme and font to every page before it paints (chosen in the landing footer, B-47).
const THEME = `try{var d=document.documentElement,m=localStorage.getItem("al-mode")||"system",f=localStorage.getItem("al-font");d.dataset.mode=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light";if(f)d.dataset.font=f;d.dataset.lang=localStorage.getItem("al-lang")||"both"}catch(e){}`;

export const metadata: Metadata = {
  title: "AushadhiLens",
  description: "Upload a medicine bill and see which lines are worth checking.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${figtree.variable} ${jakarta.variable} ${mono.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>{children}</body>
    </html>
  );
}
