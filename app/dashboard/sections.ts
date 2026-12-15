// The dashboard's map: four groups, each with the pages under it. The side rail, the breadcrumb and every page title
// read from here, so a page is added in one place.
export type Item = { href: string; title: string; lede: string; icon: string };
export type Group = { id: string; name: string; blurb: string; monitor: boolean; items: Item[] };

export const GROUPS: Group[] = [
  { id: "review", name: "Review", blurb: "Check bills and decide on each flag.", monitor: false, items: [
    { href: "/dashboard", icon: "dashboard", title: "Overview", lede: "What needs attention today, and where to go next." },
    { href: "/dashboard/bills", icon: "bills", title: "Bills and flags", lede: "Every saved bill with its flags. Mark each flag valid, explained or wrong." },
    { href: "/dashboard/report", icon: "report", title: "Report", lede: "A printable summary of the bills and flags, with a CSV for spreadsheets." },
  ] },
  { id: "monitor", name: "Monitor", blurb: "Watch suppliers, regions and open cases.", monitor: true, items: [
    { href: "/dashboard/suppliers", icon: "suppliers", title: "Suppliers", lede: "Who is late, who charges more, and where prices are climbing." },
    { href: "/dashboard/regions", icon: "regions", title: "Regions", lede: "Risk by district, how facilities price against each other, and how complete their records are." },
    { href: "/dashboard/cases", icon: "cases", title: "Cases", lede: "Requests for explanation from draft to closed, with reply deadlines." },
    { href: "/dashboard/reports", icon: "inbox", title: "Citizen reports", lede: "What the public reported: overcharging, expired stock, shortages." },
  ] },
  { id: "data", name: "Data", blurb: "Bring in the records and lists the checks use.", monitor: true, items: [
    { href: "/dashboard/import", icon: "import", title: "Import records", lede: "Upload purchase records, stock levels and contracts as CSV or JSON." },
    { href: "/dashboard/reference", icon: "list", title: "Reference lists", lede: "HIB rates, registered brands, recall notices and the free-medicine list." },
  ] },
  { id: "admin", name: "Admin", blurb: "People, keys and the record of what was done.", monitor: true, items: [
    { href: "/dashboard/team", icon: "team", title: "Team", lede: "Who can sign in, with which role and facility." },
    { href: "/dashboard/sharing", icon: "share", title: "Sharing and alerts", lede: "API keys for researchers, and the weekly digest." },
    { href: "/dashboard/settings", icon: "key", title: "AI keys", lede: "The Gemini keys that read bills. Replace one without a redeploy." },
    { href: "/dashboard/audit", icon: "audit", title: "Audit log", lede: "Who did what, and when." },
  ] },
];

export const find = (href: string) => {
  for (const g of GROUPS) { const i = g.items.find((x) => x.href === href); if (i) return { group: g, item: i }; }
  return null;
};
