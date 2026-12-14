// B-17: the one-line reason for a flag, in English and Nepali, built only from the rule's own output (flag.evidence).
// No model writes these, so a reason can never say more than the rule found. Wording is "worth checking", never an
// accusation (product rule 2).
import type { RuleId } from "@/lib/rules";

type Lang = "en" | "ne";
// Devanagari digits by hand: not every browser ships Nepali number formatting.
const NE_DIGITS = "०१२३४५६७८९";
const num = (n: number | string, lang: Lang) => {
  const s = Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return lang === "ne" ? s.replace(/\d/g, (d) => NE_DIGITS[Number(d)]) : s;
};
const rs = (n: number | string, lang: Lang) => `${lang === "ne" ? "रु" : "Rs"} ${num(n, lang)}`;

export const TITLES: Record<RuleId, Record<Lang, string>> = {
  price_above_reference: { en: "Price above reference", ne: "सन्दर्भ दरभन्दा महँगो" },
  price_below_estimate: { en: "Price suspiciously low", ne: "शंकास्पद रूपमा सस्तो" },
  short_shelf_life: { en: "Short shelf life", ne: "छोटो म्याद" },
  missing_batch_or_expiry: { en: "Missing batch or expiry", ne: "ब्याच वा म्याद छैन" },
  split_purchase: { en: "Split purchase", ne: "टुक्र्याएर खरिद" },
  not_registered: { en: "Brand not on the registered list", ne: "दर्ता सूचीमा नभएको ब्रान्ड" },
  recalled_batch: { en: "Recalled batch", ne: "फिर्ता गरिएको ब्याच" },
  paid_without_store_entry: { en: "Paid before store entry", ne: "दाखिला अघि भुक्तानी" },
  store_entry_without_inspection: { en: "Store entry without inspection", ne: "निरीक्षण बिना दाखिला" },
  qty_beyond_award_band: { en: "Ordered beyond the contract quantity", ne: "सम्झौताभन्दा बढी परिमाण" },
  late_delivery: { en: "Late delivery, no damages deducted", ne: "ढिलो आपूर्ति, हर्जाना कट्टा छैन" },
  short_shelf_life_at_delivery: { en: "Short shelf life at delivery", ne: "आपूर्तिमा छोटो म्याद" },
  emergency_without_basis: { en: "Emergency purchase without the required basis", ne: "आधार नपुगेको विशेष परिस्थितिको खरिद" },
  stockout_while_in_stock: { en: "\"Out of stock\" while stock is recorded", ne: "मौज्दात हुँदाहुँदै \"स्टक छैन\"" },
  price_above_mrp: { en: "Price above the declared MRP", ne: "घोषित अधिकतम खुद्रा मूल्यभन्दा बढी" },
  outside_annual_plan: { en: "Not in the annual procurement plan", ne: "वार्षिक खरिद योजनामा नभएको" },
  over_budget: { en: "Bought beyond the budget head", ne: "बजेट शीर्षकभन्दा बढी खरिद" },
  invoice_arithmetic: { en: "Invoice does not add up", ne: "बिजकको जोड मिलेन" },
  supplier_without_pan: { en: "Supplier has no PAN on record", ne: "आपूर्तिकर्ताको स्थायी लेखा नम्बर (PAN) अभिलेखमा छैन" },
  price_above_peers: { en: "Price above what other facilities pay", ne: "अन्य संस्थाले तिरेभन्दा महँगो" },
  payment_overdue: { en: "Supplier unpaid past the contract terms", ne: "सम्झौता अवधि नाघेर आपूर्तिकर्ता भुक्तानी बाँकी" },
  tender_stalled: { en: "Tender stalled", ne: "बोलपत्र रोकिएको" },
};

/**
 * Where each rule sits in the real buying process, and the document it rests on (docs/reference/). Shown with every flag.
 * "(our check)" marks a check that the documents support but do not state as a rule.
 */
