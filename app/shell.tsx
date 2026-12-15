import type { ReactNode } from "react";
import Nav from "@/app/nav";
import { getLang, L, type Lang } from "@/lib/i18n";

/** The frame every public page shares: navigation, bilingual title and intro, then the body for the reader's language. */
export default async function Shell({ here, title, lede, body }: { here: string; title: [string, string]; lede: [string, string]; body: (lang: Lang) => ReactNode | Promise<ReactNode> }) {
  const lang = await getLang();
  return (
    <>
      <header>
        <Nav here={here} />
        <h1>{L(lang, ...title)}</h1>
        <p className="lede">{L(lang, ...lede)}</p>
      </header>
      {await body(lang)}
    </>
  );
}
