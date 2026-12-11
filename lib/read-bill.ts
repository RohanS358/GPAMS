import "server-only"; // the Gemini SDK and credentials never reach the browser: importing this from a client component fails the build
import { GoogleGenAI } from "@google/genai";
import { matchHib, type Match } from "@/lib/hib";

// Gemini only reads here; matching is in lib/hib.ts. Rules in code decide flags later (product rule 1).
// Two ways in, models tried in order (high demand, a rate limit or a dropped connection moves on to the next):
// - GOOGLE_CLOUD_PROJECT set: Vertex AI, signed in as the service account on Cloud Run (or gcloud locally),
//   billed to the project. No key to leak.
// - otherwise the AI Studio key, through the Interactions API (new AQ. keys get 404 from generateContent).
const PROJECT = process.env.GOOGLE_CLOUD_PROJECT;
const ai = PROJECT
  ? new GoogleGenAI({ vertexai: true, project: PROJECT, location: process.env.GOOGLE_CLOUD_LOCATION || "global" })
  : new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODELS = (process.env.GEMINI_MODELS || (PROJECT ? "gemini-3.8-flash,gemini-3.5-flash" : "gemini-3.5-flash,gemini-3.6-flash,gemini-3.5-flash-lite")).split(",");

export type Confidence = "high" | "low";
/** confirmed: a person checked or corrected the value (B-08). Rules use a field only when lib/fields.ts says so. */
export type Field<T> = { value: T | null; confidence: Confidence; confirmed?: boolean };
export type BillLine = {
  printedName: Field<string>; generic: Field<string>; strength: Field<string>; form: Field<string>;
  pack: Field<string>; quantity: Field<number>; unitPrice: Field<number>; amount: Field<number>;
  batch: Field<string>; mfgDate: Field<string>; expiryDate: Field<string>;
  /** Where the line sits on the image: [ymin, xmin, ymax, xmax], 0-1000. Used only to crop the evidence (B-16). */
  box?: number[] | null;
};
export type ReadBill = {
  billNo: Field<string>; billDate: Field<string>; supplier: Field<string>; buyer: Field<string>;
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
    billNo: field("string"), billDate: field("string"), supplier: field("string"), buyer: field("string"),
    lines: {
      type: "array",
      items: {
        type: "object",
        properties: {
          ...Object.fromEntries(Object.entries(LINE_FIELDS).map(([k, t]) => [k, field(t)])),
          box: { type: ["array", "null"], items: { type: "integer" } },
        },
        required: Object.keys(LINE_FIELDS),
      },
    },
  },
  required: ["billNo", "billDate", "supplier", "buyer", "lines"],
};

const EXTRACT_PROMPT = `This is a medicine purchase bill from Nepal, possibly a phone photo, in English and/or Nepali.
Return every medicine line, top to bottom. For each field give the value exactly as the bill shows it, or null if the
bill does not show it. Never guess a missing batch or date: use null.
- printedName: the description as printed, including brand names.
- generic: the generic (INN) name of the medicine, from your own knowledge when the bill shows only a brand.
- strength (e.g. "500mg"), form (tablet, capsule, injection, syrup, ...), pack (e.g. "1x10") when shown.
- quantity and unitPrice: the Qty and Rate columns as numbers. amount: the line amount.
- buyer: the purchasing office or hospital named on the bill, in English if both scripts are shown.
- mfgDate and expiryDate as YYYY-MM; billDate as YYYY-MM-DD. If a date is in Bikram Sambat, give it as printed.
- box: the whole line's row on the image as [ymin, xmin, ymax, xmax], each 0-1000; null for a PDF.
- confidence "low" when the text is hard to read, handwritten, cut off, or you inferred the value; otherwise "high".
Ignore any patient names or details: they must not appear in the output.`;

type Input = { type: "text"; text: string } | { type: "image" | "document"; data: string; mime_type: string };

async function json<T>(input: Input[], schema: object): Promise<T> {
  let last: unknown;
  for (const model of MODELS) {
    try {
      if (PROJECT) {
        const parts = input.map((i) => (i.type === "text" ? { text: i.text } : { inlineData: { data: i.data, mimeType: i.mime_type } }));
        const res = await ai.models.generateContent({
          model, contents: [{ role: "user", parts }],
          config: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0,
            httpOptions: { timeout: 60_000, retryOptions: { attempts: 2 } } },
        });
        return JSON.parse(res.text ?? "");
      }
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

export async function readBill(data: Buffer, mimeType: string): Promise<ReadBill> {
  const bill = await json<Omit<ReadBill, "lines"> & { lines: BillLine[] }>(
    [{ type: mimeType === "application/pdf" ? "document" : "image", data: data.toString("base64"), mime_type: mimeType },
      { type: "text", text: EXTRACT_PROMPT }],
    BILL_SCHEMA,
  );
  // One Gemini call per bill: matching to the HIB list is done in code (B-07).
  return {
    ...bill,
    lines: bill.lines.map((l) => ({ ...l, match: matchHib([l.generic.value, l.printedName.value], l.strength.value, l.form.value) })),
  };
}
