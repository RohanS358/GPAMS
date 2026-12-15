import { Suspense } from "react";
import { listKeys } from "@/lib/apikeys";
import { getDigestContacts } from "@/lib/digest";
import { monitorOnly, NOT_YOU } from "../guard";
import PageHead from "../page-head";
import More from "../settings/more";

export const metadata = { title: "Sharing and alerts · AushadhiLens" };

async function Body() {
  if (!(await monitorOnly())) return <p className="card empty">{NOT_YOU}</p>;
  const [apiKeys, contacts] = await Promise.all([listKeys(), getDigestContacts()]);
  return <More apiKeys={apiKeys} contacts={contacts.join("\n")} />;
}

export default function Page() {
  return <><PageHead href="/dashboard/sharing" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>;
}
