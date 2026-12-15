"use client";

import { useEffect, useState, type ReactNode } from "react";
import Icon from "./icons";
import Tour from "./tour";

/** The dashboard shell: inset sidebar that collapses to icons (remembered), and a slide-in sidebar on phones. */
export default function Frame({ sidebar, header, children }: { sidebar: ReactNode; header: ReactNode; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { setCollapsed(localStorage.getItem("dx-collapsed") === "1"); }, []);
  const toggle = () => setCollapsed((c) => { localStorage.setItem("dx-collapsed", c ? "0" : "1"); return !c; });
  return (
    <div className="dx" data-collapsed={collapsed || undefined} data-open={open || undefined}>
      <a href="#dx-main" className="dx-skip">Skip to main content</a>
      <aside className="dx-side" aria-label="Dashboard">
        {sidebar}
        <button type="button" className="dx-collapse" onClick={toggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}><Icon name="panel" /></button>
      </aside>
      {open && <button type="button" className="dx-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="dx-panel" onClick={() => open && setOpen(false)}>
        <div className="dx-header-row">
          <button type="button" className="dx-burger" onClick={(e) => { e.stopPropagation(); setOpen(true); }} aria-label="Open menu"><Icon name="menu" size={18} /></button>
          {header}
        </div>
        <main id="dx-main" tabIndex={-1} className="dx-main">{children}</main>
      </div>
      <Tour />
    </div>
  );
}
