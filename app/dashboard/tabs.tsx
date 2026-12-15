"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [["/dashboard", "Overview"], ["/dashboard/bills", "Bills and flags"], ["/dashboard/suppliers", "Suppliers"], ["/dashboard/regions", "Regions"], ["/dashboard/cases", "Cases"], ["/dashboard/reports", "Citizen reports"], ["/dashboard/report", "Report"], ["/dashboard/import", "Import"], ["/dashboard/team", "Team"], ["/dashboard/audit", "Audit"], ["/dashboard/settings", "Settings"]] as const;

export default function Tabs() {
  const here = usePathname();
  return (
    <nav className="windows" aria-label="Dashboard sections">
      {TABS.map(([h, n]) => <Link key={h} href={h} aria-current={here === h ? "page" : undefined}>{n}</Link>)}
    </nav>
  );
}
