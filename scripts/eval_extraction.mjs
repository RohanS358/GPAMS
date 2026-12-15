// B-06 / B-07 check: send every sample bill to the running app and score it against scripts/fixtures/sample-bills/bills.json.
// Run `npm run dev` with GEMINI_API_KEY in .env.local, then: node scripts/eval_extraction.mjs [http://localhost:3000] [S01 S02 ...]
// Mind the route's limit of 10 bills per 10 minutes: restart the dev server between full runs.
import { readFileSync } from "node:fs";

const [base = "http://localhost:3000", ...only] = process.argv.slice(2);
const { bills } = JSON.parse(readFileSync("scripts/fixtures/sample-bills/bills.json", "utf8"));
const near = (a, b) => a != null && Math.abs(a - b) < 0.005;
let lines = 0, read = 0, matched = 0;

for (const bill of bills.filter((b) => !only.length || only.includes(b.id))) {
  const res = await fetch(`${base}/api/read-bill`, { method: "POST", body: readFileSync(`scripts/fixtures/sample-bills/${bill.id}.png`), headers: { "content-type": "image/png" } });
  const got = await res.json();
  if (!res.ok) { console.log(bill.id, res.status, got.error); lines += bill.lines.length; continue; }
  bill.lines.forEach((want, i) => {
    const g = got.lines[i];
    lines++;
    // A line is read correctly when quantity, rate, amount, batch and both dates all match.
    const ok = g && near(g.quantity.value, want.qty) && near(g.unitPrice.value, want.price) && near(g.amount.value, want.amount) &&
      (g.batch.value ?? null) === want.batch && g.mfgDate.value === want.mfg && (g.expiryDate.value ?? null) === want.expiry;
    const hit = g?.match?.code === want.hibCode;
    read += ok; matched += hit;
    const diff = g ? Object.entries({ quantity: want.qty, unitPrice: want.price, amount: want.amount, batch: want.batch, mfgDate: want.mfg, expiryDate: want.expiry })
      .filter(([k, v]) => (typeof v === "number" ? !near(g[k].value, v) : (g[k].value ?? null) !== v)).map(([k, v]) => `${k} got ${g[k].value} want ${v}`) : ["line missing"];
    if (!ok || !hit) console.log(bill.id, want.line, diff.join("; "), hit ? "" : `MATCH got ${g?.match?.code ?? "none"} want ${want.hibCode}`, want.printed);
  });
}
console.log(`read ${read}/${lines} (${((100 * read) / lines).toFixed(0)}%), matched ${matched}/${lines} (${((100 * matched) / lines).toFixed(0)}%)`);
