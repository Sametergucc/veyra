import assert from "node:assert/strict";
import { test } from "node:test";
import { formatRaw, parseAmount } from "../lib/amount.ts";

test("six-decimal values round trip as raw units", () => {
  for (const [human, raw] of [["5", 5000000], ["0.000001", 1], ["9999999.999999", 9999999999999]] as const) {
    assert.equal(parseAmount(human), raw);
    assert.equal(formatRaw(String(raw)), human);
  }
});

test("rejects zero, signs, precision loss, exponents and oversized input", () => {
  for (const amount of ["0", "-1", "+1", "0.0000001", "1e2", "10000000", "1 "]) {
    assert.throws(() => parseAmount(amount), RangeError);
  }
});
