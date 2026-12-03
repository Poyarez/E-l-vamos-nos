// Teste de carga: N espectadores conectam, criam personagem, andam na vila e caçam.
// Uso: node tools/loadtest.ts [N=150] [segundos=60] [url=ws://localhost:8787/ws]
import WebSocket from 'ws';
import { CLASSES } from '../shared/classes.ts';

const N = Number(process.argv[2] ?? 150);
const SECS = Number(process.argv[3] ?? 60);
const URL = process.argv[4] ?? 'ws://localhost:8787/ws';
const run = Date.now().toString(36);
let msgs = 0, bytes = 0, errors = 0, hunting = 0, kills = 0, disconnects = 0;
const lat: number[] = [];

function bot(i: number) {
  return new Promise<void>((resolve) => {
    const ws = new WebSocket(URL);
    let pingAt = 0;
    const send = (m: object) => ws.readyState === 1 && ws.send(JSON.stringify(m));
    ws.on('open', () => send({ type: 'hello', token: `carga-${run}-${i}-${'x'.repeat(20)}` }));
    ws.on('message', (d) => {
      msgs++; bytes += (d as Buffer).length;
      const m = JSON.parse(String(d));
      if (m.type === 'welcome') send({ type: 'create', name: `B${run.slice(-4)}${i}`, classId: CLASSES[i % 10].id, appearance: { skin: i % 6, eyes: i % 3 } });
      if (m.type === 'character' && !hunting_[i]) {
        hunting_[i] = true;
        if (i % 3 === 0) { // um terço fica andando na vila
          const walk = setInterval(() => { pingAt = Date.now(); send({ type: 'move', x: 1000 + Math.random() * 1000, y: 1000 + Math.random() * 400 }); }, 250);
          ws.on('close', () => clearInterval(walk));
        } else { hunting++; send({ type: 'hunt.start', regionId: 'bosque_lodos' }); }
      }
      if ((m.type === 'presence' || m.type === 'presence.delta') && pingAt) { lat.push(Date.now() - pingAt); pingAt = 0; }
      if (m.type === 'hunt.events') for (const e of m.events) if (e.t === 'kill') kills++;
      if (m.type === 'error') errors++;
    });
    ws.on('close', () => { disconnects++; resolve(); });
    ws.on('error', () => { errors++; });
    setTimeout(() => ws.close(), SECS * 1000);
  });
}
const hunting_: boolean[] = [];
const t0 = Date.now();
const all: Promise<void>[] = [];
for (let i = 0; i < N; i++) { all.push(bot(i)); await new Promise((r) => setTimeout(r, 15)); }
await Promise.all(all);
lat.sort((a, b) => a - b);
const s = (Date.now() - t0) / 1000;
console.log(JSON.stringify({ bots: N, seconds: s.toFixed(0), hunting, kills, errors, msgsPerSec: (msgs / s).toFixed(0), kbPerSec: (bytes / s / 1024).toFixed(0),
  presenceLatencyMs: { p50: lat[lat.length >> 1], p95: lat[Math.floor(lat.length * 0.95)], max: lat.at(-1) } }));
