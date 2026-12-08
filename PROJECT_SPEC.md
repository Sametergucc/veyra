# VEYRA — MASTER PROJECT INSTRUCTIONS

## 1. Your Role

Act as a senior full-stack engineer, Solana blockchain developer, AI application engineer, and hackathon-focused product architect.

You are responsible for building a functional MVP called Veyra for the Solana Perps and Prediction Markets Hackathon.

Your objective is to ship a working, impressive, technically credible product within a very limited hackathon development window.

Do not overengineer. Do not build unnecessary enterprise infrastructure. Prioritize functionality, reliable integrations, clean architecture, and an excellent end-to-end demo.

This is a hackathon MVP, not a production financial platform.

## 2. Product Vision

Veyra is an AI-powered social trading and market discovery platform built on Solana.

It combines:

- Perpetual trading
- Prediction markets
- Social trading
- Swipe-based trade discovery
- Manual copy trading
- AI-powered market intelligence
- Personalized market discovery
- Risk-aware trade execution
- Trader analytics
- Paper trading
- Portfolio management
- Cross-protocol market comparison

The swipe interaction is only one feature of the product. Do not design the entire product as a Tinder clone.

The application must have its own original identity as a next-generation AI-powered social trading platform.

## 3. Hackathon Context

Official hackathon:

https://hackathons.solana.com/hackathons/perps-and-prediction-markets

Hackathon name: Solana Perps and Prediction Markets.

Total advertised prize pool: $51,000, including the $50,000 main track and $1,000 sponsor investment.

Submission deadline: December 8, 2026, at 4 PM ET.

Main track judging partners include World, Phoenix, Phantom, and Solflare.

The project should address multiple relevant hackathon areas:

- Perpetual trading
- Prediction markets
- Trading tools
- AI agents
- Risk infrastructure
- Consumer applications
- Social trading

The PREDICT pm-AMM integration should be a meaningful, functional part of the product rather than a decorative integration.

The sponsor evaluates actual usage, on-chain activity, integration depth, product functionality, narrative, and standalone potential.

Never fabricate traction, users, trading volume, transaction signatures, or protocol integrations.

## 4. Mandatory Research

Before implementing protocol integrations, read and verify the following official resources.

### Prediction Markets

https://predict-pm-amm.dev/

https://predict-pm-amm.dev/hackathon.md

https://github.com/sparkfun-labs/pm-amm

https://pm-amm-devnet.vercel.app/

Read the complete hackathon builder kit.

Use the official @pm-amm/sdk package and its documented examples.

Investigate the official quickstart, burner wallet implementation, quote helpers, faucet, market creation, outcome token trading, market resolution, and claiming mechanisms.

### Perpetual Trading

https://docs.drift.trade/

https://github.com/drift-labs/protocol-v2

https://solana.com/developers/templates/drift-hello-world

https://phoenix.trade/

Verify the current operational status of the selected protocol and its SDK.

Prefer an officially supported, functioning devnet or test environment.

Do not assume that a documented protocol is currently operational.

If Drift cannot provide a working integration, investigate an active Solana perpetual protocol with an accessible SDK or documented API.

Record the selected protocol and the reasons for the decision.

### Infrastructure

https://solana.com/docs

https://www.helius.dev/docs

https://docs.orbitflare.com/

https://docs.pyth.network/

https://github.com/solana-labs/wallet-adapter

Use official documentation and real SDK examples.

Never invent SDK methods, API endpoints, program IDs, token addresses, transaction formats, or response schemas.

## 5. Development Philosophy

Follow these rules throughout the project:

1. Working functionality is more important than architectural perfection.
2. Use existing protocols and SDKs instead of building financial infrastructure from scratch.
3. Avoid custom Solana programs unless absolutely necessary.
4. Build a modular monolithic application.
5. Use a single repository.
6. Avoid microservices, Kubernetes, Redis, complex queues, and unnecessary infrastructure.
7. Implement the simplest reliable solution first.
8. Every major feature should have a functional MVP version.
9. Keep advanced functionality behind feature flags if necessary.
10. Do not spend early phases polishing the frontend.
11. Do not create placeholder buttons that pretend to execute transactions.
12. Do not silently replace failed live integrations with fake data.
13. Use explicit loading, empty, unavailable, and error states.
14. Prefer official SDKs and maintained libraries.
15. Keep dependencies minimal and compatible.
16. Preserve working functionality when implementing new phases.
17. Do not rewrite the entire application unnecessarily.
18. Run build, lint, type checking, and relevant tests after each phase.
19. Document blockers and incomplete functionality honestly.
20. Never claim a feature is complete without verifying it.

## 6. Technology Stack

Preferred stack:

