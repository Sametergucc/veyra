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
  return <div className="experience-switch" role="group" aria-label="Uygulama modu">
    <button aria-pressed={mode === "paper"} onClick={() => select(true)}>Demo</button>
    <button aria-pressed={mode !== "paper"} onClick={() => select(false)}>{mode === "mainnet-read-only" ? "Salt okunur" : "Devnet"}</button>
  </div>;
}

const friends = [
  ["Ada", "SOL-PERP", "25 USDC teminatla sanal LONG açtı."],
  ["Deniz", "BTC-PERP", "40 USDC teminatlı sanal SHORT pozisyonunu kapattı."],
  ["Ece", "Tahmin piyasaları", "Bir YES alımını izleme listesine ekledi."],
];

export function DemoAccount() {
  const { mode } = usePreferences();
  const { account } = usePaper();
  if (mode !== "paper") return null;
  return <section className="demo-account" aria-label="Demo hesabım">
    <div className="cash-print"><Coins className="cash-engraving" aria-hidden="true"/><small>DEMO HESABIM</small><h2>Sanal bakiye</h2>
      <strong>{account ? formatRaw(String(account.balance.cash)) + " USDC" : "Kullanılamıyor"}</strong>
      <Link href="/portfolio">Portföyüm ↗</Link>
    </div>
    <div><small>ÖRNEK PROFİLLER · SİMÜLASYON</small><h2>Arkadaş hareketleri</h2>
      <ul>{friends.map(([name, market, activity], index) => <li key={name}><i aria-hidden="true">{[<Compass key="a"/>, <Sailboat key="d"/>, <Feather key="e"/>][index]}</i><span><b>{name}</b> · {market}<br/>{activity}</span></li>)}</ul>
    </div>
  </section>;
}
