import { PublicKey, type ParsedTransactionWithMeta } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { predictClient } from "./predict";
import { devnet } from "./rpc";
import { velocitySdk } from "./velocity";
import {
  uniqueActivity,
  type PredictionActivity,
  type TraderProfile,
  type TraderPosition,
} from "../social";

const cache = new Map<
  string,
  { until: number; result: Promise<TraderProfile> }
>();
const transactions = new Map<string, ParsedTransactionWithMeta>();
const sides: Record<string, ["buy" | "sell", "YES" | "NO"]> = {
  usdcToYes: ["buy", "YES"],
  usdcToNo: ["buy", "NO"],
  yesToUsdc: ["sell", "YES"],
  noToUsdc: ["sell", "NO"],
};

async function decode(
  wallet: string,
  tx: ParsedTransactionWithMeta,
  observedAt: number,
  sdk: Awaited<ReturnType<typeof predictClient>>,
) {
  const events: PredictionActivity[] = [];
  if (
    !tx.blockTime ||
    !tx.meta ||
    tx.meta.err ||
    !tx.transaction.message.accountKeys.some(
      (k) => k.signer && k.pubkey.toBase58() === wallet,
    )
  )
    return events;
  for (const [index, ix] of tx.transaction.message.instructions.entries()) {
    if (!("accounts" in ix) || !ix.programId.equals(sdk.programId)) continue;
    const coder = sdk.program.coder.instruction as unknown as {
      decode(
        data: string,
        encoding: "base58",
      ): { name: string; data: { direction?: Record<string, unknown> } } | null;
    };
    const decoded = coder.decode(ix.data, "base58");
    if (!decoded || !["swap", "claimWinnings"].includes(decoded.name)) continue;
    const layout = sdk.program.idl.instructions.find(
      (ins) => ins.name === decoded.name,
    )!;
    const key = (name: string) =>
      ix.accounts[
        layout.accounts.findIndex((a) => a.name === name)
      ]?.toBase58();
    if (
      key("signer") !== wallet ||
      key("collateralMint") !== sdk.collateralMint.toBase58()
    )
      continue;
    const market = key("market");
    if (!market) continue;
    const transfers =
      tx.meta.innerInstructions?.find((group) => group.index === index)
        ?.instructions ?? [];
    let cash = 0n,
      yes = 0n,
      no = 0n;
    for (const inner of transfers) {
      if (!("parsed" in inner) || !inner.programId.equals(TOKEN_PROGRAM_ID))
        continue;
      const { type, info } = inner.parsed;
      if (!/^\d+$/.test(info?.amount)) continue;
      const n = BigInt(info.amount);
      if (type === "transfer") {
        if (info.destination === key("userCollateral")) cash += n;
        if (info.source === key("userCollateral")) cash -= n;
      }
      if (type === "mintTo" || type === "burn") {
        const delta = type === "mintTo" ? n : -n;
        if (info.account === key("userYes") && info.mint === key("yesMint"))
          yes += delta;
        if (info.account === key("userNo") && info.mint === key("noMint"))
          no += delta;
      }
    }
    const side =
      decoded.name === "swap"
        ? sides[Object.keys(decoded.data.direction ?? {})[0]]
        : undefined;
    if (!side && (decoded.name !== "claimWinnings" || (yes >= 0n && no >= 0n)))
      continue;
    const action = side?.[0] ?? "claim",
      outcome = side?.[1] ?? (yes < 0n ? "YES" : "NO");
    const raw = outcome === "YES" ? yes : no;
    const tokens = raw < 0n ? -raw : raw,
      paid = cash < 0n ? -cash : cash;
    const sig = tx.transaction.signatures[0];
    events.push({
      id: sig + "-" + index,
      wallet,
      market,
      outcome,
      action,
      type: "prediction",
      protocol: "PREDICT",
      cash: paid ? String(paid) : null,
      tokens: tokens ? String(tokens) : null,
      entry:
        action === "buy" && cash < 0n && raw > 0n
          ? Number(paid) / Number(tokens)
          : null,
      signature: sig,
      time: tx.blockTime * 1000,
      observedAt,
      source: "Confirmed Solana RPC instruction and SPL movements",
      network: "solana-devnet",
    });
  }
  return events;
}

