// Abre o link público (Cloudflare quick tunnel) e mostra o endereço em destaque.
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

function findExe() {
  if (spawnSync(process.platform === 'win32' ? 'where' : 'which', ['cloudflared']).status === 0) return 'cloudflared';
  // instalado agora pelo winget: o PATH desta janela ainda não sabe dele
  const pf = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links')].filter(Boolean);
  return pf.flatMap((d) => [path.join(d, 'cloudflared', 'cloudflared.exe'), path.join(d, 'cloudflared.exe')]).find((f) => fs.existsSync(f)) ?? null;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.rmSync(FILE, { force: true });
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
    fs.writeFileSync(FILE, link);
    const bar = '='.repeat(link.length + 8);
    console.log(`\n${bar}\n  LINK DO JOGO PARA O CHAT:\n\n    ${link}\n\n  Guia:  ${link}/como-jogar.html\n${bar}\n`);
    console.log('Deixe esta janela aberta durante a live. O link também aparece no Painel do Streamer.');
  };
  cf.stdout.on('data', onData);
  cf.stderr.on('data', onData);
  cf.on('exit', (code) => { fs.rmSync(FILE, { force: true }); console.log(`\n[!] O link público caiu (código ${code}). Feche esta janela e abra o iniciar-live.bat de novo.`); });
  const stop = () => { fs.rmSync(FILE, { force: true }); cf.kill(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
