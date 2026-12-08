# Veyra

## Phase 6 frontend and installation

Veyra uses a responsive dark interface with desktop navigation and mobile bottom tabs. Press Ctrl+K or Cmd+K to find app sections. Install Veyra from a browser that supports web app installation. The service worker keeps only the shell entry and icon available offline. Trading data always uses the network.

## Phase 5 paper trading

Choose Paper in Settings, then open Markets for PREDICT and Velocity or Discover for a source-backed copy. A new browser paper account starts with 1,000 virtual USDC. Portfolio offers paper and devnet views, card gestures, transaction history, a local ledger and a confirmed reset action. Market Match shows real quote terms and availability by venue. No new environment variables are required. Run npm run smoke:paper against a running server.


## Phase 4 research and risk settings

In Discover, use For You, Latest or Following. Expand Market intelligence to inspect outcome evidence, risks, missing information and observation times. Ask Veyra carries the selected snapshot to Assistant. Markets includes the latest requested size-specific quote when available. Portfolio and trader profiles also provide research context. In Settings or a copy preview, adjust your copy limits and preferred market type.

OpenAI is optional. Set AI_API_KEY and optionally AI_MODEL in .env.local, then restart the server. The default model is gpt-4o-mini. Without credentials the same screens use rule-based explanations. Run npm run smoke:intelligence against the running build.


Veyra supports protected PREDICT YES and NO buys and sells on Solana devnet. Portfolio shows locally recorded trades and current on-chain outcome balances.

In Markets choose a connected extension wallet or the disposable devnet burner. Request test mUSDC and check the SOL balance separately. Choose a side, outcome and amount, then preview and simulate. Review the fee, rent, protected output and expiry before confirming. The browser submits only to public Solana devnet.

Use `npm run smoke:execution` for unsigned simulations. Set VEYRA_SMOKE_URL to the running app and VEYRA_SMOKE_WALLET and VEYRA_SMOKE_MARKET to public devnet addresses with sufficient test balances. Four finalized receipts are recorded in INTEGRATIONS.md.

## Run locally

Use Node 24.x and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Choose **Markets**, select a live PREDICT market, enter an mUSDC amount with up to six decimals, and request a quote. Save it to see it in **Discover**. **Settings** has the mode picker and Wallet Standard connection. **Dashboard** shows the integration checks.

Public Solana devnet works without credentials. Set the optional server-side `SOLANA_DEVNET_RPC_URL` in `.env.local` for another devnet provider. The application verifies the cluster before reading. AI provider credentials are optional.

## Verify

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

With the server running, use `npm run smoke` in a second terminal. It verifies the seven rendered routes, request validation, discovery, the live YES and NO quote paths when an active market exists, and both SDK status checks. Set `VEYRA_SMOKE_URL` for a different server port. See the integration notes for the PowerShell RPC check.

## Project documents

- [Product specification](PROJECT_SPEC.md)
- [Agent instructions](AGENTS.md)
- [Progress and phase plan](PROGRESS.md)
- [Integration evidence](INTEGRATIONS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Demo walkthrough](docs/DEMO.md)
- [Known limitations](docs/KNOWN_LIMITATIONS.md)
- [Environment example](.env.example)

## Phase 3 social trading

Open Social in devnet mode to inspect a public wallet, follow its activity or discover traders from recent PREDICT instructions. In Discover, choose Following and swipe right on a purchase. Enter your own mUSDC amount, simulate and review CopyGuard before confirming. Portfolio links the two transactions. The app needs no new environment variables. Run `npm run smoke:social` against the running app with optional `VEYRA_SMOKE_URL`. [Rehearsal and evidence](docs/DEMO.md)
