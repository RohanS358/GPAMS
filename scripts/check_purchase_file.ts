// B-38 check: `npx tsx scripts/check_purchase_file.ts`. Each planted purchase case shows its flag in the purchase
// file and marks the right step; a ghost delivery shows the store entry as missing; an unpaid file with no problems
// is ready to recommend payment, and one with a missing inspection is not.
import { purchaseFile } from "../lib/purchase-file";
import { RECORDS } from "./fixtures/records";

let bad = 0;
const fail = (m: string) => (bad++, console.log("FAIL", m));
const STEP: Record<string, string> = {
  paid_without_store_entry: "Payment", store_entry_without_inspection: "Inspection", qty_beyond_award_band: "Order",
  late_delivery: "Delivery and invoice", short_shelf_life_at_delivery: "Delivery and invoice", outside_annual_plan: "Annual plan",
  price_above_mrp: "Contract", price_above_peers: "Contract", invoice_arithmetic: "Delivery and invoice", supplier_without_pan: "Delivery and invoice", split_purchase: "Contract", emergency_without_basis: "Emergency purchase file",
};
for (const c of RECORDS.planted.filter((c) => c.rule in STEP)) {
  const p = purchaseFile(c.ref, RECORDS);
  if (!p) { fail(`no file for ${c.ref}`); continue; }
  if (!p.flags.some((f) => f.rule === c.rule)) fail(`${c.ref}: ${c.rule} not shown`);
  const st = p.steps.find((s) => s.name === STEP[c.rule]);
  if (!st || !["problem", "missing"].includes(st.state)) fail(`${c.ref}: step ${STEP[c.rule]} is ${st?.state}`);
}
const ghost = RECORDS.planted.find((c) => c.rule === "paid_without_store_entry" && c.facilityId === "P4")!;
if (purchaseFile(ghost.ref, RECORDS)!.steps.find((s) => s.name.startsWith("Store entry"))!.state !== "missing") fail("P4 ghost delivery: store entry not missing");
const unpaid = RECORDS.orders.map((o) => purchaseFile(o.id, RECORDS)!).filter((p) => p.readiness && p.delivery);
const ready = unpaid.filter((p) => p.readiness!.ready);
if (!ready.length) fail("no unpaid file is ready");
if (ready.some((p) => p.flags.some((f) => f.kind === "flag"))) fail("a flagged file is marked ready");
if (purchaseFile("nope", RECORDS) !== null) fail("unknown id gives a file");
console.log(bad ? `${bad} failed` : `planted purchase cases show at the right step; ${ready.length} of ${unpaid.length} delivered unpaid files ready, none flagged`);
process.exit(bad ? 1 : 0);
