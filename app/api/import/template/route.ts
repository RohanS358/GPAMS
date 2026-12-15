import { guard, fail } from "@/lib/guard";
import { GROUPED, FLAT, templateHeader } from "@/lib/import-spec";
import { RECORDS } from "@/lib/records";

const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

/** A header and one example row, taken from the bundled sample data. ?kind=stock|contract_items|… or json. */
export async function GET(req: Request) {
  const blocked = guard(req, "template", { count: 60, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const kind = new URL(req.url).searchParams.get("kind") ?? "";
  if (kind === "json") {
    const one = Object.fromEntries(Object.entries(RECORDS).map(([k, v]) => [k, Array.isArray(v) && k !== "planted" ? v.slice(0, 1) : v]).filter(([k]) => k !== "planted" && k !== "about"));
    return new Response(JSON.stringify(one, null, 2), { headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="records-template.json"' } });
  }
  const head = templateHeader(kind);
  if (!head) return fail(404, "Unknown kind.");
  let example: Record<string, unknown> = {};
  if (FLAT[kind]) example = (RECORDS[FLAT[kind].table] as unknown as Record<string, unknown>[])[0] ?? {};
  else {
    const g = GROUPED[kind], row = (RECORDS[g.table] as unknown as Record<string, unknown>[])[0] ?? {};
    example = { ...row, ...((row[g.arr] as Record<string, unknown>[])?.[0] ?? {}) };
  }
  return new Response([head.join(","), head.map((h) => cell(example[h])).join(",")].join("\n") + "\n", {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${kind}.csv"` },
  });
}
