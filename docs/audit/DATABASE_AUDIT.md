# Database audit (`server/db.js`, SQLite WAL FK; additive migrations; **[V]**)

**Data preservation.** `data/trycord-light.db`; `migrate` additive; `LEGACY_COLUMNS`; only-Free migration `only_free_plan`. No `.distance`. No production data inspected; no DB writes in Phase 0. 

## Core tables + keys
- **users** id,email UNIQUE,name,username,password_hash,role,team_id,status,token_version,email_verified,verification/reset,failed_logins,locked_until,accept_terms,theme,notifications_enabled,timestamps,last_login. **teams** id,name,owner_id,plan_id. **team_members**. **roles**. **sessions** token_hash. **two_factor**. **audit_logs**. **notifications**. 
- **products** slug UNIQUE. **product_categories**. **product_locations**. **plans**. **pricing_config**. **product_packages**. **software_packages**. **package_versions**. **subscriptions**. **orders** id,team,user,status,product/plan snapshot,env,package,service,pricing,provider,instance_id,failure_reason,provision_attempts,**idempotency_key UNIQUE**,paid/completed. **order_events**. **transactions**. **checkout_sessions**. **invoices**. **payment_methods**. **payment_webhooks** event_id UNIQUE. **credits** (`credit_*`,`offer_*`,`friendships`,`ad_sessions`). **crypto_payments**. 
- **instances** id,team,node,name,category,type,status,image,command,version,env_json,ports_json,volumes_json,cpu_cores,memory_mb,disk_gb,container_id,health,provisioning,generation,order_id,package_*,ts. **nodes** token UNIQUE,capacity,used,last_heartbeat,status,availability. **node_commands** status pending/in_progress/done/failed result. **node_tunnels**. 
- **domains** domain UNIQUE,verified,ssl_status,tunnel_id,tunnel_token(encrypted),tunnel_status. **aliases**. **deployments**. **builds**. **logs**. **metric_samples**. **backups**. **schedules**. **modpacks**. **support_tickets** + messages. **environments**. **templates**. **github_connections** encrypted token. **auto_deploys** + secret. **oauth_states**. **webhook_events**. **migrations**. 
## Constraints / risks
- `orders.instance_id`,`node_commands`,`logs`,`metric_samples`,`backups`,`schedules`,`domains` cleanup on delete not uniform; verify before reconstruction. 
- `cloudflare.js` `routing_mode` references no `domains` column. 
- `backups.location` exists in DB but **never returned** in API; `size_bytes` masked as `sizeBytes`. 
- `packages/trycord` uses **own SQLite schema + migrations** inside embedded app; not shared `.light` DB. 
- Secrets columns encrypted where code says; `domains.tunnel_token`, `node_tunnels.tunnel_token`, `github_connections.access_token_encrypted`.