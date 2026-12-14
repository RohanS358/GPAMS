// B-62 check: `npx tsx scripts/check_safe_next.ts`. The sign-in landing path accepts desk paths only.
import { safeNext } from "../lib/safe-next";

const ok = ["/desk", "/desk/H2", "/desk/stockout", "/desk/purchase/PO-P4-033"];
const bad = ["//evil.example", "https://evil.example", "/desk/../api/session", "/desk/H2?x=1", "/desk\\evil", "/dashboard",
  "/desk/a/b/c", "javascript:alert(1)", "", null, ["/desk/H2"], "/desk/%2e%2e"];
let fails = 0;
for (const n of ok) if (safeNext(n) !== n) (fails++, console.log("FAIL rejected", n));
for (const n of bad) if (safeNext(n) !== "/desk") (fails++, console.log("FAIL accepted", n));
console.log(fails ? `${fails} failed` : `${ok.length} desk paths kept, ${bad.length} others sent to /desk`);
process.exit(fails ? 1 : 0);
