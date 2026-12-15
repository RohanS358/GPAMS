import { Suspense } from "react";
import { attention } from "@/lib/attention";
import { loadBoard } from "@/lib/dash";
import { getLang } from "@/lib/i18n";
import { getSession, ROLES } from "@/lib/session";
import Account from "./dx/account";
import Frame from "./dx/frame";
import Header, { type Note } from "./dx/header";
import Sidebar from "./dx/sidebar";
import "./dx.css";

// One shell for the whole app: the same sidebar and header on every page, public or staff. What the sidebar lists
// depends on who is signed in.
async function SidebarForRole() {
  const s = await getSession();
  const footer = (
    <Suspense fallback={null}>
      <Account current={s?.role ?? null} roles={Object.entries(ROLES).map(([key, r]) => ({ key, name: r.name, where: r.where }))} demo={process.env.DEMO_LOGIN !== "0"} email={!!process.env.FIREBASE_WEB_API_KEY} />
    </Suspense>
  );
  return <Sidebar access={s ? (s.role === "ministry_monitor" ? "monitor" : "staff") : "all"} footer={footer} />;
}

async function HeaderForRole() {
  const [s, lang] = [await getSession(), await getLang()];
  let notes: Note[] = [];
  if (s) {
    try {
      const b = await loadBoard();
      const unreviewed = b.rows.reduce((n, r) => n + r.flags.filter((f) => !b.markOf(r.id, f)).length, 0);
      notes = (await attention(s, unreviewed)).filter((t) => t.tone !== "info").map(({ tone, title, detail, href }) => ({ tone, title, detail, href }));
    } catch (e) { console.error("notes failed", e); }
  }
  return <Header notes={notes} signedIn={!!s} lang={lang} />;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Frame
      sidebar={<Suspense fallback={null}><SidebarForRole /></Suspense>}
      header={<Suspense fallback={<header className="dx-header" aria-hidden />}><HeaderForRole /></Suspense>}
    >
      {children}
    </Frame>
  );
}
