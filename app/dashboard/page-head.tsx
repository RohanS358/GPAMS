import Link from "next/link";
import type { ReactNode } from "react";
import { find } from "./sections";

/** The top of every dashboard page: where you are (breadcrumb), what the page is for, and its main buttons. */
export default function PageHead({ href, actions }: { href: string; actions?: ReactNode }) {
  const f = find(href);
  if (!f) return null;
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/dashboard">Dashboard</Link>
        {f.item.href !== "/dashboard" && <><span aria-hidden>›</span><span>{f.group.name}</span><span aria-hidden>›</span><span aria-current="page">{f.item.title}</span></>}
      </nav>
      <div className="page-head">
        <div><h1 className="page-title">{f.item.title}</h1><p className="lede">{f.item.lede}</p></div>
        {actions && <div className="acts">{actions}</div>}
      </div>
    </>
  );
}
