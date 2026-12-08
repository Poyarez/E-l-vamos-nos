// Gera client/public/weapons/hand/<id>.png das armas desenhadas por código (o overlay do OBS não roda o Phaser).
// Uso: npx esbuild tools/wentry.ts ... (veja o topo de wentry.ts) e depois npx tsx tools/build_code_weapons.mts
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync } from 'node:fs'; import { execSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const root = new URL('..', import.meta.url).pathname;
execSync(`npx esbuild ${root}tools/wentry.ts --bundle --outfile=/tmp/wentry.js --format=iife --log-level=error`, { cwd: root });
const b = await chromium.launch(); const p = await b.newPage();
await p.setContent('<div id=o></div>'); await p.addScriptTag({ path: '/tmp/wentry.js' });
const out: Record<string, string> = await p.evaluate(() => (window as any).__weapons);
mkdirSync(root + 'client/public/weapons/hand', { recursive: true });
for (const [id, url] of Object.entries(out)) writeFileSync(`${root}client/public/weapons/hand/${id}.png`, Buffer.from(url.split(',')[1], 'base64'));
console.log(Object.keys(out).length, 'armas'); await b.close();
