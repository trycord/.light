# Node architecture audit

## Nodes (`server/api/nodes.js`,`server/commands.js`,`server/reconcile.js`,`agent`,`server/db.js`)
`nodes` id,token UNIQUE,name,region,host,version,status,availability,cpu/mem/disk capacity + used,net,last_heartbeat. `node-01` seeded. `register` token `NODE_TOKEN`/auto `n_*`. `x-node-token`. `signToken`. `pickNode`. `drain`. `interlink`. `node_commands`. `node_tunnels`. Heartbeat 5s; metrics 15s (agent); health 20s; control reconcile 120s. `container_id`. `nodeAgent`. `allTunnels`. **[V]**

## Communication security
Shared `NODE_TOKEN`; **no per-node token rotation + revocation in code**; no explicit replay protection; no separate command channel encryption inside app (rely on HTTPS/private network); no mTLS. Token `node_token` returned only admin token endpoint; non-admin hidden. Revoking `nodes.token` blocks. Connection loss: commands recover `in_progress`, honest stale; instance health `missing/error`. But no sophisticated recovery policy. **[V; hardening not implemented.]**

## Capacity + placement
`pickNode` chooses online-first lowest load; **no hard reservation atomic transaction** verified. `checkCapacity` per team; no node `cpu_used` update on instance create verified; `cpu_cores` etc per instance; `disk` not enforced. **[V/I]**

## `.distance`
**Absent.** Node = Shade + Docker + `.light`, not `.distance`. **[V]**