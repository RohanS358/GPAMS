import type { ReactNode } from "react";
import { getLang, L, type Lang } from "@/lib/i18n";

/** The top of a public page, inside the app shell: one line saying what the page is for, then the body for the reader's language.
 *  The title lives in the shell's header bar. */
export default async function Shell({ lede, body }: { here?: string; title?: [string, string]; lede: [string, string]; body: (lang: Lang) => ReactNode | Promise<ReactNode> }) {
  const lang = await getLang();
  return (
    <>
      <p className="dx-lede">{L(lang, ...lede)}</p>
      {await body(lang)}
    </>
  );
}
