import assert from "node:assert";
import { verdict } from "../lib/price-verdict";
assert.equal(verdict(10, 10).level, "fair"); assert.equal(verdict(12, 10).level, "above");
assert.equal(verdict(20, 10).level, "high"); assert.equal(verdict(5, 10).level, "low"); assert.equal(verdict(20, 10).pct, 100);
console.log("verdict ok");
