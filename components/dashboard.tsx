"use client";
import Link from "next/link";
import { useQueries, useQuery } from "@tanstack/react-query";
import { MarketArt } from "./market-art";
import { ArrowUpRight, Bookmark, Radio, ShieldCheck, Layers } from "lucide-react";
import { usePreferences } from "@/lib/preferences";
import { usePaper } from "@/lib/paper-client";
import { receipts } from "@/lib/execution-client";
import type { PredictionMarket, PerpetualMarket } from "@/lib/domain";
import type { TraderProfile } from "@/lib/social";
import type { UserPosition } from "@/lib/trading";
import { formatRaw } from "@/lib/amount";
import { useAddress } from "./trading";
import { getJson } from "@/lib/market-data";
import { PaperSummary } from "./paper";
import { modeLabels } from "./navigation";

function stamp(value: string | number) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Time unavailable" : date.toLocaleString();
}

function reserveDepth(market: PredictionMarket) {
  try {
    const yes = BigInt(market.liquidity.yesReserveRaw);
    const no = BigInt(market.liquidity.noReserveRaw);
    return yes < no ? yes : no;
  } catch {
    return 0n;
  }
}

function outcomePrice(value: number) {
  return `${(value * 100).toFixed(1)}¢`;
}

function MarketLens({ market, index, href }: { market: PredictionMarket; index: number; href: string }) {
  return <Link href={href} className={`market-lens lens-${index}`}
    onPointerMove={event => {
      if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
      const card = event.currentTarget;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--light-x", `${event.clientX - rect.left}px`);
      card.style.setProperty("--light-y", `${event.clientY - rect.top}px`);
    }}
    onPointerLeave={event => {
      event.currentTarget.style.removeProperty("--light-x");
      event.currentTarget.style.removeProperty("--light-y");
    }}>
    <span className="lens-head"><i><Layers size={16}/></i><span>PREDICT</span><small>0{index + 1}</small></span>
    <strong>{market.title || market.id}</strong>
    <div className="lens-quote"><span>YES price</span><b>{outcomePrice(market.yesPrice)}</b></div>
    <div className="lens-ruler" aria-hidden="true"><i style={{width: Math.min(100, Math.max(0, market.yesPrice * 100)) + "%"}}/></div>
    <span className="lens-pair"><span>NO {outcomePrice(market.noPrice)}</span><span>{market.status}</span></span>
    <small className="lens-stamp">{market.provenance.network} · {market.provenance.freshness}<br/><time dateTime={market.provenance.observedAt}>{stamp(market.provenance.observedAt)}</time></small>
  </Link>;
}
export function DashboardOverview() {
  const { mode, following, watchlist } = usePreferences();
  const { account } = usePaper();
  const { address } = useAddress();
  const available = mode !== "mainnet-read-only";
  const prediction = useQuery({
    queryKey: ["prediction", "devnet"],
    queryFn: () => getJson<{ markets: PredictionMarket[]; provenance?: { observedAt?: string } }>("/api/markets"),
    enabled: available,
    staleTime: 15_000,
  });
  const velocity = useQuery({
    queryKey: ["velocity-discovery"],
    queryFn: () => getJson<{ markets: PerpetualMarket[] }>("/api/perpetuals"),
    enabled: available,
    staleTime: 15_000,
  });
  const profiles = useQueries({
    queries: following.map((wallet) => ({
      queryKey: ["profile", wallet],
      queryFn: () => getJson<TraderProfile>("/api/social?wallet=" + encodeURIComponent(wallet)),
      enabled: available,
      staleTime: 20_000,
    })),
  });
  const local = typeof window !== "undefined" && mode === "devnet" && address ? receipts(address) : [];
  const rankedMarkets = [...(prediction.data?.markets ?? [])].sort((a, b) => {
    const left = reserveDepth(a);
    const right = reserveDepth(b);
    return left === right ? a.id.localeCompare(b.id) : left > right ? -1 : 1;
  });
  const knownMarket = local.at(-1)?.intent.market;
  const balance = useQuery({
    queryKey: ["wallet-position", address, knownMarket],
    enabled: !!knownMarket,
    queryFn: () => getJson<UserPosition>("/api/trade?" + new URLSearchParams({ wallet: address, market: knownMarket! })),
  });
  const saved = (prediction.data?.markets ?? []).filter((market) => watchlist.includes(market.id));
  const recent = profiles.flatMap((profile) => profile.data?.activity ?? []).sort((a, b) => b.time - a.time).slice(0, 4);
  const marketLink = (id: string) => "/markets?market=" + encodeURIComponent(id);
  const topMarkets = rankedMarkets.slice(0, 3);

  return (
    <div className="overview-shell">
      <div className="overview-topline">
        <div><span className="eyebrow"><Radio size={14} /> Live market desk</span><p>Observed on Solana devnet</p></div>
        <span className="mode-pill">{modeLabels[mode]}</span>
      </div>

      <section className="lens-deck" aria-label="Featured prediction markets">
        {!available ? <div className="glass-state">Prediction markets are available on devnet.</div> : prediction.isPending ? <div className="glass-state" role="status">Reading market accounts…</div> : prediction.error ? <div className="glass-state" role="alert">{prediction.error.message}</div> : topMarkets.length ? topMarkets.map((market, index) => (
          <MarketLens key={market.id} market={market} index={index} href={marketLink(market.id)} />
        )) : <div className="glass-state">No markets in this observation.</div>}
        <section className="research-lens">
          <span className="lens-kicker">Research desk</span>
          <h2>Veyra<br/>Intelligence</h2>
          <div className="optical-loop" aria-hidden="true"><i/><i/><i/><i/></div>
          <Link href="/assistant">Open research <ArrowUpRight size={15}/></Link>
        </section>
      </section>

      <div className="overview-columns">
        <div className="overview-main-column">
          <section className="desk-panel market-table-panel">
            <div className="desk-panel-heading"><div><span className="eyebrow">Live markets</span><h2>Market overview</h2></div><Link href="/markets" className="desk-link">Markets <ArrowUpRight size={14} /></Link></div>
            <div className="market-table-wrap">
              <table className="market-table">
                <thead><tr><th>Market</th><th>YES</th><th>NO</th><th>Min outcome reserve</th></tr></thead>
                <tbody>
                  {rankedMarkets.slice(0, 6).map((market, index) => <tr key={market.id}>
                    <td><Link href={marketLink(market.id)}><span className="market-rank">{String(index + 1).padStart(2, "0")}</span><span className="market-name"><strong>{market.title || market.id}</strong><small>{market.status} · PREDICT · {market.provenance.network}</small></span></Link></td>
                    <td className="price-cell">{outcomePrice(market.yesPrice)}</td>
                    <td className="price-cell">{outcomePrice(market.noPrice)}</td>
                    <td><span>{formatRaw(reserveDepth(market).toString())}</span><small>min outcome reserve</small></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            {prediction.isPending && <p className="desk-empty" role="status">Reading market accounts…</p>}
            {prediction.error && <p className="desk-empty" role="alert">{prediction.error.message}</p>}
            {prediction.isSuccess && !rankedMarkets.length && <p className="desk-empty">No PREDICT markets are available in this observation.</p>}
            <p className="table-provenance">PREDICT pm-AMM via Solana RPC · solana-devnet · {prediction.data?.provenance?.observedAt ? stamp(prediction.data.provenance.observedAt) : "timestamp unavailable"}</p>
          </section>

          <section className="desk-panel perp-panel">
            <div className="desk-panel-heading"><div><span className="eyebrow">VELOCITY · READ ONLY</span><h2>Perpetual markets</h2></div><Link href="/markets" className="desk-link">Inspect <ArrowUpRight size={14} /></Link></div>
            {velocity.error && <p className="desk-empty" role="alert">{velocity.error.message}</p>}
            {velocity.isPending ? <p className="desk-empty" role="status">Reading oracle snapshots…</p> : velocity.data?.markets.length ? <div className="perp-rows">{velocity.data.markets.slice(0, 3).map((market) => <div className="perp-row" key={market.id}><div className="perp-identity"><MarketArt title={market.title}/><strong>{market.title}</strong><small>{market.provenance.source} · {market.provenance.network}</small></div><div><span>Oracle</span><strong className="metric">{market.oraclePrice} <small>dUSDT</small></strong></div><div><span>Last fill</span><strong className="metric">{market.lastFill} <small>dUSDT</small></strong></div><small className="perp-observed">Observed {stamp(market.provenance.observedAt)}</small></div>)}</div> : !velocity.error && <p className="desk-empty">No perpetual observations are available.</p>}
          </section>

          <section className="desk-panel transaction-panel">
            <div className="desk-panel-heading"><div><span className="eyebrow"><ShieldCheck size={14} /> CopyGuard receipts</span><h2>Recent transactions</h2></div><Link href="/portfolio" className="desk-link">Portfolio <ArrowUpRight size={14} /></Link></div>
            {mode === "paper" && account?.history.length ? <div className="receipt-table">{account.history.slice(-5).reverse().map((receipt) => <div className="receipt-table-row" key={receipt.id}><span className="receipt-marker" aria-hidden="true"/><div><strong>{receipt.quote.intent.copy ? "Paper copy" : "Paper trade"} · {receipt.quote.intent.action} {receipt.quote.intent.direction}</strong><small>{receipt.quote.title}</small><small>{receipt.id.slice(0, 12)} · {stamp(receipt.time)}</small></div><span className="receipt-state">{receipt.risk?.classification ?? "review unavailable"}</span></div>)}</div> : null}
            {mode === "devnet" && local.length ? <div className="receipt-table">{local.slice(-5).reverse().map((receipt) => <div className="receipt-table-row" key={receipt.signature}><span className="receipt-marker" aria-hidden="true"/><div><strong>{receipt.copy ? "Devnet copy" : "Devnet transaction"} · {receipt.intent.action} {receipt.intent.outcome}</strong><small>Market {receipt.intent.market.slice(0, 6)}…{receipt.intent.market.slice(-5)} · {receipt.copy?.risk.classification ?? "Risk review unavailable"}</small><a href={`https://explorer.solana.com/tx/${receipt.signature}?cluster=devnet`}><small>{receipt.signature.slice(0, 12)}… · View on Explorer</small></a></div><span className="receipt-state">{receipt.state}</span></div>)}</div> : null}
            {!(mode === "paper" ? account?.history.length : local.length) && <p className="desk-empty">{modeLabels[mode]} receipts will appear here.</p>}
          </section>
        </div>

        <aside className="overview-side-column">
          <section className="account-card">
            <span className="eyebrow">Account overview</span>
            <h2>{mode === "paper" ? "Paper portfolio" : mode === "devnet" ? "Devnet portfolio" : "Read-only portfolio"}</h2>
            {mode === "paper" && account ? <PaperSummary balance={account.balance} positions={account.positions.length} /> : mode === "devnet" && balance.data ? <div className="account-metrics"><div><span>mUSDC</span><strong className="metric">{formatRaw(balance.data.usdc)}</strong></div><div><span>SOL</span><strong className="metric">{(balance.data.sol / 1e9).toFixed(4)}</strong></div><small>Wallet balance from Solana devnet · market {balance.data.title}</small></div> : <div className="account-empty"><p>{mode === "devnet" ? "Connect a wallet to view balances and locally tracked positions." : mode === "paper" ? "Paper account is initializing." : "Mainnet positions are unavailable in read-only mode."}</p>{mode === "devnet" && <Link href="/settings" className="wallet-link">Connect wallet <ArrowUpRight size={14} /></Link>}</div>}
            {balance.error && <p role="alert">{balance.error.message}</p>}
            <Link href="/portfolio" className="account-portfolio-link">Open portfolio <ArrowUpRight size={14} /></Link>
          </section>

          <section className="desk-panel side-list-panel">
            <div className="desk-panel-heading"><div><span className="eyebrow">Social</span><h2>Following activity</h2></div><Link href="/social" className="icon-link" aria-label="Open social"><ArrowUpRight size={14} /></Link></div>
            {recent.length ? <ul className="side-activity">{recent.slice(0, 3).map((item) => <li key={item.id}><span><strong>{item.action} {item.outcome}</strong><small>{item.wallet.slice(0, 5)}…{item.wallet.slice(-5)}</small><small>{stamp(item.time)} · {item.network}</small></span><ShieldCheck size={14} aria-label="Observed on chain" /></li>)}</ul> : <p className="desk-empty">{following.length ? "No supported activity observed." : "Trades from accounts you follow will appear here."} <Link href="/social">Explore accounts <ArrowUpRight size={12} /></Link></p>}
          </section>

          <section className="desk-panel side-list-panel">
            <div className="desk-panel-heading"><div><span className="eyebrow"><Bookmark size={14} /> Watchlist</span><h2>Watchlist</h2></div></div>
            {saved.length ? <ul className="side-saved">{saved.slice(0, 4).map((market) => <li key={market.id}><Link href={marketLink(market.id)}><MarketArt title={market.title || market.id}/>{market.title || market.id}<ArrowUpRight size={12} /></Link></li>)}</ul> : <p className="desk-empty">Your watchlist is empty. Save a market from Discover or Markets.</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
