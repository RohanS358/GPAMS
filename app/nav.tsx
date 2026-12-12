import Link from "next/link";
import { Suspense } from "react";
import { getSession, ROLES } from "@/lib/session";
import SignOut from "./sign-out";

const PAGES = [["/", "Home"], ["/desk", "Desk"], ["/check", "Check a bill"], ["/dashboard", "Dashboard"], ["/insights", "Insights"]] as const;

/** Who is signed in, read from the signed cookie at request time (B-41). */
async function Who() {
  const s = await getSession();
  if (!s) return <Link href="/login" className="who">Sign in</Link>;
  return (
    <span className="who">
      {ROLES[s.role].name}, {ROLES[s.role].where} <SignOut />
    </span>
  );
}

export default function Nav({ here }: { here: string }) {
  return (
    <nav className="nav">
      {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={href === here ? "page" : undefined}>{name}</Link>)}
      <Suspense fallback={null}><Who /></Suspense>
    </nav>
  );
}
