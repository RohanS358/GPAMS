import type { ReactNode } from "react";
import { find } from "./sections";

/** Under the header bar: one line on what the page is for, and the page's main buttons on the right. */
export default function PageHead({ href, actions, lede }: { href: string; actions?: ReactNode; lede?: ReactNode }) {
  const f = find(href);
  if (!f) return null;
  return (
    <div className="dx-intro">
      <p className="dx-lede">{lede ?? f.item.lede}</p>
      {actions && <div className="dx-acts">{actions}</div>}
    </div>
  );
}
