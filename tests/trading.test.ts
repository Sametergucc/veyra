import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkFresh,
  checkFunds,
  checkNetwork,
  genesis,
  protectedMinimum,
} from "../lib/trading.ts";

test("execution requires devnet and an unexpired preview", () => {
  checkNetwork(genesis);
  assert.throws(() => checkNetwork("mainnet-beta"));
  checkFresh(15, 14);
  assert.throws(() => checkFresh(15, 15));
});
test("the entire input must be covered and positive", () => {
  checkFunds(1n, 1n);
  for (const value of [-1n, 0n, 2n]) assert.throws(() => checkFunds(value, 1n));
});
test("minimum output is positive, precise and protected at 100 bps", () => {
  protectedMinimum(1234, 1221);
  for (const minimum of [0, 1200, 1234])
    assert.throws(() => protectedMinimum(1234, minimum));
  assert.throws(() => protectedMinimum(Number.MAX_SAFE_INTEGER, 1));
});
import {
  pendingReceipt,
  received,
  receiptState,
  walletRejected,
  type TransactionReceipt,
} from "../lib/trading.ts";
test("pending signatures prevent a second submission until reconciliation", () => {
  for (const state of ["submitted", "confirming", "unknown"] as const)
    assert.ok(pendingReceipt([{ state } as TransactionReceipt]));
  for (const state of ["confirmed", "failed"] as const)
    assert.equal(pendingReceipt([{ state } as TransactionReceipt]), false);
});
test("confirmed errors fail and incomplete confirmation remains unknown", () => {
  assert.equal(
    receiptState({
      err: { InstructionError: [1, "Custom"] },
      confirmationStatus: "confirmed",
    }),
    "failed",
  );
  assert.equal(
    receiptState({ err: null, confirmationStatus: "confirmed" }),
    "confirmed",
  );
  assert.equal(
    receiptState({ err: null, confirmationStatus: "processed" }),
    "unknown",
  );
  assert.equal(receiptState(null), "unknown");
});
test("rejection is distinguished from a transport failure", () => {
  assert.ok(walletRejected({ code: 4001 }));
  assert.ok(walletRejected(new Error("User rejected signature")));
  assert.equal(walletRejected(new Error("timeout")), false);
});
test("reconcile only the signing wallet and expected mint", () => {
  const b = (owner: string, mint: string, amount: string) => ({
    owner,
    mint,
    uiTokenAmount: { amount },
  });
  assert.equal(
    received(
      [b("w", "yes", "100")],
      [b("w", "yes", "123"), b("w", "no", "120"), b("vault", "yes", "500")],
      "w",
      "yes",
    ),
    "23",
  );
});
