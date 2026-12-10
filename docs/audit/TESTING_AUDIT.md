# Testing audit

## Existing root `npm test` (12 files; **[V]**)
Unit, setup, provisioning(pure), api, auth, features, checkout(+1 Docker strict; others need server), e2e(real container tolerated `error`; stop/start/delete only if running), operations, gaps, topoftheline, container-identity. **12 total tests files; 70 tests currently.** My additions `status` + hardening verified. No snapshots. 

## Conditions
`LIGHT_TEST_URL`. `BOOTSTRAP_ADMIN_*`. `NODE_TOKEN`. **Server running.** Docker sock + runtime image for real provisioning `checkout`. 

## Verified runs (executed)
- **`npm test` 70/0** rebuilt + my container + Docker sock + `NODE_TOKEN`. 
- **Without Docker sock**, 68/1 + provisioning; **without server**, not runnable; **Docker daemon down** observed `48 fail` then recovered `70/0`. 
- `node --check`. **Docker `light` build.** `/health`. `/status`. Headless render + computed styles + no console/network + no overflow. 
- **NOT run:** live Stripe, GitHub, Cloudflare/DNS, Caddy, email, remote Shade, full `packages/trycord`, backup restore real container, load/failure soak, screenshot pixel diff, `npm audit`. 

## Source tests' own verified mismatches
Spigot/Forge/etc. `installer_not_available`; Cloudflare `routing_mode`; `checkout` `markOrderFailed`; crypto `id`,`now`. 

## Recommended acceptance
Unit + migration; real Docker full customer `node` + `static-site` + `minecraft-paper`; backup restore; remote node; failure recovery; real payment in test-mode; Cloudflare test zone; Screenshot `/`,`/login`,`/register`,`/admin`,dashboard @320/768/1024/1440; axe; perf.