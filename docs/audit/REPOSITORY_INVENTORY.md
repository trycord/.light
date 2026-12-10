# Repository inventory
Root `C:\Users\ultim\Documents\backup\.light`. Branch `master`. `git status`: my rebuilt changes committed+pushed; local untracked `backups/`, `docs/`, `node_modules`, ignored `.env`/`data`. Snapshot `backups/public-original`. **[V]**

## Tracked source
- `server/` (59 + `server/api/*` 23 + `server/email/*`) control plane; `agent/` (10) Shade; `public/` `.light`; `runtime/`; `packages/trycord/`; `tests/` 12; `scripts/` incl. `build-public`; `assets/`; root `Dockerfile`, `Dockerfile.shade`, `docker-compose.yml`, `compose.shade.yml`, `compose.node.yml`, `docker-entrypoint.sh`, `shade-entry.*`, `start.js`, `setup.js`, `package.json`, `package-lock`, `.env.example`, `.gitignore`, `.dockerignore`, `HANDOFF`, `README`, `DEPLOYMENT`. **[V]**
## Entry
`start.js` supervisor → `server/index.js` + `agent/index.js`; `LT_MODE=all|server|agent`. **[V]**
## Legacy / duplicate
Old `public` snapshot only in `backups/public-original`. `packages/trycord` embedded app. `backups/*.tar`. `light-volcanic-asset-pack/` empty. `renderCheck` scratch removed. `__verify.html` removed (hardcoded token). **[V]**
## Dependencies
Project: express, helmet, cors, compression, express-rate-limit, jsonwebtoken, scrypt(native crypto), better-sqlite3, dockerode, stripe, dotenv, compression; no ORM; no bundler. `playwright` installed in env but **not** in project `package.json`. **[V]**
## Environment
`.env` (ignored) has `BOOTSTRAP_ADMIN_*`, `NODE_TOKEN`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, no `STRIPE_WEBHOOK_SECRET`. Admin `data/settings.json`. `.env.example`. Production `JWT_SECRET`. **[V]**
