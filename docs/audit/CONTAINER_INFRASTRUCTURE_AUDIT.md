# Container infrastructure audit (`agent/docker.js`, `agent/backend.js`, `Dockerfile`, `compose`; **[V]**)

## `.light` image
`target=light`, `shade`, `baked`. Light no Docker socket; shade socket only. `.dockerignore`. Multi-stage `deps`. `node`. `LT_MODE`. `/data`. Untouched. 

## `buildContainerConfig` security
`CapDrop:[ALL]`,`CapAdd[CHOWN,SETUID,SETGID,NET_BIND_SERVICE]`,`SecurityOpt no-new-privileges`, `Privileged` undefined, `NetworkMode` per-team (reject `host`/`none`), `PidsLimit`, `Memory`,`MemorySwap`,`NanoCpus`, `Init`, `StopTimeout`, `RestartPolicy on-failure MaximumRetryCount=5`, healthcheck. Reject binds `/`,`/var/run/docker.sock`,`/proc`,`/sys`,`/dev`. Reject `alpine`,`scratch`,`busybox`. No customer Dockerfiles. Binds generated `volumeDir`. `/home/container` + extra `tpl.workdir`. Container id + name. **[V]**

## Runtime image / runtime
Debian Bookworm; `isDebianImage`. `imageRef` digest pin. `LT_RUNTIME`. `light-launch`. No alpine workload. **Build container separate uses `node:22-alpine`,`alpine/git`,`curl`,`sh` [V build hardening gap].** 

## Ports
`buildPortBindings`. `host:0`→Docker choose; explicit host. TCP/UDP. `.slice(0,20)`. Auto ports read back. Port conflict retry? `on-failure`; create failure not auto-rescheduled. **[V + tested `buildPortBindings`.]** 

## Networking
per-team bridge `lt-net-*`; generated RFC1918 `teamSubnet`; collision retry; reject host; no internal. `serviceTarget`; Cloudflare comments vs code `NetworkMode`. Public host ports. No egress restriction proof. **[V discrepancy; egress runtime untested.]** 

## Storage
`DATA_ROOT`. `instanceDir`. per-instance app + volumes. `.light` persistent volumes. Backup tar.gz. **No disk quota.** Binds POSIX. **[V]**