import Link from "next/link";
import OAG from "@/data/oag-health-findings.json";
import Prefs from "./prefs";

const KP = "https://asianews.network/at-nepals-oldest-hospital-patients-queue-for-medicines-they-cannot-get/";

// B-49: one footer for every page (it was the landing page's).
export default function Footer() {
  return (
    <footer className="foot">
        <div className="wrap fcols">
          <div><b>AushadhiLens</b><p>Medicine purchase monitoring for Nepal&apos;s health offices. Built for DevFest 2026.</p></div>
          <div><b>Product</b><Link href="/check">Check a bill</Link><Link href="/desk">Desk</Link><Link href="/dashboard">Dashboard</Link><Link href="/insights">Insights</Link></div>
          <div><b>Sources</b><a href={KP}>Kathmandu Post report</a><a href={OAG.expiredSources[0].url}>{OAG.expiredSources[0].name}</a><Link href="/insights">OAG findings</Link></div>
          <div><b>Account</b><Link href="/login">Sign in</Link></div>
        </div>
        <div className="wrap fend">
          <p>© 2026 AushadhiLens. Sample data only, no patient data. A flag is a reason to check, not proof of wrongdoing.</p>
          <Prefs />
        </div>
    </footer>
  );
}
