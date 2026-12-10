# Networking audit

## Ports
TCP + UDP; `buildPortBindings`. Container exposed + host auto. Per-team. No HTTP-only assumption. `ports_json`. Host port merge. `SRV` + `aliases`. `serviceTarget`. 

## Web + game routing
Caddy `reverse_proxy` + ACME. Verified custom domains + per-project subdomains. Cloudflare per-domain Tunnel + `CNAME`,`SRV`, shared wildcard, DNS instructions, `ssl_status`, `tunnel_status`. Hostname zone check. **[V; live DNS/Cloudflare not tested.]** 

## `routing_mode`
Referenced in `cloudflare.js`, **no `domains` column**. 

## Cloudflare conflict
`agent` says **non-host** `networkName`. `cloudflare.js` + `Dockerfile.tunnel` comments say host networking + `127.0.0.1`. `serviceTarget` targets host-published port. Runtime not tested. 

## Hardening not proven
No egress allowlist, no WAF, no rate per workload, no private VLAN beyond per-team bridge, no host-port collision precheck, no disk.