# Backend audit (verified in source; runtime tested where noted)

## Verified working (`npm test` 70/0 + health + render, with Docker sock)
Auth register/login/logout/profile/sessions/2FA; RBAC + impersonation + roles; catalog products/plans/pricing + package options + compatibility; orders + checkout + idempotency + free auto-provisioning (**with Docker + runtime image**); plan-resource enforcement (client overrides ignored); provisioning + `handleProvisionResult`; node registration + health + per-node state + token masking; instances lifecycle + logs + metrics + files + backups + schedules + domains + aliases + deployments + rollback; notifications; tickets; analytics; cloudflare honest-unconfigured; Stripe honest-unconfigured; crypto honest-unconfigured. **[V where tests exercise]**

## Bugs found + fixed (this session)
1. `teamSubnet` `>>`→`>>>` negative octet → broke container creation. **[Fixed]**
2. `isDebianImage` custom universal image confusion. **[Fixed]**
3. `buildTunnelConfig` `domainId`/`teamId`, `host→non-host`, name. **[Fixed]**
4. Shade `checkBackend` socket/host inconsistency + `new Docker()` vs `config.dockerHost`. **[Fixed]**
5. `installDependencies` hard-fail `[shade] deps error`. **[Fixed + local fallback]**
6. `authLimiter` `30` → `AUTH_RATE_LIMIT`. **[Fixed]**
7. `failed_logins`. **[Verified reset on success]**
8. `listening` `0.0.0.0`→browsable + once. **[Fixed]**
9. Binds Windows `\`→`/`. **[Fixed]**
10. `allTunnels` `nodeId`. **[Fixed]**

## Bugs documented (NOT fixed; need approval / verification)
- `server/api/checkout.js` `markOrderFailed` **not imported** in `payWithCredits` insufficient-credit branch → `ReferenceError`. **[V code; runtime untested path]**
- `server/api/crypto.js` `id`,`now` **not imported** in `/crypto/subscribe`. **[V code; reachable when crypto configured]**
- `server/cloudflare.js` `routing_mode` `UPDATE` no matching `domains` column. **[V schema vs call; runtime untested]**
- `agent/docker.js` **no disk quota** (`disk_gb` recorded; `HostConfig` no disk limit). **[V]**
- `agent/docker.js` `CapAdd` includes CHOWN/SETUID/SETGID/NET_BIND_SERVICE (review minimal caps). **[V]**
- `agent/build.js` build container uses `alpine`, install `curl`, `git`, cloning `alpine/git`. Build hardening gap; **`assertContainerConfig` workload check doesn't cover build**. **[V; test-runtime separate]**
- Dependency installs `NetworkMode='bridge'`, inner comment `none`; DEPLOYMENT says no internal; confirm registry-only egress policy. **[V discrepancy; runtime untested]**
- Container created without `restart: unless-stopped` policy? Shade sets `on-failure`; container-level Docker restart vs `.light` recreate. **[I]**
- `DEFAULT_ENV` passwords `light`, `change-me`, `''`, `.env.example` `LightAdmin2026!`, `POSTGRES_PASSWORD='light'`. Honesty + security cleanup. **[V presence]**
- `.gitignore` doesn't ignore `backups/public-original`,`backups/awesome-curran-data`,`docs` (not pushed yet). `.env`,`data`,`node_modules`. **[V]**
- No realtime (SSE/WS); no full pagination; no per-product specialised UIs. **[V]**