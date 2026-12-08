import { Connection } from "@solana/web3.js";
import type { Provenance } from "@/lib/domain";

const DEVNET_GENESIS = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
export const rpcOverride = Boolean(process.env.SOLANA_DEVNET_RPC_URL?.trim());
let verified: { connection: Promise<Connection>; expires: number } | undefined;

export function devnet() {
  if (verified && verified.expires > Date.now()) return verified.connection;
  const connection = verifyDevnet();
  verified = { connection, expires: Date.now() + 60_000 };
  void connection.catch(() => {
    if (verified?.connection === connection) verified = undefined;
  });
  return connection;
}

async function verifyDevnet() {
  const connection = new Connection(process.env.SOLANA_DEVNET_RPC_URL?.trim() || "https://api.devnet.solana.com", {
    commitment: "confirmed",
    disableRetryOnRateLimit: true,
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(12_000), cache: "no-store" }),
  });
  const genesis = await connection.getGenesisHash();
  if (genesis !== DEVNET_GENESIS) throw new Error("RPC genesis is not Solana devnet.");
  return connection;
}

export function provenance(source: string, time = Date.now(), ttl = 15_000): Provenance {
  return {
    source,
    network: "solana-devnet",
    observedAt: new Date(time).toISOString(),
    freshness: "live",
    staleAt: new Date(time + ttl).toISOString(),
  };
}

export function upstreamError(error: unknown, scope: string) {
  if (error instanceof Error && error.message === "RPC genesis is not Solana devnet.") return error.message;
  if (error instanceof Error && /429|too many requests/i.test(error.message)) return "Devnet RPC rate limit reached. Wait before retrying.";
  return scope + " unavailable. Check the devnet RPC and retry.";
}


