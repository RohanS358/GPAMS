import "server-only"; // the Gemini SDK and credentials never reach the browser
import { GoogleGenAI } from "@google/genai";

// One JSON call to Gemini, shared by the bill reader (B-07) and the case agent (B-43).
// Two ways in, models tried in order (high demand, a rate limit or a dropped connection moves on to the next):
// - GOOGLE_CLOUD_PROJECT set: Vertex AI, signed in as the service account on Cloud Run (or gcloud locally),
//   billed to the project. No key to leak.
// - otherwise the AI Studio key, through the Interactions API (new AQ. keys get 404 from generateContent).
const PROJECT = process.env.GOOGLE_CLOUD_PROJECT;
const ai = PROJECT
  ? new GoogleGenAI({ vertexai: true, project: PROJECT, location: process.env.GOOGLE_CLOUD_LOCATION || "global" })
  : new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODELS = (process.env.GEMINI_MODELS || (PROJECT ? "gemini-3.8-flash,gemini-3.5-flash" : "gemini-3.5-flash,gemini-3.6-flash,gemini-3.5-flash-lite")).split(",");

export type Input = { type: "text"; text: string } | { type: "image" | "document"; data: string; mime_type: string };

export async function json<T>(input: Input[], schema: object): Promise<T> {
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

