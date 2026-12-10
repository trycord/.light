# Shade runtime audit (`agent/`, `runtime/`, `server/provisioning`, `server/runtime-catalog`; **[V]**)

## Shade identity
`.light` infra agent; `light-shade`. Docker execution, isolated builds, no customer Dockerfiles, no Docker socket for customers, hardened. `SHADE_*`. 

## Runtimes + versions
Debian fixed; `runtime/manifest`; exact `LT_RUNTIME` + `LT_RUNTIME_VERSION`; reject unknown; no substitution. Node/Bun/Deno/Python/Java/.NET/Go/Rust/PHP/Ruby/C++/Zig/Lua/Perl/Elixir/Erlang/Swift(manifest but **not installed**); DB `environments` may have discrepancies. `trycord`. 

## Config
`command`,`Cmd sh -c`,`workingDir`,`env`, ports, volumes, resource, healthcheck, package. `DEFAULT_ENV`. customer `.env`. `installResult`. 

## GitHub + BYOD
`cloneRepository`,`validateBuildSpec`,`buildSource`. `deployImage`. BYOD packages; custom images must pass `assertContainerConfig`, Debian/approved + manifest rules; custom image `customImageRef`. GitHub tokens encrypted `github_connections`. **Not** arbitrary customer Dockerfile. Builds not runtime-tested; build container `alpine`. 

## `packages` + games + mods
Minecraft partial; Steam partial; `modpacks`; honest `installer_not_available`. 

## Shade fixes this session
Docker host/socket honest; no `[shade] deps error`; `[shade] backend unavailable`; `installDependenciesLocal`; `teamSubnet`; `CapDrop` verified; tunnel `networkName`; `checkBackend`. **[Fixed/V code; runtime Docker test partial.]** 

## Known gaps
No `.distance`; no disk; no full screenshots; not all package installers; Swift; Steam; Cloudflare comment conflicts; package registry `trycord` vs `trycd` naming discrepancies. **[V.]**