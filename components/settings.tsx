"use client";

import { useState, useSyncExternalStore } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import {
  modes,
  type Check,
  type Mode,
  type PerpetualMarket,
  type Provenance,
} from "@/lib/domain";
import { usePreferences } from "@/lib/preferences";
import { getJson, Source } from "./market-inspector";
import { modeLabels } from "./navigation";

interface Status {
  checks: Record<
    "rpc" | "predictSdk" | "discovery" | "quote" | "velocitySdk",
    Check
  >;
  network: string;
  missingEnvironment: string[];
  velocity:
    | { error: string }
    | { markets: PerpetualMarket[]; provenance: Provenance };
}

const checkLabels = {
  rpc: "RPC",
  predictSdk: "PREDICT SDK",
  discovery: "PREDICT discovery",
  quote: "Quote availability",
  velocitySdk: "Velocity SDK",
};

const subscribeHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getServerSnapshot = () => false;

export function StatusPanel() {
  const { publicKey, connecting } = useWallet();
  const { mode } = usePreferences();
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    getHydratedSnapshot,
    getServerSnapshot,
  );
  const status = useQuery({
    queryKey: ["devnet-status"],
    queryFn: ({ signal }) => getJson<Status>("/api/status", signal),
    enabled: mode !== "mainnet-read-only",
    staleTime: 15_000,
  });
  return (
    <section className="panel">
      <h2>Connection status</h2>
      <p>Selected mode · {modeLabels[mode]}</p>
      <p>
        Wallet ·{" "}
        {connecting
          ? "Connecting"
          : publicKey
            ? publicKey.toBase58()
            : "Disconnected"}
      </p>
      {mode === "mainnet-read-only" ? (
        <p>
          Protocol status is available for devnet data in paper or devnet mode.
        </p>
      ) : (
        <>
          <button
            disabled={hydrated && status.isFetching}
            onClick={() => void status.refetch()}
          >
            Refresh checks
          </button>
          {status.isFetching && (
            <p role="status">Checking devnet integrations…</p>
          )}
          {status.error && <p role="alert">{status.error.message}</p>}
          {status.data && (
            <dl>
              <dt>RPC network</dt>
              <dd>{status.data.network}</dd>
              <dt>Environment</dt>
              <dd>
                {status.data.missingEnvironment.join(", ") ||
                  "RPC override configured"}
              </dd>
              {Object.entries(status.data.checks).map(([key, check]) => (
                <div key={key}>
                  <dt>{checkLabels[key as keyof typeof checkLabels]}</dt>
                  <dd>
                    {check.state} · {check.detail}
                  </dd>
                </div>
              ))}
              <dt>Velocity markets</dt>
              <dd>
                {"error" in status.data.velocity ? (
                  status.data.velocity.error
                ) : status.data.velocity.markets.length ? (
                  <>
                    <ul>
                      {status.data.velocity.markets.map((market) => (
                        <li key={market.id}>
                          {market.title || market.id} · {market.status} · cached
                          oracle {market.oraclePrice} · last fill{" "}
                          {market.lastFill || "unavailable"} dUSDT · last
                          funding {market.fundingQuotePerBase} dUSDT per base
                          unit (
                          {market.fundingTime
                            ? new Date(market.fundingTime * 1000).toISOString()
                            : "timestamp unavailable"}
                          )
                        </li>
                      ))}
                    </ul>
                    <Source
                      key={status.data.velocity.provenance.observedAt}
                      value={status.data.velocity.provenance}
                    />
                  </>
                ) : (
                  "No configured market accounts found."
                )}
              </dd>
            </dl>
          )}
        </>
      )}
    </section>
  );
}

export function SettingsPanel() {
  const { mode, update } = usePreferences();
  const wallet = useWallet();
  const [error, setError] = useState("");
  const [burner, setBurner] = useState("");
  const [creating, setCreating] = useState(false);

  async function configureBurner() {
    setError("");
    setCreating(true);
    try {
      const { prepareBurner } = await import("@/lib/burner");
      setBurner(prepareBurner());
    } catch {
      setError("The browser could not prepare local burner storage.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleWallet() {
    setError("");
    try {
      if (wallet.connected) await wallet.disconnect();
      else await wallet.connect();
    } catch {
      setError("Wallet connection failed or was declined.");
    }
  }

  return (
    <>
      <section className="panel">
        <h2>Hesap tercihi</h2>
        <label>
          Operating mode
          <select
            value={mode}
            onChange={(event) => update({ mode: event.target.value as Mode })}
          >
            {modes.map((option) => (
              <option key={option} value={option}>
                {modeLabels[option]}
              </option>
            ))}
          </select>
        </label>
      </section>
      <section className="panel">
        <h2>Wallet connection</h2>
        <p>
          Connecting shares your wallet address. The selected wallet network is unverified.
        </p>
        {wallet.connected ? (
          <p>{wallet.publicKey?.toBase58()}</p>
        ) : (
          <label>
            Installed wallets
            <select
              value={wallet.wallet?.adapter.name ?? ""}
              onChange={(event) => {
                const chosen = wallet.wallets.find(
                  (item) => item.adapter.name === event.target.value,
                );
                if (chosen) wallet.select(chosen.adapter.name);
              }}
            >
              <option value="">
                {wallet.wallets.length
                  ? "Select wallet"
                  : "No compatible wallet found"}
              </option>
              {wallet.wallets.map((item) => (
                <option key={item.adapter.name}>{item.adapter.name}</option>
              ))}
            </select>
          </label>
        )}
        <button
          disabled={
            !wallet.wallet ||
            wallet.connecting ||
            wallet.disconnecting ||
            (!wallet.connected && mode !== "devnet")
          }
          onClick={() => void toggleWallet()}
        >
          {wallet.connected
            ? "Disconnect"
            : wallet.connecting
              ? "Connecting…"
              : "Connect"}
        </button>
        {mode === "devnet" && (
          <div className="panel">
            <h2>Temporary devnet wallet</h2>
            <p>
              This key stays in this browser. Request test funds in Markets.
            </p>
            <button disabled={creating} onClick={() => void configureBurner()}>
              {creating ? "Preparing…" : "Open temporary wallet"}
            </button>
            {burner && <p>Burner address · {burner}</p>}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
      <StatusPanel />
    </>
  );
}


