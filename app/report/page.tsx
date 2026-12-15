import { Suspense } from "react";
import Shell from "@/app/shell";
import Form from "./form";

export const metadata = { title: "Report a problem · AushadhiLens" };

export default function Page() {
  return (
    <main className="shell">
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Shell here="/report" title={["Report a problem", "समस्या जानकारी दिनुहोस्"]}
          lede={["Overcharged, sold expired medicine, told to buy outside, or no stock? Tell the ministry monitors. No sign-in, and we keep no name or contact.", "बढी मूल्य, म्याद सकिएको औषधि, बाहिरबाट किन्न भनिएको वा औषधि नभएको? मन्त्रालयका अनुगमनकर्तालाई जानकारी दिनुहोस्। लगइन चाहिँदैन, हामी नाम वा सम्पर्क राख्दैनौं।"]}
          body={(lang) => <Form ne={lang === "ne"} />} />
      </Suspense>
    </main>
  );
}
