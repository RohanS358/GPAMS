import "server-only"; // the Gemini SDK and credentials never reach the browser
import { GoogleGenAI } from "@google/genai";
import { geminiKeys } from "@/lib/keys";

// One JSON call to Gemini, shared by the bill reader (B-07) and the case agent (B-43).
// Keys come from the dashboard (Settings, lib/keys.ts) with env GEMINI_API_KEYS as the fallback, so a key is replaced
// with no redeploy. Keys and models are tried in order; a busy model, a rate limit or a dead key moves on.
const MODELS = (process.env.GEMINI_MODELS || "gemini-3.5-flash,gemini-3.6-flash,gemini-3.5-flash-lite").split(",");

export type Input = { type: "text"; text: string } | { type: "image" | "document"; data: string; mime_type: string };

export async function json<T>(input: Input[], schema: object): Promise<T> {
  const keys = await geminiKeys();
  if (!keys.length) throw new Error("No Gemini key: add one in Dashboard → Admin → AI keys");
  let last: unknown;
  for (const apiKey of keys) {
    const ai = new GoogleGenAI({ apiKey });
    for (const model of MODELS) {
      try {
        const res = await ai.interactions.create({
          model, input, store: false, // bills are not kept by Google
          response_format: { type: "text", mime_type: "application/json", schema },
          generation_config: { temperature: 0, thinking_level: "low" }, // reading needs little reasoning; keeps it fast
        }, { maxRetries: 1, timeout: 60_000 });
        return JSON.parse(res.output_text ?? "");
      } catch (e) {
        last = e;
        if (!/high demand|503|unavailable|429|rate limit|quota|API key|permission|401|403|fetch failed|connection/i.test(String(e))) throw e;
      }
    }
  }
  throw last;
}

/** One tiny call to check a key works. Resolves with an error text, or null when the key is fine. */
export async function ping(apiKey: string): Promise<string | null> {
  try {
    await new GoogleGenAI({ apiKey }).interactions.create({ model: MODELS[0], input: "Reply with OK", store: false }, { maxRetries: 0, timeout: 20_000 });
    return null;
  } catch (e) {
    return /429|quota|rate limit|high demand|503/i.test(String(e)) ? null : String(e).slice(0, 160); // busy is not broken
  }
}
