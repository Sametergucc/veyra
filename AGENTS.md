# Working on Veyra

Read PROJECT_SPEC.md, PROGRESS.md and INTEGRATIONS.md before changing code. Inspect the worktree, identify existing behavior and state a short plan. Implement only the requested phase. The project specification preserves the original brief, including its historical Phase 0 kickoff. Use the current request and progress log to determine the active phase.

Use one Next.js App Router repository, TypeScript and npm. Keep SDK types behind protocol adapters. Verify package peer ranges, official examples and live cluster state before enabling capabilities. Keep phase-specific dependencies small. Prefer a working vertical slice to visual polish.

Only devnet may sign. Check cluster identity, program, collateral mint, decimals, quote age, available balance, minimum output and risk limits. Require a fresh explicit confirmation after a material quote change. A swipe creates a preview. Copy sizes and leverage belong to the copier. Use integer raw units. Keep keys out of logs, source and server responses.

Preserve source, timestamp, network, availability and fixture labels through every view. Keep paper balances and chain balances separate. Use deterministic risk math and grounded explanations. Never manufacture market history, signatures, integrations or performance metrics.

Run relevant tests, lint, type checking and build when the scripts exist. Record actual results and blockers in PROGRESS.md. Update integration evidence when versions or deployments change. Report changed files, configuration, reproduction steps and the next phase.

## Phase 1 working conventions

Run npm under Node 24.x. Use the server-only protocol adapters for chain data, and validate the devnet genesis before reading trade data. Keep the PREDICT quote helper in lib/server/vendor aligned with the official builder kit. Use the status panel and npm run smoke against a running build to verify integration changes. The browser burner currently prepares a disposable address only.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
