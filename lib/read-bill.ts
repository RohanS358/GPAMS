import { GoogleGenAI } from "@google/genai";
import { HIB_BY_CODE, shortlist, type HibMedicine } from "@/lib/hib";

// Gemini only reads and matches here. Rules in code decide flags later (product rule 1).
// Interactions API: new keys (AQ.…) get 404 from the older generateContent endpoint.
// Models are tried in order; high demand, a rate limit or a dropped connection moves on to the next.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODELS = (process.env.GEMINI_MODELS || "gemini-3.5-flash,gemini-3.6-flash,gemini-3.5-flash-lite").split(",");

export type Confidence = "high" | "low";
export type Field<T> = { value: T | null; confidence: Confidence };
export type BillLine = {
  printedName: Field<string>; generic: Field<string>; strength: Field<string>; form: Field<string>;
  pack: Field<string>; quantity: Field<number>; unitPrice: Field<number>; amount: Field<number>;
  batch: Field<string>; mfgDate: Field<string>; expiryDate: Field<string>;
};
export type Match = { code: string; name: string; rate: number; confidence: Confidence } | null;
export type ReadBill = {
  billNo: Field<string>; billDate: Field<string>; supplier: Field<string>;
  lines: (BillLine & { match: Match })[];
};

const field = (type: "string" | "number") => ({
  type: "object",
  properties: { value: { type: [type, "null"] }, confidence: { type: "string", enum: ["high", "low"] } },
  required: ["value", "confidence"],
});
const LINE_FIELDS = {
  printedName: "string", generic: "string", strength: "string", form: "string", pack: "string", quantity: "number",
  unitPrice: "number", amount: "number", batch: "string", mfgDate: "string", expiryDate: "string",
} as const;
const BILL_SCHEMA = {
  type: "object",
  properties: {
    billNo: field("string"), billDate: field("string"), supplier: field("string"),
    lines: {
      type: "array",
      items: {
        type: "object",
        properties: Object.fromEntries(Object.entries(LINE_FIELDS).map(([k, t]) => [k, field(t)])),
        required: Object.keys(LINE_FIELDS),
      },
    },
  },
  required: ["billNo", "billDate", "supplier", "lines"],
};

const EXTRACT_PROMPT = `This is a medicine purchase bill from Nepal, possibly a phone photo, in English and/or Nepali.
Return every medicine line, top to bottom. For each field give the value exactly as the bill shows it, or null if the
bill does not show it. Never guess a missing batch or date: use null.
- printedName: the description as printed, including brand names.
- generic: the generic (INN) name of the medicine, from your own knowledge when the bill shows only a brand.
- strength (e.g. "500mg"), form (tablet, capsule, injection, syrup, ...), pack (e.g. "1x10") when shown.
- quantity and unitPrice: the Qty and Rate columns as numbers. amount: the line amount.
- mfgDate and expiryDate as YYYY-MM; billDate as YYYY-MM-DD. If a date is in Bikram Sambat, give it as printed.
- confidence "low" when the text is hard to read, handwritten, cut off, or you inferred the value; otherwise "high".
Ignore any patient names or details: they must not appear in the output.`;

type Input = { type: "text"; text: string } | { type: "image" | "document"; data: string; mime_type: string };

async function json<T>(input: Input[], schema: object): Promise<T> {
  let last: unknown;
  for (const model of MODELS) {
    try {
      const res = await ai.interactions.create({
        model, input, store: false, // bills are not kept by Google
        response_format: { type: "text", mime_type: "application/json", schema },
        generation_config: { temperature: 0, thinking_level: "low" }, // reading needs little reasoning; keeps it fast
      }, { maxRetries: 1, timeout: 60_000 }); // a busy model hands over to the next one quickly
      return JSON.parse(res.output_text ?? "");
    } catch (e) {
      last = e;
      if (!/high demand|503|unavailable|429|rate limit|fetch failed|connection/i.test(String(e))) throw e;
    }
  }
  throw last;
}

/** B-07: Gemini picks each line's HIB entry from a shortlist built in code; anything off the list counts as no match. */
async function matchLines(lines: BillLine[]): Promise<Match[]> {
  const lists = lines.map((l) =>
    shortlist([l.generic.value, l.strength.value, l.form.value].filter(Boolean).join(" ") || l.printedName.value || ""),
  );
  const prompt = `For each bill line, pick the HIB code of the same medicine, strength and form from that line's
candidates, or null if none is the same product. Spelling differs (AMOXYCILLIN = amoxicillin). confidence "low" if
unsure or if the strength or form differ.
${JSON.stringify(lines.map((l, i) => ({
    line: i, printed: l.printedName.value, generic: l.generic.value, strength: l.strength.value, form: l.form.value,
    candidates: lists[i].map((m: HibMedicine) => ({ code: m.code, name: m.name })),
  })))}`;
  const schema = {
    type: "array",
    items: {
      type: "object",
      properties: {
        line: { type: "integer" }, code: { type: ["string", "null"] },
        confidence: { type: "string", enum: ["high", "low"] },
      },
      required: ["line", "code", "confidence"],
    },
  };
  const picks = await json<{ line: number; code: string | null; confidence: Confidence }[]>([{ type: "text", text: prompt }], schema);
  return lines.map((_, i) => {
    const p = picks.find((x) => x.line === i);
    const m = p?.code && lists[i].some((c) => c.code === p.code) ? HIB_BY_CODE.get(p.code) : undefined;
    return m ? { ...m, confidence: p!.confidence } : null;
  });
}

export async function readBill(data: Buffer, mimeType: string): Promise<ReadBill> {
  const bill = await json<Omit<ReadBill, "lines"> & { lines: BillLine[] }>(
    [{ type: mimeType === "application/pdf" ? "document" : "image", data: data.toString("base64"), mime_type: mimeType },
      { type: "text", text: EXTRACT_PROMPT }],
    BILL_SCHEMA,
  );
  const matches = bill.lines.length ? await matchLines(bill.lines) : [];
  return { ...bill, lines: bill.lines.map((l, i) => ({ ...l, match: matches[i] })) };
}
