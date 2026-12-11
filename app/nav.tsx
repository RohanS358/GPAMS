import Link from "next/link";

const PAGES = [["/", "Check a bill"], ["/dashboard", "Dashboard"], ["/insights", "Insights"]] as const;

export default function Nav({ here }: { here: (typeof PAGES)[number][0] }) {
  return (
    <nav className="nav">
      {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={href === here ? "page" : undefined}>{name}</Link>)}
    </nav>
  );
}