export const RULE_INFO: Record<RuleId, { step: string; source: string }> = {
  price_above_reference: { step: "Payment: bill price", source: "HIB benefit package 2081 rate list" },
  price_below_estimate: { step: "Payment: bill price", source: "HIB 2081 rate; 2026 procurement amendment excludes bids 30% below estimate" },
  short_shelf_life: { step: "Receipt and quality check", source: "Contract clause (setting); PoAHS tender Technical Specification 5" },
  missing_batch_or_expiry: { step: "Receipt and quality check", source: "PoAHS tender Technical Specification 2-3: label shows batch and expiry" },
  split_purchase: { step: "Choosing the method", source: "DoHS handbook 2079 Annex 1 item 18; PPA 2063 Sec. 8(2)" },
  not_registered: { step: "Receipt and quality check", source: "DDA registration (our partial list; check DAMS)" },
  recalled_batch: { step: "Receipt and quality check", source: "DDA recall notices" },
  paid_without_store_entry: { step: "Payment", source: "DoHS handbook 2079 Ch.1 §12, §13, §16; PPA 2063 Sec. 57" },
  store_entry_without_inspection: { step: "Receipt, quality check and store entry", source: "DoHS handbook 2079 Ch.1 §13" },
  qty_beyond_award_band: { step: "Contract and orders", source: "PoAHS tender BDS ITB 40.1 (±15% at award)" },
  late_delivery: { step: "Delivery and payment", source: "PoAHS tender Schedule of Requirements 2, SCC GCC 26.1; MoHP guideline 2081 (घ)3" },
  short_shelf_life_at_delivery: { step: "Receipt and quality check", source: "PoAHS tender Technical Specification 5; MoHP guideline 2081 (घ)2" },
  emergency_without_basis: { step: "Choosing the method: special circumstances", source: "DoHS handbook 2079 Ch.3 §2, §12; PPA 2063 Sec. 66; stock part (our check) Ch.2 §3" },
  stockout_while_in_stock: { step: "Stock and dispensing", source: "(our check) eLMIS stock levels, DoHS handbook 2079 Ch.2 §3; Bir Hospital report" },
  price_above_mrp: { step: "Contract price and sale", source: "Hospital pharmacy directive 2078 cl. 4; PoAHS tender Price Schedule (declared MRP)" },
  invoice_arithmetic: { step: "Delivery and invoice", source: "Invoice record: net + VAT = total (docs/reference/hospital-records-requirements.md); Accounting Directory 2073" },
  supplier_without_pan: { step: "Delivery and invoice", source: "Tax invoice must show the vendor PAN (docs/reference/hospital-records-requirements.md); Accounting Directory 2073" },
  price_above_peers: { step: "Contract price", source: "(our check) median of other facilities' contract prices for the same HIB item; peer-price comparison is not a stated rule" },
  outside_annual_plan: { step: "Plan and budget", source: "DoHS handbook 2079 Annex 1; MoHP guideline 2081 (ग)1" },
  over_budget: { step: "Plan and budget", source: "MoHP guideline 2081 (ग)3: no procurement without budget; DoHS handbook 2079 Annex 1" },
  payment_overdue: { step: "Payment (supply risk)", source: "PoAHS tender SCC GCC 15.1 (pay within 30 days); Bir Hospital report" },
  tender_stalled: { step: "Bidding and award (supply risk)", source: "Bir Hospital report: stalled tenders behind real shortages" },
};

const MISSING_NE: Record<string, string> = { batch: "ब्याच नम्बर", expiry: "म्याद सकिने मिति" };

