// B-17: the one-line reason for a flag, in English and Nepali, built only from the rule's own output (flag.evidence).
// No model writes these, so a reason can never say more than the rule found. Wording is "worth checking", never an
// accusation (product rule 2).
import type { Flag, RuleId } from "@/lib/rules";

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
};

const MISSING_NE: Record<string, string> = { batch: "ब्याच नम्बर", expiry: "म्याद सकिने मिति" };

export function reason(f: Pick<Flag, "rule" | "evidence">, lang: Lang): string {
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
        ? `Same item bought in ${n("bills")} bills within ${n("days")} days, ${r("together")} together, above the ${r("limit")} quotation limit, while each bill stays under it.`
        : `एउटै औषधि ${n("days")} दिनभित्र ${n("bills")} वटा बिलमा किनिएको, जम्मा ${r("together")}, कोटेशन सीमा ${r("limit")} भन्दा बढी, तर हरेक बिल सीमाभन्दा तल।`;
    case "recalled_batch":
      return lang === "en"
        ? `Batch ${e.batch} of ${e.product} was recalled by the Department of Drug Administration: ${e.reason}.`
        : `${e.product} को ब्याच ${e.batch} औषधि व्यवस्था विभागले गुणस्तर मापदण्ड पूरा नगरेकाले फिर्ता गरेको छ।`;
    case "not_registered":
      return lang === "en"
        ? `${e.product} is not on our list of DDA-registered brands. Check it in the DAMS registration search.`
        : `${e.product} दर्ता भएका ब्रान्डको हाम्रो सूचीमा छैन। DAMS दर्ता खोजमा जाँच गर्नुहोस्।`;
  }
}
