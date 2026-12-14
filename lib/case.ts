// B-43: a case file for one facility. Code gathers the open flags, their reasons and sources, and the documents to ask
// for; Gemini may only write the brief and the letter from that evidence. A draft is used only if every number in it is
// in the evidence and it uses no accusing words; otherwise the letter built here in code is used. The monitor approves;
// nothing is sent automatically. The request-for-explanation workflow is our reading of MoHP guideline 2081 (ञ):
// "the ministry monitors; action under law if violations are found" (inferred).
import type { MonitorFlag } from "@/lib/monitor-rules";
import { RECORDS } from "@/lib/records";
import { ACCUSING, reason, RULE_INFO, TITLES } from "@/lib/reasons";
import type { RuleId } from "@/lib/rules";

export type Draft = { brief_en: string; letter_en: string; letter_ne: string };
export type CaseFile = Draft & { documents: { en: string; ne: string }[]; source: "gemini" | "code"; keys: string[]; steps?: string[] };

/** What to ask for, per rule: the records the real step produces (docs/reference). */
const DOCS: Partial<Record<RuleId, { en: string; ne: string }[]>> = {
  paid_without_store_entry: [{ en: "Store entry report (दाखिला प्रतिवेदन) for the invoice", ne: "बिजकको दाखिला प्रतिवेदन" }, { en: "Payment voucher and the payment recommendation", ne: "भुक्तानी भौचर र भुक्तानी सिफारिस" }],
  store_entry_without_inspection: [{ en: "Inspection and acceptance report", ne: "निरीक्षण तथा स्वीकृति प्रतिवेदन" }],
  qty_beyond_award_band: [{ en: "Contract and any approved quantity variation", ne: "सम्झौता र स्वीकृत परिमाण हेरफेर" }, { en: "Purchase orders under the contract", ne: "सम्झौता अन्तर्गतका खरिद आदेश" }],
  late_delivery: [{ en: "Delivery note with its date", ne: "मिति सहितको डेलिभरी नोट" }, { en: "Calculation of liquidated damages at payment", ne: "भुक्तानीमा हर्जानाको हिसाब" }],
  short_shelf_life_at_delivery: [{ en: "Delivery note and the batch expiry", ne: "डेलिभरी नोट र ब्याचको म्याद" }, { en: "Decision accepting the goods", ne: "सामान स्वीकार गर्ने निर्णय" }],
  split_purchase: [{ en: "Purchase decision for each direct purchase", ne: "हरेक सोझै खरिदको निर्णय" }, { en: "Approved annual procurement plan", ne: "स्वीकृत वार्षिक खरिद योजना" }],
  emergency_without_basis: [{ en: "Written circumstance and the decision one level up", ne: "परिस्थितिको लिखित विवरण र एक तह माथिको निर्णय" }, { en: "Public notice of the purchase", ne: "खरिदको सार्वजनिक सूचना" }, { en: "Stock record on the day of the purchase", ne: "खरिदको दिनको मौज्दात अभिलेख" }],
  stockout_while_in_stock: [{ en: "Stock ledger (जिन्सी खाता) and bin card for the item", ne: "सामानको जिन्सी खाता र बिन कार्ड" }, { en: "The stock-out report", ne: "मौज्दात सकिएको प्रतिवेदन" }],
  price_above_mrp: [{ en: "Contract price schedule with the declared MRP", ne: "घोषित अधिकतम खुद्रा मूल्य सहितको मूल्य तालिका" }],
  invoice_arithmetic: [{ en: "The supplier invoice and a recount of its lines", ne: "आपूर्तिकर्ताको बिजक र लाइनको पुनः जोड" }],
  supplier_without_pan: [{ en: "Supplier registration and PAN certificate", ne: "आपूर्तिकर्ताको दर्ता र PAN प्रमाणपत्र" }],
  price_above_peers: [{ en: "Contract price schedule and the price quotations compared", ne: "मूल्य तालिका र तुलना गरिएका दरभाउपत्र" }],
  over_budget: [{ en: "Budget head statement (LMBIS or SuTRA) and any added or transferred budget", ne: "बजेट शीर्षकको विवरण (LMBIS वा SuTRA) र थप वा रकमान्तर भएको बजेट" }],
  outside_annual_plan: [{ en: "Approved annual procurement plan, and any approval to buy outside it", ne: "स्वीकृत वार्षिक खरिद योजना र योजनाबाहिर खरिदको स्वीकृति" }],
};

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

/** The evidence for a facility's open flags: the only facts a draft may use. */
export function evidence(facilityId: string, flags: MonitorFlag[]) {
  const facility = RECORDS.facilities.find((f) => f.id === facilityId)!.name;
  const items = flags.map((f, i) => ({
    n: i + 1, title_en: TITLES[f.rule].en, title_ne: TITLES[f.rule].ne, ref: f.ref, date: f.date, moneyAtRisk: rs(f.moneyAtRisk),
    reason_en: reason(f, "en"), reason_ne: reason(f, "ne"), step: RULE_INFO[f.rule].step, source: RULE_INFO[f.rule].source,
  }));
  const total = rs(flags.reduce((t, f) => t + f.moneyAtRisk, 0));
  const seen = new Set<string>();
  const documents = flags.flatMap((f) => DOCS[f.rule] ?? []).filter((d) => !seen.has(d.en) && seen.add(d.en));
  return { facility, asOf: RECORDS.asOf, count: flags.length, total, items, documents };
}
export type Evidence = ReturnType<typeof evidence>;

