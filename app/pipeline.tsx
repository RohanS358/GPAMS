import { TITLES } from "@/lib/reasons";
import type { RuleId } from "@/lib/rules";

// B-76: where AushadhiLens sits in the real buying process. It issues no tender and allocates no budget: each step stays
// with the body the law gives it to (PPA 2063 Sec. 7; DoHS handbook 2079 Ch.1 §2, §11, §15, Annex 3; Ch.2 §4-§7). We
// read each step's record and check it; flags go to the facility to answer and the ministry to decide (MoHP guideline
// 2081 (ञ)).
type Step = { name: string; owner: string; system: string; rules: RuleId[]; note?: string };

export const STEPS: Step[] = [
  { name: "Budget", owner: "Ministry, province or palika finance", system: "LMBIS / PLMBIS, SuTRA", rules: [], note: "Not checked yet: no purchase without budget (handbook Annex 1)." },
  { name: "Annual plan", owner: "Procurement unit, approved by the head", system: "Procurement plan", rules: ["outside_annual_plan"] },
  { name: "Quotation or tender", owner: "The facility's procurement unit", system: "Direct up to Rs 10 lakh; quotation up to Rs 50 lakh; e-GP above Rs 60 lakh", rules: ["split_purchase", "emergency_without_basis"] },
  { name: "Contract and order", owner: "Procurement unit", system: "Contract; PAMS order", rules: ["qty_beyond_award_band", "price_above_mrp", "price_above_peers"] },
  { name: "Delivery and inspection", owner: "Supplier; inspection committee", system: "Delivery note, invoice; inspection report", rules: ["late_delivery", "short_shelf_life_at_delivery", "short_shelf_life", "missing_batch_or_expiry", "not_registered", "recalled_batch", "invoice_arithmetic", "supplier_without_pan"] },
  { name: "Store entry", owner: "Store keeper", system: "PAMS (दाखिला)", rules: ["store_entry_without_inspection"] },
  { name: "Payment", owner: "Accounts", system: "SuTRA / FCGO", rules: ["paid_without_store_entry", "price_above_reference", "price_below_estimate", "payment_overdue"] },
  { name: "Stock and dispensing", owner: "Pharmacy", system: "eLMIS", rules: ["stockout_while_in_stock", "tender_stalled"] },
];

/** Full on /about; compact (names and rule counts) on the desk. */
export default function Pipeline({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={compact ? "pipe compact" : "pipe"} aria-label="The buying steps, and what AushadhiLens checks at each">
      {STEPS.map((s, i) => (
        <li key={s.name} className={s.rules.length ? undefined : "unchecked"}>
          <span className="pipe-n" aria-hidden>{i + 1}</span>
          <b>{s.name}</b>
          {compact ? (
            <span className="meta">{s.rules.length ? `${s.rules.length} check${s.rules.length === 1 ? "" : "s"}` : "not checked yet"}</span>
          ) : (
            <>
              <span className="meta">{s.owner} · {s.system}</span>
              {s.rules.length > 0 && <ul>{s.rules.map((r) => <li key={r}>{TITLES[r].en}</li>)}</ul>}
              {s.note && <span className="meta">{s.note}</span>}
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
