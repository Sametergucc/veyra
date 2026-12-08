"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatRaw } from "@/lib/amount";
import {
  paperChecks,
  paperEquity,
  quotePerp,
  valuation,
  type PaperCopy,
  type PaperPosition,
  type PaperTradeIntent,
  type PaperTradeQuote,
  type PaperBalance,
} from "@/lib/paper";
import { confirmPaper, resetPaper, usePaper } from "@/lib/paper-client";
import { usePreferences } from "@/lib/preferences";
import type {
  Market,
  PerpetualMarket,
  PredictionMarket,
  TradeQuote,
} from "@/lib/domain";
import { getJson } from "@/lib/market-data";
import { Ask, Intel } from "./intelligence";
import { marketEvidence, type Evidence } from "@/lib/intelligence";
import { Swipe } from "./swipe";

const value = (n: number) => formatRaw(String(Math.abs(n)));
const money = (n: number) => (n < 0 ? "−" : "") + value(n);
export function useMarketMarks(ids: string[], includePerps = true) {
  const predictionIds = [...new Set(ids)].sort();
  const prediction = useQuery({
    queryKey: ["paper-marks", predictionIds],
    queryFn: async () => {
      const groups = Array.from(
        { length: Math.ceil(predictionIds.length / 30) },
        (_, n) => predictionIds.slice(n * 30, n * 30 + 30),
      );
      const rows = await Promise.all(
        groups.map((g) =>
          getJson<{ markets: PredictionMarket[] }>(
            "/api/paper/marks?markets=" + g.join(","),
          ),
        ),
      );
      return rows.flatMap((r) => r.markets);
    },
    enabled: predictionIds.length > 0,
    staleTime: 15000,
    refetchInterval: 25000,
  });
  const perps = useQuery({
    queryKey: ["velocity-discovery"],
    queryFn: () => getJson<{ markets: PerpetualMarket[] }>("/api/perpetuals"),
    enabled: includePerps,
    staleTime: 10000,
    refetchInterval: 12000,
  });
  return {
    markets: [...(prediction.data ?? []), ...(perps.data?.markets ?? [])],
    error: prediction.error ?? perps.error,
    refresh: () =>
      Promise.all([
        predictionIds.length && prediction.refetch(),
        includePerps && perps.refetch(),
      ]),
  };
}
const riskText: Record<string, string> = {
  "Checks passed": "Kontroller geçti", "Review": "İncele", "Blocked": "Engellendi",
  "Trade amount exceeds your limit.": "Tutar, işlem sınırını aşıyor.",
  "Insufficient virtual USDC.": "Sanal USDC bakiyen yetersiz.",
  "Entry disadvantage exceeds your limit.": "Kaynak işleme göre fiyat farkı sınırını aşıyor.",
  "The simulated entry is less favorable than the source fill.": "Sanal giriş fiyatın kaynak işlemden daha dezavantajlı.",
  "Original entry unavailable.": "Kaynak işlemin giriş fiyatı alınamadı.",
  "Quote expired or market data unavailable.": "Teklifin süresi doldu veya piyasa verisi alınamadı.",
  "Quote exceeds your slippage limit.": "Fiyat kayması sınırın aşıldı.",
  "Amount changed. Preview again.": "Tutar değişti. Yeniden önizle.",
  "This preview was already executed.": "Bu teklif daha önce kullanıldı.",
};
export function PaperTicket({
  market,
  type,
  position,
  copy,
}: {
  market: string;
  type: Market["type"];
  position?: PaperPosition;
  copy?: PaperCopy;
}) {
  const { account, error } = usePaper(),
    { risk } = usePreferences();
  const [amount, setAmount] = useState(
    copy
      ? ""
      : position?.type === "prediction"
        ? value(position.quantity)
        : "10",
  );
  const [direction, setDirection] = useState<PaperPosition["direction"]>(
    copy?.direction ??
      position?.direction ??
      (type === "prediction" ? "YES" : "LONG"),
  );
  const [leverage, setLeverage] = useState(1),
    [quote, setQuote] = useState<PaperTradeQuote | null>(null);
  const [generation, setGeneration] = useState(""),
    [status, setStatus] = useState(""),
    [pending, setPending] = useState(false),
    [clock, setClock] = useState(0);
  const marks = useMarketMarks(
    type === "prediction" ? [market] : [],
    type === "perpetual",
  );
  const detail = marks.markets.find((m) => m.id === market);
  const isResolved =
    detail?.type === "prediction" && detail.status === "resolved";
  const sequence = useRef(0);
  const action =
    type === "perpetual"
      ? position
        ? "close"
        : "open"
      : position
        ? isResolved
          ? "settle"
          : "sell"
        : "buy";
  const guard =
    account && quote
      ? paperChecks(account, quote, risk, Math.max(clock, quote.observedAt))
      : null;
  useEffect(() => {
    if (!quote) return;
    const id = setInterval(() => setClock(Date.now()), 250);
    return () => clearInterval(id);
  }, [quote]);
  function invalidate() {
    sequence.current++;
    setQuote(null);
    setStatus("");
  }
  async function prepare(previous?: PaperTradeQuote) {
    if (!account) return;
    const current = ++sequence.current;
    setQuote(null);
    setPending(true);
    setStatus("");
    try {
      const intent: PaperTradeIntent = {
        mode: "PAPER",
        type,
        market,
        action,
        direction,
        amount,
        position: position?.id,
        copy,
        leverage: type === "perpetual" ? leverage : undefined,
      };
      const id = previous?.id ?? ("paper-" + crypto.randomUUID());
      let next: PaperTradeQuote;
      if (type === "perpetual") {
        const data = await marks.refresh();
        const selected =
          data[1] && data[1].data?.markets.find((m) => m.id === market);
        if (!selected || (data[1] && data[1].isError))
          throw Error("Velocity oracle observation unavailable.");
        next = quotePerp(intent, selected, position, id);
      } else {
        const url =
          "/api/paper?" +
          new URLSearchParams({
            market,
            outcome: direction,
            amount: amount || "1",
            action,
          });
        const data = await getJson<TradeQuote | { detail: PredictionMarket }>(
          url,
          AbortSignal.timeout(15000),
        );
        if ("detail" in data) {
          if (!position || data.detail.resolution === "unresolved")
            throw Error("Verified settlement unavailable.");
          const { provenance } = data.detail,
            won = data.detail.resolution === direction;
          next = {
            intent,
            id,
            title: data.detail.title,
            input: position.quantity,
            output: won ? position.quantity : 0,
            minimum: 0,
            fee: 0,
            price: won ? 1 : 0,
            winner: data.detail.resolution,
            observedAt: Date.parse(provenance.observedAt),
            expires: Date.parse(provenance.staleAt ?? ""),
            provenance,
            slippageBps: 0,
            assumptions:
              "Verified PREDICT winner. Pays one virtual USDC per winning token or zero for losing tokens.",
          };
        } else {
          const input = Number(data.inputRaw),
            output = Number(data.outputRaw),
            buy = action === "buy";
          const { provenance } = data;
          next = {
            intent,
            id,
            title: detail?.title ?? market,
            input,
            output,
            minimum: Number(data.minimumOutputRaw),
            fee: Number(data.feeRaw),
            price: buy ? input / output : output / input,
            observedAt: Date.parse(provenance.observedAt),
            expires: Date.parse(provenance.staleAt ?? ""),
            provenance,
            slippageBps: data.slippageBps,
            assumptions:
              "PREDICT size-specific devnet quote with protocol fee included. The simulation does not modify pool reserves.",
          };
        }
      }
      // A remote server can be a fraction of a second ahead of the device.
      // Wait for the observation to become current before applying the existing age limits.
      const ahead = next.observedAt - Date.now();
      if (ahead > 1500) throw Error("Cihaz saatini kontrol edip teklifi yenile.");
      if (ahead > 0) await new Promise(resolve => setTimeout(resolve, ahead + 1));
      if (current === sequence.current) {
        setClock(Date.now());
        if (previous && account.generation !== generation) throw Error("Hesap değişti. Yeniden önizle.");
        setGeneration(account.generation);
        if (previous && previous.input === next.input && previous.output === next.output &&
            previous.minimum === next.minimum && previous.fee === next.fee &&
            previous.price === next.price && previous.winner === next.winner &&
            previous.expires > Date.now()) {
          await confirmPaper(next, generation, marks.markets);
          setStatus("Sanal işlem kaydedildi · " + next.id);
        } else {
          setQuote(next);
          if (previous) setStatus("Teklif değişti veya süresi doldu. Yeni koşulları inceleyip tekrar onayla.");
        }
      }
    } catch (e) {
      if (current === sequence.current)
        setStatus(e instanceof Error ? e.message : "Paper quote unavailable.");
    } finally {
      setPending(false);
    }
  }
  async function confirm() {
    if (!quote || !guard || guard.blocking.length) return;
    await prepare(quote);
  }
  if (error || !account) return <p role="alert">{error}</p>;
  return (
    <section className="panel order-ticket">
      <h3>
        Sanal {({buy:"alım",open:"açılış",sell:"satış",close:"kapanış",settle:"tahsilat"})[action]} · {detail?.title ?? market}
      </h3>
      <p>{money(account.balance.cash)} Sanal USDC kullanılabilir</p>
      {!position && !copy && (
        <label>
          Yön
          <select
            value={direction}
            onChange={(e) => {
              setDirection(e.target.value as typeof direction);
              invalidate();
            }}
          >
            {(type === "prediction" ? ["YES", "NO"] : ["LONG", "SHORT"]).map(
              (side) => (
                <option key={side}>{side}</option>
              ),
            )}
          </select>
        </label>
      )}
      {copy && (
        <p>
          Kopya {direction} · Kaynak cüzdan {copy.wallet} · Kaynak işlem{" "}
          {copy.sourceId}
        </p>
      )}
      {action !== "close" && action !== "settle" && (
        <label>
          {action === "sell"
            ? "Outcome tokens to sell"
            : type === "perpetual"
              ? "Teminat (Sanal USDC)"
              : "Tutar (Sanal USDC)"}
          <input
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              invalidate();
            }}
            inputMode="decimal"
            maxLength={14}
          />
        </label>
      )}
      {action === "open" && (
        <label>
          Kaldıraç
          <select
            value={leverage}
            onChange={(e) => {
              setLeverage(Number(e.target.value));
              invalidate();
            }}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}x
              </option>
            ))}
          </select>
        </label>
      )}
      <button disabled={pending} onClick={() => void prepare()}>
        Sanal işlemi önizle
      </button>
      {marks.error && <p role="alert">{marks.error.message}</p>}
      {quote && guard && (
        <div role="dialog" aria-label="Confirm paper order" className="panel">
          <h4>CopyGuard · {riskText[guard.classification] ?? guard.classification}</h4>
          {[...guard.blocking, ...guard.warnings].map(x => <p key={x}>{riskText[x] ?? x}</p>)}
          <p>
            {quote.intent.direction} · Girdi {value(quote.input)} · Beklenen{" "}
            {value(quote.output)} · Asgari {value(quote.minimum)} · Ücret{" "}
            {value(quote.fee)} virtual USDC
          </p>
          <p>
            İşlem fiyatı {quote.price.toFixed(6)} · {quote.assumptions}
          </p>
          {copy && (
            <p>
              Kaynak giriş fiyatı {copy.entry ?? "unavailable"} · Giriş fiyatı dezavantajı{" "}
              {copy.entry
                ? (
                    ((direction === "SHORT"
                      ? copy.entry - quote.price
                      : quote.price - copy.entry) /
                      copy.entry) *
                    100
                  ).toFixed(4) + "%"
                : "unavailable"}
            </p>
          )}
          <p>
            {quote.provenance.source} · {quote.provenance.network} · Gözlem{" "}
            {new Date(quote.observedAt).toISOString()} · Son geçerlilik{" "}
            {new Date(quote.expires).toISOString()}
          </p>

          <button
            disabled={pending || guard.blocking.length > 0}
            onClick={() => void confirm()}
          >
            Sanal işlemi onayla
          </button>
          <button disabled={pending} onClick={invalidate}>
            Vazgeç
          </button>
        </div>
      )}
      {status && <p role="status">{status} {status.startsWith("Sanal işlem kaydedildi") && <Link href="/portfolio">Pozisyonu ve makbuzu gör ↗</Link>}</p>}
    </section>
  );
}
export function PaperSummary({
  balance,
  positions,
}: {
  balance: PaperBalance;
  positions: number;
}) {
  return (
    <dl className="ledger-metrics">
      <div><dt>Sanal nakit · USDC</dt><dd>{money(balance.cash)}</dd></div>
      <div><dt>Ayrılan · USDC</dt><dd>{money(balance.reserved)}</dd></div>
      <div><dt>Açık pozisyon</dt><dd>{positions}</dd></div>
      <div><dt>Gerçekleşen PnL · USDC</dt><dd>{money(balance.realized)}</dd></div>
      <div><dt>Ücret · USDC</dt><dd>{money(balance.fees)}</dd></div>
    </dl>
  );
}
export function PaperPortfolio() {
  const { account, error } = usePaper(),
    [view, setView] = useState("List"),
    [index, setIndex] = useState(0),
    [detail, setDetail] = useState(""),
    [close, setClose] = useState(""),
    [reset, setReset] = useState(false),
    [status, setStatus] = useState("");
  const positions = account?.positions ?? [];
  const marks = useMarketMarks(
    positions.filter((p) => p.type === "prediction").map((p) => p.market),
    positions.some((p) => p.type === "perpetual"),
  );
  const marketFor = (p: PaperPosition) =>
    marks.markets.find((m) => m.id === p.market);
  const [clock, setClock] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const equity =
    account && paperEquity(account, marks.markets, clock || undefined);
  const visible = positions.length
    ? view === "Cards"
      ? [positions[index % positions.length]]
      : positions
    : [];
  const selected = positions.find((p) => p.id === close);
  const evidence: Evidence | null = account
    ? {
        title: "Paper portfolio",
        summary:
          "Simulated paper account with " +
          positions.length +
          " open positions.",
        observations: [
          money(account.balance.cash) +
            " virtual USDC available · " +
            money(account.balance.reserved) +
            " reserved",
          money(account.balance.realized) +
            " realized · " +
            money(account.balance.fees) +
            " fees",
          ...positions
            .slice(0, 10)
            .map(
              (p) =>
                p.title +
                " " +
                p.direction +
                " · " +
                (p.type === "perpetual"
                  ? p.leverage +
                    "x with " +
                    value(p.collateral) +
                    " virtual USDC reserved"
                  : value(p.quantity) + " tokens"),
            ),
        ],
        supporting: [],
        opposing: [],
        events: [],
        risks: [
          "Perpetual losses are capped at reserved collateral. Funding excluded.",
        ],
        missing: [
          equity
            ? "Independent market research unavailable."
            : "Some market valuations are unavailable.",
        ],
        source: "Local paper ledger and recorded fills · PAPER simulation",
        network: "paper",
        observedAt: new Date(account.snapshots.at(-1)!.time).toISOString(),
        quality: "partial",
      }
    : null;
  async function resetAccount() {
    try {
      await resetPaper();
      setReset(false);
      setClose("");
      setDetail("");
      setStatus("Paper account reset.");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Reset failed.");
    }
  }
  return (
    <section className="panel">
      <h2>Sanal hesap özeti</h2><small>Sanal bakiye ve makbuzlar bu tarayıcıda saklanır.</small>
      {account && (
        <>
          <PaperSummary
            balance={account.balance}
            positions={positions.length}
          />
          <p>
            Virtual equity {equity ? money(equity.equity) : "unavailable"} ·
            Open position value {equity ? money(equity.value) : "unavailable"} ·
            Unrealized PnL {equity ? money(equity.pnl) : "unavailable"} ·{" "}
            {account.history.filter((r) => r.closed).length} closed
          </p>
        </>
      )}
      {evidence && <Ask e={evidence} />} {error && <p role="alert">{error}</p>}
      {marks.error && <p role="alert">{marks.error.message}</p>}
      <button onClick={() => void marks.refresh()}>Refresh marks</button>
      <label>
        Paper portfolio view
        <select value={view} onChange={(e) => setView(e.target.value)}>
          <option>List</option>
          <option>Cards</option>
        </select>
      </label>
      {!positions.length && <p>Henüz açık sanal pozisyonun yok.</p>}
      {visible.map((p) => {
        const mark = marketFor(p),
          v = valuation(p, mark, clock || undefined);
        const body = (
          <>
            <h3>
              {p.title} · {p.direction}
            </h3>
            <p>
              {p.type === "perpetual"
                ? value(p.notional) +
                  " notional · " +
                  value(p.collateral) +
                  " collateral · " +
                  p.leverage +
                  "x"
                : "Owned " +
                  value(p.quantity) +
                  " tokens · Avg entry " +
                  (p.basis / p.quantity).toFixed(6)}
            </p>
            <p>
              Value {v ? money(v.value) : "unavailable"} · Unrealized{" "}
              {v ? money(v.pnl) : "unavailable"} virtual USDC
            </p>
            <button onClick={() => setDetail(detail === p.id ? "" : p.id)}>
              Position details
            </button>
            <button onClick={() => setClose(p.id)}>Preview close</button>
            {detail === p.id && (
              <p>
                Opened {new Date(p.openedAt).toISOString()} ·{" "}
                {p.type === "perpetual"
                  ? "Entry " +
                    value(p.entry) +
                    " · Base units " +
                    value(p.quantity) +
                    " · Margin exhaustion caps loss"
                  : "Expiry " +
                    (mark?.type === "prediction"
                      ? mark.expiry
                      : "unavailable") +
                    " · Resolution " +
                    (mark?.type === "prediction"
                      ? mark.resolution
                      : "unavailable") +
                    " · Marginal valuation excludes exit fees"}{" "}
                · Mark{" "}
                {v?.forced
                  ? "margin exhausted at observed mark"
                  : (v?.price ?? "unavailable")}{" "}
                · {mark?.provenance.source} · {mark?.provenance.network} ·{" "}
                {mark?.provenance.observedAt}
              </p>
            )}
          </>
        );
        return view === "Cards" ? (
          <Swipe
            key={p.id}
            label="Paper position card"
            left={() => setClose(p.id)}
            right={() => setDetail(p.id)}
          >
            {body}
          </Swipe>
        ) : (
          <article key={p.id} className="panel">
            {body}
          </article>
        );
      })}
      {view === "Cards" && positions.length > 1 && (
        <button onClick={() => setIndex(index + 1)}>Next position</button>
      )}
      {selected && (
        <PaperTicket
          key={selected.id}
          type={selected.type}
          market={selected.market}
          position={selected}
        />
      )}
      <h3>İşlem makbuzları</h3>
      {!account?.history.length && <p>İlk sanal işleminin makbuzu burada görünecek.</p>}
      {account?.history
        .slice()
        .reverse()
        .slice(0, 15)
        .map((r) => (
          <p key={r.id}>
            {r.quote.intent.action} {r.quote.intent.direction} · {r.quote.title}{" "}
            · Miktar {value(r.quantity)} · Fiyat {r.quote.price.toFixed(6)} ·
            Fee {value(r.quote.fee)} · Realized {money(r.realized)} ·{" "}
            {r.forced ? "Simulated margin exhaustion · " : ""}
            {r.quote.intent.copy
              ? "Copied " +
                r.quote.intent.copy.wallet +
                " · Source " +
                r.quote.intent.copy.sourceId +
                " · "
              : ""}
            {r.id} · {new Date(r.time).toISOString()} ·{" "}
            {r.quote.provenance.source} · {r.quote.provenance.network} · Quote{" "}
            {new Date(r.quote.observedAt).toISOString()} ·{" "}
            {r.risk?.classification}
          </p>
        ))}
      <details>
        <summary>Özkaynak ve hesap hareketleri</summary>
        {account?.snapshots.length === 1 && <p>Initial funding only.</p>}
        {account?.snapshots.slice(-12).map((s, i) => (
          <p key={i}>
            {s.time ? new Date(s.time).toISOString() : "Initial"} · Equity{" "}
            {s.equity === null ? "unavailable" : money(s.equity)} · Cash{" "}
            {money(s.balance.cash)} · Reserved {money(s.balance.reserved)}
          </p>
        ))}
        {account?.ledger.slice(-12).map((l) => (
          <p key={l.id}>
            {l.id} · Cash change {money(l.cash)} · Reserve change{" "}
            {money(l.reserved)} · Realized {money(l.realized)} · Ücret{" "}
            {money(l.fees)}
          </p>
        ))}
      </details>
      <button onClick={() => setReset(true)}>Reset paper account</button>
      {reset && (
        <div role="dialog" aria-label="Reset paper account">
          <p>
            Reset local simulation to 1,000 virtual USDC and clear paper
            history?
          </p>
          <button onClick={() => void resetAccount()}>
            Confirm paper reset
          </button>
          <button onClick={() => setReset(false)}>Cancel</button>
        </div>
      )}
      {status && <p role="status">{status} {status.startsWith("Sanal işlem kaydedildi") && <Link href="/portfolio">Pozisyonu ve makbuzu gör ↗</Link>}</p>}
    </section>
  );
}
export function VelocityPaperMarkets() {
  const { mode } = usePreferences();
  const { markets, error } = useMarketMarks([], mode !== "mainnet-read-only");
  const [selected, setSelected] = useState("");
  const m =
    markets.find(
      (m): m is PerpetualMarket => m.id === selected && m.type === "perpetual",
    ) ?? (markets[0] as PerpetualMarket | undefined);
  if (mode === "mainnet-read-only") return null;
  return (
    <section className="market-workspace velocity-workspace">
      <h2>Market Match · Velocity</h2>
      <p>
        Velocity verileri salt okunur. Protokoller arası karşılaştırma kullanılamıyor.
      </p>
      {error && <p role="alert">{error.message}</p>}
      {m ? (
        <>
          <label>
            Velocity market
            <select value={m.id} onChange={(e) => setSelected(e.target.value)}>
              {markets.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>
          <dl className="ledger-metrics"><div><dt>Oracle · dUSDT</dt><dd>{m.oraclePrice}</dd></div><div><dt>Son işlem · dUSDT</dt><dd>{m.lastFill}</dd></div></dl>
          <p>Funding {m.fundingQuotePerBase} dUSDT/base at{" "}
            {new Date(m.fundingTime * 1000).toISOString()}
          </p>
          <p>
            {m.provenance.source} · {m.provenance.network} ·{" "}
            {m.provenance.observedAt} · {m.status}. Executable price, venue
            fees, slippage and depth unavailable.
          </p>
          <Intel e={marketEvidence(m)} />
          {mode === "paper" && (
            <PaperTicket key={m.id} market={m.id} type="perpetual" />
          )}
        </>
      ) : (
        <p>Awaiting Velocity data.</p>
      )}
    </section>
  );
}
