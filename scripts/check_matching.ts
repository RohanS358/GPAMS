// B-07 check: `npx tsx scripts/check_matching.ts`. Fails if a bill wording maps to the wrong HIB item.
import { matchHib } from "../lib/hib";

const cases: [generic: string, strength: string, form: string, code: string | null, confidence?: "high" | "low"][] = [
  ["paracetamol", "500mg", "tablet", "MED877NSDES", "high"],
  ["amoxicillin", "500mg", "capsule", "MED074ABES", "low"], // HIB lists it as a tablet; a person confirms
  ["amoxicillin + clavulanic acid", "625mg", "tablet", "MED077AB", "high"],
  ["ceftriaxone", "1g", "injection", "MED205ABES", "high"],
  ["metformin hydrochloride", "500mg", "tablet", "MED718ADES", "high"],
  ["oral rehydration salts", "", "", "MED984ES"],
  ["omeprazole", "20mg", "capsule", "MED840APD", "low"],
  ["unknownium", "50mg", "tablet", null],
  // What Gemini actually returned for S01 lines 9 and 10:
  ["Oral Rehydration Salts|ORS Jeevan Jal 1L", "1L", "", "MED984ES", "low"],
  ["Sodium Chloride|Normal saline 500/540ml glass bottle", "500/540ml", "bottle", "MED822IVFES", "high"],
];
let bad = 0;
for (const [g, s, f, code, conf] of cases) {
  const m = matchHib(g.split("|"), s, f);
  if ((m?.code ?? null) !== code || (conf && m?.confidence !== conf)) bad++, console.log("FAIL", g, s, f, "->", m);
}
console.log(bad ? `${bad} failed` : `${cases.length} cases pass`);
process.exit(bad ? 1 : 0);
