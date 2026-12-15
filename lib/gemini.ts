import "server-only"; // the Gemini SDK and credentials never reach the browser
import { GoogleGenAI } from "@google/genai";

// One JSON call to Gemini, shared by the bill reader (B-07) and the case agent (B-43).
// Keys live only in env (Vercel project settings): GEMINI_API_KEYS="key1,key2" (or GEMINI_API_KEY). To replace a key,
// edit the variable and redeploy. Keys and models are tried in order; a busy model, a rate limit or a dead key moves on.
const keys = () => (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || "").split(",").map((k) => k.trim()).filter(Boolean);
const MODELS = (process.env.GEMINI_MODELS || "gemini-3.5-flash,gemini-3.6-flash,gemini-3.5-flash-lite").split(",");

export type Input = { type: "text"; text: string } | { type: "image" | "document"; data: string; mime_type: string };

export async function json<T>(input: Input[], schema: object): Promise<T> {
  if (!keys().length) throw new Error("GEMINI_API_KEYS is not set");
  let last: unknown;
  for (const apiKey of keys()) {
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
