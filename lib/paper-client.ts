"use client";
import { useSyncExternalStore } from "react";
import {
  executePaper,
  initialPaper,
  type PaperAccount,
  type PaperTradeQuote,
} from "./paper";
import type { Market } from "./domain";
import { currentLimits, currentMode } from "./preferences";
export const paperKey = "veyra:paper:v1";
const event = "veyra:paper";
function read() {
  return localStorage.getItem(paperKey) || "";
}
function subscribe(fn: () => void) {
  function storage(e: StorageEvent) {
    if (e.key === paperKey || e.key === null) fn();
  }
  window.addEventListener("storage", storage);
  window.addEventListener(event, fn);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(event, fn);
  };
}
function decode(raw: string): PaperAccount {
  if (!raw) return initialPaper(0, "initial");
  const a = JSON.parse(raw) as PaperAccount;
  if (
    a.version !== 1 ||
    !Array.isArray(a.ledger) ||
    !Array.isArray(a.positions) ||
    !Array.isArray(a.history) ||
    !Array.isArray(a.snapshots)
  )
    throw Error("Paper data unavailable. Reset to start again.");
  return a;
}
export function usePaper() {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  try {
    return { account: decode(raw), error: "" };
  } catch {
    return {
      account: null,
      error: "Paper data unavailable. Reset to start again.",
    };
  }
}
async function update(change: (raw: string) => PaperAccount) {
  return navigator.locks.request(paperKey, () => {
    const account = change(read());
    localStorage.setItem(paperKey, JSON.stringify(account));
    window.dispatchEvent(new Event(event));
    return account;
  });
}
export function confirmPaper(
  q: PaperTradeQuote,
  generation: string,
  markets: Market[],
) {
  return update((raw) => {
    const account = raw ? decode(raw) : initialPaper(Date.now(), "initial");
    if (account.generation !== generation)
      throw Error("Paper account was reset. Request a new preview.");
    if (currentMode() === "mainnet-read-only")
      throw Error("Paper execution is unavailable in mainnet read-only mode.");
    return executePaper(account, q, currentLimits(), Date.now(), markets)
      .account;
  });
}
export function resetPaper() {
  return update(() => initialPaper(Date.now(), crypto.randomUUID()));
}
