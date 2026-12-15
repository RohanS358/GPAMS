// "Is this price fair?" in plain words, against the HIB 2081 rate. Rates are what the government pays; a pharmacy may
// add a margin, so a small gap is normal. The cut-offs are ours (inferred), not a legal limit.
export type Level = "low" | "fair" | "above" | "high";
export function verdict(paid: number, rate: number): { level: Level; pct: number; en: string; ne: string } {
  const pct = Math.round((100 * (paid - rate)) / rate);
  if (paid < rate * 0.7) return { level: "low", pct, en: "Much lower than the HIB rate. Check the expiry date and the batch.", ne: "एचआईबी दरभन्दा धेरै कम छ। म्याद र ब्याच जाँच गर्नुहोस्।" };
  if (paid <= rate * 1.1) return { level: "fair", pct, en: "In line with the HIB rate.", ne: "एचआईबी दरसँग मिल्छ।" };
  if (paid <= rate * 1.3) return { level: "above", pct, en: "A little above the HIB rate. A small margin can be normal.", ne: "एचआईबी दरभन्दा अलि बढी छ। सानो नाफा सामान्य हुन सक्छ।" };
  return { level: "high", pct, en: "Well above the HIB rate. Worth asking the seller why.", ne: "एचआईबी दरभन्दा निकै बढी छ। विक्रेतालाई कारण सोध्न लायक छ।" };
}
