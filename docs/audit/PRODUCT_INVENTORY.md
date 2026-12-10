# Product inventory (from `server/db.js`, `server/packages.js`, `server/catalog`, runtime; **[V]**; commercial claims untested)

## Hosting categories
games / game servers, web, websites, bots, databases, apps, custom containers, universal runtime, `static-site`, APIs, workers. 

## Products seeded
Minecraft variants + packages (vanilla/paper/purpur/spigot/fabric/forge/neoforge; Bedrock); `minecraft-java`,`minecraft-bedrock`; `minecraft`; `trycord`; web/website/app/bot/database/discord + `node-baked`, `node`, `python`, `php`, `static-site`, `nginx`, `postgres`, `redis`, `mysql`, `mongodb`. Legacy reconciliations. 

**Reality:** `minecraft-vanilla|paper|purpur` Shade `installPackage` implemented; `minecraft-spigot`,`minecraft-forge`,`minecraft-neoforge`,`minecraft-bedrock` return `installer_not_available`; others honestly fail; `minecraft-purpur` seeded but check `package_versions`. 

## Steam/game templates (`server/db.js`,`agent/games.js`)
Factorio, Rust, Satisfactory, SteamCMD, Valheim, Palworld, CS2, 7DTD + SteamCMD `STEAM_GAMES`. Actual pulls/deps untested. 

## Runtime versions
Node, Bun, Deno, Python, Java, .NET, Go, Rust, PHP, Ruby, C/C++, Zig, Lua, Perl, Elixir, Erlang, Swift(manifest; **not installed**); PostgreSQL, MariaDB, MongoDB, Redis, Valkey; pinned + legacy. `runtime/manifest`. 

## `packages/trycord`
Trycord `7.2.0`, Express 5 + SQLite + WS, auth/teams/roles, dashboard, games/web apps?, voice STUN/TURN, mail log, samples, **own frontend/backend**, `/api/health`, `/data`,`/app/uploads`, `9971`. **Do not assume full production**; package-level tests not run. 

## Only Free in `.light`
`.light` `plans` seeds only `free`; migration removes legacy `starter`,`basic`,`pro`,`advanced`,`enterprise`. `pricing` server. `ALLOW_CUSTOM_PLANS=false`. **No invented prices.** Admin can define plans.