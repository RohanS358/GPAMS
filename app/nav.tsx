import Link from "next/link";
import { Suspense } from "react";
import { getLang, L, type Lang } from "@/lib/i18n";
import { getSession, ROLES } from "@/lib/session";
import LangToggle from "./lang-toggle";
import SignOut from "./sign-out";

type T = readonly [string, string, string];
// Three groups, by what a person is doing: checking, taking part, or working (staff only).
const CHECK: T[] = [["/check", "Check a bill", "बिल जाँच"], ["/price", "Price check", "मूल्य जाँच"], ["/lookup", "Medicine lookup", "औषधि खोज"], ["/free", "Free medicines", "निःशुल्क औषधि"]];
const COMMUNITY: T[] = [["/stock", "Stock board", "औषधि मौज्दात"], ["/report", "Report a problem", "समस्या जानकारी"], ["/alerts", "Recall alerts", "फिर्ता सूचना"], ["/vault", "My bills", "मेरा बिल"], ["/transparency", "Transparency", "पारदर्शिता"]];
const STAFF: T[] = [["/desk", "Desk", "डेस्क"], ["/dashboard", "Dashboard", "ड्यासबोर्ड"], ["/insights", "Insights", "जानकारी"], ["/paid", "What we paid", "हामीले तिरेको मूल्य"]];
const HOME: T[] = [["/check", "Check a bill", "बिल जाँच"], ["/price", "Price check", "मूल्य जाँच"], ["/report", "Report a problem", "समस्या जानकारी"]];

/** Who is signed in, read from the signed cookie at request time (B-41). */
async function Who({ lang }: { lang: Lang }) {
  const s = await getSession();
  if (!s) return <Link href="/login" className="who">{L(lang, "Staff sign in", "कर्मचारी लगइन")}</Link>;
  return (
    <span className="who">
      {ROLES[s.role].name}, {ROLES[s.role].where} <SignOut />
    </span>
  );
}

async function Links({ here }: { here: string }) {
  const [lang, session] = await Promise.all([getLang(), getSession()]);
  const item = ([href, en, ne]: T) => <Link key={href} href={href} aria-current={href === here || (href !== "/" && here.startsWith(href + "/")) ? "page" : undefined}>{L(lang, en, ne)}</Link>;
  const group = (en: string, ne: string, items: T[]) => <div className="grp"><h2 className="grp-h">{L(lang, en, ne)}</h2>{items.map(item)}</div>;
  return (
    <>
      {/* Phones: the links sit behind a Menu button (a checkbox, so it needs no script). Wide screens ignore it. */}
      <input id="navt" type="checkbox" className="navt sr" />
      <label htmlFor="navt" className="burger">{L(lang, "Menu", "मेनु")}</label>
      {here === "/" ? HOME.map(item) : (
        <>
          {group("Check", "जाँच", CHECK)}
          {group("Community", "समुदाय", COMMUNITY)}
          {session && group("Staff", "कर्मचारी", STAFF)}
        </>
      )}
      <LangToggle lang={lang} />
      <Suspense fallback={null}><Who lang={lang} /></Suspense>
    </>
  );
}

export default function Nav({ here }: { here: string }) {
  return (
    <nav className="nav">
      <Link href="/" className="logo" aria-current={here === "/" ? "page" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/aushadhilens-logo.png" width={720} height={274} alt="AushadhiLens" />
      </Link>
      <Suspense fallback={null}><Links here={here} /></Suspense>
    </nav>
  );
}