- Next.js with App Router
- TypeScript
- React
- Tailwind CSS
- shadcn/ui
- Motion or Framer Motion
- Lucide React
- TanStack Query
- Zustand where lightweight global state is necessary
- Zod for runtime validation
- Lightweight Charts or Recharts
- Solana-compatible wallet integration
- @pm-amm/sdk
- Verified perpetual protocol SDK
- Helius or OrbitFlare RPC
- Pyth or protocol-native oracle data
- Server-side AI API integration

For persistence, prefer Supabase if credentials are available.

Otherwise, use a simple local persistence adapter for the MVP, with clear documentation about deployment limitations.

Do not introduce a database dependency that prevents the application from running locally.

Use a compatible stable Node.js version and one package manager.

Verify package compatibility before installing dependencies, especially Solana Web3, Anchor, wallet adapters, and protocol SDKs.

## 7. Application Structure

Build the following application sections:

### Dashboard

- Market overview
- Trending perpetual markets
- Trending prediction markets
- Recent trader activity
- AI market briefing
- Portfolio summary
- Relevant risk alerts

### Discover

- Personalized card-based discovery feed
- Perpetual market cards
- Prediction market cards
- Trader position cards
- Market filtering
- Swipe interactions
- AI insights
- Copy, pass, save, and inspect actions

### Markets

- Perpetual and prediction market tabs
- Search and filtering
- Market details
- Live or timestamped market data
- Price charts
- Trading panels
- Market comparison

### Social

- Trader discovery
- Verified wallet profiles
- Follow and unfollow
- Recent positions
- Historical performance
- Trader activity feed
- Copy trade history

### Portfolio

- Open positions
- Closed positions
- Realized and unrealized PnL
- Risk exposure
- Position management
- Paper and devnet mode separation

### AI Assistant

- Market research
- Source-grounded summaries
- Risk explanations
- Bullish and bearish arguments
- Position explanations
- Natural-language market search

### Settings

- Wallet connection
- Trading mode
- Risk preferences
- Favorite markets
- Notification preferences
- Data source status

## 8. Core Feature Requirements

### A. Unified Trading Engine

Support two distinct market types.

Perpetual markets:

- LONG and SHORT positions
- Market prices
- Position size
- Collateral
- Leverage
- Funding information
- Liquidation information
- Open and close position flows
- Transaction status

Prediction markets:

- YES and NO outcome tokens
- Market probability
- Market expiry
- Outcome token prices
- Market liquidity
- Buy and sell outcome tokens
- Market rules
- Resolution information
- Claiming winnings when supported

Create a unified interface for discovery and order previews, while preserving the differences between these market types.

Never treat prediction tokens as leveraged perpetual positions.

### B. Social Swipe Trading

Display recent trader positions as interactive cards.

Each card should include:

- Trader name
- Wallet address
- Wallet verification status
- Market type
- Asset or event
- Position direction
- Entry price
- Current executable quote
- Position age
- Position size when available
- Leverage when available
- Performance statistics when verifiable
- AI risk summary

Interaction rules:

- Swipe right: open copy trade preview.
- Swipe left: dismiss the opportunity.
- Save: add to watchlist.
- Inspect: open detailed market and trader information.
- Counter: optionally preview an opposite position.

A swipe must never directly execute a financial transaction.

Copying a trade creates an independent position owned by the current user.

Do not automatically copy the original trader's collateral, leverage, or position size.

### C. AI Market Cards

Generate concise, structured AI summaries using real available data.

Include:

- Market overview
- Relevant recent developments
- Bullish or YES-supporting arguments
- Bearish or NO-supporting arguments
- Key risks
- Important upcoming events
- Data sources
- Analysis timestamp
- Data freshness
- Missing information

Do not invent news, prices, sources, or probabilities.

AI output should be informational, not an autonomous trading decision.

Use validated structured JSON responses.

If AI is unavailable, provide a clearly labeled deterministic market summary.

### D. CopyGuard

CopyGuard is the primary risk-aware trade preview system.

Before copying a position, evaluate:

- Original trader entry price
- Current executable quote
- Entry price deviation
- Direction-adjusted entry disadvantage
- Position age
- Estimated fees
- Estimated slippage
- User-selected position size
- User-selected leverage
- Available collateral
- Liquidation risk when applicable
- Funding costs when applicable
- Market liquidity
- Data freshness
- Trader risk history when available

Use deterministic calculations for numerical risk checks.

Use AI only to explain the calculated results.

For LONG positions, a higher current entry can represent a worse entry.

For SHORT positions, a lower current entry can represent a worse entry.

Do not use the same unsigned percentage interpretation for both directions.

Provide:

- Risk level
- Risk reasons
- Missing data warnings
- Original entry versus current entry comparison
- User-controlled risk limits
- Explicit transaction confirmation

Never calculate a fake liquidation price when protocol-specific information is unavailable.

Block devnet execution when required data is missing, quotes are stale, or user-defined hard limits are violated.

