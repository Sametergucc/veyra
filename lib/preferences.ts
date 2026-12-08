"use client";

import { useSyncExternalStore } from "react";
import { limits, defaults, type Limits } from "./risk-settings";
import { modes, type Mode } from "./domain";

const KEY = "veyra:preferences:v1";
const EVENT = "veyra:preferences";
const EMPTY = '{"mode":"devnet","watchlist":[]}';

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(EVENT, listener);
  };
}

function snapshot() {
  try {
    return localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function stringList(v: unknown): string[] {
  return Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string")
    : [];
}
function parse(value: string): {
  risk: Limits;
  mode: Mode;
  watchlist: string[];
  following: string[];
  savedTrades: string[];
} {
  try {
    const data = JSON.parse(value);
    return {
      risk: limits(data.risk),
      following: stringList(data.following).slice(0, 6),
      savedTrades: stringList(data.savedTrades),
      mode: modes.includes(data.mode) ? data.mode : "devnet",
      watchlist: Array.isArray(data.watchlist)
        ? data.watchlist.filter((id: unknown) => typeof id === "string")
        : [],
    };
  } catch {
    return {
      risk: defaults,
      mode: "devnet",
      watchlist: [],
      following: [],
      savedTrades: [],
    };
  }
}

export function currentMode() {
  return parse(snapshot()).mode;
}
export function currentLimits() {
  return parse(snapshot()).risk;
}
export function usePreferences() {
  const preferences = parse(
    useSyncExternalStore(subscribe, snapshot, () => EMPTY),
  );
  function update(change: Partial<typeof preferences>) {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...parse(snapshot()), ...change }),
    );
    window.dispatchEvent(new Event(EVENT));
  }
  return { ...preferences, update };
}
