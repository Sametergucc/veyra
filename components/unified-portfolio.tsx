"use client";
import { usePreferences } from "@/lib/preferences";
import { PaperPortfolio } from "./paper";
import { usePaper } from "@/lib/paper-client";
import { formatRaw } from "@/lib/amount";
import { Portfolio, useAddress } from "./trading";
export function UnifiedPortfolio() {
  const { mode, update } = usePreferences();
  const { account } = usePaper();
  const { address } = useAddress();
  return (
    <>
      <header className="portfolio-cover"><div><small>{mode === "paper" ? "VIRTUAL CASH" : "ACCOUNT"}</small><h2>{mode === "paper" ? (account ? formatRaw(String(account.balance.cash)) + " USDC" : "Balance unavailable") : mode === "devnet" ? (address ? address.slice(0, 5) + "…" + address.slice(-5) : "No wallet selected") : "Read-only"}</h2></div><label>
        Portfolio mode
        <select
          value={mode}
          onChange={(e) => update({ mode: e.target.value as typeof mode })}
        >
          <option value="paper">Paper</option>
          <option value="devnet">Solana devnet</option>
          <option value="mainnet-read-only">Mainnet read-only</option>
        </select>
      </label></header>
      {mode === "paper" ? (
        <PaperPortfolio />
      ) : mode === "devnet" ? (
        <section>
          <h2>Devnet activity</h2>
          <Portfolio />
        </section>
      ) : (
        <p>Mainnet read-only portfolio data is unavailable.</p>
      )}
    </>
  );
}

