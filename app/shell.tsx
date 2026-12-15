import type { ReactNode } from "react";
import Art, { type ArtName } from "@/app/art";
import { getLang, L, type Lang } from "@/lib/i18n";

/** The top of a public page, inside the app shell: one line saying what the page is for, then the body for the reader's language.
 *  The title lives in the shell's header bar. */
export default async function Shell({ lede, body, art }: { here?: string; title?: [string, string]; lede: [string, string]; art?: ArtName; body: (lang: Lang) => ReactNode | Promise<ReactNode> }) {
  const lang = await getLang();
  return (
    <>
      <div className="dx-introart">
        <p className="dx-lede">{L(lang, ...lede)}</p>
        {art && <Art name={art} size={150} className="dx-art" />}
      </div>
      {await body(lang)}
    </>
  );
}
