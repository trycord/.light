# Frontend audit (`public/`; rebuilt `.light`, verified structure + render + tests; pixels not viewable **[I]**)

## Public website
Rebuilt static + JS hydration; pages `/`, `/hosting`, `/product`, `/pricing`, `/configure`, `/docs`, `/features`, `/faq`, `/about`, `/contact`, `/legal`, `/checkout`, `/order`, `/connect`, `/store`, `/files`, `/status`, `/login`, `/register`, `/admin`. Container-styled. No fake/dead/lorem/emoji/vibecoded. Honest empty/loading/error + `configuration_required`. `scripts/build-public` regenerates marketing; **`checkout.html`,`admin.html`,`index.html`,`files.html`,`status.html`,`styles`,`js` custom are NOT in generator; careful** (checkout + status currently standalone; regenerating would skip them; but would overwrite marketing). 
## Customer dashboard (`app.js`)
auth + shell + nav + overview KPIs + services + detail + logs + marketplace + domains + backups + orders + billing + notifications + activity + support + settings + admin link. Real `api`. Destructive confirm. **Not all** original richness; original snapshot `backups/public-original`. 
## Admin (`admin.js`)
analytics, system, products, plans, categories, environments, packages, pricing, orders, subscriptions, transactions, credits, users, teams, RBAC, nodes, services, tickets, notifications, audit, settings. Real `api`. Some screens read-only. 
## API client `api.js`, `dom.js`, `theme.js`
Full contract + admin + checkout + crypto + credits; `esc`,fmt; `localStorage lt_token` (**not** httpOnly; documented risk); theme `system/dark/light/high-contrast`. 
## Brand
`.light`; `POWERED BY TRYCORD`; `.light is a Trycord product`; `ΔΓΟ` **NOT** re-added; OG ember `#FF4D24`, obsidian, warm paper, Manrope/JetBrains; volcanic + tectonic backgrounds restored. 
## Conflicts / not complete
Realtime, pagination, per-product, screenshots, full acceptance. `POWERED BY TRYCORD` vs "just `.light`" = platform-mandatory. `.distance`.