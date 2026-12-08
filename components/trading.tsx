"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { formatRaw } from "@/lib/amount";
import { prepareBurner, loadBurner } from "@/lib/burner";
import { RiskSettings } from "./risk-settings";
import { Intel, Ask } from "./intelligence";
import { riskEvidence, type Evidence } from "@/lib/intelligence";
import { execute, receipts, reconcile } from "@/lib/execution-client";
import { usePreferences } from "@/lib/preferences";
import { assess, type CopyTradeIntent } from "@/lib/social";
import { walletRejected } from "@/lib/trading";
import type {
  PredictionIntent,
  TradePreview,
  TransactionReceipt,
  UserPosition,
} from "@/lib/trading";

async function read<T>(response: Response): Promise<T> {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}
function subscribeAddress(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("veyra-wallet", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("veyra-wallet", notify);
  };
}
export function useAddress() {
  const extension = useWallet();
  const burner = useSyncExternalStore(
    subscribeAddress,
    () => localStorage.getItem("veyra:burner-address") || "",
    () => "",
  );
  return {
    extension,
    address: extension.publicKey?.toBase58() || burner,
    enable: () => {
      prepareBurner();
      window.dispatchEvent(new Event("veyra-wallet"));
    },
  };
}
function Balance({ p }: { p: UserPosition }) {
  return (
    <p>
      {p.sol / 1e9} SOL · {formatRaw(p.usdc)} mUSDC · {formatRaw(p.YES)} YES ·{" "}
      {formatRaw(p.NO)} NO
    </p>
  );
}
function explorer(sig: string) {
  return "https://explorer.solana.com/tx/" + sig + "?cluster=devnet";
}
export function Trading({
  market,
  outcome,
  amount,
  claim = false,
  source,
}: {
  market: string;
  outcome: "YES" | "NO";
  amount: string;
  claim?: boolean;
  source?: CopyTradeIntent;
}) {
  const { address, extension, enable } = useAddress();
  const { mode } = usePreferences();
  const { risk: limits } = usePreferences();
  const [action, setAction] = useState<PredictionIntent["action"]>(
    claim ? "claim" : "buy",
  );
  const [preview, setPreview] = useState<TradePreview | null>(null);
  const [status, setStatus] = useState("Idle");
  const [receipt, setReceipt] = useState<TransactionReceipt | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, [address, mode]);
  const pos = useQuery({
    queryKey: ["wallet-position", address, market],
    enabled: mode === "devnet" && !!address,
    queryFn: async () =>
      read<UserPosition>(
        await fetch(
          "/api/trade?" + new URLSearchParams({ wallet: address, market }),
        ),
      ),
  });
  useEffect(() => {
    if (!preview) return;
    const timer = setTimeout(
      () => {
        setPreview(null);
        if (!busy.current) setStatus("Expired. Prepare a fresh preview.");
      },
      Math.max(
        0,
        (source
          ? Math.min(preview.expires, preview.timestamp + limits.age * 1000)
          : preview.expires) - Date.now(),
      ),
    );
    return () => clearTimeout(timer);
  }, [preview, source, limits.age]);
  async function run(work: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    try {
      await work();
    } catch (e) {
      if (source && address) {
        const key = "veyra:notifications:" + address;
        try {
          const items = JSON.parse(localStorage.getItem(key) || "[]");
          items.push({
            id: crypto.randomUUID(),
            text:
              "Copy attempt · " +
              (e instanceof Error ? e.message : "Request failed."),
          });
          localStorage.setItem(key, JSON.stringify(items.slice(-30)));
        } catch {}
      }
      setPreview(null);
      setStatus(
        e instanceof Error
          ? walletRejected(e)
            ? "Rejected by wallet."
            : e.message
          : "Request failed.",
      );
    } finally {
      busy.current = false;
    }
  }
  if (mode !== "devnet") return null;
  if (!address)
    return <button onClick={enable}>Use disposable devnet burner</button>;
  const intent: PredictionIntent = {
    type: "prediction",
    mode: "devnet",
    wallet: address,
    market,
    outcome,
    amount,
    action,
  };
  const current =
    preview &&
    JSON.stringify(intent) === JSON.stringify({ ...intent, ...preview.intent });
  return (
    <section className="panel">
      <h2>Devnet order</h2>
      <p>{address}</p>
      {pos.data && <Balance p={pos.data} />}{" "}
      {pos.error && <p role="alert">{pos.error.message}</p>}
      <button
        onClick={() =>
          void run(async () => {
            const res = await fetch(
              "https://pm-amm-devnet.vercel.app/api/faucet",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ wallet: address, role: "player" }),
              },
            );
            const data = await res.json();
            if (!res.ok || !data.ok)
              throw new Error(
                res.status === 429
                  ? "Faucet rate limited. Retry after the cooldown."
                  : data.error || "Faucet unavailable.",
              );
            await pos.refetch();
            setStatus(
              "Faucet request accepted. Refresh balances after confirmation.",
            );
          })
        }
      >
        Request devnet funds
      </button>{" "}
      <button onClick={() => void pos.refetch()}>Refresh balances</button>
      {!claim && !source && (
        <label>
          Order side
          <select
            value={action}
            onChange={(e) => {
              setPreview(null);
              setAction(e.target.value as PredictionIntent["action"]);
            }}
          >
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
          </select>
        </label>
      )}
      <p>
        {action} {outcome} ·{" "}
        {claim
          ? "winning balance"
          : amount + " " + (action === "buy" ? "mUSDC" : outcome)}
      </p>
      <button
        onClick={() =>
          void run(async () => {
            setPreview(null);
            setReceipt(null);
            setStatus("Fetching quote and simulating");
            const p = await read<TradePreview>(
              await fetch("/api/trade", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(intent),
              }),
            );
            setPreview(p);
            setStatus("Awaiting confirmation");
          })
        }
      >
        Preview and simulate
      </button>
      {current && preview && (
        <div role="dialog" aria-label="Confirm devnet order" className="panel">
          <h2>{preview.position.title}</h2>
          {source && <RiskSettings />}
          {source && <Guard source={source} preview={preview} />}
          <p>
            {action} {outcome} · Input {formatRaw(preview.input)} · Expected{" "}
            {formatRaw(preview.out)} {action === "buy" ? outcome : "mUSDC"} ·
            Minimum {formatRaw(preview.min)}
          </p>
          <p>
            Protocol fee {formatRaw(preview.fee)} mUSDC · Network fee{" "}
            {preview.networkFee} lamports · Account rent {preview.rent} lamports
          </p>
          <p>
            Solana devnet · Simulation passed at slot {preview.simulationSlot}.{" "}
            {claim ? "Redemption at par." : "Slippage tolerance 1%."} Quote{" "}
            {new Date(preview.timestamp).toISOString()} · Expires{" "}
            {new Date(preview.expires).toISOString()}
          </p>
          <p>
            Estimated price impact excluding fees ·{" "}
            {preview.impactPercent === null
              ? "unavailable"
              : preview.impactPercent.toFixed(3) + "%"}
          </p>
          <Balance p={preview.position} />
          <button
            disabled={
              !!source &&
              assess(source, preview, preview.timestamp, limits).blocking
                .length > 0
            }
            onClick={() =>
              void run(async () => {
                setPreview(null);
                const r = await execute(
                  preview,
                  async (tx) => {
                    if (extension.publicKey) {
                      if (!extension.signTransaction)
                        throw new Error("Wallet signing unavailable.");
                      return extension.signTransaction(tx);
                    }
                    const key = loadBurner();
                    if (key.publicKey.toBase58() !== address)
                      throw new Error("Burner changed.");
                    tx.sign([key]);
                    return tx;
                  },
                  () =>
                    mounted.current &&
                    (extension.wallet?.adapter.publicKey?.toBase58() ||
                      localStorage.getItem("veyra:burner-address")) ===
                      address &&
                    (JSON.parse(
                      localStorage.getItem("veyra:preferences:v1") || "{}",
                    ).mode ?? "devnet") === "devnet",
                  setStatus,
                  source,
                );
                setReceipt(r);
                setStatus(r.state);
                await pos.refetch();
              })
            }
          >
            {source ? "Confirm copy transaction" : "Confirm devnet transaction"}
          </button>{" "}
          <button
            onClick={() => {
              setPreview(null);
              setStatus("Idle");
            }}
          >
            Cancel
          </button>
        </div>
      )}
      <p role="status">{status}</p>
      {receipt && <a href={explorer(receipt.signature)}>View devnet receipt</a>}
    </section>
  );
}

