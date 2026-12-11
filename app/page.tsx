import Nav from "@/app/nav";
import Upload from "./upload";

export default function Home() {
  return (
    <main className="shell">
      <header>
        <Nav here="/" />
        <h1>AushadhiLens</h1>
        <p className="lede">
          Check a medicine bill in a minute. Each line is compared with the HIB 2081 price list, the drug recalls and the
          purchase rules, and anything worth a second look is ranked by the money at risk. A flag is a reason to check,
          not proof of wrongdoing.
        </p>
      </header>
      <Upload />
    </main>
  );
}
