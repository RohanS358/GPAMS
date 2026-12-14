import { Suspense } from "react";
import Nav from "@/app/nav";
import { safeNext } from "@/lib/safe-next";
import Roles from "./roles";

export const metadata = { title: "Try the desk · AushadhiLens" };

// B-41, B-62: pick a demo role, one click. Each is an official who acts at a real step of the buying process
// (docs/reference). Real sign-in is roadmap.
async function Picker({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return <Roles next={safeNext((await searchParams).next)} />;
}

export default function Login({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return (
    <main className="shell">
      <header>
        <Nav here="/login" />
        <h1>Try the desk, no account needed</h1>
        <p className="lede">
          Pick who you are. Each role sees the screens for its own step of the buying process. The facilities and records are
          sample data.
        </p>
      </header>
      <Suspense fallback={<Roles />}><Picker searchParams={searchParams} /></Suspense>
    </main>
  );
}
