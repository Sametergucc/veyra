# Risks and fallback decisions

## Phase 6 installability

Browser installation depends on HTTPS or localhost support in the browser. The supplied vector icons include a maskable-capable app mark but browser and platform artwork support varies. The service worker only covers the shell entry and icon. Trading data needs a live network connection.

## Phase 5 simulation scope

Paper persistence belongs to the browser profile and origin. Losing browser data or changing origins starts a new simulation. A fresh quote and explicit confirmation are required for every fill. Velocity live execution, actual trading fees, funding charges and market impact simulation are unavailable. The oracle is a protocol snapshot, and a stale or missing mark makes aggregate valuation unavailable. The margin-loss cap applies when the user confirms a close. PREDICT paper valuation uses marginal prices and full settlement requires a verified winner. Velocity paper copy requires an observed public trader position. The rehearsal verified manual LONG and SHORT, while the live copy used a confirmed PREDICT fill. Settlement math was tested with fixtures and did not consume live positions. Mainnet portfolio and comparable cross-protocol quotes remain unavailable. The optional AI provider still needs an authenticated rehearsal.


## Phase 4 intelligence coverage

No external news service is configured. Prices, reserves and directional payoff definitions cannot establish independent evidence for a real-world event. Velocity exposes dated observations and remains read-only. Research uses the selected snapshot and the chat retains up to 20 question-answer pairs while mounted. Questions are answered against that snapshot. The provider selects relevant verified statements and does not produce free-form market forecasts. Missing credentials, quota and provider errors use labelled rule-based output. Research limits and caches are per process. Wallet histories still cover eight signatures. These constraints preclude lifetime performance estimates.


## Phase 3 social coverage

Polling runs in an open page at one-minute intervals. Each wallet scan covers eight recent signatures. Public program discovery examines four recent signatures per request and can legitimately return zero supported traders. Rate limits or pruned transaction details can leave a partial history. Direct PREDICT instructions and matching SPL movements determine displayed fills. Current outcome balances cover markets seen in that window. Historical trade cards show the original transaction even after a trader sells. Complete cost basis, ranking, lifetime PnL and win rate are unavailable.

Velocity positions use subaccount zero when present. Perpetual previews are informational. Live claim detection and a non-empty Velocity trader position still need a qualifying wallet. Extension signing needs a manual rehearsal. Local follows, saved trades, notifications and copy receipts belong to the browser origin. Ownership proofs expire after 24 hours or a server restart. Counter-position previews, editable profiles and global indexing were deferred.

## Phase 2

Burner buys and sells on both outcomes have finalized devnet receipts. The claim path awaits a resolved winning-position rehearsal. Extension signing needs a manual test. Portfolio tracks markets traded through this browser origin and reads current associated token accounts. Historical entry prices and PnL remain unavailable. A pending or unknown receipt blocks a second submission until reconciled. Private RPC overrides apply to server-side reads and simulation. Browser signing and confirmation use public devnet.

Velocity exposes market observations. Execution, collateral deposits, leverage, liquidation and PnL remain unavailable. The SDK and devnet funding constraints are recorded in INTEGRATIONS.md. Mainnet and paper modes have no signing path.

| Condition | Product behavior |
|---|---|
| Devnet RPC throttles or account scans grow | Batch known accounts, poll at least 15 seconds apart, pause hidden tabs, back off on 429. Expose last observation time and disable stale execution. Use a configured server-side RPC when available. |
| PREDICT discovery yields expired pools | Filter by layout, mint, usable liquidity, expiry and resolution. Show an empty state. Prepare a builder-owned devnet market with clear rules for rehearsal. |
| Faucet throttles or omits SOL | Display retry time, retain the same wallet and allow a pre-funded devnet wallet. |
| Velocity market is paused, unquotable or lacks accessible collateral | Keep perps paper-only. Optional read-only sources must identify network and timestamps. |
| Only one executable venue | Display its size-specific breakdown. Prediction comparison requires equivalent outcomes, rules and expiry. |
| Wallet lacks message signing or history is sparse | Support ordinary browsing. Mark ownership or unsupported statistics unavailable. |
| Absent AI key or invalid model response | Produce the deterministic summary with source and timestamp. |
| Local persistence or hosting is ephemeral | Paper state belongs to this browser. Shared profiles and server-side challenges need durable shared storage for multi-instance deployment. |
| Deadline limits scope | Prioritize the protected PREDICT swap, portfolio receipt and manual paper-copy loop. Defer polish and additional venues. |

Phase 0 establishes read-only deployment evidence. Wallet signing, faucet access, a fresh quote, usable liquidity, confirmation, settlement and SDK bundling still require integration tests.

## Phase 1 availability

The Markets screen exposes devnet discovery and unsimulated buy quotes. Market accounts provide the title, expiry and resolution state. Event-specific resolution criteria require separately sourced metadata. Marginal prices and accrued reserves describe the curve, while the amount-specific quote includes fees and expected output. Quotes expire after 15 seconds or at market expiry, whichever comes first.

Paper ledger, mainnet feeds, trader data, AI, wallet funding and signed execution are pending. Browser preferences and saved accounts stay on the current origin and browser. The optional burner stores a disposable key in local storage and displays its public address. Browser extensions and third-party code with origin access can read local storage, so use the burner exclusively on devnet.

The Velocity 0.27.0 Node entry loads a native Yellowstone gRPC dependency that has no published Windows x64 binding in the pinned dependency release. The adapter uses the package's published browser entry on the server for JSON-RPC reads. Native gRPC and Velocity execution were outside this phase.

## Faz 7 demo sınırları

Sanal hesap ve takipler tarayıcı profili ve site adresine bağlıdır. Cihazlar arası hesap senkronizasyonu ayrı bir ürün işidir. Temiz Chrome profilinde cüzdan eklentisi bulunmadı. Eklentili kullanıcı profiliyle devnet bağlantısı, ret, onay ve makbuz provası gerekiyor. ADB fiziksel telefon göstermedi. Mobil sonuçlar dokunmatik emülasyona aittir. İki prova cüzdanında Velocity teminat mintinin harcanabilir bakiyesi sıfırdı. PREDICT prova piyasası henüz çözülmemişti. Bu nedenle Velocity açılış/kapanışı ve PREDICT tahsilatı için uygun hesapla ayrıca doğrulama gerekir.

Node 24 ile strict peer kurulumunda npm audit 15 orta ve 10 yüksek bulgu bildirdi. Etkilenen geçişli bağımlılıkların kullanım yolları ve yükseltme seçenekleri ayrıca incelenmelidir.
