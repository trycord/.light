# Phase 0 — Executive Summary (read-only audit)

**Project:** `.light` (Trycord), universal self-hostable Docker hosting platform.
**Scope:** Source repository at `C:\Users\ultim\Documents\backup\.light`, branch `master`, HEAD `b53d8e7`, plus runtime verification already performed this session. **Phase 0 made no implementation changes.**

## Verified architecture (checked in source; runtime tested where noted)
- **Control plane** `server/`: Node ESM + Express 4 + better-sqlite3 (WAL, FK), scrypt + JWT, RBAC `permissionsFor`, tenant isolation, audit, rate limits, Stripe + **manual** + **credit** + **crypto** payment paths, GitHub OAuth + HMAC, Cloudflare per-app Tunnels, Caddy TLS, 2FA, notifications, tickets, analytics, packages, schedules, backups, metrics. `server/index.js`. Port `5858`. **[V]**
- **Shade** `agent/`: Docker (dockerode); per-instance containers; per-team networks; capability-dropped, `no-new-privileges`, non-privileged; mem/CPU/PIDS; persistent volumes; logs/metrics/health; start/stop/restart/reinstall; console exec; file CRUD + upload/download + backup/restore; runtime scaffolds; isolated GitHub `build` + `deployImage`; SteamCMD `games`; `packages` (Paper/Purpur/Vanilla Minecraft; Trycord; others return `installer_not_available`); `tunnel.start/stop`; dependency installs with **local fallback**; heartbeat + health reporting. Port `5859`. **[V]**
- **Runtime** `runtime/`: pinned `debian:bookworm-slim`; `light-launch`; `light-health`; `manifest.json` (runtimes/versions); `versions.env`. **`INSTALL_SWIFT=false`; Swift listed in manifest but not installed in image.** **[V]**
- **`.distance`: NOT PRESENT.** No repo `.distance`. Directive framing = inferred (hardware/virtualisation layer under `.light`); **cannot verify**. **[V absent / I intent]**
- **Frontend** `public/`: rebuilt static + SPA `.light`; CSS `tokens/base/layout/components/site/app/admin`; `app` + `admin` + `checkout` + `files` + marketing + `status`. (This session.) **[V]**
- **`packages/trycord`**: separate bundled Trycord app image, registered product/runtime `trycord`, app `trycord-trycord`, workspace `/home/container`, persistent `/data`,`/app/uploads`. Registered into `.light`. **[V]**

## Tests (executed)
- `npm test` **70 / 0** against rebuilt `trycd/trycord-light` + `awesome_curran`, with `SHADE_DOCKER_HOST`, `NODE_TOKEN`, `BOOTSTRAP_ADMIN_*`. **[V]**
- Docker `docker build --target light -t trycd/trycord-light:latest .` + restart `/health` ok. **[V]**
- `node --check`. **[V]**
- Rendered headless (Playwright Chromium; no pixel view): no console/network errors; computed-styles; `.lt-app-shell` grid `256px minmax(0,1fr)`; `.lt-main` fills `1184`; `.lt-auth-card`; no horizontal overflow; **[V structure, I pixels]**.

## Gaps already verified
- **Provisioning needs Docker**; without `/var/run/docker.sock` nothing provisions; not faked. **[V]**
- `connect ENOENT /var/run/docker.sock` only if no socket; Shade honestly debounces + local dep fallback; **[V]**
- **Previously verified bugs:** `teamSubnet` `>>`→`>>>` (negative octet); `isDebianImage` custom-image confusion; `buildTunnelConfig` `domainId`/`teamId`, non-host; rate-limit 429 cascade; `failed_logins` reset; listening `0.0.0.0`→browsable + once; removed hardcoded-token `__verify`. **[V]**
- Full per-product UIs / realtime / pagination / screenshots / complete acceptance **not** claimed. **[I]**

## Conflicts
- Earlier instruction: rebuild `.light` from ground zero + pushed; **can't un-do.**
- Earlier instruction: `POWERED BY TRYCORD`, `.light`, keep OG scheme, Dockerfile untouched; conflicts with any "no Trycord/derivative" reading — **mandatory watermark + `.light` retained.**
- Earlier `rebuild`/anti-slop restrictions vs. this full reconstruction directive; **no implementation in Phase 0.**

See `RECONSTRUCTION_RECOMMENDATION.md`. **Approval requested for Phase 1.**
