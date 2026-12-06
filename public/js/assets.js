// Brand assets + inline icons. Single source of truth for visuals. No emoji.
export const ASSETS = {
  mark: '/assets/logos/light-mark.svg',
  wordmark: '/assets/logos/light-wordmark.svg',
  primary: '/assets/logos/light-primary.svg',
  favicon: '/assets/logos/favicon.svg',
};

const ICONS = {
  overview: 'monitoring', monitoring: 'monitoring', instances: 'instances', applications: 'applications',
  network: 'network', storage: 'storage', backups: 'backups', schedules: 'schedules', settings: 'settings',
  security: 'security', teams: 'teams', templates: 'templates', terminal: 'terminal', nodes: 'nodes',
};

export function icon(name, size = 18) { return `/assets/icons/${ICONS[name] || name || 'applications'}.svg`; }
export function iconImg(name, size = 18, className = '') {
  return `<img src="${icon(name)}" width="${size}" height="${size}" alt="" class="lt-icon ${className}" aria-hidden="true">`;
}
export function brandMark(size = 36) { return `<img src="${ASSETS.mark}" width="${size}" height="${size}" alt=".light" aria-hidden="true">`; }
export function brandWordmark(height = 28) { return `<img src="${ASSETS.wordmark}" height="${height}" alt=".light">`; }

window.__LT_ASSETS__ = { ASSETS, icon, iconImg, brandMark, brandWordmark };
