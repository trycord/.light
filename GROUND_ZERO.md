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
