import Link from "next/link";
import { Suspense } from "react";
import { getLang, L, type Lang } from "@/lib/i18n";
import { getSession, ROLES } from "@/lib/session";
import LangToggle from "./lang-toggle";
import SignOut from "./sign-out";

const STAFF = [["/desk", "Desk", "डेस्क"], ["/check", "Check a bill", "बिल जाँच"], ["/dashboard", "Dashboard", "ड्यासबोर्ड"], ["/insights", "Insights", "जानकारी"], ["/paid", "What we paid", "हामीले तिरेको मूल्य"]] as const;
const PUBLIC = [["/price", "Price check", "मूल्य जाँच"], ["/lookup", "Medicine lookup", "औषधि खोज"], ["/free", "Free medicines", "निःशुल्क औषधि"], ["/stock", "Stock board", "औषधि मौज्दात"], ["/report", "Report a problem", "समस्या जानकारी"], ["/alerts", "Recall alerts", "फिर्ता सूचना"], ["/vault", "My bills", "मेरा बिल"], ["/transparency", "Transparency", "पारदर्शिता"]] as const;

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
  const lang = await getLang();
  const item = ([href, en, ne]: readonly [string, string, string]) => <Link key={href} href={href} aria-current={href === here ? "page" : undefined}>{L(lang, en, ne)}</Link>;
  return (
    <>
      {here !== "/" && STAFF.map(item)}
      {PUBLIC.map(item)}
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
