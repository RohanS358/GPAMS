import { Suspense } from "react";
import Shell from "@/app/shell";
import Form from "./form";

export const metadata = { title: "Recall alerts · AushadhiLens" };

export default function Page(props: PageProps<"/alerts">) {
  return (
    <main className="shell">
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Shell here="/alerts" title={["Recall alerts", "फिर्ता सूचना"]}
          lede={["Tell us which medicines you or your family use. If the Department of Drug Administration recalls a batch, we message you.", "तपाईं वा परिवारले प्रयोग गर्ने औषधि बताउनुहोस्। औषधि व्यवस्था विभागले कुनै ब्याच फिर्ता गरे हामी सन्देश पठाउँछौं।"]}
          body={async (lang) => {
            const off = (await props.searchParams).off;
            return <Form ne={lang === "ne"} off={typeof off === "string" ? off : undefined} />;
          }} />
      </Suspense>
    </main>
  );
}
