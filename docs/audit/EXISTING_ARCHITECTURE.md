# Existing architecture

## Control plane (`server/`)
Express `app` + `api` Router. `express.json` 12mb + `rawBody`. `trust proxy`. Helmet (CSP off). Request id. `/api` `instrument`, `apiLimiter` (600/min, skip `x-node-token`), `no-store`, `authLimiter`. `LEGACY_REDIRECTS`. Static `public`,`assets`. Clean routes + SPA. `send`. `statusForError`, `friendlyMessage`. `initDb`. `runSchedules` 60s. `crypto-payments.watch` 30s. `reconcileWorkloads` 120s. Graceful shutdown. Single process + DB `floor`. **[V]**

## Persistence (`server/db.js`)
better-sqlite3 WAL FK; `initDb` + additive `migrations` + `LEGACY_COLUMNS` + `INDEXES`. 56+ tables. See `DATABASE_AUDIT.md`. **[V]**

## AuthN / AuthZ (`server/auth.js`, `server/permissions.js`, `server/security.js`, `server/twofactor.js`)
scrypt; JWT HS256 audience/issuer `trycord-light`; `token_version`; `role`; `team_id`; `impersonatedBy`. `requireAuth`, `requireAdmin`, `requireNode`, `requireTeamMember`. `permissionsFor`. `requirePermission`. Sessions table. `register`, `authenticate`. Bootstrap admin. `locked_until`, `failed_logins`. 2FA TOTP + backup. **[V]**

## Provisioning (`server/provisioning.js`, `server/commands.js`, `server/reconcile.js`, `server/api/instances.js`, `server/api/checkout.js`, `server/orders.js`, `server/pricing.js`, `server/packages.js`)
`provisionOrder`; `createOrder`; `markOrderPaid`; `markOrderActive/Failed`; `retryOrder`. `queueCommand`. Node pick. Snapshot. Subscription. Domain. Package. See `PROVISIONING_AUDIT.md`. **[V]**

## Shade (`agent/`)
Docker; `buildContainerConfig`; `createInstance`; scaffold; `packages`; `files`; `games`; `dependencies`; `build`; `backend`. Commands. See `SHADE_RUNTIME_AUDIT.md`, `CONTAINER_INFRASTRUCTURE_AUDIT.md`. **[V]**

## Billing (`server/payments.js`, `server/api/*billing*`, `server/api/subscriptions`, `server/api/credits`, `server/api/crypto`, `server/api/connect`, `server/credits`, `server/crypto*`, `server/orders`)
Stripe checkout + Connect + webhooks + invoices + refunds; manual; credits; crypto. See `BILLING_AND_PAYMENT_AUDIT.md`. **[V]**

## Edge / extras
Cloudflare `cloudflare.js`; proxy `proxy.js`; GitHub `github.js`; `connect.js`. Notifications; tickets; analytics; observability; credits. **[V]**

## Container runtime
`Dockerfile` `light` (control+frontend+admin; no socket), `shade` (agent; socket), `baked`, untouched. `.dockerignore`. `docker-compose`. **[V]**
