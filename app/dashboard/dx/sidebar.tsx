"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { GROUPS } from "../sections";
import Icon from "./icons";

const SITE = [["/check", "Check a bill", "scan"], ["/desk", "Desk", "cases"], ["/price", "Price check", "tag"], ["/", "Public site", "home"]] as const;

export default function Sidebar({ monitor, footer }: { monitor: boolean; footer: ReactNode }) {
  const here = usePathname();
  return (
    <>
      <div className="dx-brand">
        <Link href="/dashboard" className="dx-logo" title="AushadhiLens">
          <span className="dx-mark"><Icon name="mark" size={16} /></span>
          <span className="dx-brand-t"><b>AushadhiLens</b><small>Procurement watch</small></span>
        </Link>
      </div>
      <nav className="dx-nav">
        {GROUPS.filter((g) => monitor || !g.monitor).map((g) => (
          <div key={g.id} className="dx-group">
            <h2 className="dx-gl">{g.name}</h2>
            <ul>
              {g.items.map((i) => (
                <li key={i.href}>
                  <Link href={i.href} aria-current={here === i.href ? "page" : undefined} title={i.title}><Icon name={i.icon} /><span>{i.title}</span></Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="dx-group">
          <h2 className="dx-gl">Open</h2>
          <ul>{SITE.map(([h, n, ic]) => <li key={h}><Link href={h} title={n}><Icon name={ic} /><span>{n}</span></Link></li>)}</ul>
        </div>
      </nav>
      <div className="dx-foot">{footer}</div>
    </>
  );
}
