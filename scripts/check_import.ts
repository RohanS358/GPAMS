// Run: npx tsx scripts/check_import.ts. One check for the import's parsing, merging and validation.
import assert from "node:assert";
import { checkRow, fromCsv, merge, orphans, parseCsv } from "../lib/import-spec";

assert.deepEqual(parseCsv('a,b\n"x,1","he said ""hi"""\r\n'), [["a", "b"], ["x,1", 'he said "hi"']]);
const f = fromCsv("stock", "facilityId,item,onHand,min,max,eop,asOf\nH1,Para 500mg,10,5,50,3,2026-12-01\n");
assert.equal(f.table, "stock"); assert.equal(f.rows[0].onHand, 10); assert.equal(checkRow("stock", f.rows[0]), null);
const g = fromCsv("contract_items", "id,facilityId,supplierId,method,signed,item,quantity,unitPrice\nC1,H1,S1,direct,2026-07-20,A,10,5\nC1,H1,S1,direct,2026-07-20,B,2,9\n");
assert.equal(g.rows.length, 1); assert.equal((g.rows[0].items as unknown[]).length, 2); assert.equal(checkRow("contracts", g.rows[0]), null);
assert.throws(() => fromCsv("stock", "facilityId,item\nH1,x"), /Missing columns/);
assert.match(checkRow("stock", { ...f.rows[0], asOf: "12/01/2026" })!, /asOf must be a date/);
const m = merge("stock", f.rows, [{ ...f.rows[0], onHand: 1 }, { ...f.rows[0], item: "B" }], "merge");
assert.equal(m.rows.length, 2); assert.equal(m.updated, 1); assert.equal(m.added, 1);
assert.equal(merge("stock", f.rows, [], "replace").rows.length, 0);
assert.equal(orphans({ facilities: [{ id: "H1" }], stock: [{ facilityId: "H9" }] }).length, 1);
console.log("import ok");
