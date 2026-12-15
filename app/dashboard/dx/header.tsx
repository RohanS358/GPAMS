"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { find } from "../sections";
import Icon from "./icons";

export type Note = { tone: "bad" | "warn" | "info" | "ok"; title: string; detail: string; href: string };

/** The bar over every dashboard page: where you are, a search, and the notifications (the same things the Overview says need attention). */
export default function Header({ notes }: { notes: Note[] }) {
  const here = usePathname();
  const f = find(here);
  return (
    <header className="dx-header">
      <span className="dx-ico"><Icon name={f?.item.icon ?? "dashboard"} size={18} /></span>
      <h1 className="dx-title">{f?.item.title ?? "Dashboard"}{f && f.group.id !== "review" && <small>{f.group.name}</small>}</h1>
      <div className="dx-tools">
        <form action="/dashboard/bills" role="search" className="dx-search">
          <Icon name="search" />
          <input type="search" name="q" placeholder="Search suppliers…" aria-label="Search bills by supplier" autoComplete="off" />
        </form>
        <details className="dx-menu">
          <summary className="dx-icon-btn" aria-label={`Notifications, ${notes.length} need attention`}>
            <Icon name="bell" />{notes.length > 0 && <span className="dx-badge">{notes.length}</span>}
          </summary>
          <div className="dx-pop dx-notes">
            <h2>Needs attention</h2>
            {notes.length ? notes.map((n) => (
              <Link key={n.title} href={n.href} data-tone={n.tone}><b>{n.title}</b><span>{n.detail}</span></Link>
            )) : <p className="dx-muted">You are all caught up.</p>}
          </div>
        </details>
      </div>
    </header>
  );
}
