# Provisioning audit
See `server/provisioning.js`, `server/api/checkout.js`, `server/orders.js`, `server/commands.js`, `server/api/agent.js`. **[V]**

## Real flow
checkout → order (server pricing + snapshot + validation + idempotency) → `markOrderPaid`/free/manual/stripe/credits/crypto → `provisionOrder`. `checkCapacity`. `resolveRuntime`. `pickNode`. `queueCommand instance.create`. Shade `createInstance`. `handleProvisionResult`. 

## States
`ORDER_STATES`; order `failed` + `failure_reason`; instance `pending→running|error`. Failed `instance.remove`. Retry idempotent; `instance_id` reuse. 

## Failure handling + durable
`node_commands`; ack/claim; `renew`; `reportResult`; lease. Reconcile 120s; health 20s. But durable recovery for **process crash after DB insert before command result**, node disconnect, image pull, storage, net, runtime-start, payment webhook duplicate (webhook events + order `instance_id` idpotent) needs explicit acceptance tests. Not claimed. 

## Specific verified
- `provisionOrder` swallows error into order + returns `error`, callers must inspect. 
- `checkout` `payWithCredits` **`markOrderFailed` not imported.** 
- `container_id` authoritative; name fallback legacy. 
- `resolveRuntime` rejects unknown/invalid; no version substitution. 
- `instance.reprovision`; runtime `MIGRATE`. 
- Disk `disk_gb` recorded; **no enforced quota.** 

## Docker reality
No socket → `docker_unavailable`, order `failed`. Runtime image pulls needed. **With my Docker sock test, checkout real `node` service passed.**