export type ExecutionMode = "devnet";
export type PredictionIntent = {
  type: "prediction";
  mode: ExecutionMode;
  wallet: string;
  market: string;
  outcome: "YES" | "NO";
  action: "buy" | "sell" | "claim";
  amount: string;
};
export type TradeIntent =
  | PredictionIntent
  | {
      type: "perpetual";
      mode: ExecutionMode;
      wallet: string;
      market: string;
      direction: "long" | "short";
      size: string;
      leverage: string;
    };
export interface UserPosition {
  market: string;
  wallet: string;
  title: string;
  sol: number;
  usdc: string;
  YES: string;
  NO: string;
  yesPrice: number;
  winner: "YES" | "NO" | null;
}
export interface TradePreview {
  intent: PredictionIntent;
  position: UserPosition;
  input: string;
  out: string;
  min: string;
  fee: string;
  networkFee: number;
  rent: number;
  expires: number;
  timestamp: number;
  wire: string;
  blockhash: string;
  lastValidBlockHeight: number;
  simulationSlot: number;
  outputMint: string;
  impactPercent: number | null;
}
export type TradeExecutionResult =
  | "submitted"
  | "confirming"
  | "confirmed"
  | "failed"
  | "unknown";
export interface TransactionReceipt {
  copy?: import("./social").CopyTradeReceipt;
  signature: string;
  intent: PredictionIntent;
  state: TradeExecutionResult;
  expected?: string;
  minimum?: string;
  outputMint?: string;
  actualReceived?: string;
  networkFee?: number;
  blockhash: string;
  lastValidBlockHeight: number;
}

export function matchingCopyTerms(original: TradePreview, fresh: TradePreview) {
  return (
    (
      [
        "input",
        "out",
        "min",
        "fee",
        "networkFee",
        "rent",
        "outputMint",
      ] as const
    ).every((k) => original[k] === fresh[k]) &&
    (
      ["market", "wallet", "outcome", "action", "amount", "mode"] as const
    ).every((k) => original.intent[k] === fresh.intent[k])
  );
}
export function checkFresh(expires: number, now = Date.now()) {
  if (!(now < expires)) throw new Error("Expired. Prepare a fresh preview.");
}
export function checkFunds(input: bigint, available: bigint) {
  if (input <= 0n || input > available)
    throw new Error("Insufficient input balance.");
}
export function protectedMinimum(output: number, minimum: number) {
  if (
    !Number.isSafeInteger(output * 10000) ||
    !Number.isSafeInteger(minimum) ||
    minimum <= 0 ||
    BigInt(minimum) !== (BigInt(output) * 99n) / 100n
  )
    throw new Error("Invalid protected output.");
}
export const genesis = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
export function checkNetwork(hash: string) {
  if (hash !== genesis) throw new Error("Solana devnet is required.");
}

export function receiptState(
  status: { err: unknown; confirmationStatus?: string } | null,
): TradeExecutionResult {
  if (status?.err) return "failed";
  if (
    status?.confirmationStatus === "confirmed" ||
    status?.confirmationStatus === "finalized"
  )
    return "confirmed";
  return "unknown";
}
export function pendingReceipt(history: TransactionReceipt[]) {
  return history.some((r) =>
    ["submitted", "confirming", "unknown"].includes(r.state),
  );
}
type TokenBalance = {
  owner?: string;
  mint: string;
  uiTokenAmount: { amount: string };
};
export function received(
  before: TokenBalance[],
  after: TokenBalance[],
  owner: string,
  mint: string,
) {
  const total = (balances: TokenBalance[]) =>
    balances
      .filter((b) => b.owner === owner && b.mint === mint)
      .reduce((sum, b) => sum + BigInt(b.uiTokenAmount.amount), 0n);
  return String(total(after) - total(before));
}
export function walletRejected(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    (("code" in error && error.code === 4001) ||
      ("message" in error &&
        /reject|declin|user cancel/i.test(String(error.message))))
  );
}
