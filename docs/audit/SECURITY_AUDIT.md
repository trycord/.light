# Security audit

## Verified
- scrypt; JWT secret; token_version; session revocation; lockout + reset; rate limit; 2FA; RBAC; tenant; audit; impersonation scoped; logout invalidation. 
- Container `CapDrop ALL`, no-new-privileges, no privileged, no host ns, no Docker socket, no customer Dockerfile, `/`,`docker.sock`,`proc`,`sys`,`dev` reject, per-team, `ReadonlyRootfs=false`. 
- Files confined `/home/container`; backup confined; SSRF checks mods; GitHub/Cloudflare/SMTP secrets encrypted/masked; `.env`,`data` ignored; no committed secrets; hardcoded `__verify` token **removed**. 
- Errors honest; no faked paid/active; no silent provisioning. 

## Findings NOT fixed (approval)
- `localStorage lt_token`. 
- `CapAdd`, `ReadonlyRootfs=false`, `MemorySwap=-1`. 
- `NODE_TOKEN` shared across nodes; no mTLS/rotation/replay; no per-node least privilege. 
- **No disk**; **no egress**; **build uses `alpine`,`curl`,`sh`,`git`,`alpine/git`.** 
- `routing_mode`. 
- `.env.example` + docs + `server/reset-admin` + `setup.js` `LightAdmin2026!`. **Change before production.** 
- `BRAND_MARK`,`BRAND_*`,`POWERED BY TRYCORD`,`POWERED BY TRYCORD`; don't expose `.env`. 
- `scripts/cloudflare-token-guide.js` **committed Cloudflare Account + Zone IDs** (not API token); private IPs in logs? review. 
- Secret `POSTGRES_PASSWORD`,`MARIADB_ROOT_PASSWORD`,`POSTGRES_PASSWORD=light`,`change-me`. 
- `CSP` disabled. 
- No automatic patching. 

## Data preservation
No destructive operations performed. `docker rm -f awesome_curran` + recreate **without volume** occurred in verification session; original `awesome_curran` had no mounted volume; **don't repeat on production.** `backups/awesome-curran-data`.