export function Portfolio() {
  const { address } = useAddress();
  const { mode } = usePreferences();
  const [version, refresh] = useState(0);
  const q = useQuery({
    queryKey: ["portfolio", mode, address, version],
    enabled: !!address && mode === "devnet",
    queryFn: async () => {
      const history = receipts(address);
      for (const r of history)
        if (
          r.state !== "failed" &&
          (r.state !== "confirmed" || !r.actualReceived)
        )
          await reconcile(r);
      const positions = await Promise.all(
        [...new Set(history.map((r) => r.intent.market))].map(async (market) =>
          read<UserPosition>(
            await fetch(
              "/api/trade?" + new URLSearchParams({ wallet: address, market }),
            ),
          ),
        ),
      );
      return { history, positions };
    },
  });
  if (mode !== "devnet" || !address)
    return (
      <div className="empty-state">
        <strong>Cüzdanını bağla</strong>
        <p>Bakiyeni ve bu tarayıcıdaki işlem kayıtlarını burada görebilirsin.</p>
        <Link href="/settings">Cüzdan ayarlarına git <ArrowUpRight size={13} /></Link>
      </div>
    );
  return (
    <section>
      <p>{address}</p>
      <button onClick={() => refresh((v) => v + 1)}>
        Refresh positions and receipts
      </button>
      {q.error && <p>{q.error.message}</p>}
      {q.isPending && <p>Loading positions…</p>}
      {q.data && !q.data.history.length && (
        <p>No locally recorded transactions for this wallet.</p>
      )}
      {q.data?.positions.map((p) => (
        <article className="panel" key={p.market}>
          <h2>{p.title}</h2>
          <p>{p.market}</p>
          <Balance p={p} />
          <Ask
            e={
              {
                title: p.title,
                summary: "Observed portfolio holdings in this market.",
                observations: [
                  formatRaw(p.YES) +
                    " YES · " +
                    formatRaw(p.NO) +
                    " NO · " +
                    formatRaw(p.usdc) +
                    " mUSDC",
                  ...q.data.history
                    .filter((r) => r.intent.market === p.market)
                    .slice(0, 8)
                    .map(
                      (r) =>
                        r.intent.action +
                        " " +
                        r.intent.outcome +
                        " · " +
                        r.state +
                        " · " +
                        r.signature,
                    ),
                ],
                source:
                  "Devnet wallet balances and local receipts · " + p.wallet,
                network: "solana-devnet",
                quality: "partial",
                observedAt: new Date(q.dataUpdatedAt).toISOString(),
                risks: ["Outcome balances depend on market resolution."],
                missing: [
                  "Lifetime PnL and untracked market exposure unavailable.",
                ],
                events: [],
                supporting: [],
                opposing: [],
              } satisfies Evidence
            }
          />
          <p>
            Estimated outcome value{" "}
            {(
              (Number(p.YES) / 1e6) * p.yesPrice +
              (Number(p.NO) / 1e6) * (1 - p.yesPrice)
            ).toFixed(6)}{" "}
            mUSDC at marginal prices.
          </p>
          {p.winner && BigInt(p[p.winner]) > 0n && (
            <Trading market={p.market} outcome={p.winner} amount="0" claim />
          )}
        </article>
      ))}
      {(q.data?.history ?? receipts(address)).map((r) => (
        <p key={r.signature}>
          {r.intent.action} {r.intent.outcome} · {r.state} ·{" "}
          {r.actualReceived &&
            "received " +
              formatRaw(r.actualReceived) +
              " " +
              (r.intent.action === "buy" ? r.intent.outcome : "mUSDC") +
              " · "}
          <a href={explorer(r.signature)}>{r.signature}</a>
          {r.copy && (
            <span>
              {" "}
              · Copied {r.copy.source.wallet} ·{" "}
              <a href={explorer(r.copy.source.signature)}>
                Original transaction
              </a>{" "}
              · Input {r.intent.amount} mUSDC · Original entry{" "}
              {r.copy.risk.original ?? "unavailable"} · Filled entry{" "}
              {r.actualReceived && BigInt(r.actualReceived) > 0n
                ? (Number(r.intent.amount) * 1e6) / Number(r.actualReceived)
                : "unavailable"}{" "}
              · CopyGuard {r.copy.risk.level} ·{" "}
              {new Date(r.copy.timestamp).toISOString()}
            </span>
          )}
        </p>
      ))}
    </section>
  );
}

function Guard({
  source,
  preview,
}: {
  source: CopyTradeIntent;
  preview: TradePreview;
}) {
  const { risk } = usePreferences();
  const r = assess(source, preview, preview.timestamp, risk);
  return (
    <section>
      <h3>CopyGuard · {r.classification}</h3>
      <Intel e={riskEvidence(r)} />
      <p>
        Entry disadvantage vs limit{" "}
        <meter
          min={0}
          max={Math.max(risk.disadvantage, 0.001)}
          value={Math.max(0, r.disadvantage ?? 0)}
        />{" "}
        {risk.disadvantage}% limit
      </p>
      <p>
        Original entry {r.original?.toFixed(6) ?? "unavailable"} · Current{" "}
        {r.current.toFixed(6)} mUSDC per token including fees · Entry deviation{" "}
        {r.disadvantage?.toFixed(2) ?? "unavailable"}% · Original trade age{" "}
        {Math.floor(r.ageSeconds / 60)} min
      </p>
      {[...r.blocking, ...r.warnings, ...r.missing].map((t) => (
        <p key={t}>{t}</p>
      ))}
    </section>
  );
}

