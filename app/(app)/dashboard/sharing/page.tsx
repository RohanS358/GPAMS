import { Suspense } from "react";
import { listKeys } from "@/lib/apikeys";
import { monitorOnly, NOT_YOU } from "../guard";
import PageHead from "../page-head";
import More from "../settings/more";

export const metadata = { title: "API keys · AushadhiLens" };

async function Body() {
  if (!(await monitorOnly())) return <p className="card empty">{NOT_YOU}</p>;
  const apiKeys = await listKeys();
  return <More apiKeys={apiKeys} />;
}

export default function Page() {
  return <><PageHead href="/dashboard/sharing" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>;
}
