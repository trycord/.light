# Migration risks

1. **Data preservation.** Snapshot `data/`. Rehearse `migrate` on copy. `migrations`. No destructive `git reset` on prod. 
2. **Existing DB schema** `cloudflare` `routing_mode`. 
3. **Only Free** migration removes paid plans/subscriptions migrate; verify. 
4. **API compatibility.** Preserve `/api`; `ORDER_STATES`; `instance`; `node`; checkout; Stripe webhook `payment_webhooks`. 
5. **Shade runtime versions** `environments.version_images` vs `runtime/manifest`. Swift. 
6. **Image pinning.** `runtime/.image-digest`. 
7. **Frontend generated** + custom pages. 
8. **Secrets rotation** `JWT_SECRET`,`NODE_TOKEN`,`STRIPE`,`CLOUDFLARE`,DB passwords; reset admin `LightAdmin2026!`. 
9. **Running containers** `lt-*` reconciliation; `instance.reprovision`; container id. 
10. **`.distance`** unknown. 
11. **Rollback** keep `backups-public-original`, previous image tag, DB snapshot, `git revert`, `docker compose`. 
12. **No approval** for destructive migration.