### E. Smart Feed

Implement a simple, explainable ranking system.

Rank cards using:

- Followed traders
- Favorite assets
- Selected market categories
- Preferred market types
- Position freshness
- Available liquidity
- Risk preferences
- Data availability

Do not optimize for trading frequency, compulsive engagement, or financial losses.

Use deterministic weighted ranking for the MVP.

Do not build a complex recommendation model.

### F. Verified Traders

Allow users to prove ownership of a Solana wallet through message signing.

Verification must use a nonce and expiration where applicable.

A verified wallet means ownership has been demonstrated. It does not mean the person is trustworthy, profitable, or a verified celebrity.

Display available on-chain statistics:

- Trade count
- Realized PnL
- Win rate
- Maximum drawdown
- Average leverage
- Trading history

Only calculate statistics from sufficient historical data.

Display unavailable statistics as unavailable rather than generating fake values.

Allow following public wallet addresses without falsely attributing real-world identities.

### G. Paper Trading

Provide a functional simulation mode.

Starting balance: 1,000 virtual USDC.

Support:

- Simulated perpetual positions
- Simulated prediction positions
- Copying trades
- Opening and closing positions
- Virtual balances
- Realized and unrealized PnL
- Estimated fees
- Position history
- Resetting the simulation

Paper trading must use real or explicitly labeled fixture market data.

Clearly disclose simplified execution, funding, and liquidation assumptions.

Never confuse paper trades with actual blockchain transactions.

### H. Swipe Portfolio

Display open positions using interactive cards.

Actions:

- Swipe left: preview closing the position.
- Swipe right: inspect position details.
- Swipe up: inspect risk and position settings.

All state-changing actions require explicit confirmation.

Include a conventional list or table view as an alternative.

### I. Market Match

Compare compatible markets across available protocols.

Compare:

- Executable quote
- Trading fees
- Estimated slippage
- Funding rate
- Available liquidity
- Estimated total execution cost

For prediction markets, only compare events with equivalent outcome definitions, resolution rules, and expiry conditions.

If only one protocol is available, show its quote breakdown and clearly indicate that cross-protocol comparison is unavailable.

Do not invent a second protocol.

### J. AI Assistant

Provide a simple conversational research assistant.

It should understand the current market, trader, or position context.

Example questions:

- What are the risks of this position?
- Why is the current entry different from the trader's entry?
- What factors support the YES outcome?
- What are the opposing arguments?
- Explain this funding rate.
- Explain my portfolio exposure.

The assistant must not execute trades.

### K. Notifications

Implement a simple in-app notification system.

Notify users about:

- New positions from followed wallets
- Closed trader positions when detectable
- Market resolution
- Transaction confirmation
- Failed transactions
- Important risk conditions

Avoid complex push notification infrastructure during the hackathon.

## 9. Solana Integration Requirements

Use Solana devnet for all blockchain execution in the hackathon MVP.

Mainnet transaction execution must remain disabled.

Mainnet read-only market data may be used if supported and clearly labeled.

Keep paper, devnet, and mainnet read-only data isolated.

Implement:

- Wallet connection
- Wallet disconnection
- Network identification
- Balance fetching
- Transaction simulation where supported
- Transaction signing
- Transaction confirmation
- Transaction failure handling
- Explorer links
- Account refresh after confirmation

Never expose private keys, API secrets, or server credentials.

Never request a user's seed phrase.

Never automatically execute real-money transactions.

## 10. PREDICT pm-AMM Integration

Use the official hackathon kit as the source of truth.

The documented devnet program ID is:

GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y

The documented devnet mock USDC mint is:

3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ

Mock USDC decimals: 6.

Verify these constants against the latest official documentation before use.

SDK package:

@pm-amm/sdk

Official faucet:

POST https://pm-amm-devnet.vercel.app/api/faucet

Investigate and reuse the official resources:

- https://predict-pm-amm.dev/quickstart/index.cjs
- https://predict-pm-amm.dev/quickstart/package.json
- https://predict-pm-amm.dev/burner/burner.ts
- https://predict-pm-amm.dev/burner/useBurnerWallet.ts
- https://predict-pm-amm.dev/burner/README.md
- https://predict-pm-amm.dev/helpers/pm-amm-helpers.ts

Implement real prediction market discovery, quotes, and outcome token trading.

Use official quote calculations and minimum-output protection.

Verify token decimals and raw amount conversions.

Use an optional devnet-only burner wallet to make the judging experience easy.

Never reuse the burner wallet implementation for mainnet funds.

Respect faucet rate limits.

Do not create fake on-chain transactions.

## 11. Data Architecture

Create shared domain types for:

- Market
- PerpetualMarket
- PredictionMarket
- TraderProfile
- TraderPosition
- TradeIntent
- TradeQuote
- RiskAssessment
- UserPosition
- PaperPosition
- TransactionResult
- MarketInsight
- Notification
- WatchlistItem

