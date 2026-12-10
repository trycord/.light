// Generate static, fully-rendered marketing pages from shared chrome + content.
// Output is committed; the Docker image ships plain static HTML (no build step).
// Run: node scripts/build-public.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'public');
mkdirSync(OUT, { recursive: true });

const PRODUCT = '.light';
const BRAND = `${PRODUCT} · Trycord Hosting`;

const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
const MARK = '/assets/logos/light-mark.svg';

function head({ title, description, extra = '' }) {
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="theme-color" content="#0B0D0C">
<link rel="icon" href="/assets/logos/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles/tokens.css">
<link rel="stylesheet" href="/styles/base.css">
<link rel="stylesheet" href="/styles/layout.css">
<link rel="stylesheet" href="/styles/components.css">
<link rel="stylesheet" href="/styles/site.css">
<link rel="stylesheet" href="/styles/utilities.css">
<script type="module" src="/js/theme.js"></script>
<script src="/js/brand-sync.js"></script>
<script type="module" src="/js/site.js"></script>
${extra}
</head>`;
}

const NAV = [
  ['/hosting', 'Hosting'],
  ['/pricing', 'Pricing'],
  ['/features', 'Features'],
  ['/docs', 'Docs'],
  ['/about', 'About'],
];

function header(active = '') {
  const links = NAV.map(([href, label]) => {
    const cur = href === active ? ' aria-current="page"' : '';
    return `<a href="${href}"${cur}>${label}</a>`;
  }).join('');
  return `<header class="lt-header">
  <div class="lt-header-in">
    <a class="lt-brand" href="/" aria-label="${PRODUCT} home">
      <img class="lt-brand-mark" src="${MARK}" alt="" width="30" height="30">
      <span class="lt-brand-word">${PRODUCT}</span>
    </a>
    <nav class="lt-nav" data-nav aria-label="Primary">${links}</nav>
    <div class="lt-header-actions">
      <button class="lt-icon-btn" data-theme-toggle type="button" aria-label="Toggle theme"></button>
      <a class="lt-btn lt-btn-ghost lt-btn-sm lt-nav-extra" href="/login">Sign in</a>
      <a class="lt-btn lt-btn-primary lt-btn-sm" href="/hosting">Get started</a>
      <button class="lt-icon-btn lt-nav-toggle" type="button" data-nav-toggle aria-label="Open menu" aria-expanded="false">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      </button>
    </div>
  </div>
</header>`;
}

function footer() {
  return `<footer class="lt-footer">
  <div class="lt-footer-in">
    <div>
      <a class="lt-brand" href="/"><img class="lt-brand-mark" src="${MARK}" alt="" width="30" height="30"><span>${PRODUCT}</span></a>
      <p class="lt-footer-blurb">Universal hosting. Deploy and manage game servers, applications, websites, bots and databases on one panel, provisioned automatically on isolated infrastructure.</p>
    </div>
    <div><h4>Platform</h4><ul>
      <li><a href="/hosting">Hosting</a></li><li><a href="/pricing">Pricing</a></li>
      <li><a href="/features">Features</a></li><li><a href="/docs">Documentation</a></li><li><a href="/status">Status</a></li><li><a href="/configure">Build your own</a></li></ul></div>
    <div><h4>Company</h4><ul>
      <li><a href="/about">About</a></li><li><a href="/contact">Contact</a></li><li><a href="/faq">FAQ</a></li><li><a href="/legal">Legal</a></li></ul></div>
    <div><h4>Account</h4><ul>
      <li><a href="/login">Sign in</a></li><li><a href="/register">Create account</a></li>
      <li><a href="/login#/orders">Orders</a></li><li><a href="/login#/support">Support</a></li></ul></div>
  </div>
  <div class="lt-footer-bottom">
    <span>© <span data-year>2026</span> Trycord. ${PRODUCT} is a Trycord product.</span>
    <span>POWERED BY TRYCORD</span>
  </div>
</footer>`;
}

function page({ title, description, active = '', body, extra = '' }) {
  return `${head({ title, description, extra })}
<body class="lt-page">
<a class="skip-link" href="#main">Skip to content</a>
${header(active)}
<main id="main">${body}</main>
${footer()}
</body>
</html>
`;
}

/* ============================================================ PAGES ======== */

/* ---------- HOME ---------- */
const homeBody = `
<section class="lt-hero">
  <div class="lt-container lt-hero-grid lt-hero-single">
    <div class="lt-hero-copy">
      <span class="lt-eyebrow"><span class="lt-dot"></span> Universal hosting platform</span>
      <h1>One panel for every workload you run.</h1>
      <p class="lt-hero-lede">Deploy game servers, applications, websites, bots and databases. Pick a product, choose a plan, and ${PRODUCT} provisions an isolated Debian container with your runtime, resources, domains and backups already wired up.</p>
      <div class="lt-hero-actions">
        <a class="lt-btn lt-btn-primary lt-btn-lg" href="/hosting">Browse hosting</a>
        <a class="lt-btn lt-btn-secondary lt-btn-lg" href="/pricing">See pricing</a>
      </div>
      <div class="lt-hero-meta">
        <span><strong>Debian</strong> base images</span>
        <span><strong>Per-service</strong> isolation</span>
        <span><strong>Real</strong> resource limits</span>
        <span><strong>Automatic</strong> provisioning</span>
      </div>
    </div>

  </div>
</section>

<section class="lt-section-sm">
  <div class="lt-container">
    <div class="lt-trust">
      <div><b>Debian Bookworm</b><span>pinned base images</span></div>
      <div><b>Hardened defaults</b><span>no privileged containers</span></div>
      <div><b>Resource limits</b><span>CPU · RAM · disk granted by plan</span></div>
      <div><b>Live operations</b><span>console · files · metrics · backups</span></div>
    </div>
  </div>
</section>

<section class="lt-section">
  <div class="lt-container">
    <div class="lt-section-head">
      <span class="lt-kicker">What you can host</span>
      <h2>A universal platform, not a niche wrapper.</h2>
      <p>Every product is a real hosted service with predefined plans. ${PRODUCT} provisions it automatically; you manage it from one place.</p>
    </div>
    <div class="lt-product-grid" data-catalogue>
      <a class="lt-product" href="/hosting/games"><span class="cat">Game servers</span><h3>Minecraft, Valheim, Rust and more</h3><p>Persistent volumes, mods, scheduled restarts, SRV records and one-click updates.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/hosting/web"><span class="cat">Applications</span><h3>Node, Python, PHP, Go, Java and beyond</h3><p>Isolated Debian containers, exact runtime versions, environment variables, domains and TLS.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/hosting/websites"><span class="cat">Websites</span><h3>Static, CMS and storefronts</h3><p>Serve a site from version control or upload files, attach your domain, get automatic SSL.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/hosting/bots"><span class="cat">Bots</span><h3>Discord, Telegram and automation</h3><p>Long-running workers with restarts, logs and persistent storage for your token-backed services.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/hosting/databases"><span class="cat">Databases</span><h3>PostgreSQL, MySQL, Redis, MongoDB</h3><p>Managed-style data services in isolated containers with backups and private networking.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/hosting"><span class="cat">Universal runtime</span><h3>Anything that runs on Linux</h3><p>A pinned Debian image with 20+ runtimes and versions; bring your own app, we hold the infrastructure.</p><span class="lt-link">View plans</span></a>
    </div>
  </div>
</section>

<section class="lt-section" style="background:var(--lt-bg-elev);border-top:1px solid var(--lt-border);border-bottom:1px solid var(--lt-border)">
  <div class="lt-container">
    <div class="lt-section-head">
      <span class="lt-kicker">How it works</span>
      <h2>From choice to running service, automatically.</h2>
      <p>No Docker knowledge, no manual setup. Four steps from marketplace to live workload.</p>
    </div>
    <div class="lt-steps">
      <div class="lt-step"><span class="num">01</span><h3>Choose a product</h3><p>Pick a hosting product and a plan. Pricing is resolved on the server; client estimates are never trusted.</p></div>
      <div class="lt-step"><span class="num">02</span><h3>Configure</h3><p>Select only the runtime and options your product supports. Incompatible choices are rejected.</p></div>
      <div class="lt-step"><span class="num">03</span><h3>Checkout</h3><p>Pay, or use administrator-approved manual activation when no payment provider is configured.</p></div>
      <div class="lt-step"><span class="num">04</span><h3>Go live</h3><p>Shade provisions the isolated container, installs software, health-checks it and reports real state.</p></div>
    </div>
  </div>
</section>

<section class="lt-section">
  <div class="lt-container">
    <div class="lt-section-head">
      <span class="lt-kicker">Operations</span>
      <h2>Everything you need to run it, built in.</h2>
      <p>Provisioning is only the start. ${PRODUCT} gives you the controls a real hosting product has.</p>
    </div>
    <div class="lt-grid lt-grid-3">
      <div class="lt-feature"><h3>Console &amp; logs</h3><p>Send commands, stream output, inspect and clear logs from the browser. No SSH required.</p></div>
      <div class="lt-feature"><h3>File manager</h3><p>Browse, read, edit, upload and download files inside each service, with a clean tree.</p></div>
      <div class="lt-feature"><h3>Backups &amp; restore</h3><p>Create snapshots on demand or on a schedule; restore in one click. Host paths are never exposed.</p></div>
      <div class="lt-feature"><h3>Domains &amp; TLS</h3><p>Attach custom domains, verify DNS, provision certificates. Per-project subdomains included.</p></div>
      <div class="lt-feature"><h3>Live metrics</h3><p>CPU, memory, disk and network sampled from the running container, shown as real time series.</p></div>
      <div class="lt-feature"><h3>Schedules</h3><p>Cron-based restarts, backups and commands per service, evaluated against your workloads.</p></div>
      <div class="lt-feature"><h3>Teams &amp; roles</h3><p>Invite collaborators with role-based access. Granular permissions and full audit trail.</p></div>
      <div class="lt-feature"><h3>Deployments</h3><p>Deploy from GitHub with HMAC-verified webhooks, version history and one-click rollback.</p></div>
      <div class="lt-feature"><h3>Health checks</h3><p>Real container state reconciled continuously; services report health back to the panel.</p></div>
    </div>
  </div>
</section>

<section class="lt-section-sm">
  <div class="lt-container">
    <div class="lt-cta">
      <h2>Start hosting in minutes.</h2>
      <p>Create an account, pick a product, and let ${PRODUCT} handle the infrastructure. No credit card required on the Free plan.</p>
      <div class="lt-hero-actions"><a class="lt-btn lt-btn-primary lt-btn-lg" href="/register">Create account</a><a class="lt-btn lt-btn-secondary lt-btn-lg" href="/hosting">Browse hosting</a></div>
    </div>
  </div>
</section>
`;

const pages = [];

pages.push({
  file: 'site.html',
  title: `${PRODUCT} · Universal hosting platform`,
  description: 'Universal hosting for game servers, applications, websites, bots and databases. Real infrastructure, one panel, automatic provisioning on isolated Debian containers.',
  active: '/',
  body: homeBody,
});

/* ---------- HOSTING ---------- */
pages.push({
  file: 'hosting.html',
  title: `Hosting · ${PRODUCT}`,
  description: 'Browse real hosting products: game servers, applications, websites, bots and databases. Every product ships with predefined plans and automatic provisioning.',
  active: '/hosting',
  body: `<section class="lt-section-sm"><div class="lt-container">
    <span class="lt-kicker">Hosting marketplace</span>
    <h1 style="font-size:var(--lt-text-3xl);margin:10px 0 8px">Find the right place for your workload.</h1>
    <p class="muted" style="max-width:620px;font-size:var(--lt-text-lg)">Every product is a real hosted service with predefined plans. Pick one and ${PRODUCT} provisions it automatically on isolated infrastructure.</p>
    <div class="lt-product-grid mt-8" data-catalogue style="margin-top:32px">
      <a class="lt-product" href="/hosting/games"><span class="cat">Game servers</span><h3>Minecraft, Valheim, Rust</h3><p>Persistent storage, mods, scheduled restarts, SRV records.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/hosting/web"><span class="cat">Applications</span><h3>Node, Python, PHP, Go</h3><p>Exact runtimes, env vars, domains, TLS, GitHub deploys.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/hosting/websites"><span class="cat">Websites</span><h3>Static, CMS, storefronts</h3><p>Attach a domain, automatic SSL, upload or deploy from Git.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/hosting/bots"><span class="cat">Bots</span><h3>Discord, Telegram</h3><p>Long-running workers, restarts, logs, persistent storage.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/hosting/databases"><span class="cat">Databases</span><h3>PostgreSQL, MySQL, Redis</h3><p>Isolated data services, backups, private networking.</p><span class="lt-link">View plans</span></a>
      <a class="lt-product" href="/configure"><span class="cat">Custom</span><h3>Build your own</h3><p>Compose runtime + options; server-validated pricing.</p><span class="lt-link">Configure</span></a>
    </div>
  </div></section>`,
});

/* ---------- PRICING ---------- */
pages.push({
  file: 'pricing.html',
  title: `Pricing · ${PRODUCT}`,
  description: 'Simple, transparent plans. CPU, RAM and disk granted by your plan, resolved server-side. Start on the Free plan; define your own in admin.',
  active: '/pricing',
  body: `<section class="lt-section-sm"><div class="lt-container">
    <span class="lt-kicker">Pricing</span>
    <h1 style="font-size:var(--lt-text-3xl);margin:10px 0 8px">Simple plans. Real allocations.</h1>
    <p class="muted" style="max-width:560px">Resources are granted by your plan, not configured in a browser. Pricing is always resolved on the server.</p>

    <div class="lt-pricing" style="margin-top:40px">
      <div class="lt-price featured">
        <span class="flag">Included</span>
        <h3>Free</h3><p class="desc">Get started on real infrastructure.</p>
        <div class="amount">$0<small>/mo</small></div><div class="per">No credit card required</div>
        <ul><li>${CHECK} 1 vCPU</li><li>${CHECK} 512 MB RAM</li><li>${CHECK} 4 GB storage</li><li>${CHECK} Console, files, backups</li><li>${CHECK} Custom domain + SSL</li></ul>
        <a class="lt-btn lt-btn-primary lt-btn-block" href="/register">Create account</a>
      </div>
      <div class="lt-price">
        <h3>Your own plan</h3><p class="desc">Define plans in the admin Plan maker.</p>
        <div class="amount">—</div><div class="per">Set by your workspace admin</div>
        <ul><li>${CHECK} Custom CPU / RAM / disk</li><li>${CHECK} Per-product pricing</li><li>${CHECK} Same hardened runtime</li></ul>
        <a class="lt-btn lt-btn-secondary lt-btn-block" href="/login#/admin">Administration</a>
      </div>
      <div class="lt-price">
        <h3>Build your own</h3><p class="desc">Compose a plan from primitives.</p>
        <div class="amount">—</div><div class="per">Opt-in · server-validated</div>
        <ul><li>${CHECK} Choose runtime + version</li><li>${CHECK} Server-authoritative pricing</li><li>${CHECK} Validated combinations</li></ul>
        <a class="lt-btn lt-btn-secondary lt-btn-block" href="/configure">Build your own</a>
      </div>
    </div>

    <div class="lt-section-head" style="margin-top:64px"><span class="lt-kicker">Always included</span><h2 style="font-size:var(--lt-text-2xl)">No hidden infrastructure tax.</h2></div>
    <div class="lt-grid lt-grid-3">
      <div class="lt-feature"><h3>No per-seat surcharge</h3><p>Plans are per workspace, not per login. Invite your team.</p></div>
      <div class="lt-feature"><h3>No Dockerfile requirement</h3><p>Isolated builds; customers never mount a Docker socket.</p></div>
      <div class="lt-feature"><h3>Honest reporting</h3><p>When a provider is unconfigured, ${PRODUCT} says so instead of faking success.</p></div>
    </div>
  </div></section>`,
});

/* ---------- FEATURES ---------- */
pages.push({
  file: 'features.html',
  title: `Features · ${PRODUCT}`,
  description: 'Universal runtime, per-service isolation, real resource limits, hardened containers, live operations, domains & TLS, backups, teams, RBAC, audit, GitHub deploys and honest reporting.',
  active: '/features',
  body: `<section class="lt-section-sm"><div class="lt-container lt-prose">
    <span class="lt-kicker">Features</span>
    <h1 style="margin:10px 0 16px">Everything a real hosting platform needs.</h1>
    <p class="muted">Not a demo. ${PRODUCT} provisions real containers and gives you the operational surface to run them.</p>

    <h2>Provisioning &amp; runtime</h2>
    <div class="lt-grid lt-grid-2" style="margin-bottom:32px">
      <div class="lt-feature"><h3>Universal Debian runtime</h3><p>A pinned Debian Bookworm image with 20+ runtimes and exact versions; invalid selections are rejected.</p></div>
      <div class="lt-feature"><h3>Per-service isolation</h3><p>Every service in its own container, per-team networks, dropped capabilities, no host namespaces or Docker socket.</p></div>
      <div class="lt-feature"><h3>Resource limits</h3><p>CPU, RAM and disk granted by plan; client overrides ignored; enforced by the runtime.</p></div>
      <div class="lt-feature"><h3>Automatic provisioning</h3><p>Order → provision → health-check → running. No manual setup, no customer Dockerfiles.</p></div>
    </div>

    <h2>Operations</h2>
    <div class="lt-grid lt-grid-2" style="margin-bottom:32px">
      <div class="lt-feature"><h3>Console &amp; logs</h3><p>Send commands, stream output, inspect and clear logs.</p></div>
      <div class="lt-feature"><h3>File manager</h3><p>Browse, read, edit, upload, download; path-safe.</p></div>
      <div class="lt-feature"><h3>Backups &amp; schedules</h3><p>On-demand and scheduled snapshots, restore, cron tasks; host paths hidden.</p></div>
      <div class="lt-feature"><h3>Live metrics</h3><p>Real CPU/memory/disk/network time series; health reconciled continuously.</p></div>
      <div class="lt-feature"><h3>Domains &amp; TLS</h3><p>Custom domains, DNS verification, certificate provisioning, per-project subdomains, optional Cloudflare Tunnels.</p></div>
      <div class="lt-feature"><h3>Deployments</h3><p>GitHub OAuth, encrypted tokens, HMAC webhooks, idempotent auto-deploys, rollback.</p></div>
    </div>

    <h2>Platform</h2>
    <div class="lt-grid lt-grid-2">
      <div class="lt-feature"><h3>Multi-node</h3><p>Distributed Shade nodes register with the panel; honest per-node state; no secret exposure.</p></div>
      <div class="lt-feature"><h3>Teams &amp; RBAC</h3><p>Roles, granular permissions, tenant isolation, audited impersonation, 2FA.</p></div>
      <div class="lt-feature"><h3>Administration</h3><p>Products, plans, pricing, environments, nodes, customers, orders, packages, audit, analytics.</p></div>
      <div class="lt-feature"><h3>Honest by default</h3><p>Unconfigured providers report configuration-required; nothing is faked as paid or active.</p></div>
      <div class="lt-feature"><h3>Payments</h3><p>Stripe checkout + verified webhooks + invoices + refunds, or administrator-approved manual activation.</p></div>
      <div class="lt-feature"><h3>Notifications &amp; support</h3><p>In-product notifications and threaded support tickets with status and priority.</p></div>
    </div>
  </div></section>`,
});

/* ---------- DOCS ---------- */
pages.push({
  file: 'docs.html',
  title: `Documentation · ${PRODUCT}`,
  description: 'Getting started, runtimes, deploying, domains, backups, the API, and operations for .light universal hosting.',
  active: '/docs',
  body: `<section class="lt-section-sm"><div class="lt-container lt-prose">
    <span class="lt-kicker">Documentation</span>
    <h1 style="margin:10px 0 16px">Getting started</h1>
    <p>${PRODUCT} is a universal hosting platform. This page covers the essentials; the running control plane serves its own health and API endpoints.</p>

    <h2>Create a service</h2>
    <ol style="padding-left:22px;list-style:decimal;color:var(--lt-text-secondary)">
      <li>Create an account and open the dashboard.</li>
      <li>Choose a product and plan from the marketplace.</li>
      <li>Configure supported options; server validates combinations.</li>
      <li>Complete checkout; provisioning starts automatically.</li>
      <li>Manage the service: console, files, domains, backups, schedules, metrics.</li>
    </ol>

    <h2>Runtimes</h2>
    <p>Every service runs on a pinned Debian Bookworm base. There is no OS selection. Choose a runtime and an exact version (for example Node 22, Python 3.12, Java 21, PHP 8.3, Go 1.23). The launcher rejects anything not in the approved manifest. Runtime changes require an explicit migration and preserve data volumes.</p>

    <h2>Connecting a domain</h2>
    <p>Add a custom domain in the dashboard, create the DNS record shown, verify, and request TLS. Per-project subdomains are provided automatically. Optional Cloudflare Tunnel provisioning is available when Cloudflare credentials are configured.</p>

    <h2>Deploying from GitHub</h2>
    <p>Connect a GitHub account, select a repository and branch, and enable auto-deploy. Pushes trigger an idempotent redeploy with HMAC-verified webhooks. When GitHub is not configured, ${PRODUCT} reports an honest configuration-required state.</p>

    <h2>API</h2>
    <p>The control plane exposes a JSON API under <code>/api</code>. Authenticated routes require a bearer token. Health is at <code>/health</code>; software identification at <code>/api/identify</code>; branding at <code>/api/branding</code>. Pricing is always authoritative on the server.</p>

    <h2>Operations</h2>
    <p>Upgrade and restart; additive migrations run on start. Back up the data volumes. Reset an administrator with the provided reset-admin script. Run the test suite with <code>npm test</code>.</p>
  </div></section>`,
});

/* ---------- FAQ ---------- */
const FAQS = [
  ['What can I host?', 'Game servers, applications, websites, bots and databases — anything that runs on Linux. There is no OS selection; every service runs on a pinned Debian base with your chosen runtime.'],
  ['Do I need Docker knowledge?', 'No. Provisioning is automatic. You never provide a Dockerfile or mount a Docker socket; builds are isolated and images are approved.'],
  ['How are resources allocated?', 'CPU, RAM and disk are granted by your plan. Client-side overrides are ignored; the runtime enforces limits.'],
  ['Which plan should I pick?', 'Start on the Free plan. Administrators can define additional plans or a custom Build-Your-Own-Plan mode with server-authoritative pricing.'],
  ['Are custom domains and SSL supported?', 'Yes. Attach a custom domain, verify DNS, and certificates are provisioned. Per-project subdomains are included; Cloudflare Tunnels are optional.'],
  ['How do backups work?', 'Create snapshots on demand or on a schedule and restore in one click. Backup records never expose host storage paths.'],
  ['What happens when a provider is not configured?', 'Payments, email, GitHub, Cloudflare and TLS report an honest configuration-required state. Nothing is faked as paid or active.'],
  ['Is it secure?', 'Per-service isolation, no privileged containers, no host namespaces, dropped capabilities, per-team networks, rate limiting, JWT auth with 2FA, role-based access and a full audit log.'],
];
pages.push({
  file: 'faq.html',
  title: `FAQ · ${PRODUCT}`,
  description: 'Answers to common questions about .light universal hosting.',
  active: '/faq',
  body: `<section class="lt-section-sm"><div class="lt-container" style="max-width:760px">
    <span class="lt-kicker">FAQ</span><h1 style="margin:10px 0 24px">Frequently asked questions</h1>
    <div class="lt-faq">${FAQS.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
  </div></section>`,
});

/* ---------- ABOUT ---------- */
pages.push({
  file: 'about.html',
  title: `About · ${PRODUCT}`,
  description: '.light is a universal hosting platform by Trycord. Real infrastructure, one panel, honest reporting.',
  active: '/about',
  body: `<section class="lt-section-sm"><div class="lt-container lt-prose">
    <span class="lt-kicker">About</span><h1 style="margin:10px 0 16px">Universal hosting, honestly built.</h1>
    <p>${PRODUCT} is a universal hosting platform. It provisions isolated Debian containers for game servers, applications, websites, bots and databases, and gives you one panel to run them — console, files, domains, backups, schedules, metrics, teams and billing.</p>
    <h2>What we believe</h2>
    <ul>
      <li><strong>Real infrastructure.</strong> Every service is a real container with real resource limits; nothing is simulated.</li>
      <li><strong>Honest by default.</strong> When a provider is unconfigured, we say so. Nothing is faked as paid, active or secure.</li>
      <li><strong>Hardened.</strong> No privileged containers, no host namespaces, no Docker socket for customers, dropped capabilities, per-team networks.</li>
      <li><strong>Simple.</strong> You shouldn't need Docker knowledge or a pile of config to host something.</li>
    </ul>
    <h2>Built by Trycord</h2>
    <p>${PRODUCT} is a Trycord product. It runs as a single container or as a distributed panel plus Shade nodes, on your own infrastructure.</p>
  </div></section>`,
});

/* ---------- CONTACT ---------- */
pages.push({
  file: 'contact.html',
  title: `Contact · ${PRODUCT}`,
  description: 'Contact support for .light universal hosting.',
  active: '/contact',
  body: `<section class="lt-section-sm"><div class="lt-container" style="max-width:640px">
    <span class="lt-kicker">Contact</span><h1 style="margin:10px 0 8px">Talk to us.</h1>
    <p class="muted" style="margin-bottom:24px">Questions about hosting, billing or your workspace? Reach out.</p>
    <div class="lt-card lt-card-pad">
      <p class="muted">Contact handling depends on your workspace support configuration. Signed-in customers can open a threaded support ticket in the dashboard; that always reaches your operators. We are not claiming a public contact form delivers here.</p>
      <div class="lt-btn-row" style="margin-top:16px"><a class="lt-btn lt-btn-primary" href="/login#/support">Open a support ticket</a><a class="lt-btn lt-btn-secondary" href="/login">Sign in</a></div>
      <p class="lt-meta" style="margin-top:14px">Operator note: wire a real contact backend or inbox before advertising a public contact form. Nothing here is submitted to a fake endpoint.</p>
    </div>
    <p class="lt-meta" style="margin-top:16px">Prefer email? <a href="/login#/support">Open a support ticket</a> in your dashboard for account-specific help.</p>
  </div></section>`,
});

/* ---------- LEGAL ---------- */
pages.push({
  file: 'legal.html',
  title: `Legal · ${PRODUCT}`,
  description: 'Terms, privacy and acceptable use for .light.',
  active: '/legal',
  body: `<section class="lt-section-sm"><div class="lt-container lt-prose">
    <span class="lt-kicker">Legal</span><h1 style="margin:10px 0 16px">Terms, privacy &amp; acceptable use</h1>
    <p class="muted">The following summarizes the terms for using ${PRODUCT}. Operators self-hosting this software are responsible for their own legal terms; this text is a starting draft.</p>
    <h2>Service</h2><p>${PRODUCT} provides hosting infrastructure. You are responsible for the content and workloads you deploy and for complying with applicable law.</p>
    <h2>Acceptable use</h2><p>No illegal content, no infringement, no malware, no abuse or denial-of-service, no reselling isolation, no attempts to escape sandboxing or access other tenants.</p>
    <h2>Accounts</h2><p>Keep credentials secure, use a strong password, enable 2FA. You are responsible for activity under your account.</p>
    <h2>Billing</h2><p>Prices are shown before purchase and resolved server-side. Payment depends on configured providers; manual activation requires administrator approval. Nothing is marked paid without confirmation.</p>
    <h2>Privacy</h2><p>We store account, team, service, audit and billing data needed to operate the platform. Secrets are stored securely and never returned in plain text. Operators control their own data.</p>
    <h2>Ownership</h2><p>${PRODUCT} is a Trycord product. You retain rights to your own content; the platform retains rights to the software.</p>
  </div></section>`,
});

/* ---------- CONFIGURE ---------- */
pages.push({
  file: 'configure.html',
  title: `Build your own plan · ${PRODUCT}`,
  description: 'Compose a plan from runtime and resources; server-authoritative validation and pricing.',
  active: '/configure',
  body: `<section class="lt-section-sm"><div class="lt-container" style="max-width:720px">
    <span class="lt-kicker">Build your own</span><h1 style="margin:10px 0 8px">Compose a plan.</h1>
    <p class="muted" style="margin-bottom:24px">When custom plans are enabled, choose runtime, version and resources. Combinations are validated on the server; pricing is authoritative.</p>
    <div class="lt-card lt-card-pad">
      <div class="lt-grid lt-grid-2">
        <div class="lt-field"><label>Runtime</label><select class="lt-select"><option>Node</option><option>Python</option><option>Java</option><option>PHP</option><option>Go</option><option>Ruby</option><option>Rust</option></select></div>
        <div class="lt-field"><label>Version</label><input class="lt-input" placeholder="exact version"></div>
        <div class="lt-field"><label>vCPU</label><input class="lt-input" type="number" min="1" value="1"></div>
        <div class="lt-field"><label>Memory (MB)</label><input class="lt-input" type="number" min="128" value="512"></div>
        <div class="lt-field"><label>Storage (GB)</label><input class="lt-input" type="number" min="1" value="4"></div>
      </div>
      <p class="lt-meta" style="margin-top:8px">Custom plans are off by default. Your workspace admin can enable them; the server rejects incompatible selections.</p>
      <a class="lt-btn lt-btn-primary" href="/login">Continue in dashboard</a>
    </div>
  </div></section>`,
});

/* ---------- ORDER ---------- */
pages.push({
  file: 'order.html',
  title: `Order · ${PRODUCT}`,
  description: 'Order status.',
  active: '',
  body: `<section class="lt-section-sm"><div class="lt-container" style="max-width:640px">
    <span class="lt-kicker">Order</span><h1 style="margin:10px 0 8px">Order status.</h1>
    <div class="lt-card lt-card-pad"><p class="muted">Sign in to view order details, payment state and provisioning progress.</p><a class="lt-btn lt-btn-primary" href="/login">Sign in</a></div>
  </div></section>`,
});

/* ---------- CONNECT ---------- */
pages.push({
  file: 'connect.html',
  title: `Connect · ${PRODUCT}`,
  description: 'Connect your account.',
  active: '',
  body: `<section class="lt-section-sm"><div class="lt-container" style="max-width:640px">
    <span class="lt-kicker">Connect</span><h1 style="margin:10px 0 8px">Connect your account.</h1>
    <div class="lt-card lt-card-pad"><p class="muted">Link GitHub and other providers from your dashboard to deploy and manage your services.</p><a class="lt-btn lt-btn-primary" href="/login">Sign in</a></div>
  </div></section>`,
});

/* ---------- STORE ---------- */
pages.push({
  file: 'store.html',
  title: `Store · ${PRODUCT}`,
  description: 'Store.',
  active: '',
  body: `<section class="lt-section-sm"><div class="lt-container"><h1>Store</h1><p class="muted">Sign in to access your workspace storefront.</p><a class="lt-btn lt-btn-primary" href="/login">Sign in</a></div></section>`,
});

/* ---------- PRODUCT ---------- */
pages.push({
  file: 'product.html',
  title: `Product · ${PRODUCT}`,
  description: 'Product detail and plans.',
  active: '/hosting',
  body: `<section class="lt-section-sm"><div class="lt-container" style="max-width:860px">
    <span class="lt-kicker">Product</span><h1 style="margin:10px 0 8px" data-product-name>Loading product…</h1>
    <p class="muted" data-product-desc>Fetching product details from the catalogue.</p>
    <div class="lt-card lt-card-pad" style="margin-top:24px"><p class="muted">Choose a plan and continue in your dashboard.</p><a class="lt-btn lt-btn-primary" href="/login">Get started</a></div>
  </div></section>
  <script type="module">
    import api from '/js/api.js';
    const slug = location.pathname.split('/product/')[1] || new URLSearchParams(location.search).get('id') || '';
    try { const p = await api.product(slug); const n=document.querySelector('[data-product-name]'); const d=document.querySelector('[data-product-desc]'); if(n)n.textContent=p.product?.name||p.name||'Product'; if(d)d.textContent=p.product?.shortDescription||p.product?.description||''; } catch {}
  </script>`,
});

for (const p of pages) {
  const html = page(p);
  writeFileSync(path.join(OUT, p.file), html);
  console.log('wrote', p.file);
}