async function read(wallet: string): Promise<TraderProfile> {
  const rpc = await devnet(),
    sdk = await predictClient(),
    key = new PublicKey(wallet),
    now = Date.now(),
    warnings: string[] = [];
  const sigs = await rpc.getSignaturesForAddress(
    key,
    { limit: 8 },
    "confirmed",
  );
  const events: PredictionActivity[] = [];
  for (const s of sigs.filter((s) => !s.err)) {
    try {
      const tx =
        transactions.get(s.signature) ??
        (await rpc.getParsedTransaction(s.signature, {
          commitment: "confirmed",
          maxSupportedTransactionVersion: 0,
        }));
      if (!tx) {
        warnings.push("Some transaction details are unavailable.");
        continue;
      }
      if (transactions.size >= 128)
        transactions.delete(transactions.keys().next().value!);
      transactions.set(s.signature, tx);
      events.push(...(await decode(wallet, tx, now, sdk)));
    } catch {
      warnings.push(
        "Activity window partially available. Refresh after the RPC cooldown.",
      );
      break;
    }
  }
  const activity = uniqueActivity(events).sort((a, b) => b.time - a.time);
  const positions: TraderPosition[] = [];
  try {
    const balances = await rpc.getParsedTokenAccountsByOwner(key, {
      programId: TOKEN_PROGRAM_ID,
    });
    for (const market of new Set(activity.map((e) => e.market))) {
      const amount = (mint: PublicKey) =>
        String(
          balances.value.reduce(
            (n, a) =>
              a.account.data.parsed.info.mint === mint.toBase58()
                ? n + BigInt(a.account.data.parsed.info.tokenAmount.amount)
                : n,
            0n,
          ),
        );
      const id = new PublicKey(market);
      positions.push({
        type: "prediction",
        market,
        YES: amount(sdk.yesMint(id)),
        NO: amount(sdk.noMint(id)),
      });
    }
  } catch {
    warnings.push("Outcome balances unavailable.");
  }
  try {
    const { sdk: v, config } = await velocitySdk(),
      program = new PublicKey(config.VELOCITY_PROGRAM_ID);
    const id = v.VelocityCore.pdas.getUserAccountPublicKeySync(program, key, 0);
    const info = await rpc.getAccountInfo(id);
    if (info?.owner.equals(program)) {
      const user = v.VelocityCore.decodeUserAccount(info.data);
      if (user.authority.equals(key))
        for (const p of user.perpPositions.filter(
          (p) => !p.baseAssetAmount.isZero(),
        )) {
          const market = v
            .getPerpMarketPublicKeySync(program, p.marketIndex)
            .toBase58();
          positions.push({
            id: id.toBase58() + "-" + p.marketIndex,
            wallet,
            market,
            type: "perpetual",
            protocol: "Velocity",
            direction: p.baseAssetAmount.isNeg() ? "SHORT" : "LONG",
            size: p.baseAssetAmount.abs().toString(),
            entry: null,
            observedAt: now,
            source: "Velocity subaccount 0",
            network: "solana-devnet",
          });
        }
    }
  } catch {
    warnings.push("Velocity subaccount unavailable.");
  }
  return {
    wallet,
    activity,
    positions,
    warnings: [...new Set(warnings)],
    verified: false,
    observedAt: now,
    performance: {
      observedTrades: activity.filter((e) => e.action !== "claim").length,
      realizedPnl: null,
    },
  };
}
export function profile(wallet: string) {
  const hit = cache.get(wallet);
  if (hit && hit.until > Date.now()) return hit.result;
  if (cache.size >= 48) cache.delete(cache.keys().next().value!);
  const result = read(wallet).catch(async (error) => {
    if (!hit) throw error;
    const previous = await hit.result;
    if (Date.now() - previous.observedAt > 180000) throw error;
    return {
      ...previous,
      warnings: [
        ...new Set([
          ...previous.warnings,
          "RPC unavailable. Showing stale wallet observations from " +
            new Date(previous.observedAt).toISOString(),
        ]),
      ],
    };
  });
  cache.set(wallet, { until: Date.now() + 20000, result });
  return result;
}

let discovery:
  | {
      until: number;
      result: Promise<{ wallets: string[]; observedAt: number }>;
    }
  | undefined;
export function recentTraders() {
  if (discovery && discovery.until > Date.now()) return discovery.result;
  const result = (async () => {
    const rpc = await devnet(),
      sdk = await predictClient(),
      wallets = new Set<string>();
    const recent = await rpc.getSignaturesForAddress(
      sdk.programId,
      { limit: 4 },
      "confirmed",
    );
    for (const item of recent.filter((s) => !s.err)) {
      const tx =
        transactions.get(item.signature) ??
        (await rpc.getParsedTransaction(item.signature, {
          commitment: "confirmed",
          maxSupportedTransactionVersion: 0,
        }));
      if (!tx) continue;
      for (const signer of tx.transaction.message.accountKeys.filter(
        (key) => key.signer,
      )) {
        const address = signer.pubkey.toBase58();
        if ((await decode(address, tx, Date.now(), sdk)).length)
          wallets.add(address);
      }
    }
    return { wallets: [...wallets], observedAt: Date.now() };
  })();
  discovery = { until: Date.now() + 60000, result };
  return result;
}