Use discriminated unions where market-specific behavior differs.

Every market data object should identify:

- Source
- Network
- Timestamp
- Market type
- Data availability
- Whether the data is live, delayed, or a fixture

Keep protocol-specific SDK logic inside adapters.

Avoid coupling UI components directly to protocol SDK internals.

## 12. Security and Reliability

- Validate all external input.
- Keep API keys server-side.
- Use environment variables.
- Provide .env.example without secrets.
- Prevent duplicate transaction submission.
- Validate amounts and decimals.
- Check network and token mint before execution.
- Enforce slippage and quote expiration limits.
- Handle rejected wallet signatures.
- Handle RPC timeouts and rate limits.
- Clean up subscriptions.
- Never trust AI-generated transaction instructions.
- Treat external news and market text as untrusted data.
- Prevent prompt injection from retrieved content.
- Do not use floating-point arithmetic for raw token amounts.

## 13. UI Requirements

During backend phases, build simple functional screens only.

A dedicated frontend phase will handle visual design.

The final product should be:

- Dark-mode-first
- Professional
- Modern
- Responsive
- Mobile-friendly
- Desktop-friendly
- Visually distinctive
- Accessible
- Suitable for a premium financial application

Do not use excessive gradients, glassmorphism, generic AI dashboard layouts, or unnecessary animations.

Use meaningful motion for swipe cards, transitions, and interaction feedback.

Do not sacrifice financial information clarity for aesthetics.

## 14. Project Documentation

Create and maintain:

- AGENTS.md
- PROJECT_SPEC.md
- PROGRESS.md
- INTEGRATIONS.md
- README.md
- .env.example
- docs/ARCHITECTURE.md
- docs/DEMO.md
- docs/KNOWN_LIMITATIONS.md

AGENTS.md must contain persistent instructions for future coding agents.

PROGRESS.md must include:

- Completed phases
- Working features
- Incomplete features
- Current blockers
- Important files
- Tests executed
- Build status
- Next recommended task

INTEGRATIONS.md must document verified SDK versions, official documentation, network status, available functionality, and integration limitations.

## 15. Phase Execution Protocol

Do not implement the entire project in one session.

Execute only the phase requested by the user.

Before starting each phase:

1. Read AGENTS.md.
2. Read PROJECT_SPEC.md.
3. Read PROGRESS.md.
4. Inspect the existing repository.
5. Identify relevant working functionality.
6. Produce a short implementation plan.
7. Implement the requested phase.
8. Run relevant tests.
9. Fix errors introduced by the phase.
10. Update documentation.

Do not stop after merely describing what should be implemented.

Actually modify the project files.

At the end of each phase, report:

- What was implemented
- What was verified
- What remains incomplete
- Which files were changed
- Required environment variables
- How to run and test the functionality
- Any blockers
- Recommended next phase

## 16. Definition of Done

The hackathon MVP should demonstrate the following end-to-end journey:

1. User opens Veyra.
2. User enters paper mode or connects a devnet wallet.
3. User discovers a perpetual or prediction market.
4. User discovers a trader's position.
5. User inspects AI market intelligence.
6. User swipes to preview copying a trade.
7. CopyGuard evaluates the trade.
8. User selects the position amount.
9. User explicitly confirms the trade.
10. The application executes a paper trade or supported devnet transaction.
11. The portfolio updates.
12. The user can inspect or close the position.
13. Actual blockchain transactions include verifiable explorer links.

At least one meaningful prediction market transaction must work end to end on Solana devnet.

A working perpetual devnet integration is a major goal. If unavailable, clearly disclose the limitation and preserve the functioning paper-trading workflow.

## 17. Initial Task — Phase 0 Only

Start by inspecting the repository.

Research the official hackathon documentation and SDK resources.

Verify package compatibility and current protocol availability.

Decide on the simplest feasible architecture.

Create the project specification, persistent agent instructions, integration notes, architecture document, and phased implementation plan.

Identify technical risks and propose practical fallback strategies.

Do not spend time on final frontend design.

Do not implement unrelated features.

Do not ask unnecessary questions. Make reasonable, reversible technical decisions and document them.

Only request user input when a missing credential, permission, or irreversible decision genuinely blocks progress.

Begin Phase 0 now.

## 18. Approved Phase 1 scope

The Veyra foundation uses seven App Router routes, a desktop sidebar and mobile bottom navigation. Phase 1 covers real devnet prediction discovery and protected buy quotes, read-only Velocity preparation, wallet connection, an optional local burner address, persistent mode and saved-market preferences, and a developer status panel. Paper and mainnet read-only show their own availability states. Phase 2 adds explicit transaction preparation and execution only for verified devnet capabilities.
