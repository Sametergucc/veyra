import { Connection, VersionedTransaction } from "@solana/web3.js";
import { assess, type CopyTradeIntent } from "./social";
import { currentLimits } from "./preferences";
import bs58 from "bs58";
import {
  matchingCopyTerms,
  checkFresh,
  checkNetwork,
  received,
  pendingReceipt,
  receiptState,
  type TradePreview,
  type TransactionReceipt,
} from "./trading";
const prefix = "veyra:devnet:receipt:";
const rpc = new Connection("https://api.devnet.solana.com", {
  commitment: "confirmed",
  disableRetryOnRateLimit: true,
  fetch: (url, init) =>
    fetch(url, { ...init, signal: AbortSignal.timeout(12_000) }),
});
export function receipts(wallet: string): TransactionReceipt[] {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix + wallet + ":"))
    .map((k) => JSON.parse(localStorage.getItem(k)!));
}
function save(r: TransactionReceipt) {
  localStorage.setItem(
    prefix + r.intent.wallet + ":" + r.signature,
    JSON.stringify(r),
  );
}
export async function reconcile(r: TransactionReceipt) {
  await verifyNetwork();
  const result = (
    await rpc.getSignatureStatuses([r.signature], {
      searchTransactionHistory: true,
    })
  ).value[0];
  r.state = receiptState(result);
  if (r.state === "confirmed" && r.outputMint) {
    const tx = await rpc.getTransaction(r.signature, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });
    if (tx?.meta?.preTokenBalances && tx.meta.postTokenBalances) {
      r.actualReceived = received(
        tx.meta.preTokenBalances,
        tx.meta.postTokenBalances,
        r.intent.wallet,
        r.outputMint,
      );
      r.networkFee = tx.meta.fee;
    }
  }
  save(r);
  return r;
}
async function verifyNetwork() {
  checkNetwork(await rpc.getGenesisHash());
}
export async function execute(
  preview: TradePreview,
  sign: (tx: VersionedTransaction) => Promise<VersionedTransaction>,
  active: () => boolean,
  report: (s: string) => void,
  source?: CopyTradeIntent,
) {
  return navigator.locks.request(
    "veyra:devnet:" + preview.intent.wallet,
    { ifAvailable: true },
    async (lock) => {
      if (!lock || pendingReceipt(receipts(preview.intent.wallet)))
        throw new Error(
          "An order is pending. Check its signature in Portfolio.",
        );
      if (!active()) throw new Error("Wallet or mode changed.");
      await verifyNetwork();
      checkFresh(preview.expires);
      if (source) {
        const latest = await fetch("/api/trade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(preview.intent),
          signal: AbortSignal.timeout(10000),
        });
        if (!latest.ok)
          throw Error("Cannot refresh this simulation. Prepare a new preview.");
        const fresh: TradePreview = await latest.json();
        if (!matchingCopyTerms(preview, fresh))
          throw Error(
            "Quote or costs changed. Review and confirm a new preview.",
          );
        if (!active()) throw Error("Wallet or mode changed.");
      }
      const risk = source
        ? assess(source, preview, Date.now(), currentLimits())
        : null;
      if (risk?.blocking.length) throw new Error(risk.blocking.join(" "));
      const tx = VersionedTransaction.deserialize(
        Uint8Array.from(atob(preview.wire), (c) => c.charCodeAt(0)),
      );
      if (
        tx.message.staticAccountKeys[0].toBase58() !== preview.intent.wallet ||
        tx.message.recentBlockhash !== preview.blockhash
      )
        throw new Error("Preview transaction mismatch.");
      const message = tx.message.serialize();
      report("Awaiting wallet signature");
      const signed = await sign(tx);
      if (!active()) throw new Error("Wallet or mode changed.");
      checkFresh(preview.expires);
      if (source) {
        const final = assess(source, preview, Date.now(), currentLimits());
        if (final.blocking.length) throw Error(final.blocking.join(" "));
      }
      const signedMessage = signed.message.serialize();
      if (
        message.length !== signedMessage.length ||
        !message.every((b, i) => b === signedMessage[i])
      )
        throw new Error("Signed message changed.");
      const r: TransactionReceipt = {
        copy:
          source && risk ? { source, risk, timestamp: Date.now() } : undefined,
        signature: bs58.encode(signed.signatures[0]),
        intent: preview.intent,
        outputMint: preview.outputMint,
        expected: preview.out,
        minimum: preview.min,
        state: "submitted",
        blockhash: preview.blockhash,
        lastValidBlockHeight: preview.lastValidBlockHeight,
      };
      save(r);
      try {
        report("Submitted");
        await rpc.sendRawTransaction(signed.serialize(), {
          maxRetries: 0,
          preflightCommitment: "confirmed",
        });
        r.state = "confirming";
        save(r);
        report("Confirming");
        const result = await rpc.confirmTransaction(
          {
            signature: r.signature,
            blockhash: r.blockhash,
            lastValidBlockHeight: r.lastValidBlockHeight,
            abortSignal: AbortSignal.timeout(45_000),
          },
          "confirmed",
        );
        r.state = result.value.err ? "failed" : "confirmed";
      } catch {
        r.state = "unknown";
        save(r);
        await reconcile(r).catch(() => undefined);
      }
      save(r);
      if (r.state === "confirmed") await reconcile(r).catch(() => undefined);
      return r;
    },
  );
}
