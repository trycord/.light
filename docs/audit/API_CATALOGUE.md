# API catalogue (all `/api/*`, verified in `server/api/*` + `server/index.js`; **[V]**)

Global `GET /api/branding`,`/api/identify`,`GET /health`,`GET /api/health`,`GET /api/observability`(admin); `GET /api/stats`,`GET /api/me`. Full per-route list extracted in audit scan. Auth `/api/auth`; `/api/instances`; `/api/nodes`; `/api/deployments`; `/api/domains`; `/api/backups`; `/api/schedules`; `/api/catalog`; `/api/subscriptions`; `/api/environments`; `/api/billing`; `/api/github`; `/api/features`; `/api/notifications`; `/api/tickets`; `/api/checkout`; `/api/connect`; `/api/credits`; `/api/admin/*`; `/api/agent/*`. 

**Contracts to preserve.** API routes not renamed; auth bearer + `x-node-token`; `HttpError`; `error,message,requestId`; `requireAuth/requireAdmin/requireNode`; per-section permissions; `ORDER_STATES`; instance shape; `node` token masking. 

**Conditional / disabled.** Stripe only if `STRIPE_*`; GitHub if `GITHUB_*`; Cloudflare if `CLOUDFLARE_*`; Caddy if `CADDY_ADMIN_URL`; email if `EMAIL_*`; crypto if `CRYPTO_*`; GitHub `webhook` HMAC `GITHUB_WEBHOOK_SECRET`; Stripe `billing/webhook/stripe` `STRIPE_WEBHOOK_SECRET`. Otherwise honest `configuration_required`. 

**Verified bugs:** `checkout` `markOrderFailed` not imported; `crypto` `id`,`now` not imported. Details `BACKEND_AUDIT.md`.
