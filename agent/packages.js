// ============================================================================
// Shade — product-aware software package installation engine.
// Runs on the node, writes only into the instance's persistent app directory,
// which is bind-mounted into the Debian workload container.
// No host privileges, no Docker socket, no customer-provided URLs.
// ============================================================================
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const MOJANG_MANIFEST = 'https://launchermeta.mojang.com/mc/game/version_manifest.json';
const PAPER_API = 'https://fill.papermc.io/v3/projects/paper';
const PURPUR_API = 'https://api.purpurmc.org/v2/purpur';

function safeName(name) { return String(name || '').replace(/[^A-Za-z0-9._-]/g, ''); }

async function fetchJson(url, timeout = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const r = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': '.light-shade/1.0 (https://trycord.dev)' } });
    if (!r.ok) throw new Error(`artifact_resolution_http_${r.status}`);
    return await r.json();
  } finally { clearTimeout(timer); }
}

async function download(url, target, expectedHash, algorithm = 'sha256') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 180000);
  try {
    const r = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': '.light-shade/1.0 (https://trycord.dev)' } });
    if (!r.ok) throw new Error(`artifact_download_http_${r.status}`);
    const chunks = [];
    let bytes = 0;
    for await (const chunk of r.body) {
      bytes += chunk.length;
      if (bytes > 512 * 1024 * 1024) throw new Error('artifact_too_large');
      chunks.push(chunk);
    }
    const buf = Buffer.concat(chunks);
    if (expectedHash) {
      const actual = crypto.createHash(algorithm).update(buf).digest('hex');
      if (actual.toLowerCase() !== String(expectedHash).toLowerCase()) throw new Error('artifact_checksum_mismatch');
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const temp = path.join(path.dirname(target), '.artifact-'+crypto.randomUUID()+'.tmp');
    try {
      fs.writeFileSync(temp, buf, { flag: 'wx' });
      // Link is atomic and refuses to replace an already installed artifact.
      fs.linkSync(temp, target);
    } finally { fs.rmSync(temp, { force: true }); }
    return { bytes: buf.length, verified: Boolean(expectedHash) };
  } finally { clearTimeout(timer); }
}

function writeProperties(dir, config) {
  const p = {
    'server-name': config.motd || 'A .light server', 'motd': config.motd || 'A .light server',
    'max-players': config.maxPlayers || 20, 'difficulty': config.difficulty || 'normal',
    'gamemode': config.gameMode || 'survival', 'pvp': config.pvp === false ? 'false' : 'true',
    'online-mode': config.onlineMode === false ? 'false' : 'true',
    'view-distance': config.viewDistance || 10, 'level-seed': config.seed || '',
    'server-port': 25565, 'spawn-protection': 0,
  };
  fs.mkdirSync(dir, { recursive: true });
  writeOnce(path.join(dir, 'server.properties'),
    Object.entries(p).map(([k, v]) => `${k}=${String(v).replace(/[\r\n]/g, ' ')}`).join('\n') + '\n');
  // Only write eula.txt when the customer explicitly accepted it.
  if (config.eulaAccepted === true || config.eulaAccepted === 'true') {
    writeOnce(path.join(dir, 'eula.txt'), 'eula=true\n');
  }
  for (const f of ['ops.json','whitelist.json','banned-players.json','banned-ips.json']) {
    const file = path.join(dir, f);
    writeOnce(file, '[]\n');
  }
}

function writeOnce(file, data, mode = 0o644) {
  try { fs.writeFileSync(file, data, { mode, flag: 'wx' }); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
}

export function isJavaPackage(kind) {
  return ['minecraft-vanilla', 'minecraft-paper', 'minecraft-purpur'].includes(kind);
}
export function javaStartup(memoryMb) {
  const mem = Number(memoryMb);
  if (!Number.isFinite(mem) || mem < 256) throw new Error('minecraft_memory_too_low');
  const heap = Math.floor(mem * 0.75);
  return `exec java -Xms128M -Xmx${heap}M -jar server.jar nogui`;
}
function regularFile(file) {
  try { if (!fs.lstatSync(file).isFile()) throw new Error('package_path_not_regular_file'); return true; }
  catch (e) { if (e.code === 'ENOENT') return false; throw e; }
}
function requireEula(dir, config) {
  const eula = path.join(dir, 'eula.txt');
  const accepted = config?.eulaAccepted === true || config?.eulaAccepted === 'true';
  if (config?.eulaAccepted === false || config?.eulaAccepted === 'false') throw new Error('minecraft_eula_required');
  if (regularFile(eula)) {
    const fd = fs.openSync(eula, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    let text; try { text = fs.readFileSync(fd, 'utf8'); } finally { fs.closeSync(fd); }
    if (!/^eula=true\s*$/m.test(text)) throw new Error('minecraft_eula_required');
  } else if (!accepted) throw new Error('minecraft_eula_required');
}
/** Install the purchased package into the persistent service directory. */
export async function installPackage({ installKind, name, version, runtimeVersion, downloadUrl, sha256, startupTemplate, config }, dir, memoryMb) {
  if (!installKind) return { installed: false, reason: 'no_package' };
  // Image-based packages (e.g. Trycord) carry the application inside their
  // approved Docker image — no artifact is downloaded into the customer volume.
  // We only prepare persistent directories and write runtime config.
  if (installKind === 'trycord') {
    // The application binary is baked into the custom image at /app/backend.
    // The customer-visible workspace (/home/container -> this dir) holds only
    // persistent data + config; the runtime layer stays replaceable.
    fs.mkdirSync(path.join(dir, 'data'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'uploads'), { recursive: true });
    const envFile = path.join(dir, '.env');
    let jwt = '';
    try {
      const prior = fs.readFileSync(envFile, 'utf8');
      jwt = (prior.match(/^JWT_SECRET=(.+)$/m) || [])[1] || '';
    } catch { /* first install */ }
    if (!jwt) jwt = crypto.randomBytes(32).toString('hex');
    const env = {
      NODE_ENV: 'production', PORT: '9971', HOST: '0.0.0.0', DB_CLIENT: 'sqlite',
      DB_FILE: '/home/container/data/trycord.db', UPLOAD_DIR: '/home/container/uploads',
      SERVER_HOST_TYPE: 'express', MAIL_MODE: String(config?.mailMode || 'log'),
      TRYCORD_INSTANCE_ID: String(config?.instanceName || 'trycord').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60) || 'trycord',
      JWT_SECRET: jwt,
      DOTENV_CONFIG_PATH: '/home/container/.env',
      TINI_SUBREAPER: '1',
    };
    if (config?.publicUrl) env.TRYCORD_PUBLIC_URL = String(config.publicUrl).slice(0, 500);
    fs.writeFileSync(envFile, Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', { mode: 0o600 });
    // The image runs as the non-root `node` user (uid 1000). The agent creates
    // these host-side paths as root, so hand them to uid 1000 or SQLite cannot
    // create its database and the container crash-loops on "unable to open file".
    const chown = (p) => { try { fs.chownSync(p, 1000, 1000); } catch { /* non-linux / already owned */ } };
    chown(dir); chown(path.join(dir, 'data')); chown(path.join(dir, 'uploads')); chown(envFile);
    return {
      installed: true, imageBased: true,
      startup: 'cd /app/backend && exec node src/server.js',
      env,
    };
  }
  fs.mkdirSync(dir, { recursive: true });
  let result;
  const java = isJavaPackage(installKind);
  if (java) {
    requireEula(dir, config);
    javaStartup(memoryMb);
  }
  if (java && regularFile(path.join(dir, 'server.jar'))) {
    writeProperties(dir, config || {});
    return { installed: true, reused: true, startup: javaStartup(memoryMb) };
  }
  switch (installKind) {
    case 'minecraft-vanilla': {
      const manifest = await fetchJson(MOJANG_MANIFEST);
      const meta = manifest.versions.find((v) => v.id === version);
      if (!meta) throw new Error('unsupported_minecraft_version');
      const versionData = await fetchJson(meta.url);
      const jar = versionData.downloads?.server;
      if (!jar?.url) throw new Error('minecraft_artifact_unavailable');
      result = await download(jar.url, path.join(dir, 'server.jar'), jar.sha1, 'sha1');
      break;
    }
    case 'minecraft-paper': {
      // Paper's maintained API is fill.papermc.io v3 (v2 is sunset).
      if (!/^[0-9]+(?:\.[0-9]+){1,2}$/.test(version)) throw new Error('unsupported_minecraft_version');
      const builds = await fetchJson(`${PAPER_API}/versions/${version}/builds`);
      const artifact = Array.isArray(builds) && builds.find(b => b.channel === 'STABLE')?.downloads?.['server:default'];
      if (!artifact?.url || !/^[a-f0-9]{64}$/i.test(artifact.checksums?.sha256 || '')) throw new Error('package_build_unavailable');
      result = await download(artifact.url, path.join(dir, 'server.jar'), artifact.checksums.sha256);
      break;
    }
    case 'minecraft-purpur': {
      const versions = await fetchJson(`${PURPUR_API}/versions`);
      if (!versions.versions?.includes(version)) throw new Error('unsupported_minecraft_version');
      const build = await fetchJson(`${PURPUR_API}/${version}/latest`);
      if (!build.build) throw new Error('package_build_unavailable');
      const url = `${PURPUR_API}/${version}/${build.build}/download`;
      result = await download(url, path.join(dir, 'server.jar'), build.sha256 || sha256);
      break;
    }
    default:
      // The runtime scaffold already provides a working Debian app environment.
      // Specialised installers (Spigot/Forge/NeoForge/Bedrock/Terraria) are
      // implemented per package definition and fail loudly rather than fake it.
      return { installed: false, reason: 'installer_not_available', installKind };
  }

  if (installKind.startsWith('minecraft')) {
    writeProperties(dir, config || {});
    const startup = javaStartup(memoryMb);
    writeOnce(path.join(dir, 'start.sh'), `#!/bin/sh\n${startup}\n`, 0o755);
    return { installed: true, ...result, startup, eulaAccepted: true };
  }
  return { installed: true, ...result };
}
