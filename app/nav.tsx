import Link from "next/link";

// The landing page's top bar: the logo and one button into the app. Everything else lives in the app's own sidebar.
function Cta() {
  return <Link href="/dashboard" className="btn nav-cta">Dashboard</Link>;
}

export default function Nav({ here }: { here?: string }) {
  return (
    <nav className="nav">
      <Link href="/" className="logo" aria-current={here === "/" ? "page" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/aushadhilens-logo.png" width={720} height={274} alt="AushadhiLens" />
      </Link>
      <Cta />
    </nav>
  );
}
