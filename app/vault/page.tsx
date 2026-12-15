import { Suspense } from "react";
import Shell from "@/app/shell";
import Vault from "./vault";

export const metadata = { title: "My bills · AushadhiLens" };

export default function Page() {
  return (
    <main className="shell">
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Shell here="/vault" title={["My bills", "मेरा बिल"]}
          lede={["Bills you checked, kept only on this phone. They are never sent to us, so nobody else can see them. Clearing your browser data removes them.", "तपाईंले जाँचेका बिल, यही फोनमा मात्र राखिएका। ती हामीलाई पठाइँदैनन्, त्यसैले अरूले देख्न सक्दैनन्। ब्राउजरको डाटा मेटे यी हराउँछन्।"]}
          body={(lang) => <Vault ne={lang === "ne"} />} />
      </Suspense>
    </main>
  );
}
