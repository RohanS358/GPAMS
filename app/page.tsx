import Link from "next/link";
import Upload from "./upload";

export default function Home() {
  return (
    <main className="shell">
      <header>
        <nav className="nav"><Link href="/" aria-current="page">Check a bill</Link><Link href="/dashboard">Dashboard</Link></nav>
        <h1>AushadhiLens</h1>
        <p className="lede">Upload a medicine bill. Gemini reads each line and matches it to the HIB 2081 price list.</p>
      </header>
      <Upload />
    </main>
  );
}
