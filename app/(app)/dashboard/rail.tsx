"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GROUPS } from "./sections";

/** The dashboard's side rail: groups with their pages. Monitor-only groups are left out for other roles. */
export default function Rail({ monitor }: { monitor: boolean }) {
  const here = usePathname();
  return (
    <nav className="rail" aria-label="Dashboard sections">
      {GROUPS.filter((g) => monitor || !g.monitor).map((g) => (
        <div key={g.id} className="rail-group">
          <h2 className="rail-h">{g.name}</h2>
          <ul>
            {g.items.map((i) => <li key={i.href}><Link href={i.href} aria-current={here === i.href ? "page" : undefined}>{i.title}</Link></li>)}
          </ul>
        </div>
      ))}
    </nav>
  );
}
