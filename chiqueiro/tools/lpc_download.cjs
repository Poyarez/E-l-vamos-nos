// Baixa as folhas dos porquinhos no gerador Universal LPC (uso: node tools/lpc_download.cjs <pasta>).
const { chromium } = require('playwright');
const list = require('./lpc_chars.json');
const DIR = process.argv[2] || 'lpc-src';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 1400 } });
  const p = await ctx.newPage();
  for (const [name, items] of Object.entries(list)) {
    const hash = 'sex=male&body=Body_Color_light&head=Pig_light&expression=Neutral_light&' + items;
    await p.goto('about:blank');
    await p.goto('https://liberatedpixelcup.github.io/Universal-LPC-Spritesheet-Character-Generator/#' + hash, { waitUntil: 'networkidle', timeout: 60000 });
    await p.waitForTimeout(2000);
    const got = new URLSearchParams(p.url().split('#')[1]);
    const lost = [...new URLSearchParams(hash)].filter(([k, v]) => got.get(k) !== v).map(([k, v]) => `${k}=${v}`);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.getByText('Spritesheet (PNG)').click()]);
    await dl.saveAs(`${DIR}/${name}.png`);
    const [dc] = await Promise.all([p.waitForEvent('download'), p.getByText('Credits (CSV)').click()]);
    await dc.saveAs(`${DIR}/${name}.csv`);
    console.log('OK', name, lost.length ? 'IGNORADOS: ' + lost.join(' ') : '');
  }
  await b.close();
})().catch((e) => { console.log('ERR', e.message.split('\n')[0]); process.exit(1); });
