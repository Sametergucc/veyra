"use client";
import { MarketArt } from "./market-art";
import { getJson } from "@/lib/market-data";
export { getJson } from "@/lib/market-data";
import { PaperTicket } from "./paper";
import { Intel } from "./intelligence";
import { marketEvidence } from "@/lib/intelligence";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Trading } from "./trading";
import { formatRaw } from "@/lib/amount";
import type {
  Outcome,
  PredictionMarket,
  Provenance,
  TradeQuote,
} from "@/lib/domain";
import { usePreferences } from "@/lib/preferences";
import { modeLabels } from "./navigation";

export function Source({ value }: { value: Provenance }) {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (!value.staleAt) return;
    const timer = window.setTimeout(
      () => setStale(true),
      Math.max(0, Date.parse(value.staleAt) - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [value.staleAt]);
  return (
    <p className="muted">
      {value.source} · {value.network} · {stale ? "stale" : value.freshness} ·{" "}
      <time dateTime={value.observedAt}>{value.observedAt}</time>
    </p>
  );
}

export function MarketInspector({
  savedOnly = false,
  initialMarket = "",
}: {
  savedOnly?: boolean;
  initialMarket?: string;
}) {
  const { mode, watchlist, update } = usePreferences();
  const [selection, setSelection] = useState(initialMarket);
  const [outcome, setOutcome] = useState<Outcome>("YES");
  const [amount, setAmount] = useState("1");
  const quoteSequence = useRef(0);
  const [request, setRequest] = useState<{ url: string; id: number } | null>(
    null,
  );
  const markets = useQuery({
    queryKey: ["prediction", "devnet"],
    queryFn: ({ signal }) =>
      getJson<{ markets: PredictionMarket[]; provenance: Provenance }>(
        "/api/markets",
        signal,
      ),
    enabled: mode !== "mainnet-read-only",
    staleTime: 15_000,
  });
  const available =
    markets.data?.markets.filter(
      (market) => !savedOnly || watchlist.includes(market.id),
    ) ?? [];
  const market =
    available.find((item) => item.id === selection) ?? available[0];
  const quote = useQuery({
    queryKey: ["devnet-quote", request],
    queryFn: ({ signal }) => getJson<TradeQuote>(request!.url, signal),
    enabled: mode !== "mainnet-read-only" && !!market && !!request,
    gcTime: 0,
  });

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!market || quote.isFetching) return;
    const params = new URLSearchParams({ market: market.id, outcome, amount });
    setRequest({ url: "/api/quote?" + params, id: ++quoteSequence.current });
  }

  if (mode === "mainnet-read-only")
    return (
      <p className="panel">
        {modeLabels[mode]} market data is unavailable. Choose Solana devnet or
        paper in Settings to inspect PREDICT markets.
      </p>
    );
  return (
    <section className="market-workspace" aria-label="PREDICT market inspector">
      {market && <MarketArt title={market.title} />}<div className="market-heading">
        <div><span className="eyebrow">PREDICTION MARKETS · PREDICT</span><h2>{market?.title || "Market details"}</h2></div>
        <button
          disabled={markets.isFetching}
          onClick={() => {
            setRequest(null);
            void markets.refetch();
          }}
        >
          Refresh
        </button>
      </div>
      {markets.isPending && <p role="status">Loading devnet markets…</p>}
      {markets.error && <p role="alert">{markets.error.message}</p>}
      {markets.data && (
        <Source
          key={markets.data.provenance.observedAt}
          value={markets.data.provenance}
        />
      )}
      {markets.isSuccess && !market && (
        <p>
          {savedOnly
            ? "No saved active markets."
            : "No active liquid markets were returned."}
        </p>
      )}
      
      {market && (
        <div>
          <label>
            Market
            <select
              value={market.id}
              onChange={(event) => {
                setSelection(event.target.value);
                setRequest(null);
              }}
            >
              {available.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title || item.id}
                </option>
              ))}
            </select>
          </label>
          <div className="outcome-strip"><div><small>YES</small><strong>{market.yesPrice.toFixed(4)}</strong></div><div><small>NO</small><strong>{market.noPrice.toFixed(4)}</strong></div><span>mUSDC</span></div>
          <details className="market-facts"><summary>Reserves and resolution rules</summary><dl className="market-stats">
            <dt>Outcomes</dt>
            <dd>
              YES affirms the market title. NO rejects it. Additional resolution
              rules are unavailable from this account.
            </dd>

            <dt>Accrued pool reserves</dt>
            <dd>
              {formatRaw(market.liquidity.yesReserveRaw)} YES ·{" "}
              {formatRaw(market.liquidity.noReserveRaw)} NO
            </dd>
            <dt>Expiry and resolution</dt>
            <dd>
              {market.expiry} · {market.status} · {market.resolution}
            </dd>
            <dt>Account</dt>
            <dd>
              <a
                href={
                  "https://explorer.solana.com/address/" +
                  market.id +
                  "?cluster=devnet"
                }
              >
                <span title={market.id} aria-label={"Full market address " + market.id}>{market.id.slice(0, 6) + "…" + market.id.slice(-5)}</span>
              </a>
            </dd>
          </dl></details>
          <button
            onClick={() =>
              update({
                watchlist: watchlist.includes(market.id)
                  ? watchlist.filter((id) => id !== market.id)
                  : [...watchlist, market.id],
              })
            }
          >
            {watchlist.includes(market.id)
              ? "Remove from watchlist"
              : "Save to watchlist"}
          </button>
          <form onSubmit={preview} className="market-order-form">
            <label>
              Buy outcome
              <select
                value={outcome}
                onChange={(event) => {
                  setOutcome(event.target.value as Outcome);
                  setRequest(null);
                }}
              >
                <option>YES</option>
                <option>NO</option>
              </select>
            </label>
            <label>
              Amount (mUSDC for buys, outcome tokens for sells)
              <input
                required
                inputMode="decimal"
                maxLength={14}
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setRequest(null);
                }}
              />
            </label>
            <button disabled={quote.isFetching}>Get quote</button>
          </form>
          <div aria-live="polite">
            {quote.isFetching && <p>Reading a fresh quote…</p>}
            {quote.error && <p role="alert">{quote.error.message}</p>}
            {quote.data?.marketId === market.id && (
              <div className="quote-preview">
                <dl className="market-stats">
                  <dt>Expected output</dt>
                  <dd>
                    {formatRaw(quote.data.outputRaw)} {quote.data.outcome}
                  </dd>
                  <dt>Estimated fee</dt>
                  <dd>{formatRaw(quote.data.feeRaw)} mUSDC</dd>
                  <dt>Minimum output (1% slippage)</dt>
                  <dd>
                    {formatRaw(quote.data.minimumOutputRaw)}{" "}
                    {quote.data.outcome}
                  </dd>
                </dl>
                <Source
                  key={quote.data.provenance.observedAt}
                  value={quote.data.provenance}
                />
              </div>
            )}
          </div>
          <Intel e={marketEvidence(market, quote.data)} />
          {mode === "paper" ? (
            <PaperTicket key={market.id} type="prediction" market={market.id} />
          ) : (
            <Trading
              key={[market.id, outcome, amount].join("-")}
              market={market.id}
              outcome={outcome}
              amount={amount}
            />
          )}
        </div>
      )}
    </section>
  );
}


