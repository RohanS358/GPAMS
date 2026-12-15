// The whole app's map: every page a person can reach, in the groups the sidebar shows. The sidebar and the header title
// both read this. Dashboard pages come from dashboard/sections.ts, so a page is added in one place.
import { GROUPS as DASH } from "./dashboard/sections";

export type Access = "all" | "staff" | "monitor";
export type NavItem = { href: string; title: string; icon: string };
export type NavGroup = { id: string; name: string; access: Access; items: NavItem[] };

export const APP_GROUPS: NavGroup[] = [
  { id: "check", name: "Check", access: "all", items: [
    { href: "/check", title: "Check a bill", icon: "scan" }, { href: "/price", title: "Price check", icon: "tag" },
    { href: "/lookup", title: "Medicine lookup", icon: "search" }, { href: "/free", title: "Free medicines", icon: "list" },
  ] },
  { id: "community", name: "Community", access: "all", items: [
    { href: "/stock", title: "Stock board", icon: "layers" }, { href: "/report", title: "Report a problem", icon: "flag" },
    { href: "/vault", title: "My bills", icon: "bills" },
    { href: "/transparency", title: "Transparency", icon: "eye" }, { href: "/about", title: "About this project", icon: "list" },
  ] },
  { id: "staff", name: "Staff", access: "staff", items: [
    { href: "/desk", title: "Desk", icon: "cases" }, { href: "/insights", title: "Insights", icon: "report" }, { href: "/paid", title: "What we paid", icon: "money" },
  ] },
  ...DASH.map((g): NavGroup => ({ id: `dash-${g.id}`, name: g.name, access: g.monitor ? "monitor" : "staff", items: g.items })),
];

const EXTRA: [RegExp, string, string][] = [[/^\/desk\/stockout/, "Stock-out check", "cases"], [/^\/desk\/purchase\//, "Purchase file", "cases"], [/^\/desk\/[^/]+\/pack/, "Case pack", "cases"], [/^\/desk\/[^/]+/, "Facility desk", "cases"]];

/** Title and icon for the header bar: the longest matching page, then the special desk routes. */
export function titleFor(path: string): { title: string; icon: string; group?: string } {
  const x = EXTRA.find(([re]) => re.test(path));
  if (x) return { title: x[1], icon: x[2], group: "Staff" };
  const all = APP_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.name })));
  const hit = all.filter((i) => path === i.href || path.startsWith(i.href + "/")).sort((a, b) => b.href.length - a.href.length)[0];
  return hit ? { title: hit.title, icon: hit.icon, group: hit.group } : { title: "AushadhiLens", icon: "dashboard" };
}
