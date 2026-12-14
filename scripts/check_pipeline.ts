// B-76: every rule appears on exactly one buying step, so the strip on the desk and /about never drops a check.
import { TITLES } from "../lib/reasons";
import { STEPS } from "../app/pipeline";
const m = STEPS.flatMap((s) => s.rules as string[]);
const missing = Object.keys(TITLES).filter((k) => !m.includes(k));
const twice = m.filter((r, i) => m.indexOf(r) !== i);
if (missing.length || twice.length) throw new Error(`pipeline: missing ${missing}, twice ${twice}`);
console.log(`pipeline ok: ${m.length} rules on ${STEPS.length} steps`);
