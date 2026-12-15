import Link from "next/link";
import OAG from "@/data/oag-health-findings.json";
import Prefs from "./prefs";

const KP = "https://asianews.network/at-nepals-oldest-hospital-patients-queue-for-medicines-they-cannot-get/";

// B-49: the landing page's footer.
export default function Footer() {
  return (
    <footer className="foot">
        <div className="wrap fcols">
          <div><b>AushadhiLens</b><p>Medicine purchase monitoring for Nepal&apos;s health offices. Built for DevFest 2026.</p></div>
          <div><b>Product</b><Link href="/check">Check a bill</Link><Link href="/desk">Desk</Link><Link href="/dashboard">Dashboard</Link><Link href="/insights">Insights</Link></div>
          <div><b>Sources</b><a href={KP}>Kathmandu Post report</a><a href={OAG.expiredSources[0].url}>{OAG.expiredSources[0].name}</a><Link href="/insights">OAG findings</Link></div>
          <div><b>More</b><Link href="/about">About this project</Link><Link href="/check?signin=1">Sign in</Link></div>
        </div>
        <div className="wrap fend">
          <p>© 2026 AushadhiLens. Bills checked here are not stored unless staff save them. A flag is a reason to check, not proof of wrongdoing.</p>
          <Prefs />
        </div>
    </footer>
  );
}
