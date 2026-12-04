// Abre o link público e mostra o endereço em destaque. Com LOGIN_DOMINIO no .env (o domínio fixo do ngrok do POY LIVE)
// usa o ngrok nesse domínio, que é o que o login "Conectar com a Twitch/Kick" precisa; senão, um link aleatório do Cloudflare.
// Também grava em data/link-publico.txt, que o Painel do Streamer mostra. Rodado pelo iniciar-live.bat/.sh.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(ROOT, 'data', 'link-publico.txt');
const PORT = process.env.PORT || 8787;

/** Acha o endereço trycloudflare numa linha do log do cloudflared. */
export const findLink = (text) => text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0] ?? null;

/** Lê uma chave do .env (sem mostrar nada). */
export function envValue(text, key) {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(key + '='));
  return line ? line.slice(key.length + 1).trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '') : '';
}

function has(cmd) { return spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd]).status === 0; }

function show(link) {
  fs.writeFileSync(FILE, link);
  const bar = '='.repeat(link.length + 8);
  console.log(`\n${bar}\n  LINK DO JOGO PARA O CHAT:\n\n    ${link}\n\n  Guia:  ${link}/como-jogar.html\n${bar}\n`);
  console.log('Deixe esta janela aberta durante a live. O link também aparece no Painel do Streamer.');
}

function findExe() {
  if (spawnSync(process.platform === 'win32' ? 'where' : 'which', ['cloudflared']).status === 0) return 'cloudflared';
  // instalado agora pelo winget: o PATH desta janela ainda não sabe dele
  const pf = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links')].filter(Boolean);
  return pf.flatMap((d) => [path.join(d, 'cloudflared', 'cloudflared.exe'), path.join(d, 'cloudflared.exe')]).find((f) => fs.existsSync(f)) ?? null;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.rmSync(FILE, { force: true });
  let domain = '';
  try { domain = envValue(fs.readFileSync(path.join(ROOT, '.env'), 'utf8'), 'LOGIN_DOMINIO'); } catch {}
  if (domain && has('ngrok')) {
    // o POY LIVE pode ter aberto o ngrok na porta dele: o jogo assume o domínio e repassa o site do POY (/conta/) para ele
    if (process.platform === 'win32') spawnSync('taskkill', ['/im', 'ngrok.exe', '/f'], { stdio: 'ignore' });
    console.log(`Abrindo o link fixo https://${domain} ...`);
    const ng = spawn('ngrok', ['http', `--url=${domain}`, String(PORT), '--log=stdout'], { stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' });
    let shown = false, out = '';
    const onData = (buf) => {
      out += String(buf);
      if (!shown && /started tunnel|url=https:/.test(out)) { shown = true; show(`https://${domain}`); }
      if (/ERR_NGROK_\d+/.test(String(buf))) console.log('[!] ngrok:', String(buf).match(/msg="?([^"\n]*)/)?.[1] ?? String(buf).trim());
    };
    ng.stdout.on('data', onData);
    ng.stderr.on('data', onData);
    ng.on('exit', (code) => { fs.rmSync(FILE, { force: true }); console.log(`\n[!] O link público caiu (código ${code}). Feche esta janela e abra o iniciar-live.bat de novo.`); });
    const stopNg = () => { fs.rmSync(FILE, { force: true }); ng.kill(); process.exit(0); };
    process.on('SIGINT', stopNg);
    process.on('SIGTERM', stopNg);
  } else {
  if (domain) console.log('[!] LOGIN_DOMINIO está no .env, mas o ngrok não está instalado: usando link do Cloudflare (sem o botão Conectar com a Twitch/Kick).');
  const exe = findExe();
  if (!exe) {
    console.log('\n[!] cloudflared não está instalado: sem link público.');
    console.log('    No Windows, abra o Terminal e rode:  winget install --id Cloudflare.cloudflared');
    console.log('    Depois feche tudo e abra o iniciar-live.bat de novo.\n');
    process.exit(1);
  }
  console.log('Criando o link público... (leva uns 10 segundos)');
  const cf = spawn(exe, ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`], { stdio: ['ignore', 'pipe', 'pipe'] });
  let shown = false;
  const onData = (buf) => {
    const link = !shown && findLink(String(buf));
    if (!link) return;
    shown = true;
    show(link);
  };
  cf.stdout.on('data', onData);
  cf.stderr.on('data', onData);
  cf.on('exit', (code) => { fs.rmSync(FILE, { force: true }); console.log(`\n[!] O link público caiu (código ${code}). Feche esta janela e abra o iniciar-live.bat de novo.`); });
  const stop = () => { fs.rmSync(FILE, { force: true }); cf.kill(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  }
}
