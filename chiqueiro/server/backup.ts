// Cópias do banco: uma ao iniciar e outra a cada 6 h, guardando as 12 mais recentes.
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Db } from './db.ts';

export function backupNow(db: Db, dir: string, keep = 12) {
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `chiqueiro-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
  db.raw.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  const old = readdirSync(dir).filter((f) => f.startsWith('chiqueiro-') && f.endsWith('.db')).sort();
  for (const f of old.slice(0, Math.max(0, old.length - keep))) rmSync(join(dir, f));
  return file;
}

export function startBackups(db: Db, dir: string, log: (...a: unknown[]) => void, everyMs = 6 * 3600_000) {
  const run = () => { try { log(`[backup] ${backupNow(db, dir)}`); } catch (e) { log('[backup] falhou', e); } };
  run();
  const t = setInterval(run, everyMs);
  return { stop: () => clearInterval(t) };
}
