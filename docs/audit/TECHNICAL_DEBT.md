# Technical debt

- `dashboard.js`/`admin.js` original ~150 KB richness vs my clean rebuild; `backups/public-original`. Full per-product + realtime + pagination. 
- App rebuild dropped some original micro-features; documented. 
- `scripts/build-public` regenerates marketing **would overwrite custom `checkout.html`,`status.html`,`contact`,`docs`** if run; `checkout`/`status` standalone + contact fixed in generator but run `node scripts/build-public` after verifying checkout not emitted. 
- `app.css` + `layout` `.lt-*` minor remnants; scan `lt-panel`; no slop scan exhaustive. 
- `.gitignore` `backups/public-original`,`backups/awesome-curran-data`,`docs`? `docs` wanted committed. 
- `checkout` `markOrderFailed`; `crypto` `id`,`now`; `cloudflare` `routing_mode`. 
- `DEFAULT_ENV` + `.env.example` insecure defaults + `LightAdmin2026!`. 
- `hardcoded` Cloudflare Account + Zone IDs in `scripts/cloudflare-token-guide`. 
- `.distance` unknown. 
- Shade `package` installer gaps; `scaffold` `postgres` empty env; `minecraft-paper` version check. 
- `e2e` tolerates `error`.