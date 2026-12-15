"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { APP_GROUPS, titleFor, type Access } from "../nav-map";
import Icon from "./icons";

const RANK: Record<Access, number> = { all: 0, staff: 1, monitor: 2 };

/** The one sidebar. Groups fold away; the group holding the current page opens by itself. */
export default function Sidebar({ access, footer }: { access: Access; footer: ReactNode }) {
  const here = usePathname();
  const groups = APP_GROUPS.filter((g) => RANK[g.access] <= RANK[access]);
  const activeGroup = (id: string) => groups.find((g) => g.id === id)!.items.some((i) => here === i.href || (i.href !== "/dashboard" && here.startsWith(i.href + "/")));
  const [shut, setShut] = useState<Record<string, boolean>>({});
  useEffect(() => { const g = groups.find((x) => activeGroup(x.id)); if (g) setShut((s) => (s[g.id] ? { ...s, [g.id]: false } : s)); }, [here]); // eslint-disable-line react-hooks/exhaustive-deps
  void titleFor;
  return (
    <>
      <div className="dx-brand">
        <Link href="/" className="dx-logo" title="AushadhiLens home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="dx-logo-full" src="/aushadhilens-logo.png" width={720} height={274} alt="AushadhiLens" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="dx-logo-mark" src="/icon-192.png" width={32} height={32} alt="" />
        </Link>
      </div>
      <nav className="dx-nav" aria-label="Main">
        {groups.map((g, gi) => {
          const open = !shut[g.id];
          return (
            <div key={g.id} className="dx-group">
              {g.id.startsWith("dash-") && !groups[gi - 1]?.id.startsWith("dash-") && <p className="dx-divider"><span>Dashboard</span></p>}
              <button type="button" className="dx-gl" aria-expanded={open} onClick={() => setShut((s) => ({ ...s, [g.id]: open }))}>
                <span>{g.name}</span><Icon name="chevron" size={12} />
              </button>
              {open && (
                <ul>
                  {g.items.map((i) => (
                    <li key={i.href}>
                      <Link href={i.href} aria-current={here === i.href || (i.href !== "/dashboard" && here.startsWith(i.href + "/")) ? "page" : undefined} title={i.title}><Icon name={i.icon} /><span>{i.title}</span></Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
      <div className="dx-foot">{footer}</div>
    </>
  );
}