/** The letter built in code from the evidence alone. Used when Gemini is unavailable or its draft fails the check. */
export function codeDraft(e: Evidence): Draft {
  const list = (lang: "en" | "ne") => e.items.map((i) => `${i.n}. ${lang === "en" ? i.title_en : i.title_ne} (${i.ref}, ${i.date}): ${lang === "en" ? i.reason_en : i.reason_ne}`).join("\n");
  return {
    brief_en: `${e.facility}: ${e.count} open flag${e.count === 1 ? "" : "s"}, ${e.total} at risk. Strongest: ${e.items[0].title_en} (${e.items[0].ref}, ${e.items[0].moneyAtRisk}). Ask for the documents below before drawing any conclusion.`,
    letter_en: `Subject: Request for explanation and documents\n\nTo: ${e.facility}\n\nThe ministry's purchase monitoring found the matters below in your purchase records. They are worth checking and are not findings of wrongdoing. Please explain each one and send copies of the documents listed.\n\n${list("en")}\n\nWith thanks.`,
    letter_ne: `विषय: स्पष्टीकरण र कागजात सम्बन्धमा\n\nश्री ${e.facility}\n\nमन्त्रालयको खरिद अनुगमनमा तपाईंको खरिद अभिलेखमा तलका विषय देखिएका छन्। यी जाँच गर्नुपर्ने विषय हुन्, गल्ती ठहर गरिएको होइन। कृपया हरेक विषयको स्पष्टीकरण र सूचीमा भएका कागजातको प्रतिलिपि पठाउनुहोला।\n\n${list("ne")}\n\nधन्यवाद।`,
  };
}

const DEV = "०१२३४५६७८९";
/** Every number written in a text (Devanagari digits read as ASCII, Indian commas ignored), as normalised strings.
 * Digits glued to letters (the 7 of "S7") are part of a code, not a number. */
export const numbersIn = (t: string) =>
  (t.replace(/[०-९]/g, (d) => String(DEV.indexOf(d))).match(/(?<![A-Za-z\d,.])\d[\d,]*(\.\d+)?/g) ?? []).map((n) => String(Number(n.replace(/,/g, ""))));

/** Why a draft can't be used, or null if it can: a number not in the evidence, accusing words, or an empty part. */
export function problems(d: Draft, e: Evidence): string | null {
  // List numbering is allowed up to the longer of the two lists (items, documents).
  const allowed = new Set([...numbersIn(JSON.stringify(e)), ...Array.from({ length: Math.max(e.items.length, e.documents.length) }, (_, i) => String(i + 1))]);
  for (const k of ["brief_en", "letter_en", "letter_ne"] as const) {
    const t = d[k];
    if (typeof t !== "string" || t.trim().length < 20) return `${k} is empty`;
    if (ACCUSING.test(t)) return `${k} uses accusing words`;
    const stray = numbersIn(t).find((n) => !allowed.has(n));
    if (stray) return `${k} cites ${stray}, which is not in the evidence`;
  }
  return null;
}

// B-79: the case agent. Gemini gathers the facts itself through tools, then submits the draft; the same check applies.
export const AGENT_PROMPT = `You are the case agent for Nepal's Ministry of Health and Population purchase monitoring. Prepare a
request for explanation to one health facility. First call get_open_flags. Then, for the purchases behind the strongest flags
(at most three), call get_purchase_file and get_documents_on_file to see which records exist and which are missing. Then call
submit_draft with:
- brief_en: 2-3 sentences for the monitor: what is open, which records are missing, and what to ask for first.
- letter_en: a short, polite, formal letter to the facility listing each flag (numbered as get_open_flags numbers them) with its
  facts, and asking for an explanation and the documents in the "documents" list.
- letter_ne: the same letter in formal Nepali (सरकारी पत्रको शैली).
Rules: use only facts the tools returned. Copy every number, amount, date and reference exactly as a tool wrote it, and add no
other numbers (no deadlines, no totals of your own). Say the matters are worth checking, not findings of wrongdoing. Never
accuse anyone, never name a person, never speculate about motives.`;

/** One agent step in plain words, for the monitor to see how the draft was built. */
export function describeStep(tool: string, args: Record<string, unknown>) {
  const id = typeof args.order_id === "string" ? args.order_id : "";
  return ({
    get_open_flags: "Looked up the facility's open flags and the documents to ask for",
    get_purchase_file: `Opened purchase file ${id}`,
    get_documents_on_file: `Checked which records are on file for ${id}`,
    submit_draft: "Submitted the draft; code checked every number and word",
  } as Record<string, string>)[tool] ?? `Called ${tool}`;
}
