# Storage + backup audit

## Storage
Per-instance `/home/container` app + `volume-N`. Persistent across restart. Runtime change preserve data. Backup/restore separate. File ops confined. `storageUsage`. `disk_gb`. **No disk quota.** **[V.]** 

## Backups
`backups`; `instance.backup`; `instance.restore`; `createBackup`; `restoreBackup`. `.tar.gz`. `name`. `location` hidden; `size_bytes` masked `sizeBytes`; `schedules` backup. **Restore + schedule + retention + backup-storage capacity + tested restoration in real container NOT verified.** Backup restore `location` confined. 

## Database
`.light` SQLite; `migrations`. Backup instructions `data` volume; not tested. `packages/trycord` `scripts-src/db-backup|db-restore`. **No automated production backup in `.light` compose.**