export function reason(f: { rule: RuleId; evidence: Record<string, string | number> }, lang: Lang): string {
  const e = f.evidence;
  const n = (k: string) => num(e[k], lang);
  const r = (k: string) => rs(e[k], lang);
  switch (f.rule) {
    case "price_above_reference":
      return lang === "en"
        ? `Paid ${r("perUnit")} per unit, ${n("ratio")} times the HIB rate of ${r("reference")}.`
        : `प्रति एकाइ ${r("perUnit")} तिरिएको, HIB दर ${r("reference")} को ${n("ratio")} गुणा।`;
    case "price_below_estimate": {
      const pct = Math.round((1 - Number(e.ratio)) * 100);
      return lang === "en"
        ? `Paid ${r("perUnit")} per unit, ${num(pct, lang)}% below the HIB rate of ${r("reference")}. Very low prices can mean poor quality.`
        : `प्रति एकाइ ${r("perUnit")} तिरिएको, HIB दर ${r("reference")} भन्दा ${num(pct, lang)}% कम। धेरै कम मूल्यले गुणस्तरमा शंका जनाउन सक्छ।`;
    }
    case "short_shelf_life":
      return lang === "en"
        ? `Only ${n("monthsLeft")} months of shelf life left at purchase (expiry ${e.expiry}); the minimum is ${n("minimum")}.`
        : `खरिद गर्दा म्याद सकिन ${n("monthsLeft")} महिना मात्र बाँकी (म्याद ${e.expiry}); न्यूनतम ${n("minimum")} महिना हुनुपर्छ।`;
    case "missing_batch_or_expiry": {
      const parts = String(e.missing).split(", ");
      return lang === "en"
        ? `The bill shows no ${parts.join(" or ")} for this line.`
        : `यस लाइनमा बिलले ${parts.map((p) => MISSING_NE[p] ?? p).join(" वा ")} देखाउँदैन।`;
    }
    case "split_purchase":
      return lang === "en"
        ? e.buys !== undefined
          ? `${n("buys")} direct purchases from ${e.supplier} in one fiscal year, ${r("together")} together. A firm may be direct-bought from only once a year, up to ${r("limit")}.`
          : `Same item bought in ${n("bills")} bills within ${n("days")} days, ${r("together")} together, above the ${r("limit")} direct-purchase limit, while each bill stays under it.`
        : e.buys !== undefined
          ? `एउटै आर्थिक वर्षमा ${e.supplier} बाट ${n("buys")} पटक सोझै खरिद, जम्मा ${r("together")}। एउटै फर्मबाट वर्षमा एक पटक मात्र, ${r("limit")} सम्म सोझै खरिद गर्न सकिन्छ।`
          : `एउटै औषधि ${n("days")} दिनभित्र ${n("bills")} वटा बिलमा किनिएको, जम्मा ${r("together")}, सोझै खरिद सीमा ${r("limit")} भन्दा बढी, तर हरेक बिल सीमाभन्दा तल।`;
    case "recalled_batch":
      return lang === "en"
        ? `Batch ${e.batch} of ${e.product} was recalled by the Department of Drug Administration: ${e.reason}.`
        : `${e.product} को ब्याच ${e.batch} औषधि व्यवस्था विभागले गुणस्तर मापदण्ड पूरा नगरेकाले फिर्ता गरेको छ।`;
    case "not_registered":
      return lang === "en"
        ? `${e.product} is not on our list of DDA-registered brands. Check it in the DAMS registration search.`
        : `${e.product} दर्ता भएका ब्रान्डको हाम्रो सूचीमा छैन। DAMS दर्ता खोजमा जाँच गर्नुहोस्।`;
    case "paid_without_store_entry":
      return e.entered === "none"
        ? lang === "en"
          ? `Voucher ${e.voucher} paid ${r("amount")} on ${e.paid} for invoice ${e.invoice}, but there is no store entry for these goods.`
          : `बिजक ${e.invoice} बापत ${e.paid} मा भौचर ${e.voucher} बाट ${r("amount")} भुक्तानी भयो, तर यी सामानको स्टोर दाखिला छैन।`
        : lang === "en"
          ? `Voucher ${e.voucher} paid ${r("amount")} on ${e.paid}, ${n("days")} days before the goods were entered in the store (${e.entered}).`
          : `सामान स्टोर दाखिला (${e.entered}) हुनुभन्दा ${n("days")} दिन अघि ${e.paid} मा भौचर ${e.voucher} बाट ${r("amount")} भुक्तानी भयो।`;
    case "store_entry_without_inspection":
      return lang === "en"
        ? `Invoice ${e.invoice} was entered in the store on ${e.entered} with no inspection report before it.`
        : `बिजक ${e.invoice} को सामान ${e.entered} मा निरीक्षण प्रतिवेदन बिना स्टोर दाखिला भयो।`;
    case "qty_beyond_award_band":
      return lang === "en"
        ? `${e.item}: ${n("ordered")} ordered against a contract for ${n("contracted")}; the most allowed with the 15% band is ${n("limit")}.`
        : `${e.item}: सम्झौता ${n("contracted")} को, तर ${n("ordered")} माग गरियो; १५% सहित बढीमा ${n("limit")} हुन्छ।`;
    case "late_delivery":
      return lang === "en"
        ? `Invoice ${e.invoice} was delivered ${n("taken")} days after the order (allowed ${n("allowed")}), and no damages were deducted at payment (about ${r("due")} due).`
        : `बिजक ${e.invoice} को सामान माग गरेको ${n("taken")} दिनपछि आयो (${n("allowed")} दिन दिइएको), भुक्तानीमा हर्जाना (करिब ${r("due")}) कट्टा भएन।`;
    case "short_shelf_life_at_delivery":
      return lang === "en"
        ? `${e.item} arrived with ${n("monthsLeft")} of ${n("life")} months of shelf life left (expiry ${e.expiry}); the contract asks for at least ${n("needed")}.`
        : `${e.item} आउँदा ${n("life")} महिनामध्ये ${n("monthsLeft")} महिना मात्र म्याद बाँकी (म्याद ${e.expiry}); सम्झौताले कम्तीमा ${n("needed")} महिना माग्छ।`;
    case "emergency_without_basis": {
      const why = String(e.why).split(",");
      const en: string[] = [], ne: string[] = [];
      if (why.includes("no_writeup")) en.push("no written circumstance"), ne.push("परिस्थितिको लिखित विवरण छैन");
      if (why.includes("no_approval")) en.push("no decision from one level up"), ne.push("एक तह माथिको निर्णय छैन");
      if (why.includes("notice"))
        en.push(e.noticeDays === "none" ? "no public notice" : `public notice after ${n("noticeDays")} days (due within 3)`),
        ne.push(e.noticeDays === "none" ? "सार्वजनिक सूचना छैन" : `सार्वजनिक सूचना ${n("noticeDays")} दिनपछि (३ दिनभित्र गर्नुपर्ने)`);
      if (why.includes("stock")) en.push(`${n("onHand")} units in stock against an emergency order point of ${n("eop")}`), ne.push(`आकस्मिक माग बिन्दु ${n("eop")} हुँदा ${n("onHand")} एकाइ मौज्दात`);
      return lang === "en" ? `Emergency purchase of ${r("value")}: ${en.join("; ")}.` : `${r("value")} को विशेष परिस्थितिको खरिद: ${ne.join("; ")}।`;
    }
    case "stockout_while_in_stock": {
      const parts = { en: [] as string[], ne: [] as string[] };
      if (Number(e.onHand) > Number(e.eop)) parts.en.push(`stock records showed ${n("onHand")} units on ${e.asOf}, above the emergency order point of ${n("eop")}`), parts.ne.push(`${e.asOf} मा ${n("onHand")} एकाइ मौज्दात देखिन्थ्यो, आकस्मिक माग बिन्दु ${n("eop")} भन्दा माथि`);
      if (e.entered !== "none") parts.en.push(`it was entered in the store on ${e.entered}`), parts.ne.push(`${e.entered} मा स्टोर दाखिला भएको थियो`);
      const after = Number(e.boughtAfter) > 0;
      return lang === "en"
        ? `${e.item} was reported out of stock, but ${parts.en.join(" and ")}.${after ? ` ${r("boughtAfter")} of it was then bought directly.` : ""}`
        : `${e.item} "स्टक छैन" भनियो, तर ${parts.ne.join(" र ")}।${after ? ` त्यसपछि ${r("boughtAfter")} बराबर सोझै किनियो।` : ""}`;
    }
    case "price_above_mrp":
      return lang === "en"
        ? `${e.item} is priced at ${r("price")} a unit, above the MRP of ${r("mrp")} declared for it.`
        : `${e.item} को मूल्य प्रति एकाइ ${r("price")}, घोषित अधिकतम खुद्रा मूल्य ${r("mrp")} भन्दा बढी।`;
    case "invoice_arithmetic":
      return lang === "en"
        ? `Invoice ${e.invoice}: the lines add up to ${r("lines")}, the invoice states net ${r("net")} and VAT ${r("vat")}, but a total of ${r("total")}.`
        : `बिजक ${e.invoice}: लाइनको जोड ${r("lines")}, बिजकमा खुद ${r("net")} र VAT ${r("vat")} लेखिएको तर जम्मा ${r("total")}।`;
    case "supplier_without_pan":
      return lang === "en"
        ? `${e.supplier} has no PAN on record, and invoice ${e.invoice} was accepted from it.`
        : `${e.supplier} को PAN अभिलेखमा छैन, तर बिजक ${e.invoice} स्वीकार गरिएको छ।`;
    case "price_above_peers":
      return lang === "en"
        ? `${e.item} is priced at ${r("price")} a unit; ${n("peers")} other facilities pay a median of ${r("median")} for the same item.`
        : `${e.item} को मूल्य प्रति एकाइ ${r("price")}; उही औषधिको लागि अन्य ${n("peers")} संस्थाले औसत (मध्यमान) ${r("median")} तिर्छन्।`;
    case "outside_annual_plan":
      return lang === "en"
        ? `${e.item} is not in this office's approved annual procurement plan.`
        : `${e.item} यस कार्यालयको स्वीकृत वार्षिक खरिद योजनामा छैन।`;
    case "over_budget":
      return lang === "en"
        ? `Order ${e.order} takes this year's spending on ${e.head} to ${r("spent")}, past the budget of ${r("budget")} by ${r("over")}.`
        : `आदेश ${e.order} ले ${e.head} मा यस वर्षको खर्च ${r("spent")} पुर्‍यायो, बजेट ${r("budget")} भन्दा ${r("over")} बढी।`;
    case "payment_overdue":
      return lang === "en"
        ? `Invoice ${e.invoice} has waited ${n("waiting")} days for payment since store entry (allowed ${n("allowed")}). Unpaid suppliers stop delivering, which causes real shortages.`
        : `बिजक ${e.invoice} स्टोर दाखिलापछि ${n("waiting")} दिनदेखि भुक्तानी पर्खिरहेको (${n("allowed")} दिन दिइएको)। भुक्तानी नपाउँदा आपूर्तिकर्ताले आपूर्ति रोक्छन्, र साँच्चै अभाव हुन्छ।`;
    case "tender_stalled":
      return lang === "en"
        ? `The tender for ${e.items} is waiting to be re-run. A shortage of these items is a supply problem to fix, not a sign of misconduct.`
        : `${e.items} को बोलपत्र फेरि गर्न बाँकी। यी औषधिको अभाव आपूर्तिको समस्या हो, अनियमितताको संकेत होइन।`;
  }
}

/** Words a flag, reason or drafted letter must never use: a flag is a reason to check, not an accusation (rule 2). */
export const ACCUSING = /fraud|corrupt|cheat|steal|theft|guilty|ठगी|भ्रष्टाचार|चोरी|दोषी|जालसाजी/i;
