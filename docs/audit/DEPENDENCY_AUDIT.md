# Dependency audit

## Project runtime
Node 24 (engines `>=20 <25`; Docker `node:24-bookworm-slim`; my tests Node `24.22`); Express 4; better-sqlite3 12; dockerode 4; JWT; scrypt; Stripe 23; helmet; cors; compression; rate-limit; dotenv. **No new dependencies added to project.** `playwright` installed in environment only (`--no-save`, not in `package.json`, `.dockerignore`, not pushed). 

## Runtime image
Pinned `debian:bookworm-slim`; `versions.env`; `manifest`. `cloudflared`. Swift false. No `npm` global runtime version changes. 

## `packages/trycord`
Express 5 + SQLite + WS; own lock. Not merged. 

## Supply chain notes
`Dockerfile` `npm ci --ignore-scripts` + prebuilt `better-sqlite3`; runtime images digest pinning helper `scripts/pin-runtime-digests.mjs`. `isDebianImage`. No arbitrary `Dockerfile`. `alpine` in **agent build**, `Dockerfile.tunnel`, cloning; workload `assertContainerConfig` rejects. No bundler for `.light`. 

## Vulnerability note
No `npm audit`/Snyk/Trivy run (would query network); no claim. Re-run `npm audit`, Trivy, Docker Scout, `npm run pin:digests`.