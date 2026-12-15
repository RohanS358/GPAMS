"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LangToggle from "@/app/lang-toggle";
import { titleFor } from "../nav-map";
import Icon from "./icons";

export type Note = { tone: "bad" | "warn" | "info" | "ok"; title: string; detail: string; href: string };

/** The bar over every page: where you are, a medicine search, language, and (signed in) what needs attention. */
export default function Header({ notes, signedIn, lang }: { notes: Note[]; signedIn: boolean; lang: "en" | "ne" }) {
  const here = usePathname();
  const f = titleFor(here);
  return (
    <header className="dx-header">
      <span className="dx-ico"><Icon name={f.icon} size={18} /></span>
      <h1 className="dx-title">{f.title}{f.group && <small>{f.group}</small>}</h1>
      <div className="dx-tools">
        <form action="/lookup" role="search" className="dx-search">
          <Icon name="search" />
          <input type="search" name="q" placeholder="Search a medicine or batch…" aria-label="Search a medicine, brand or batch" autoComplete="off" />
        </form>
        <LangToggle lang={lang} button />
        {signedIn && (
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
        )}
      </div>
    </header>
  );
}
