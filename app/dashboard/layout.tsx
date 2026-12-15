import Link from "next/link";
import { Suspense } from "react";
import LangToggle from "@/app/lang-toggle";
import SignOut from "@/app/sign-out";
import { attention } from "@/lib/attention";
import { loadBoard } from "@/lib/dash";
import { getLang } from "@/lib/i18n";
import { getSession, ROLES } from "@/lib/session";
import Frame from "./dx/frame";
import Header, { type Note } from "./dx/header";
import Sidebar from "./dx/sidebar";
import "./dx.css";

export const metadata = { title: "Dashboard · AushadhiLens" };

async function SidebarForRole() {
  const s = await getSession();
  const lang = await getLang();
  const footer = s ? (
    <details className="dx-menu dx-user">
      <summary>
        <span className="dx-avatar">{ROLES[s.role].name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
        <span className="dx-user-t"><b>{ROLES[s.role].name}</b><small>{ROLES[s.role].where}</small></span>
      </summary>
      <div className="dx-pop dx-user-pop">
        <div className="dx-pop-row"><span>Language</span><LangToggle lang={lang} /></div>
        <div className="dx-pop-row"><SignOut /></div>
      </div>
    </details>
  ) : <Link href="/login" className="dx-signin">Sign in</Link>;
  return <Sidebar monitor={s?.role === "ministry_monitor"} footer={footer} />;
}

async function HeaderWithNotes() {
  const s = await getSession();
  let notes: Note[] = [];
  if (s) {
    try {
      const b = await loadBoard();
      const unreviewed = b.rows.reduce((n, r) => n + r.flags.filter((f) => !b.markOf(r.id, f)).length, 0);
      notes = (await attention(s, unreviewed)).filter((t) => t.tone !== "info").map(({ tone, title, detail, href }) => ({ tone, title, detail, href }));
    } catch (e) { console.error("notes failed", e); }
  }
  return <Header notes={notes} />;
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Frame
      sidebar={<Suspense fallback={null}><SidebarForRole /></Suspense>}
      header={<Suspense fallback={<Header notes={[]} />}><HeaderWithNotes /></Suspense>}
    >
      {children}
    </Frame>
  );
}
