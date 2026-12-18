import { test } from "node:test";
import assert from "node:assert/strict";
import { tsImport } from "tsx/esm/api";
const { formatNumber, sar, weight } = await tsImport(
  "../../../packages/ui/format.ts",
  import.meta.url,
);
test("mobile catalog prices use Latin digits and exactly two decimals", () => {
  assert.equal(sar(125000, "ar"), "1,250.00 ر.س");
  assert.equal(sar(12345, "ar"), "123.45 ر.س");
  assert.equal(sar(5, "ar"), "0.05 ر.س");
  assert.equal(sar(0, "en"), "SAR 0.00");
  assert.equal(sar(-120010, "en"), "SAR -1,200.10");
  assert.throws(() => sar(1.1, "ar"), RangeError);
});
test("native quantities and metric weights use Latin digits", () => {
  assert.equal(formatNumber(2), "2");
  assert.equal(formatNumber(1000), "1000");
  const units = { kg: "كجم", g: "جم" };
  assert.equal(weight(999, units), "999 جم");
  assert.equal(weight(1000, units), "1 كجم");
  assert.equal(weight(12505, units), "12.505 كجم");
});
