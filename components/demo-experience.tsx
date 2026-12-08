"use client";
import { Coins, Compass, Feather, Sailboat } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { usePreferences } from "@/lib/preferences";
import { usePaper } from "@/lib/paper-client";
import { formatRaw } from "@/lib/amount";

export function ExperienceSwitch() {
  const { mode, update } = usePreferences();
  const router = useRouter();
  const path = usePathname();
  function select(demo: boolean) {
    if (demo && mode !== "paper") {
      sessionStorage.setItem("veyra:return-network", mode);
      update({ mode: "paper" });
    } else if (!demo && mode === "paper") {
      update({ mode: sessionStorage.getItem("veyra:return-network") === "mainnet-read-only" ? "mainnet-read-only" : "devnet" });
    }
    if (path === "/") router.push(demo ? "/discover" : "/dashboard");
  }
  return <div className="experience-switch" role="group" aria-label="App mode">
    <button aria-pressed={mode === "paper"} onClick={() => select(true)}>Demo</button>
    <button aria-pressed={mode !== "paper"} onClick={() => select(false)}>{mode === "mainnet-read-only" ? "Read-only" : "Devnet"}</button>
  </div>;
}

const friends = [
  ["Ada", "SOL-PERP", "Opened a paper long with 25 USDC in collateral."],
  ["Deniz", "BTC-PERP", "Closed a paper short backed by 40 USDC."],
  ["Ece", "Prediction markets", "Added a YES purchase to her watchlist."],
];

export function DemoAccount() {
  const { mode } = usePreferences();
  const { account } = usePaper();
  if (mode !== "paper") return null;
  return <section className="demo-account" aria-label="My demo account">
    <div className="cash-print"><Coins className="cash-engraving" aria-hidden="true"/><small>DEMO ACCOUNT</small><h2>Virtual balance</h2>
      <strong>{account ? formatRaw(String(account.balance.cash)) + " USDC" : "Unavailable"}</strong>
      <Link href="/portfolio">My portfolio ↗</Link>
    </div>
    <div><small>EXAMPLE PROFILES · SIMULATION</small><h2>Friends’ activity</h2>
      <ul>{friends.map(([name, market, activity], index) => <li key={name}><i aria-hidden="true">{[<Compass key="a"/>, <Sailboat key="d"/>, <Feather key="e"/>][index]}</i><span><b>{name}</b> · {market}<br/>{activity}</span></li>)}</ul>
    </div>
  </section>;
}
