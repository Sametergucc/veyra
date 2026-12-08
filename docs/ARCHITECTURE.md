# Architecture decision

Use one Next.js App Router process with TypeScript route handlers. Keep the wallet and gestures in client components. Keep provider credentials, protocol reads, transaction preparation and AI requests server-side. Use npm and one locked web3.js v1 resolution. Load the perps SDK only on server routes that need it.

| Boundary | Owns |
|---|---|
| Domain | Market discriminated as PerpetualMarket or PredictionMarket, provenance, TraderProfile, TraderPosition, TradeIntent, TradeQuote, RiskAssessment, MarketInsight |
| Protocol adapters | Discovery, executable quote, transaction construction, receipt and account refresh. Advertise capabilities per market and network. |
| Application services | CopyGuard, deterministic feed ranking, Market Match, notifications, portfolio and paper ledger |
| Persistence | UserPosition and PaperPosition, closed fills, WatchlistItem, preferences, Notification and TransactionResult reconciliation |
| Presentation | Dashboard, Discover, Markets, Social, Portfolio, Assistant and Settings share the same quote and position views |

Every snapshot carries source, observed time, network, market type, availability and freshness. Carry money over JSON as decimal strings. Parse to integer raw units using mint decimals. Convert to SDK number parameters only after checking exact safe-integer range and bounding intermediate math. Treat cash, collateral, token quantities and leverage as distinct units.

## From card to receipt

1. Inspect a sourced position. A swipe or button opens a new intent with user-selected amount and leverage where applicable.
2. Fetch a size-specific quote. Compare prices in the same units. For a positive original entry E and executable price Q, signed disadvantage is (Q − E) / E for a long and (E − Q) / E for a short. For a prediction buy, compare the price per token of the same outcome. Report fees separately and avoid counting fees twice.
3. CopyGuard checks age, liquidity, slippage, fees, collateral, leverage, funding and protocol-specific liquidation data. List missing inputs. Block execution on stale or incomplete required inputs and hard-limit violations.
4. Present the final quote, expiry, minimum output and risk reasons. Recheck at confirmation, simulate on devnet, then ask the wallet to sign the reviewed transaction. Bind the intent to the wallet, cluster, market, amounts and unique submission ID.
5. Persist the signature as soon as available. After a timeout, reconcile that signature and blockhash validity before authorizing a replacement. Only a confirmed successful receipt advances the chain portfolio. Refresh balances and notify once.

## Storage and trust

Use IndexedDB transactions for the local paper ledger, balances and history. Key records by mode and wallet or anonymous profile. Each fill has a unique intent ID. Credit 1,000 virtual USDC once at initialization. Open, close and confirmed reset update balances and history atomically. Report model assumptions for fees, funding and liquidation. Treat devnet accounts as authoritative after browser reload.

For wallet verification, issue a one-use, expiring nonce bound to domain, address and session. Verify the signed message and consume the challenge atomically on the server. A local single-instance store suffices for the demo. Move challenges and public profiles to shared storage before claiming multi-instance or cross-device support.

Send the assistant a bounded, validated snapshot and source references. Treat retrieved text as data. Validate structured responses, include missing facts, and fall back to a labeled deterministic explanation. The assistant has no signing capability.

## Implemented Phase 1 boundaries

app/api exposes devnet snapshots and quotes. lib/server verifies the RPC genesis, checks PREDICT accounts and translates protocol SDK models into shared DTOs. Discovery is coalesced and cached for 15 seconds. Quote requests re-read the selected account. The client uses TanStack Query for loading, refresh and error state, and displays quote and market freshness separately. Preferences, including the saved devnet market IDs, use a versioned browser storage adapter. The future paper ledger still calls for transactional storage.
