# Integration evidence · 7 December 2026

## Phase 6 PWA behavior

The web manifest uses standalone display with Veyra SVG icons and a dark theme. The service worker caches the application entry and icon only. API responses, market quotes, wallet balances, trade previews and risk assessments always bypass caching. Offline navigation falls back to the app entry shell and does not promise offline trading.

## Phase 5 simulation assumptions

PREDICT paper buys and sales use the existing verified devnet market account, six-decimal collateral and official size-specific quote helper. Input on buys and net output on sales already include the fee. The ledger records the fee for reporting without charging it again. Paper positions use a weighted cost basis. Each sale assigns floor(cost basis × quantity sold / quantity owned) and preserves the remainder. Confirmed resolution uses the same verified collateral mint and an explicit on-chain winning side. Settlement credits one virtual USDC per winner and zero per losing token. [Builder kit](https://predict-pm-amm.dev/hackathon.md)

Velocity paper fills use the observed positive cached oracle from an active devnet market account. Notional equals collateral × integer leverage of 1–5. Base quantity equals notional divided by entry, rounded down to six decimals. LONG PnL uses quantity × (mark − entry) and SHORT reverses the difference. Entry and exit apply a simulated 10 bp fee to notional. Unrealized perpetual PnL includes the estimated exit fee. Funding and market impact are excluded. At close the returned collateral plus PnL is floored at zero, and the exit fee is capped at the remaining equity. This educational margin-exhaustion model applies on explicit close.

Ledger amounts use integer millionths. Each operation reconciles cash + reserved collateral + open prediction basis = initial funding + realized PnL. A named browser Web Lock serializes edits across tabs and one localStorage write commits the complete state. Quote IDs are local and single-use. Reset rotates the account identifier to invalidate outstanding previews. Equity snapshots are recorded at funding and fills. Aggregate equity is unavailable whenever a current position mark is missing.

Market Match exposes PREDICT outcomes, liquidity, dated expected/minimum output and fees, plus Velocity oracle, last fill and observed funding. There is no matching instrument across these adapters. Equivalence for future adapters requires an explicit underlying and settlement definition, or the same event, resolution rules, expiry and outcome definitions.


## Phase 4 evidence and model access

PREDICT pool accounts, confirmed wallet fills, simulated quotes, Velocity market observations and local copy receipts supply the research context. The OpenAI server adapter sends bounded question and evidence strings to Chat Completions. The model selects evidence indices using strict JSON Schema. Zod checks indices and bounds before any text is displayed. Veyra supplies the numeric values, sources and classification. There are no model tools. The adapter caps live requests at 20 per minute per process, times out after eight seconds and deduplicates identical requests for 30 seconds. Provider errors and invalid selections return a labelled rule-based answer. No runtime API key was available during verification. [Model](https://developers.openai.com/api/docs/models/gpt-4o-mini) · [Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)

CopyGuard divides fee-inclusive input raw units by acquired outcome raw units. Both assets use six decimals. For sales the comparable value uses net cash proceeds per token sold. Positive disadvantage means a higher acquisition price for a buy or long, or lower proceeds/entry for a sale or short. The copy path supports buys. Defaults allow 100 mUSDC per copy, 5% worse entry, 1% slippage and 15 seconds of quote age. The execution adapter also caps expiry at market end. A tighter slippage setting blocks the protocol's fixed 1% quote. Copy confirmation repeats the simulation, compares the economic terms, and checks the current limits before signing and after signature return.

For You adds 40 points for a followed wallet, 30 for a saved item or market, 20 for an explicitly preferred market type, and up to 10 for freshness decaying linearly over one day. Ties use recency and identifier. Latest orders by observed time for market snapshots and chain time for trades. The bounded wallet reader can retain a labelled prior observation for up to three minutes after an RPC failure.


## Phase 3 social integration evidence

The PREDICT IDL decodes direct swap directions and claim instructions. The scanner matches signer and collateral mint, then attributes inner SPL transfers, burns and mints to the same instruction. A confirmed purchase's fee-inclusive unit price uses the observed collateral debit divided by outcome tokens minted. A missing fill stays unavailable. The two controlled wallets produced distinct confirmed YES purchases. [Original](https://explorer.solana.com/tx/YbXasCzzAxMMoZm2SHh6JUtqGoUDnKCJFM5uK9uhjjrju98Ci6tmGbUPfrACUU5GeCE4uPtj7LCedXR9qPiNPUv?cluster=devnet) · [Copy](https://explorer.solana.com/tx/5PDqFha9ocXbxzsZQffRmQaCZihA7nBxNE2NRc3A1bjSqtryG3fmmMAwVRvXQVbMefXTVBjVgVDR6GDxWWs83V6r?cluster=devnet) · [PREDICT source](https://github.com/sparkfun-labs/pm-amm) · [Solana transaction RPC](https://solana.com/docs/rpc/http/gettransaction)

The existing Velocity decoder reads the configured devnet authority's subaccount zero. Motion 15.0.1 provides the gesture layer. No additional indexer, AI key or paid service is required.

## Phase 2 finalized PREDICT swaps

Chrome signed with disposable wallet `E6fapf1EyLvYcDVUH1Fm94kDuxeBduf96VqY6AwwKZkg` on market `5rLRmseuxS1Y8KcDBbJR77ogjJhLWin9C7i36xye2Giy`. The PREDICT faucet supplied 1,000 mUSDC. The app blocked the first preview with zero SOL. RPC airdrop returned code 410, then the user supplied 5 devnet SOL. Every order had a fresh simulation, 1% protected minimum and explicit browser confirmation. Independent finalized transaction reads showed successful execution with a 5,000 lamport network fee each.

| December 7 UTC | Order | Expected output | Minimum | Actual output | Actual fee (mUSDC) | Receipt |
|---|---|---:|---:|---:|---:|---|
| 19:53:55 | Buy YES for 0.1 mUSDC | 0.289583 | 0.286687 | 0.289158 YES | 0.002000 | [530573848](https://explorer.solana.com/tx/3HeURRnRJDWL1Q7Rmw69gqmxQNqm5b942NHAuCkCwGGeou7wGWHn6t9sPZE4kqnUpXuSu1irR6jPJBNT1sPgzitc?cluster=devnet) |
| 19:54:12 | Buy NO for 0.1 mUSDC | 0.148295 | 0.146812 | 0.148077 NO | 0.002000 | [530573919](https://explorer.solana.com/tx/2yABa1rgHVHxfurFe6aoWbBAFH58m9QaJ5ukuFkZ3dnSkVfmrLQHYPnmrRAGC8zxZmJdcPW9gD1vVYVzvzvWt54U?cluster=devnet) |
| 19:54:18 | Sell 0.1 YES | 0.033259 | 0.032926 | 0.033119 mUSDC | 0.000675 | [530573942](https://explorer.solana.com/tx/as6G7XH1MgXVFvKvFYaDrDHvcZsT2nG19nzat2JmWH1mrG1pWaZwCpXXGQVzgB7PGfwGBPwrgU2f5GPX1jKkpiB?cluster=devnet) |
| 19:54:55 | Sell 0.1 NO | 0.064881 | 0.064232 | 0.064741 mUSDC | 0.001321 | [530574096](https://explorer.solana.com/tx/5wVbpaHgLouK5BDBQLYcFi5HApg37hWcoB6xgNqaWdHXY1MH1jfsYo1WicDeFTRarKgMnpy3b7QKi7cgGWH8LnaM?cluster=devnet) |

| Account snapshot | SOL | mUSDC | YES | NO |
|---|---:|---:|---:|---:|
| Before first swap | 5 | 1000 | 0 | 0 |
| After YES buy | 4.998486050 | 999.9 | 0.289158 | 0 |
| After NO buy | 4.998481050 | 999.8 | 0.289158 | 0.148077 |
| After YES sell | 4.998476050 | 999.833119 | 0.189158 | 0.148077 |
| After NO sell | 4.998471050 | 999.897860 | 0.189158 | 0.048077 |

Velocity's Windows Node entry requires an unavailable Yellowstone gRPC binary. Its browser entry supports pure decoders and builders, but throws on AnchorProvider and Program construction. The builders for collateral and orders expect an initialized Anchor Program. The documented TokenFaucet constructor also requires a separate devnet faucet program address absent from the pinned deployment config. No dUSDT deposit, fillable order or open/close receipt was verified. [SDK setup](https://docs.velocity.exchange/developers/velocity-sdk/setup)

## Hackathon scope

The sponsor requires working public code, a demo and a core use of its AMM. The listing shows $50,000 on the main track and a conditional $1,000 sponsor investment. The supplied deadline is December 8 at 4 PM Eastern, midnight entering December 9 in Istanbul. Prioritize a verifiable protected outcome-token swap. [Hackathon listing](https://hackathons.solana.com/hackathons/perps-and-prediction-markets)

## PREDICT prediction markets

Devnet getMultipleAccounts at slot 530566269 returned an executable program at `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y` and an initialized six-decimal SPL mint at `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ`. The reference app returned HTTP 200. A 443-byte program-account scan returned 13,256 addresses. This count includes accounts of unknown status and cannot establish tradable liquidity. [Builder kit](https://predict-pm-amm.dev/hackathon.md) · [Project](https://predict-pm-amm.dev/) · [Source](https://github.com/sparkfun-labs/pm-amm) · [Devnet app](https://pm-amm-devnet.vercel.app/)

Start with filtered discovery and batched reads of selected market addresses. Compute the current accrued state and use the official quoteSwap and minOutput helpers for buys and sells. Distinguish the displayed marginal probability from the executable average price. The helper includes the 2% fee and defaults to 100 bps slippage. Convert the user's limit into the protected minimum and reject zero output. Both outcome accounts are needed for a swap. A quote calculated on idle, unadjusted reserves can fail at execution. [Quote helpers](https://predict-pm-amm.dev/helpers/pm-amm-helpers.ts)

Use the quickstart for provider construction and builder-owned market creation. Its create amount is human units while swap amounts are raw. Resolution is creator-controlled after expiry. Claim only the winning side after resolution. Project-specific rules must identify the resolver and evidence used. [Quickstart](https://predict-pm-amm.dev/quickstart/index.cjs) · [Package manifest](https://predict-pm-amm.dev/quickstart/package.json)

The optional browser burner keeps a disposable devnet key locally. Require opt-in and a separate trade confirmation. The kit documents POST /api/faucet on the reference host with a wallet public key and a one-hour cooldown. Check both balances after a claim because SOL support varies. [Implementation](https://predict-pm-amm.dev/burner/burner.ts) · [React hook](https://predict-pm-amm.dev/burner/useBurnerWallet.ts) · [Burner guide](https://predict-pm-amm.dev/burner/README.md)

## Perpetuals selection

Select Velocity for the first devnet integration attempt. The former Drift docs point to Velocity. The legacy repo redirects to archived-lineage protocol-v2 and the supplied Solana template displays “Template Not Found.” The legacy program still had an executable account at slot 530566343. Its presence alone says nothing about order acceptance. [Drift docs](https://docs.drift.trade/) · [Legacy source](https://github.com/drift-labs/protocol-v2) · [Template](https://solana.com/developers/templates/drift-hello-world)

Velocity documents a distinct deployment and SDK. At slot 530566425 its documented program was executable and its devnet quote mint was initialized with six decimals. Use the SDK's devnet configuration. dUSDT and PREDICT mUSDC require separate balances. Gate execution on decoded active market status, current oracle, accessible collateral, size-specific liquidity and successful simulation, then rehearse opening and closing a position. [SDK setup and addresses](https://docs.velocity.exchange/developers/velocity-sdk/setup) · [Source](https://github.com/velocity-exchange/velocity-v1)

Phoenix publishes a perps API and order-book streams. Its public site showed market data. A supported Solana-devnet order lifecycle was not established during this review. Keep Phoenix as a possible read-only comparison source with network labeling. [Phoenix](https://phoenix.trade/) · [Developer overview](https://www.phoenix.trade/learn/trade-perps-with-api)

## Package choices

| Package | Candidate pin | Evidence and constraint |
|---|---|---|
| @pm-amm/sdk | 0.2.0 | npm peers require web3 ^1.98.4, Anchor core ^1.0.1, SPL Token ^0.4.14 |
| @solana/web3.js | 1.99.0 | Common version for PREDICT, wallet adapter and Velocity. Registry latest 3.2.1 falls outside the peer range. |
| @anchor-lang/core | 1.0.1 | Velocity pins this version. Use CommonJS for raw Node PREDICT probes because of the SDK's Anchor import. |
| @solana/spl-token | 0.4.15 | Satisfies PREDICT. Velocity pins 0.4.13 internally. Verify actual dependency tree. |
| @solana/wallet-adapter-react | 0.15.40 | Requires web3 ^1.99.0 and Node >=20 |
| @velocity-exchange/sdk | 0.27.0 | Node >=20.18. Legacy @drift-labs/sdk 2.163.0-beta.13 declares Node 24.x. |
| next / react / react-dom | 16.5.1 / 19.3.1 / 19.3.1 | App Router candidate. Next declares Node >=20.9 and accepts React 19. |

Use npm and a maintained Node 24 LTS patch for implementation. Local research tools were Node 22.15.1 and npm 10.9.2. Confirm transitive engines, production build, server-side SDK loading and wallet client hydration on the chosen runtime before freezing the lockfile. [PREDICT registry](https://registry.npmjs.org/@pm-amm/sdk/latest) · [Velocity registry](https://registry.npmjs.org/@velocity-exchange/sdk/latest) · [Wallet adapter](https://github.com/solana-labs/wallet-adapter)

## Infrastructure

Start with public devnet RPC. Allow a private Helius or OrbitFlare URL in the server environment when credentials and devnet support are verified. Prefer protocol-native oracle data for valuation. Pyth's current docs describe authenticated data products. Display oracle freshness and keep valuation distinct from an executable quote. [Solana](https://solana.com/docs) · [Helius](https://www.helius.dev/docs) · [OrbitFlare](https://docs.orbitflare.com/) · [Pyth](https://docs.pyth.network/)

## Repeat the read-only deployment check

```powershell
$accounts = @(
  'GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y',
  '3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ',
  'vELoC1audYbSYVRXn1vPaV8Axoa9oU6BYmNGZZBDZ1P',
  'GqmEqYsy8EyvofDpmtFxK8zhYrgWgNokAtYoduQdL7v6'
)
$body = @{jsonrpc='2.0'; id=1; method='getMultipleAccounts'; params=@($accounts, @{encoding='jsonParsed'})} | ConvertTo-Json -Depth 5
Invoke-RestMethod https://api.devnet.solana.com -Method Post -ContentType application/json -Body $body | ConvertTo-Json -Depth 12
```

Inspect the slot, executable flags and parsed mint decimals in account order. Fresh results can differ from this snapshot.

An isolated npm lockfile-only resolution of the complete pinned table passed with strict peer checks and install scripts disabled. On local Node 22.15.1 npm reported EBADENGINE for @pythnetwork/pyth-lazer-sdk@6.0.0, which requires Node 24.x. Use Node 24.x for the combined stack. Runtime imports and the production bundle remain untested.

## Phase 1 runtime evidence

Node 24.23.0 installed the Phase 0 pins with strict peer checks. The production server initialized PREDICT's read-only client and loaded its published math helpers. It verified the full Solana devnet genesis hash and the mUSDC mint's initialized six-decimal configuration for quotes. The public discovery call returned 1,434 funded, active markets in the final smoke run. Results are point-in-time observations.

The live quote test used market `5rLRmseuxS1Y8KcDBbJR77ogjJhLWin9C7i36xye2Giy` with a 1 mUSDC input. All amounts below are raw six-decimal units. These are quote calculations from fresh on-chain state.

| UTC timestamp | Outcome | Input mUSDC | Output tokens | Fee mUSDC | Minimum tokens |
|---|---|---:|---:|---:|---:|
| 2026-12-07T19:36:27.615Z | YES | 1000000 | 2892935 | 20000 | 2864005 |
| 2026-12-07T19:36:27.705Z | NO | 1000000 | 1481782 | 20000 | 1466964 |

The earlier discovery ordering could put an almost-expired market first. The inspector now prioritizes pools with larger accrued reserves on both outcomes. Quotes re-read the selected account and reject expired or otherwise unavailable markets. Browser and API smoke tests used the read-only path. [Tested market on Solana Explorer](https://explorer.solana.com/address/5rLRmseuxS1Y8KcDBbJR77ogjJhLWin9C7i36xye2Giy?cluster=devnet)

The Velocity 0.27.0 Node entry fails to load under Windows x64 because Yellowstone gRPC 6.0.0 does not ship a compatible native binding. The browser entry's `VelocityCore` initializes successfully on Node 24 and exposes a pure decoder and PDA helpers. The adapter used those helpers with one JSON-RPC account batch to decode active SOL-PERP, BTC-PERP and ETH-PERP accounts. It does not establish live oracle readiness or fillability. [Velocity SDK setup](https://docs.velocity.exchange/developers/velocity-sdk/setup)

For a later Velocity devnet rehearsal, fund a disposable devnet wallet with SOL and the documented dUSDT mint, initialize its protocol user account and deposit collateral, then check the selected market's status, oracle freshness, margin and executable liquidity. Prepare and simulate a bounded order, require confirmation before signing, and read the confirmed position. Rehearse closing via a reduce-only order. Access to dUSDT and the full order lifecycle are still unverified. [Deposits and withdrawals](https://docs.velocity.exchange/developers/velocity-sdk/deposits-withdrawals) · [Orders](https://docs.velocity.exchange/developers/velocity-sdk/orders)

## Faz 7 · 8 Aralık 2026

Yerel üretim API'si devnet üzerinde YES alış, NO alış ve YES satışını imzasız simüle etti (slot 530878341, 530878343, 530878345). İki prova cüzdanının Velocity dUSDT mintine ait harcanabilir SPL bakiyesi sıfırdı. Prova piyasası çözüm kontrolünde çözülen piyasalar listesine girmedi. Asistan seçili piyasa için sağlayıcı yapılandırılmadığını belirten kural tabanlı yanıt verdi.

Vercel üretim dağıtımı: https://veyra-five-mauve.vercel.app . İlk dağıtımda harici PREDICT SDK, rpc-websockets 9.3.9 içindeki ESM uuid bağımlılığı nedeniyle sunucusuz ortamda yüklenmedi. Web3 sürüm aralığındaki 9.3.6 sabitlendi. HTTPS üzerinden gerçek piyasa okuma, dört sanal fiyat yönü, kaynak işleme bağlı sanal kopya ve makbuz tekrar doğrulandı.
