// Vila do Chiqueiro: céu de fim de tarde, montanhas, castelo, colinas, casas, construções e adereços.
// Camadas largas são fatiadas em blocos de 800px para caber no limite de textura de qualquer GPU.
import { P, ink, rgrad, rng, shade, svg, vgrad } from './svg.ts';

export const TILE = 800;
export const GROUND_Y = 560; // onde as construções se apoiam
export const WALK_Y = 640;   // linha dos pés dos personagens

// ---------------- céu e fundo ----------------
const sky = () => {
  const [d, u] = vgrad([[0, '#1f2a47'], [0.35, P.navy], [0.62, '#77618E'], [0.82, '#d98f6a'], [1, '#f2c27a']]);
  const [sd, su] = rgrad([[0, '#fff3c4', 1], [0.25, '#ffd98a', 0.8], [1, '#f2a65a', 0]]);
  const r = rng(11);
  const stars = Array.from({ length: 50 }, () => `<circle cx="${(r() * 1280).toFixed(0)}" cy="${(r() * 220).toFixed(0)}" r="${(0.6 + r() * 1.4).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join('');
  return svg(1280, 720, `<rect width="1280" height="720" fill="${u}"/>${stars}<circle cx="880" cy="470" r="260" fill="${su}"/><circle cx="880" cy="470" r="62" fill="#fff1c2"/>`, d + sd);
};

const cloud = (seed: number) => {
  const r = rng(seed);
  const n = 5 + Math.floor(r() * 3);
  let puffs = '';
  for (let i = 0; i < n; i++) {
    const x = 40 + (i / (n - 1)) * 200, y = 90 - Math.sin((i / (n - 1)) * Math.PI) * (20 + r() * 20);
    puffs += `<circle cx="${x}" cy="${y}" r="${24 + r() * 16}"/>`;
  }
  return svg(280, 140, `
    <g fill="#f6d9b8" ${ink(3)}>${puffs}<rect x="40" y="86" width="200" height="34" rx="17"/></g>
    <g fill="#f6d9b8">${puffs.replace(/r="([\d.]+)"/g, (_, v) => `r="${Number(v) - 3}"`)}<rect x="42" y="88" width="196" height="30" rx="15"/></g>
    <rect x="44" y="102" width="192" height="16" rx="8" fill="#e5b49a"/>`);
};

const mountains = () => {
  const ridge = (y: number, amp: number, seed: number, w: number) => {
    const r = rng(seed);
    let d = `M0 720 L0 ${y}`;
    for (let x = 0; x <= w; x += 60) d += ` L${x} ${y - r() * amp - (x % 240 === 0 ? amp * 0.6 : 0)}`;
    return d + ` L${w} 720 Z`;
  };
  const w = 1800;
  const castle = `<g transform="translate(1130 250)">
    <path d="M-120 230 C-80 150 -20 130 40 130 C100 130 160 160 200 230 Z" fill="#5d4f78" ${ink(3)}/>
    <rect x="-10" y="40" width="90" height="100" fill="#4a3f63" ${ink(3)}/>
    <rect x="-40" y="10" width="34" height="130" fill="#4a3f63" ${ink(3)}/><path d="M-46 12 L-23 -36 L0 12 Z" fill="${P.red}" ${ink(3)}/>
    <rect x="76" y="0" width="38" height="140" fill="#4a3f63" ${ink(3)}/><path d="M70 2 L95 -50 L120 2 Z" fill="${P.red}" ${ink(3)}/>
    <path d="M95 -50 L95 -70 L112 -64 L95 -58" fill="${P.gold}" ${ink(2)}/>
    ${[[-28, 50], [-28, 90], [88, 40], [88, 80], [10, 70], [44, 70], [26, 104]].map(([x, y]) => `<rect x="${x}" y="${y}" width="10" height="16" rx="5" fill="${P.glow}"/>`).join('')}
    ${Array.from({ length: 5 }, (_, i) => `<rect x="${-10 + i * 19}" y="30" width="12" height="12" fill="#4a3f63" ${ink(2.5)}/>`).join('')}
  </g>`;
  const mill = `<g transform="translate(360 330)"><path d="M-18 120 L-10 20 L10 20 L18 120 Z" fill="#6b5a7e" ${ink(3)}/><path d="M-14 22 L0 0 L14 22 Z" fill="${P.red}" ${ink(3)}/>
    <g ${ink(2.5)} fill="#efe3c4"><path d="M0 14 L-6 -50 L6 -50 Z"/><path d="M0 14 L60 8 L60 20 Z"/><path d="M0 14 L6 76 L-6 76 Z"/><path d="M0 14 L-60 20 L-60 8 Z"/></g><circle cx="0" cy="14" r="5" fill="${P.gold}" ${ink(2)}/></g>`;
  const [md, mu] = vgrad([[0, 'rgba(244,229,189,0)'], [1, 'rgba(242,194,122,0.55)']]);
  return svg(w, 720, `
    <path d="${ridge(330, 120, 3, w)}" fill="#8b7aa6" ${ink(3)}/>
    <path d="${ridge(390, 90, 5, w)}" fill="#6f5f8c" ${ink(3)}/>
    ${castle}${mill}
    <rect x="0" y="380" width="${w}" height="200" fill="${mu}"/>`, md);
};

const tree = (x: number, y: number, s: number, c1: string, c2: string, r: () => number) => {
  const puffs = Array.from({ length: 5 }, (_, i) => `<circle cx="${x + (i - 2) * 16 * s + (r() - 0.5) * 8}" cy="${y - 40 * s - Math.sin((i / 4) * Math.PI) * 26 * s}" r="${(22 + r() * 8) * s}"/>`).join('');
  return `<rect x="${x - 6 * s}" y="${y - 30 * s}" width="${12 * s}" height="${32 * s}" fill="${P.woodDark}" ${ink(2.5)}/>
    <g fill="${c1}" ${ink(2.5)}>${puffs}</g><g fill="${c1}">${puffs.replace(/r="([\d.]+)"/g, (_, v) => `r="${Number(v) - 2}"`)}</g>
    <circle cx="${x - 8 * s}" cy="${y - 62 * s}" r="${10 * s}" fill="${c2}" opacity="0.8"/>`;
};

const hills = (seed: number) => {
  const r = rng(seed);
  let d = 'M0 720 L0 520';
  for (let x = 0; x <= TILE; x += 100) d += ` Q${x + 50} ${470 + r() * 40} ${x + 100} ${505 + r() * 25}`;
  d += ` L${TILE} 720 Z`;
  let trees = '';
  for (let i = 0; i < 6; i++) trees += tree(40 + i * 140 + r() * 60, 520 + r() * 10, 0.8 + r() * 0.5, '#4e7a5e', '#79a57a', r);
  let cottages = '';
  for (let i = 0; i < 2; i++) {
    const cx = 120 + i * 380 + r() * 120;
    cottages += `<g transform="translate(${cx} 470)"><rect x="0" y="0" width="60" height="44" fill="#e4cfa0" ${ink(2.5)}/><path d="M-8 2 L30 -30 L68 2 Z" fill="${P.red}" ${ink(2.5)}/><rect x="10" y="14" width="12" height="14" fill="${P.glow}" ${ink(2)}/><rect x="38" y="14" width="12" height="14" fill="${P.glow}" ${ink(2)}/></g>`;
  }
  return svg(TILE, 720, `${trees}<path d="${d}" fill="#5f8a6a" ${ink(3)}/>${cottages}<path d="M0 560 L${TILE} 560 L${TILE} 720 L0 720 Z" fill="#4f7a5e"/>`);
};

// ---------------- chão (rua de pedras) ----------------
const ground = (seed: number) => {
  const r = rng(seed);
  let stones = '';
  for (let row = 0; row < 5; row++) {
    const y = 588 + row * 20;
    let x = -r() * 30;
    while (x < TILE) {
      const w = 26 + r() * 26;
      const c = ['#b8a894', '#a8977f', '#c4b49c', '#9d8c76'][Math.floor(r() * 4)];
      stones += `<rect x="${x.toFixed(0)}" y="${y + (r() - 0.5) * 3}" width="${(w - 4).toFixed(0)}" height="16" rx="6" fill="${c}" ${ink(2)}/>`;
      x += w;
    }
  }
  let tufts = '';
  for (let i = 0; i < 26; i++) {
    const x = r() * TILE, y = 556 + r() * 22;
    tufts += `<path d="M${x} ${y} l3 -10 l3 10 l3 -8 l2 8" fill="none" stroke="#3e6a4a" stroke-width="2.5" stroke-linecap="round"/>`;
  }
  let flowers = '';
  for (let i = 0; i < 14; i++) {
    const x = r() * TILE, y = 562 + r() * 16;
    flowers += `<circle cx="${x}" cy="${y}" r="3.5" fill="${[P.gold, '#f29bb2', '#fff'][i % 3]}" ${ink(1.2)}/>`;
  }
  return svg(TILE, 720, `
    <rect x="0" y="540" width="${TILE}" height="180" fill="#6f9a5e"/>
    <path d="M0 540 L${TILE} 540" ${ink(3)}/>
    <rect x="0" y="580" width="${TILE}" height="110" fill="#7d6a58"/>
    ${stones}
    <path d="M0 582 L${TILE} 582 M0 690 L${TILE} 690" ${ink(3)}/>
    <rect x="0" y="690" width="${TILE}" height="30" fill="#5d8a52"/>
    ${tufts}${flowers}`);
};

const foreground = (seed: number) => {
  const r = rng(seed);
  let g = '';
  for (let i = 0; i < 22; i++) {
    const x = r() * TILE, h = 18 + r() * 28;
    g += `<path d="M${x} 80 C${x - 6} ${80 - h * 0.6} ${x - 2} ${80 - h} ${x + 4} ${80 - h} C${x + 4} ${80 - h * 0.5} ${x + 10} ${80 - h * 0.3} ${x + 14} 80 Z" fill="${['#3e6a4a', '#4f7a52', '#2f5a40'][i % 3]}" ${ink(2)}/>`;
  }
  for (let i = 0; i < 6; i++) {
    const x = r() * TILE;
    g += `<path d="M${x} 80 L${x} 46" stroke="#2f5a40" stroke-width="2.5"/><circle cx="${x}" cy="44" r="6" fill="${[P.gold, '#f29bb2', '#fff'][i % 3]}" ${ink(2)}/>`;
  }
  return svg(TILE, 80, g);
};

// ---------------- peças de construção ----------------
const plaster = (x: number, y: number, w: number, h: number, base = '#efdcb0') => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${base}" ${ink(3)}/>
  <rect x="${x}" y="${y + h * 0.6}" width="${w}" height="${h * 0.4}" fill="${shade(base, -0.08)}"/>
  <path d="M${x} ${y} L${x} ${y + h} M${x + w} ${y} L${x + w} ${y + h} M${x} ${y + 6} L${x + w} ${y + 6} M${x} ${y + h - 6} L${x + w} ${y + h - 6}" stroke="${P.woodDark}" stroke-width="7"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" ${ink(3)}/>`;

const roof = (x: number, y: number, w: number, h: number, color: string, overhang = 18) => {
  const rows = Math.floor(h / 14);
  let tiles = '';
  for (let i = 1; i < rows; i++) {
    const yy = y + (h * i) / rows;
    const half = (w / 2 + overhang) * (i / rows);
    tiles += `<path d="M${x + w / 2 - half} ${yy} L${x + w / 2 + half} ${yy}" stroke="${shade(color, -0.28)}" stroke-width="2.5"/>`;
  }
  return `<path d="M${x - overhang} ${y + h} L${x + w / 2} ${y} L${x + w + overhang} ${y + h} Z" fill="${color}" ${ink(3)}/>
    ${tiles}
    <path d="M${x + w / 2} ${y + 8} L${x - overhang + 14} ${y + h - 4}" stroke="${shade(color, 0.3)}" stroke-width="4" stroke-linecap="round"/>
    <path d="M${x - overhang - 4} ${y + h} L${x + w + overhang + 4} ${y + h}" ${ink(5)}/>`;
};

const win = (x: number, y: number, w: number, h: number, box = true) => `
  <rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="3" fill="${P.woodDark}" ${ink(2.5)}/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffd98a"/>
  <rect x="${x}" y="${y + h * 0.55}" width="${w}" height="${h * 0.45}" fill="#f2b45a"/>
  <path d="M${x + w / 2} ${y} L${x + w / 2} ${y + h} M${x} ${y + h / 2} L${x + w} ${y + h / 2}" stroke="${P.woodDark}" stroke-width="3"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" ${ink(2.5)}/>
  ${box ? `<rect x="${x - 6}" y="${y + h + 4}" width="${w + 12}" height="9" rx="2" fill="${P.wood}" ${ink(2.2)}/>
    <circle cx="${x + 2}" cy="${y + h + 2}" r="4" fill="#f29bb2" ${ink(1.5)}/><circle cx="${x + w / 2}" cy="${y + h + 1}" r="4" fill="${P.gold}" ${ink(1.5)}/><circle cx="${x + w - 2}" cy="${y + h + 2}" r="4" fill="#fff" ${ink(1.5)}/>` : ''}`;

const doorArch = (x: number, y: number, w: number, h: number, color = P.wood) => `
  <path d="M${x} ${y + h} L${x} ${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L${x + w} ${y + h} Z" fill="${color}" ${ink(3)}/>
  ${[1, 2, 3].map((i) => `<path d="M${x + (w * i) / 4} ${y + 8} L${x + (w * i) / 4} ${y + h}" stroke="${shade(color, -0.3)}" stroke-width="2.5"/>`).join('')}
  <path d="M${x} ${y + h * 0.45} L${x + w} ${y + h * 0.45}" stroke="#4a4458" stroke-width="4"/>
  <circle cx="${x + w * 0.78}" cy="${y + h * 0.62}" r="3.5" fill="${P.gold}" ${ink(1.5)}/>`;

const stones = (x: number, y: number, w: number, h: number, seed: number, base = P.stone) => {
  const r = rng(seed);
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${shade(base, -0.15)}" ${ink(3)}/>`;
  for (let yy = y + 2; yy < y + h - 6; yy += 16) {
    let xx = x + 2 - r() * 10;
    while (xx < x + w - 6) {
      const sw = 20 + r() * 22;
      const ww = Math.min(sw - 3, x + w - 2 - xx);
      if (ww > 6) s += `<rect x="${Math.max(x + 2, xx).toFixed(0)}" y="${yy}" width="${(ww - Math.max(0, x + 2 - xx)).toFixed(0)}" height="13" rx="4" fill="${shade(base, (r() - 0.5) * 0.18)}" ${ink(1.8)}/>`;
      xx += sw;
    }
  }
  return s;
};

const hangSign = (x: number, y: number, icon: string) => `
  <path d="M${x - 40} ${y - 30} L${x + 10} ${y - 30}" stroke="${P.woodDark}" stroke-width="6" stroke-linecap="round"/>
  <path d="M${x - 22} ${y - 30} L${x - 22} ${y - 18} M${x - 2} ${y - 30} L${x - 2} ${y - 18}" stroke="${P.ink}" stroke-width="2"/>
  <rect x="${x - 34}" y="${y - 20}" width="44" height="36" rx="6" fill="${P.paper}" ${ink(3)}/>
  <g transform="translate(${x - 12} ${y - 2})">${icon}</g>`;

const ICON = {
  anvil: `<path d="M-14 -6 L12 -6 C12 0 6 2 2 2 L4 8 L8 8 L8 11 L-10 11 L-10 8 L-6 8 L-4 2 C-10 2 -14 -2 -14 -6 Z" fill="${P.stoneDark}" ${ink(1.8)}/>`,
  potion: `<path d="M-3 -10 L3 -10 L3 -4 C10 -2 10 10 0 10 C-10 10 -10 -2 -3 -4 Z" fill="#8fd3ff" ${ink(1.8)}/><rect x="-4" y="-13" width="8" height="4" fill="${P.wood}" ${ink(1.5)}/>`,
  pick: `<path d="M-12 -6 C-4 -12 6 -12 12 -6 C4 -8 -4 -8 -12 -6 Z" fill="#c9c4d6" ${ink(1.8)}/><path d="M0 -9 L0 12" stroke="${P.wood}" stroke-width="3.5"/>`,
};

// ---------------- construções ----------------
const forge = () => svg(400, 380, `
  <rect x="300" y="40" width="44" height="170" fill="${P.stoneDark}" ${ink(3)}/>${stones(300, 40, 44, 170, 4, P.stoneDark)}
  <rect x="294" y="30" width="56" height="16" rx="4" fill="#4a4458" ${ink(3)}/>
  ${roof(40, 120, 300, 110, '#6d5a7e', 20)}
  ${stones(50, 228, 280, 150, 7)}
  <path d="M110 378 L110 290 C110 250 230 250 230 290 L230 378 Z" fill="#3a1f1a" ${ink(3)}/>
  <path d="M126 378 L126 300 C126 270 214 270 214 300 L214 378 Z" fill="#e2632e"/>
  <path d="M140 378 L140 312 C140 292 200 292 200 312 L200 378 Z" fill="#ffb347"/>
  <path d="M152 378 C150 350 170 340 170 320 C176 340 192 350 188 378 Z" fill="#fff2b0"/>
  ${win(270, 270, 34, 40, false)}
  <rect x="40" y="226" width="300" height="10" fill="#4a4458" ${ink(3)}/>
  ${hangSign(90, 270, ICON.anvil)}
  <g transform="translate(10 300)"><rect x="0" y="0" width="12" height="78" fill="${P.wood}" ${ink(2.5)}/><rect x="40" y="0" width="12" height="78" fill="${P.wood}" ${ink(2.5)}/><rect x="-4" y="10" width="60" height="8" fill="${P.woodDark}" ${ink(2.5)}/>
    <path d="M18 -10 L22 70 M30 -16 L30 70" stroke="#c9c4d6" stroke-width="5"/><path d="M18 -10 L22 70 M30 -16 L30 70" stroke="${P.ink}" stroke-width="1.5"/></g>`);

const shop = () => svg(360, 420, `
  ${plaster(40, 150, 280, 270)}
  <path d="M40 260 L320 260" stroke="${P.woodDark}" stroke-width="7"/>
  <path d="M40 150 L180 260 M320 150 L180 260" stroke="${P.woodDark}" stroke-width="6"/>
  ${roof(40, 40, 280, 112, P.red, 24)}
  <rect x="160" y="62" width="40" height="44" rx="20" fill="#efdcb0" ${ink(3)}/>${win(168, 72, 24, 26, false)}
  ${win(70, 180, 46, 50)}${win(244, 180, 46, 50)}
  <path d="M28 290 L332 290 L316 330 L44 330 Z" fill="#fff" ${ink(3)}/>
  ${Array.from({ length: 8 }, (_, i) => `<path d="M${44 + i * 34} 290 L${78 + i * 34} 290 L${74 + i * 34} 330 L${48 + i * 34} 330 Z" fill="${P.red}" opacity="${i % 2 ? 0 : 1}"/>`).join('')}
  <path d="M28 290 L332 290 L316 330 L44 330 Z" fill="none" ${ink(3)}/>
  ${Array.from({ length: 9 }, (_, i) => `<path d="M${44 + i * 34} 330 q17 14 34 0" fill="${i % 2 ? '#fff' : P.red}" ${ink(2.2)}/>`).join('')}
  ${doorArch(155, 334, 50, 86, '#6b8f4e')}
  <rect x="56" y="360" width="70" height="56" fill="${P.wood}" ${ink(3)}/><path d="M56 380 L126 380 M56 398 L126 398" stroke="${P.woodDark}" stroke-width="2.5"/>
  ${[[66, 356], [82, 352], [98, 356], [112, 352]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${P.red}" ${ink(2)}/>`).join('')}
  <rect x="236" y="370" width="60" height="46" fill="${P.wood}" ${ink(3)}/>${[[248, 364], [266, 360], [284, 364]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#8fc36a" ${ink(2)}/>`).join('')}
  ${hangSign(330, 230, ICON.potion)}`);

const fountain = () => svg(380, 280, `
  <ellipse cx="190" cy="240" rx="180" ry="36" fill="#8a8297" ${ink(3)}/>
  <ellipse cx="190" cy="228" rx="170" ry="30" fill="#b5adbf" ${ink(3)}/>
  <ellipse cx="190" cy="226" rx="148" ry="22" fill="#5fa3c4" ${ink(3)}/>
  <ellipse cx="160" cy="222" rx="60" ry="7" fill="#9fd6ec"/>
  <rect x="172" y="140" width="36" height="86" fill="#b5adbf" ${ink(3)}/>
  <ellipse cx="190" cy="140" rx="54" ry="14" fill="#b5adbf" ${ink(3)}/><ellipse cx="190" cy="137" rx="44" ry="9" fill="#5fa3c4"/>
  <g transform="translate(190 92)">
    <ellipse cx="0" cy="34" rx="26" ry="14" fill="#c9c1d3" ${ink(3)}/>
    <circle cx="0" cy="6" r="26" fill="#c9c1d3" ${ink(3)}/>
    <path d="M-18 -14 L-26 -34 L-6 -22 Z M18 -14 L26 -34 L6 -22 Z" fill="#c9c1d3" ${ink(2.5)}/>
    <ellipse cx="18" cy="12" rx="12" ry="9" fill="#b5adbf" ${ink(2.5)}/><ellipse cx="22" cy="12" rx="4" ry="5" fill="#5a5270"/>
    <path d="M-10 -2 l4 0 M4 -4 l4 0" ${ink(2.5)}/>
    <path d="M-20 -26 L-14 -40 L0 -30 L14 -40 L20 -26 Z" fill="${P.gold}" ${ink(2.5)}/>
  </g>`);

const questBoard = () => svg(240, 300, `
  ${roof(10, 20, 220, 70, '#547F75', 10)}
  <rect x="26" y="88" width="14" height="210" fill="${P.wood}" ${ink(3)}/><rect x="200" y="88" width="14" height="210" fill="${P.wood}" ${ink(3)}/>
  <rect x="34" y="96" width="172" height="130" rx="6" fill="#a07246" ${ink(3)}/>
  ${[[46, 106, -4], [100, 104, 3], [150, 110, -2], [58, 160, 4], [118, 158, -3]].map(([x, y, r], i) => `<g transform="rotate(${r} ${x + 22} ${y + 25})"><rect x="${x}" y="${y}" width="44" height="50" fill="${P.paper}" ${ink(2)}/>
    <path d="M${x + 6} ${y + 14} L${x + 38} ${y + 14} M${x + 6} ${y + 22} L${x + 34} ${y + 22} M${x + 6} ${y + 30} L${x + 36} ${y + 30}" stroke="#8a7a5a" stroke-width="2"/>
    <circle cx="${x + 22}" cy="${y + 2}" r="3.5" fill="${i === 2 ? P.red : P.gold}" ${ink(1.5)}/></g>`).join('')}
  <rect x="20" y="226" width="200" height="12" fill="${P.woodDark}" ${ink(3)}/>`);

const guild = () => svg(380, 420, `
  ${stones(40, 230, 300, 190, 9)}
  ${plaster(56, 130, 268, 104, '#e4cfa0')}
  ${roof(56, 30, 268, 102, '#283653', 26)}
  ${win(92, 156, 40, 42, false)}${win(248, 156, 40, 42, false)}
  <circle cx="190" cy="180" r="34" fill="${P.paper}" ${ink(3)}/>
  <g transform="translate(190 180)"><path d="M-22 22 L22 -22 M-22 -22 L22 22" stroke="${P.wood}" stroke-width="6" stroke-linecap="round"/>
    <path d="M10 -30 C22 -26 28 -14 26 -6 L16 -16 Z" fill="#c9c4d6" ${ink(2)}/><rect x="-32" y="-32" width="18" height="12" rx="2" fill="#8f8aa0" ${ink(2)} transform="rotate(45 -23 -26)"/></g>
  ${doorArch(150, 300, 80, 120, P.woodDark)}
  <g transform="translate(260 360)"><path d="M0 0 L80 0 L72 44 L8 44 Z" fill="${P.stoneDark}" ${ink(3)}/>
    ${[[16, -6], [34, -12], [52, -6], [66, -10]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="11" fill="${i % 2 ? P.gold : '#8f8aa0'}" ${ink(2)}/>`).join('')}
    <circle cx="18" cy="48" r="9" fill="#4a4458" ${ink(2.5)}/><circle cx="62" cy="48" r="9" fill="#4a4458" ${ink(2.5)}/></g>
  ${hangSign(70, 290, ICON.pick)}`);

const stage = () => svg(420, 320, `
  <rect x="20" y="230" width="380" height="90" fill="${P.wood}" ${ink(3)}/>
  ${Array.from({ length: 8 }, (_, i) => `<path d="M${20 + i * 48} 230 L${20 + i * 48} 320" stroke="${P.woodDark}" stroke-width="3"/>`).join('')}
  <rect x="12" y="222" width="396" height="14" fill="${P.woodDark}" ${ink(3)}/>
  <rect x="30" y="40" width="16" height="190" fill="${P.wood}" ${ink(3)}/><rect x="374" y="40" width="16" height="190" fill="${P.wood}" ${ink(3)}/>
  <path d="M20 30 L400 30 L400 70 Q210 100 20 70 Z" fill="${P.red}" ${ink(3)}/>
  <path d="M46 70 C70 120 60 180 80 222 L46 222 Z" fill="${P.red}" ${ink(3)}/><path d="M374 70 C350 120 360 180 340 222 L374 222 Z" fill="${P.red}" ${ink(3)}/>
  <path d="M20 30 L400 30" ${ink(4)}/>
  ${Array.from({ length: 9 }, (_, i) => `<path d="M${30 + i * 42} 74 l14 30 l14 -30" fill="${[P.gold, P.green, P.violet][i % 3]}" ${ink(2)}/>`).join('')}
  <path d="M30 74 Q210 120 390 74" fill="none" ${ink(2)}/>
  <circle cx="210" cy="16" r="18" fill="${P.gold}" ${ink(3)}/><path d="M210 4 l3 8 8 0 -6 5 2 8 -7 -5 -7 5 2 -8 -6 -5 8 0Z" fill="${P.red}"/>`);

const dungeon = () => svg(400, 400, `
  <path d="M0 400 C10 260 60 150 150 110 C230 76 320 110 370 200 C396 260 400 330 400 400 Z" fill="#6d6779" ${ink(3.5)}/>
  <path d="M30 380 C40 280 80 190 150 150" fill="none" stroke="#8d87a0" stroke-width="10" stroke-linecap="round"/>
  ${[[70, 250, 30], [320, 230, 26], [250, 140, 22], [110, 170, 18]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="#5a5468" ${ink(2.5)}/>`).join('')}
  <path d="M120 400 L120 300 C120 230 280 230 280 300 L280 400 Z" fill="#14101a" ${ink(3.5)}/>
  <path d="M120 300 C120 230 280 230 280 300" fill="none" stroke="#4a4458" stroke-width="14"/>
  <path d="M120 300 C120 230 280 230 280 300" fill="none" ${ink(3)}/>
  <g transform="translate(200 200)">
    <path d="M-40 -10 C-40 -46 40 -46 40 -10 C40 14 20 30 0 30 C-20 30 -40 14 -40 -10 Z" fill="#efe3c4" ${ink(3)}/>
    <ellipse cx="-16" cy="-12" rx="9" ry="8" fill="${P.ink}"/><ellipse cx="16" cy="-12" rx="9" ry="8" fill="${P.ink}"/>
    <ellipse cx="0" cy="14" rx="16" ry="11" fill="#d8caa6" ${ink(2.5)}/><ellipse cx="-5" cy="14" rx="2.5" ry="4" fill="${P.ink}"/><ellipse cx="5" cy="14" rx="2.5" ry="4" fill="${P.ink}"/>
    <path d="M-26 16 C-46 10 -54 -8 -50 -24 C-44 -10 -36 0 -22 4 Z M26 16 C46 10 54 -8 50 -24 C44 -10 36 0 22 4 Z" fill="#fff8e2" ${ink(2.5)}/>
    <path d="M-36 -36 L-48 -56 L-26 -42 Z M36 -36 L48 -56 L26 -42 Z" fill="#efe3c4" ${ink(2.5)}/>
  </g>
  ${[[150, 300], [250, 300]].map(([x, y]) => `<path d="M${x} ${y} C${x - 6} ${y + 40} ${x + 6} ${y + 60} ${x} ${y + 100}" fill="none" stroke="#3a3347" stroke-width="5" stroke-dasharray="6 4"/>`).join('')}
  <rect x="96" y="300" width="12" height="70" fill="${P.woodDark}" ${ink(2.5)}/><rect x="292" y="300" width="12" height="70" fill="${P.woodDark}" ${ink(2.5)}/>
  <path d="M92 300 L112 300 L108 288 L96 288 Z M288 300 L308 300 L304 288 L292 288 Z" fill="#4a4458" ${ink(2.5)}/>`);

const portal = () => svg(320, 400, `
  <rect x="20" y="360" width="280" height="40" fill="${P.stoneDark}" ${ink(3)}/>
  <rect x="40" y="340" width="240" height="24" fill="${P.stone}" ${ink(3)}/>
  <path d="M50 340 L50 150 C50 50 270 50 270 150 L270 340 L230 340 L230 160 C230 96 90 96 90 160 L90 340 Z" fill="${P.stone}" ${ink(3.5)}/>
  <path d="M60 330 L60 154 C60 70 260 70 260 154" fill="none" stroke="#c4bfcd" stroke-width="5" stroke-linecap="round"/>
  ${[[70, 200], [70, 260], [250, 200], [250, 260], [160, 74]].map(([x, y]) => `<path d="M${x - 6} ${y} L${x} ${y - 10} L${x + 6} ${y} L${x} ${y + 10} Z" fill="#c58bff" ${ink(1.5)}/>`).join('')}
  <path d="M90 340 L90 160 C90 96 230 96 230 160 L230 340" fill="none" ${ink(3)}/>
  <path d="M145 52 L160 22 L175 52 Z" fill="${P.gold}" ${ink(2.5)}/>`);

const portalSwirl = () => {
  const [d, u] = rgrad([[0, '#fff', 1], [0.25, '#e2c9ff', 1], [0.6, '#9a73d1', 0.95], [1, '#3d2f6e', 0.9]]);
  let arms = '';
  for (let i = 0; i < 6; i++) arms += `<path d="M70 70 C${70 + 40 * Math.cos(i)} ${70 + 40 * Math.sin(i)} ${70 + 66 * Math.cos(i + 0.9)} ${70 + 66 * Math.sin(i + 0.9)} ${70 + 70 * Math.cos(i + 1.6)} ${70 + 70 * Math.sin(i + 1.6)}" fill="none" stroke="#f2e7ff" stroke-width="3" opacity="0.7" stroke-linecap="round" transform="rotate(${i * 60} 70 70)"/>`;
  return svg(140, 140, `<circle cx="70" cy="70" r="70" fill="${u}"/>${arms}`, d);
};

const house = (seed: number, roofColor: string) => {
  const r = rng(seed);
  const wide = 200 + Math.floor(r() * 40);
  return svg(280, 320, `
    ${plaster(30, 120, wide, 200, r() > 0.5 ? '#efdcb0' : '#e8d3c0')}
    ${roof(30, 24, wide, 98, roofColor, 20)}
    <rect x="${30 + wide - 60}" y="20" width="26" height="60" fill="${P.stoneDark}" ${ink(3)}/>
    ${win(56, 150, 40, 44)}${win(30 + wide - 80, 150, 40, 44)}
    ${doorArch(30 + wide / 2 - 24, 236, 48, 84, P.wood)}`);
};

const oak = (seed: number) => {
  const r = rng(seed);
  let puffs = '';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI;
    puffs += `<circle cx="${150 + Math.cos(a) * 90 + (r() - 0.5) * 20}" cy="${130 - Math.sin(a) * 80 + (r() - 0.5) * 20}" r="${44 + r() * 16}"/>`;
  }
  return svg(300, 380, `
    <path d="M130 380 C136 320 128 260 110 220 L150 240 L190 210 C172 260 166 320 172 380 Z" fill="${P.woodDark}" ${ink(3)}/>
    <path d="M140 370 C144 320 140 280 132 250" fill="none" stroke="${P.wood}" stroke-width="6" stroke-linecap="round"/>
    <g fill="#4e7a5e" ${ink(3)}>${puffs}<ellipse cx="150" cy="170" rx="120" ry="70"/></g>
    <g fill="#4e7a5e">${puffs.replace(/r="([\d.]+)"/g, (_, v) => `r="${Number(v) - 3}"`)}<ellipse cx="150" cy="170" rx="117" ry="67"/></g>
    <g fill="#6b9a6a">${[[100, 90, 30], [150, 70, 26], [200, 100, 24], [80, 150, 22]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}"/>`).join('')}</g>
    <g fill="#8fbf7a">${[[96, 82, 12], [148, 62, 10], [196, 92, 9]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}"/>`).join('')}</g>
    ${[[110, 150], [200, 160], [160, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${P.red}" ${ink(2)}/>`).join('')}`);
};

const lamp = () => svg(60, 220, `
  <rect x="26" y="40" width="8" height="176" fill="${P.ink}"/>
  <rect x="18" y="200" width="24" height="18" rx="3" fill="${P.ink}"/>
  <path d="M30 60 C40 50 50 50 52 40" fill="none" stroke="${P.ink}" stroke-width="4"/>
  <path d="M14 20 L46 20 L40 48 L20 48 Z" fill="#ffd98a" ${ink(3)}/>
  <path d="M10 20 L50 20 L30 4 Z" fill="${P.ink}"/>
  <path d="M30 20 L30 48" stroke="${P.ink}" stroke-width="2"/>`);

const props = () => ({
  'v-barrel': svg(60, 70, `<path d="M8 6 C2 30 2 44 8 66 L52 66 C58 44 58 30 52 6 Z" fill="${P.wood}" ${ink(3)}/><path d="M5 20 L55 20 M4 50 L56 50" stroke="${P.stoneDark}" stroke-width="5"/><ellipse cx="30" cy="6" rx="22" ry="5" fill="${P.woodDark}" ${ink(2.5)}/>`),
  'v-crate': svg(60, 56, `<rect x="4" y="4" width="52" height="48" fill="#b0824e" ${ink(3)}/><path d="M4 4 L56 52 M56 4 L4 52" stroke="${P.woodDark}" stroke-width="4"/><rect x="4" y="4" width="52" height="48" fill="none" ${ink(3)}/>`),
  'v-hay': svg(90, 60, `<path d="M6 56 C2 30 14 8 45 6 C76 8 88 30 84 56 Z" fill="#e9c46a" ${ink(3)}/>${[20, 34, 48, 62].map((x) => `<path d="M${x} 50 C${x - 2} 34 ${x + 2} 22 ${x + 6} 14" fill="none" stroke="#c9a14a" stroke-width="2.5"/>`).join('')}<path d="M8 36 C30 42 60 42 82 36" stroke="#b98a3a" stroke-width="4" fill="none"/>`),
  'v-mud': svg(200, 40, `<ellipse cx="100" cy="22" rx="96" ry="16" fill="#6b4a36" ${ink(3)}/><ellipse cx="80" cy="18" rx="40" ry="5" fill="#8a654c"/>`),
  'v-bench': svg(110, 50, `<rect x="4" y="14" width="102" height="10" rx="3" fill="${P.wood}" ${ink(2.5)}/><rect x="4" y="2" width="102" height="8" rx="3" fill="${P.wood}" ${ink(2.5)}/><rect x="14" y="24" width="8" height="24" fill="${P.woodDark}" ${ink(2)}/><rect x="88" y="24" width="8" height="24" fill="${P.woodDark}" ${ink(2)}/>`),
  'v-anvil': svg(80, 60, `<rect x="30" y="34" width="20" height="18" fill="#4a4458" ${ink(2.5)}/><rect x="18" y="50" width="44" height="8" rx="2" fill="#4a4458" ${ink(2.5)}/><path d="M4 14 L66 14 C76 14 78 22 70 26 L58 34 L22 34 C14 34 4 24 4 14 Z" fill="#6d6779" ${ink(3)}/><path d="M10 18 L60 18" stroke="#9d97a6" stroke-width="3"/>`),
  'v-torch': svg(30, 60, `<path d="M15 20 C6 14 8 4 15 0 C14 6 22 8 22 14 C22 18 19 20 15 20 Z" fill="#ffb347" ${ink(2)}/><path d="M15 18 C12 14 13 10 15 8 C16 12 18 14 15 18Z" fill="#fff2b0"/>`),
  'v-banner': svg(50, 90, `<path d="M4 4 L46 4 L46 80 L25 66 L4 80 Z" fill="${P.navy}" ${ink(3)}/><path d="M4 12 L46 12" stroke="${P.gold}" stroke-width="4"/><circle cx="25" cy="38" r="11" fill="${P.gold}" ${ink(2)}/><ellipse cx="29" cy="40" rx="5" ry="4" fill="#f6b3b5" ${ink(1.5)}/>`),
  'v-lamp': lamp(),
});

export function villageTextures(): Record<string, string> {
  const t: Record<string, string> = {
    'v-sky': sky(), 'v-mountains': mountains(),
    'v-forge': forge(), 'v-shop': shop(), 'v-fountain': fountain(), 'v-board': questBoard(), 'v-guild': guild(),
    'v-stage': stage(), 'v-dungeon': dungeon(), 'v-portal': portal(), 'v-swirl': portalSwirl(),
    'v-house-0': house(21, P.red), 'v-house-1': house(33, '#547F75'), 'v-house-2': house(45, P.violet),
    'v-oak-0': oak(5), 'v-oak-1': oak(9),
    ...props(),
  };
  [1, 2, 3].forEach((i) => (t[`v-cloud-${i}`] = cloud(i * 7)));
  for (let i = 0; i < 4; i++) {
    t[`v-ground-${i}`] = ground(100 + i);
    t[`v-fore-${i}`] = foreground(200 + i);
  }
  for (let i = 0; i < 3; i++) t[`v-hills-${i}`] = hills(300 + i);
  return t;
}
