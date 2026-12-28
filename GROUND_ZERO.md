# .light Ground Zero — development checkpoint 01
Base: trycord/.light master, 620c6c3edc7521daf9afce12dccfcb8975735b75.
This is a staging checkpoint, not a finished production replacement.

## What changed
- The HTTP application is independently composable (server/app.js); the entrypoint coordinates startup, graceful shutdown, and non-overlapping background tasks.
- /next is a new public homepage preview with the live product catalogue.
- /console is a separate responsive, Trycord-branded control centre. Uses the existing real APIs for accounts, service lists, actual telemetry, logs, commands, files, backups, configuration, deployments, tickets, invoices and orders. Advanced workflows and old links still use the existing fully featured UI.
- Both login endpoints share the same MFA verification and failure counter; enabled MFA cannot be silently replaced. The old login also accepts a code.
- Payment-required orders cannot be retried/provisioned as paid without a recorded payment; order retry is tenant-scoped. Crypto checkout uses the correct module; exact atomic amounts, fresh successful transfers, destination checks and ambiguous-payment rejection replace approximate matching.
- Invalid node-token headers no longer skip the rate limit. Node tokens are hidden from node listings and ordinary updates. Integrated node heartbeat expires.
- The example administrator password is removed.
- Old database schemas, API routes, runtime packages, Shade, public commercial pages and private Trycord assets are retained.

## Run locally
Apply the ZIP's file paths to a separate checkout of the base revision. Set a new unique bootstrap admin password, isolated database and DATA_DIR in your test environment. Install using npm ci; run npm start. Visit /next and /console. Existing / and /login remain unchanged for compatibility.

## Validation
npm ci succeeded with Node 24, 174 packages, native SQLite available. Control-plane startup and HTTP health returned 200 using disposable SQLite. Unit and reconstruction tests: 11 passed, zero failed. No live payments, real node operations or production deployment were attempted. Chromium is not available in this execution environment (installed launcher has no browser executable); actual desktop and phone browser validation is pending.

## Before replacing master or production
- Obtain actual Shade Docker node and exercise create/start/stop/restart, file and backup operations, deployment, recovery, provisioning idempotency, remote nodes and resource isolation.
- Complete dashboard parity: dedicated per-runtime product panels, native domain setup, configuration forms for each package, billing subscription and invoice workflows, full ticket conversations, admin node operations and complete checkout UX. Existing routes remain accessible in the meantime, not replaced with simulated controls.
- Finish real browser E2E and mobile accessibility/visual checks.
- Review historical billing transactions, durable payment reconciliation, session revocation and legacy MFA recovery; validate Stripe and crypto with sandbox fixtures. Ambiguous transfers require operator review.
- Review all existing authorization and rate-limit paths, backup/migration and rollback procedures, and establish security regression coverage before release.
- Keep production deployment separate. Do not copy test accounts or data into production.

## Checkpoint 02 — 27 December 2026
A cumulative staged update, not a production release.

- Shade commands are serialized per service. Unknown execution outcomes are retained as uncertain rather than re-running potentially destructive operations. Results require the assigned authenticated node and a claimed operation; duplicate completion is idempotent.
- Provisioning reserves fresh-node CPU, memory and disk capacity, commits the paid order's service, subscription and queue entry together, records actual assigned ports, and supports a bounded retry on explicit provisioning failure.
- Domain ownership uses TXT verification, protects reserved aliases and existing DNS records, keeps tunnel credentials private, and waits for assigned host ports. Legacy shared routes are retained, but new automatic wildcard fallback is disabled.
- Checkout rejects conflicting payment methods; credit debits and records are atomic. Paid subscriptions cannot be enabled directly without checkout.
- The new console has real order timelines, ticket replies, invoice data, package-aware configuration application, DNS instructions, and administrative Shade registration/draining/operation status. Legacy advanced workflows are still available.
- Added HTTP/SQLite integration coverage for command ordering, uncertain outcomes, tenant isolation, provisioning and paid retries, payment methods, domains, and support conversations.

Validation: 32 tests passed, zero failed, Node 24.24.0, disposable SQLite fixtures. No production data was used. Actual Docker/Shade, live payment and Cloudflare providers, visual browser/mobile tests, and remaining product-specific dashboard parity are not verified. Do not merge/deploy this checkpoint as production-ready. No live changes were made.

## Checkpoint 03 — 28 December 2026
Cumulative checkpoint 02 recovered and included, plus the following changes:

- Durable node requests are FIFO per workload, including equal creation timestamps. Polls skip blocked workload queues so unrelated services continue; a new index supports the eligibility query. Requests that time out before a node claims them are cancelled atomically; already-claimed requests retain their execution state and report that their outcome may be unknown.
- The Minecraft Java game console uses local RCON in the supported itzg Minecraft Java image. Game commands and shell commands have separate controls, no new exposed port, validated single-line arguments, bounded command output, and independent ownership and container identity checks. This does not yet support jar-installed Java packages or Bedrock; these retain the explicitly labelled container terminal. Existing RCON settings are not changed.
- Configuration and command audits no longer copy raw environment values or arbitrary shell commands into audit details.
- Regression tests cover FIFO, equal-time ordering, starvation, cancellation, command argument validation, image checks, cross-tenant access, native command dispatch and node response handling.

Validation: 35 tests passed (unit, setup, reconstruction, control workflows and provisioning), no failures, isolated SQLite and mock node results. Syntax and whitespace checks passed. Browser launch was attempted, but the installed Chromium launcher has no browser binary. The actual Docker runtime, game console, jar-installed native Minecraft console, mobile rendering and real payment/cloud providers remain unverified. No production service or Trycord repository was edited.
