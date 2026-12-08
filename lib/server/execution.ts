import { CU, PROTOCOL_DAO } from "@pm-amm/sdk";
import {
  AccountLayout,
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
  unpackAccount,
  unpackMint,
} from "@solana/spl-token";
import {
  ComputeBudgetProgram,
  PublicKey,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { parseAmount } from "../amount";
import {
  checkFunds,
  protectedMinimum,
  type PredictionIntent,
  type TradePreview,
  type UserPosition,
} from "../trading";
import { predictClient } from "./predict";
import { devnet } from "./rpc";
import { marketState, minOutput, quoteSwap } from "./vendor/pm-amm-helpers";

export async function accounts(wallet: string, market: string) {
  const signer = new PublicKey(wallet);
  const id = new PublicKey(market);
  const c = await devnet();
  const sdk = await predictClient();
  const account = await sdk.fetchMarket(id);
  if (
    !account ||
    !account.collateralMint.equals(sdk.collateralMint) ||
    !account.yesMint.equals(sdk.yesMint(id)) ||
    !account.noMint.equals(sdk.noMint(id))
  )
    throw new Error("Unsupported market or mint.");
  const mints = [sdk.collateralMint, account.yesMint, account.noMint];
  const atas = mints.map((m) => getAssociatedTokenAddressSync(m, signer));
  const data = await c.getMultipleAccountsInfo([
    sdk.programId,
    signer,
    ...mints,
    ...atas,
  ]);
  if (!data[0]?.executable) throw new Error("PREDICT program unavailable.");
  const balances = mints.map((m, i) => {
    const mint = unpackMint(m, data[2 + i]);
    if (!mint.isInitialized || mint.decimals !== 6)
      throw new Error("Unsupported token decimals.");
    const info = data[5 + i];
    if (!info) return 0n;
    const token = unpackAccount(atas[i], info);
    if (!token.owner.equals(signer) || !token.mint.equals(m) || token.isFrozen)
      throw new Error("Invalid wallet token account.");
    return token.amount;
  });
  const state = marketState(account);
  const position: UserPosition = {
    wallet,
    market,
    title: Buffer.from(account.name).toString().replace(/\0+$/, ""),
    sol: data[1]?.lamports ?? 0,
    usdc: String(balances[0]),
    YES: String(balances[1]),
    NO: String(balances[2]),
    yesPrice: state.price,
    winner:
      state.winner === "yes" ? "YES" : state.winner === "no" ? "NO" : null,
  };
  return { signer, id, c, sdk, account, mints, position };
}

export async function prepare(intent: PredictionIntent): Promise<TradePreview> {
  const { signer, id, c, sdk, account, mints, position } = await accounts(
    intent.wallet,
    intent.market,
  );
  const claim = intent.action === "claim";
  const timestamp = Date.now();
  const expires = Math.min(
    timestamp + 15_000,
    claim ? Infinity : account.endTs.toNumber() * 1000,
  );
  const now = Math.floor(timestamp / 1000);
  if (
    claim
      ? !account.resolved || position.winner !== intent.outcome
      : account.resolved ||
        account.winningSide !== 0 ||
        account.startTs.toNumber() > now ||
        expires <= timestamp ||
        marketState(account).lEff <= 0
  )
    throw new Error("Market does not support this action.");
  const input = claim
    ? BigInt(position[intent.outcome])
    : BigInt(parseAmount(intent.amount));
  const buy = intent.action === "buy";
  checkFunds(input, BigInt(buy ? position.usdc : position[intent.outcome]));
  if (input > BigInt(Number.MAX_SAFE_INTEGER))
    throw new Error("Input exceeds SDK precision.");
  const direction = buy
    ? intent.outcome === "YES"
      ? "usdcToYes"
      : "usdcToNo"
    : intent.outcome === "YES"
      ? "yesToUsdc"
      : "noToUsdc";
  const quote = claim
    ? { out: Number(input), fee: 0, avgPrice: 1 }
    : quoteSwap(account, direction, Number(input), now);
  const minimum = claim ? quote.out : minOutput(quote);
  if (!claim) protectedMinimum(quote.out, minimum);
  const pairs = mints.map((mint) => ({ mint, owner: signer }));
  if (!claim)
    for (const owner of [account.authority, PROTOCOL_DAO])
      pairs.push({ mint: mints[0], owner });
  const atas = pairs.map(({ mint, owner }) =>
    getAssociatedTokenAddressSync(mint, owner, true),
  );
  const existing = await c.getMultipleAccountsInfo(atas);
  const instructions = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: CU.HEAVY }),
  ];
  const missing = new Set<string>();
  pairs.forEach(({ mint, owner }, i) => {
    if (!existing[i] && !missing.has(atas[i].toBase58())) {
      missing.add(atas[i].toBase58());
      instructions.push(
        createAssociatedTokenAccountIdempotentInstruction(
          signer,
          atas[i],
          owner,
          mint,
        ),
      );
    }
  });
  const params = { signer, market: id, collateralMint: mints[0] };
  instructions.push(
    claim
      ? await sdk.ix.claimWinnings({ ...params, amount: Number(input) })
      : await sdk.ix.swap({
          ...params,
          direction,
          amountIn: Number(input),
          minOutput: minimum,
          creatorAuthority: account.authority,
        }),
  );
  const latest = await c.getLatestBlockhash();
  const msg = new TransactionMessage({
    payerKey: signer,
    recentBlockhash: latest.blockhash,
    instructions,
  }).compileToLegacyMessage();
  const tx = new VersionedTransaction(msg);
  const [fee, rentPer] = await Promise.all([
    c.getFeeForMessage(msg),
    c.getMinimumBalanceForRentExemption(AccountLayout.span),
  ]);
  const rent = rentPer * missing.size;
  if (fee.value === null || position.sol < rent + fee.value)
    throw new Error("Insufficient devnet SOL for fees and account rent.");
  const simulation = await c.simulateTransaction(tx, {
    sigVerify: false,
    commitment: "confirmed",
  });
  if (simulation.value.err)
    throw new Error(
      "Simulation failed: " + JSON.stringify(simulation.value.err),
    );
  const marginal =
    intent.outcome === "YES" ? position.yesPrice : 1 - position.yesPrice;
  const executionPrice = buy
    ? (Number(input) - quote.fee) / quote.out
    : (quote.out + quote.fee) / Number(input);
  const impactPercent =
    claim || marginal <= 0
      ? null
      : (100 * (buy ? executionPrice - marginal : marginal - executionPrice)) /
        marginal;
  return {
    intent,
    position,
    impactPercent,
    outputMint: (buy
      ? mints[intent.outcome === "YES" ? 1 : 2]
      : mints[0]
    ).toBase58(),
    input: String(input),
    out: String(quote.out),
    min: String(minimum),
    fee: String(quote.fee),
    networkFee: fee.value,
    rent,
    timestamp,
    expires,
    wire: Buffer.from(tx.serialize()).toString("base64"),
    ...latest,
    simulationSlot: simulation.context.slot,
  };
}
