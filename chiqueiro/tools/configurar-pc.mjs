// Configuração de um clique no PC do streamer (rode pelo configurar-pc.bat):
// 1) copia Client ID/Secret da Twitch e da Kick do POY LIVE (sistema\config.json → login) para o .env do jogo;
// 2) cria no OBS (aberto) a fonte de navegador do overlay do Chiqueiro, pela WebSocket do próprio OBS.
// Nunca mostra os segredos na tela.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENV = path.join(ROOT, '.env');
const OVERLAY_URL = 'http://localhost:8787/overlay.html';
const SOURCE = '🐷 Chiqueiro RPG (overlay)';

/** Troca/insere chaves no texto de um .env, mantendo o resto (comentários, ADMIN_TOKEN...). Só grava valores não vazios. */
export function mergeEnv(text, values) {
  const lines = text.split(/\r?\n/);
  for (const [k, v] of Object.entries(values)) {
    if (!v) continue;
    const i = lines.findIndex((l) => l.startsWith(k + '='));
    if (i >= 0) lines[i] = `${k}=${v}`; else lines.push(`${k}=${v}`);
  }
  return lines.join('\n');
}

function findPoyConfig() {
  const home = os.homedir();
  const desks = [path.join(home, 'Desktop'), path.join(home, 'OneDrive', 'Desktop'), path.join(home, 'OneDrive', 'Área de Trabalho'), path.join(home, 'Área de Trabalho'), path.join(home, 'Documents')];
  const cands = [!process.argv[2]?.startsWith('--') && process.argv[2], ...desks.map((d) => path.join(d, 'POY LIVE', 'sistema', 'config.json')), ...desks.map((d) => path.join(d, 'poy-live', 'sistema', 'config.json'))].filter(Boolean);
  return cands.find((p) => fs.existsSync(p));
}

function creds() {
  const file = findPoyConfig();
  if (!file) { console.log('[!] Não achei o POY LIVE (Desktop\\POY LIVE\\sistema\\config.json). Arraste o config.json em cima do configurar-pc.bat.'); return; }
  let cfg; try { cfg = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { console.log('[!] Não consegui ler', file); return; }
  const tw = cfg.login?.twitch ?? {}, kk = cfg.login?.kick ?? {};
  const values = {
    TWITCH_CLIENT_ID: tw.clientId, TWITCH_CLIENT_SECRET: tw.clientSecret, TWITCH_CHANNEL: cfg.direto?.donos?.twitch,
    KICK_CLIENT_ID: kk.clientId, KICK_CLIENT_SECRET: kk.clientSecret, KICK_CHANNEL: cfg.direto?.donos?.kick,
    LOGIN_DOMINIO: String(cfg.login?.dominio ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, ''),
  };
  if (!fs.existsSync(ENV)) fs.copyFileSync(path.join(ROOT, '.env.example'), ENV);
  fs.writeFileSync(ENV, mergeEnv(fs.readFileSync(ENV, 'utf8'), values));
  console.log(`[ok] Lido de ${file}`);
  console.log(`     Login "Conectar com a Twitch/Kick": ${values.LOGIN_DOMINIO ? 'domínio ' + values.LOGIN_DOMINIO : 'SEM domínio no POY LIVE (fica o !porco no chat)'}`);
  console.log(`     Twitch: ${tw.clientId && tw.clientSecret ? 'chaves copiadas' : 'SEM chaves no POY LIVE'} · Kick: ${kk.clientId && kk.clientSecret ? 'chaves copiadas' : 'SEM chaves no POY LIVE'}`);
}

function obs() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(path.join(process.env.APPDATA || '', 'obs-studio', 'plugin_config', 'obs-websocket', 'config.json'), 'utf8')); } catch {}
  const pass = c.auth_required === false ? '' : (c.server_password || '');
  const sha = (t) => crypto.createHash('sha256').update(t).digest('base64');
  return new Promise((done) => {
    let ws; const pend = new Map(); let n = 0;
    const fail = (msg) => { console.log('[!] OBS:', msg); try { ws.close(); } catch {} done(); };
    const timer = setTimeout(() => fail('não respondeu. Abra o OBS e ligue Ferramentas → Configurações do WebSocket → Ativar servidor.'), 8000);
    const req = (requestType, requestData = {}) => new Promise((r) => { const requestId = String(++n); pend.set(requestId, r); ws.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData } })); });
    try { ws = new WebSocket(`ws://127.0.0.1:${c.server_port || 4455}`); } catch (e) { return fail(String(e)); }
    ws.onerror = () => fail('OBS fechado ou WebSocket desligado (Ferramentas → Configurações do WebSocket → Ativar servidor).');
    ws.onmessage = async (ev) => {
      const m = JSON.parse(String(ev.data));
      if (m.op === 0) {
        const d = { rpcVersion: 1 };
        if (m.d.authentication) d.authentication = sha(sha(pass + m.d.authentication.salt) + m.d.authentication.challenge);
        return ws.send(JSON.stringify({ op: 1, d }));
      }
      if (m.op === 7) { pend.get(m.d.requestId)?.(m.d); pend.delete(m.d.requestId); return; }
      if (m.op !== 2) return;
      clearTimeout(timer);
      const scene = (await req('GetCurrentProgramScene')).responseData?.currentProgramSceneName;
      const inputs = (await req('GetInputList', { inputKind: 'browser_source' })).responseData?.inputs ?? [];
      // qualquer fonte que já aponte para o overlay do Chiqueiro (criada à mão, com outro nome) é recarregada
      const mine = [];
      for (const i of inputs) {
        const url = (await req('GetInputSettings', { inputName: i.inputName })).responseData?.inputSettings?.url ?? '';
        if (i.inputName === SOURCE || /localhost:8787\/overlay\.html|127\.0\.0\.1:8787\/overlay\.html/.test(url)) mine.push(i.inputName);
      }
      if (!mine.length) {
        const r = await req('CreateInput', { sceneName: scene, inputName: SOURCE, inputKind: 'browser_source', inputSettings: { url: OVERLAY_URL, width: 1920, height: 1080, fps: 30, reroute_audio: false, shutdown: false } });
        console.log(r.requestStatus?.result ? `[ok] OBS: fonte "${SOURCE}" criada na cena "${scene}".` : `[!] OBS recusou criar a fonte: ${r.requestStatus?.comment ?? ''}`);
      }
      for (const name of mine) {
        if (name === SOURCE) await req('SetInputSettings', { inputName: name, inputSettings: { url: OVERLAY_URL, width: 1920, height: 1080 } });
        await req('PressInputPropertiesButton', { inputName: name, propertyName: 'refreshnocache' });
        console.log(`[ok] OBS: overlay "${name}" atualizado e recarregado.`);
      }
      ws.close(); done();
    };
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (process.argv[2] !== '--so-obs') creds();
  if (process.argv[2] !== '--so-chaves') await obs();
}
