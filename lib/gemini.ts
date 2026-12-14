import "server-only"; // the Gemini SDK and credentials never reach the browser
import { FunctionCallingConfigMode, GoogleGenAI, type Content, type Part } from "@google/genai";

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

const busy = (e: unknown) => /high demand|503|unavailable|429|rate limit|fetch failed|connection/i.test(String(e));

export type Tool = { name: string; description: string; parameters: object; run?: (args: Record<string, unknown>) => unknown };
export type Step = { tool: string; args: Record<string, unknown> };

/** B-79: a Gemini agent. It must call a tool every turn (function calling, mode ANY) and stops when it calls `finish`,
 * whose arguments are the result. Code runs each tool, so the agent sees only what the tools return. Vertex AI only. */
export async function agent<T>(prompt: string, tools: Tool[], finish: Tool, maxTurns = 10): Promise<{ result: T; steps: Step[] }> {
  if (!PROJECT) throw new Error("the agent runs on Vertex AI only");
  const functionDeclarations = [...tools, finish].map((t) => ({ name: t.name, description: t.description, parametersJsonSchema: t.parameters }));
  let last: unknown;
  for (const model of MODELS) {
    try {
      const contents: Content[] = [{ role: "user", parts: [{ text: prompt }] }];
      const steps: Step[] = [];
      for (let turn = 0; turn < maxTurns; turn++) {
        const res = await ai.models.generateContent({
          model, contents,
          config: { temperature: 0, tools: [{ functionDeclarations }], toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.ANY } },
            httpOptions: { timeout: 60_000, retryOptions: { attempts: 2 } } },
        });
        const calls = res.functionCalls ?? [];
        const said = res.candidates?.[0]?.content;
        if (!calls.length || !said) throw new Error("the agent called no tool");
        contents.push(said); // kept whole, with its thought signatures
        const parts: Part[] = [];
        for (const c of calls) {
          const args = (c.args ?? {}) as Record<string, unknown>;
          steps.push({ tool: c.name ?? "", args });
          if (c.name === finish.name) return { result: args as T, steps };
          const tool = tools.find((t) => t.name === c.name);
          let response: Record<string, unknown>;
          try {
            response = tool?.run ? { output: await tool.run(args) } : { error: `No tool called ${c.name}.` };
          } catch (e) {
            response = { error: String(e instanceof Error ? e.message : e).slice(0, 200) };
          }
          parts.push({ functionResponse: { id: c.id, name: c.name, response } });
        }
        contents.push({ role: "user", parts });
      }
      throw new Error("the agent ran out of turns");
    } catch (e) {
      last = e;
      if (!busy(e)) throw e;
    }
  }
  throw last;
}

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
      if (!busy(e)) throw e;
    }
  }
  throw last;
}

