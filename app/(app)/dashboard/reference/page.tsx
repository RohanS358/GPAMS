import { Suspense } from "react";
import { connection } from "next/server";
import { getRef, getSources } from "@/lib/refdata";
import { monitorOnly, NOT_YOU } from "../guard";
import PageHead from "../page-head";
import RefData from "./refdata";

export const metadata = { title: "Reference lists · AushadhiLens" };

async function Body() {
  await connection();
  if (!(await monitorOnly())) return <p className="card empty">{NOT_YOU}</p>;
  const [ref, sources] = await Promise.all([getRef(), getSources()]);
  return <RefData counts={{ hib: ref.hib?.length ?? null, registered: ref.brands.length, recalls: ref.recalls.length, free: ref.free.length || null }} custom={ref.custom} sources={sources} />;
}

export default function Page() {
  return <><PageHead href="/dashboard/reference" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>;
}
