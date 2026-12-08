import { AI_WEAPONS, type WeaponArt } from '../../../shared/weaponart.ts';
// Assets do pacote Ninja Adventure (CC0) gerados por tools/build_pack.py em client/public/pack/.
import Phaser from 'phaser';
import { CLASSES } from '../../../shared/classes.ts';

export const S = 4;            // escala dos tiles na tela
// Personagens: folhas Cute Fantasy (tools/build_cf_pigs.py → public/cf, fora do git: licença sem redistribuição) quando existem;
// senão as folhas LPC (tools/build_lpc.py → public/lpc). O "rig" descreve a grade da folha, para trocar de arte sem mexer no Pig.
export type Dir = 'up' | 'down' | 'left' | 'right';
type AnimDef = { row: number; cols: number[]; rows?: number[]; fps?: number; ms?: number[]; loop?: boolean };
export interface Rig {
  dir: Record<Dir, number>; cols: number; frame: number; scale: number;
  foot: number; tall: number; hand: [number, number]; shadow: [number, number];
  anims: Record<string, AnimDef>; trigger: Record<string, number>;
  idle: (d: number) => number; ko: (d: number) => number; hurt?: (d: number) => number;
}
const range = (a: number, n: number) => Array.from({ length: n }, (_, i) => a + i);
const LPC: Rig = {
  dir: { up: 0, left: 1, down: 2, right: 3 }, cols: 13, frame: 64, scale: 2, foot: 62, tall: 50, hand: [12, 28], shadow: [22, 7],
  anims: {
    walk: { row: 0, cols: range(1, 8), fps: 12, loop: true }, slash: { row: 4, cols: range(0, 6), fps: 16 },
    slash2: { row: 4, cols: range(0, 6), fps: 16 }, cast: { row: 8, cols: range(0, 7), fps: 14 }, shoot: { row: 12, cols: range(0, 13), fps: 26 },
  },
  trigger: { slash: 3, slash2: 3, cast: 4, shoot: 8 },
  idle: (d) => d * 13, ko: () => 16 * 13 + 5,
};
// folha própria: 8 colunas; cada animação ocupa 4 linhas (baixo, cima, esquerda, direita)
const CF: Rig = {
  dir: { down: 0, up: 1, left: 2, right: 3 }, cols: 8, frame: 64, scale: 4, foot: 40, tall: 27, hand: [6, 12], shadow: [0, 0],
  anims: {
    // respira 2x e pisca (quadro 5 da vista de frente tem os olhos fechados)
    idle: { row: 0, cols: [0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 5], ms: [260, 260, 260, 260, 260, 260, 260, 260, 260, 260, 130], loop: true },
    walk: { row: 4, cols: range(0, 6), fps: 10, loop: true },
    slash: { row: 8, cols: range(0, 4), ms: [120, 80, 80, 180] }, slash2: { row: 12, cols: range(0, 4), ms: [140, 80, 80, 220] },
    cast: { row: 16, cols: range(0, 5), fps: 12 }, shoot: { row: 20, cols: range(0, 6), fps: 12 },
    victory: { row: 24, cols: range(0, 6), fps: 10 },
  },
  trigger: { slash: 1, slash2: 1, cast: 2, shoot: 3 },
  idle: (d) => d * 8, hurt: (d) => (28 + d) * 8, ko: (d) => (32 + d) * 8,
};
export let rig: Rig = LPC;
let sheetDir = '../lpc';
let gearKeys: string[] = [];
/** Onde fica a mão que segura a arma em cada quadro da folha (pixels do quadro): medido de cf/hands.json. */
export let handMap: Record<string, [number, number]> = {};
/** Ferramentas do pacote (ícones 16x16 em fila) e camadas de armadura: só existem se foram geradas. */

export const SKIN_NAMES = ['Rosado', 'Dourado', 'Caramelo', 'Malhado', 'Javali', 'Carvão'];
export let SKIN_COLORS = ['#F9D5BA', '#FDD082', '#D38B59', '#BA8454', '#AE6B3F', '#9C663E'];

/** Usa as folhas Cute Fantasy se foram geradas (o servidor de dev devolve index.html para arquivo ausente, daí o JSON). */
export async function detectCuteFantasy() {
  try {
    const r = await fetch('cf/manifest.json');
    if (!r.ok || !(await r.json()).sheets) return;
  } catch { return; }
  rig = CF; sheetDir = '../cf';
  try { const g = await fetch('cf/gear.json'); if (g.ok) gearKeys = await g.json(); } catch { /* sem armaduras do pacote */ }
  try { const h = await fetch('cf/hands.json'); if (h.ok) handMap = await h.json(); } catch { /* sem mapa de mãos: a arma usa a posição fixa */ }
  SKIN_COLORS = ['#FAB8C4', '#F8CC70', '#DC965C', '#FAF0E2', '#966442', '#6E6678'];
}
/** Retrato do porquinho (quadro parado, de frente) como imagem, para os painéis em HTML. */
export function portrait(game: Phaser.Game, classId: string, skin: number) {
  const key = charKey(classId, skin);
  // foot: onde ficam os pés no quadro (0..1), para alinhar o retrato ao chão
  return game.textures.exists(key) ? { src: game.textures.getBase64(key, rig.idle(rig.dir.down)), foot: rig.foot / rig.frame, tall: rig.tall / rig.frame } : null;
}
export const NPC_IDS = ['npc_guarda', 'npc_ferreira', 'npc_mercador', 'npc_anciao', 'npc_mineiro', 'npc_bardo'];

// efeitos: [arquivo, largura do quadro, altura, quadros]
const FX: Record<string, [number, number, number]> = {
  slash: [26, 32, 5], arc: [38, 34, 6], fireball: [16, 16, 4], energyball: [16, 16, 4], thunder: [40, 28, 4],
  plant: [30, 28, 8], explosion: [40, 40, 9], smoke: [32, 32, 6], aura: [25, 24, 5], spirit: [32, 32, 5],
  leaf: [12, 7, 6], spark: [10, 8, 7],
};

export const charKey = (id: string, skin?: number) => (skin === undefined ? `ch-${id}` : `ch-${id}_${skin}`);

export function preloadPack(scene: Phaser.Scene) {
  const L = scene.load;
  L.setPath('pack/');
  const dir = sheetDir, fr = { frameWidth: rig.frame, frameHeight: rig.frame };
  for (const c of CLASSES) for (let s = 0; s < SKIN_NAMES.length; s++) L.spritesheet(charKey(c.id, s), `${dir}/${c.id}_${s}.png`, fr);
  for (const n of NPC_IDS) L.spritesheet(charKey(n), `${dir}/${n}.png`, fr);
  for (const w of AI_WEAPONS) L.image(`wai-${w}`, `../weapons/hand/${w}.png`);
  for (const g of gearKeys) L.spritesheet(`gear-${g}`, `${dir}/gear/${g}.png`, fr);
  if (gearKeys.length) L.spritesheet('cf-tools', `${dir}/tools.png`, { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('floor', 'tiles/floor.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('nature', 'tiles/nature.png', { frameWidth: 16, frameHeight: 16 });
  L.image('house', 'tiles/house.png');
  L.spritesheet('water', 'tiles/water.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('element', 'tiles/element.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('field', 'tiles/field.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('ripples', 'tiles/ripples.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('flag', 'tiles/flag.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('flag_blue', 'tiles/flag_blue.png', { frameWidth: 16, frameHeight: 16 });
  for (const a of ['pig', 'pig_black', 'chicken', 'chicken_brown', 'cat']) L.spritesheet(`an-${a}`, `animals/${a}.png`, { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('an-cow', 'animals/cow.png', { frameWidth: 24, frameHeight: 16 });
  for (const [id, file] of Object.entries(SMALL_MONSTERS)) L.spritesheet(`mon-${id}`, `monsters/${file}.png`, { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('relief', 'tiles/relief.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('dungeon', 'tiles/dungeon.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('mon-javali', 'monsters/boar.png', { frameWidth: 17, frameHeight: 16 });
  L.spritesheet('mon-rei_javali', 'monsters/boar_gray.png', { frameWidth: 17, frameHeight: 16 });
  for (const [id, [file, w, h]] of Object.entries(BIG_MONSTERS)) {
    L.spritesheet(`mon-${id}`, `monsters/${file}_idle.png`, { frameWidth: w, frameHeight: h });
    L.spritesheet(`mon-${id}-hit`, `monsters/${file}_hit.png`, { frameWidth: w, frameHeight: h });
  }
  for (const [k, [w, h]] of Object.entries(FX)) L.spritesheet(`fx-${k}`, `fx/${k}.png`, { frameWidth: w, frameHeight: h });
  L.image('fx-arrow', 'fx/arrow.png');
  for (const w of AI_WEAPONS) scene.textures.get(`wai-${w}`).setFilter(Phaser.Textures.FilterMode.NEAREST);
  for (const g of gearKeys) scene.textures.get(`gear-${g}`).setFilter(Phaser.Textures.FilterMode.NEAREST);
  if (gearKeys.length) scene.textures.get('cf-tools').setFilter(Phaser.Textures.FilterMode.NEAREST);
  for (const w of ['potion', 'coin']) L.image(`it-${w}`, `items/${w}.png`);
  L.audio('music-village', 'audio/village.ogg');
  L.audio('music-forest', 'audio/forest.ogg');
  L.audio('music-cave', 'audio/cave.ogg');
  L.setPath('');
}

function animsFor(A: Phaser.Animations.AnimationManager, k: string) {
  for (const [dir, d] of Object.entries(rig.dir)) {
    for (const [name, a] of Object.entries(rig.anims)) {
      const frames = a.cols.map((c, i) => ({ key: k, frame: ((a.rows?.[i] ?? a.row) + d) * rig.cols + c, duration: a.ms?.[i] ?? 0 }));
      A.create({ key: `${k}:${name}-${dir}`, frames, frameRate: a.fps ?? 10, repeat: a.loop ? -1 : 0 });
    }
  }
}

/**
 * Traje cosmético: cópia da folha do personagem com as ROUPAS giradas de matiz. As roupas são os pixels que não mudam
 * entre duas peles diferentes da mesma classe; a pele, o contorno e os pretos/brancos (pouca cor) ficam como estão.
 */
export type OutfitStyle = 'listras' | 'xadrez' | 'placas' | 'borda';
export function outfitKey(scene: Phaser.Scene, base: string, hue: number, style?: OutfitStyle): string {
  const key = `${base}~${hue}${style ?? ''}`;
  if (scene.textures.exists(key)) return key;
  const m = /^ch-(.+)_(\d)$/.exec(base);
  const ref = m && `ch-${m[1]}_${m[2] === '3' ? 0 : 3}`;
  if (!ref || !scene.textures.exists(ref)) return base;
  const grab = (k: string) => {
    const img = scene.textures.get(k).getSourceImage() as HTMLImageElement;
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0);
    return { c, x, d: x.getImageData(0, 0, c.width, c.height) };
  };
  const a = grab(base), b = grab(ref), W = a.c.width, F = rig.frame, D = a.d.data;
  const isCloth = (i: number) => D[i + 3] > 0 && D[i] === b.d.data[i] && D[i + 1] === b.d.data[i + 1] && D[i + 2] === b.d.data[i + 2];
  const hsl = (r: number, g: number, bl: number) => {
    const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), d = mx - mn, l = (mx + mn) / 2;
    const h = d === 0 ? 0 : mx === r ? (((g - bl) / d) % 6) * 60 : mx === g ? ((bl - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
    return [(h + 360) % 360, d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), l, d];
  };
  const put = (i: number, h: number, s: number, l: number) => {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), o = l - c / 2;
    const [R, G, B] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    D[i] = Math.round((R + o) * 255); D[i + 1] = Math.round((G + o) * 255); D[i + 2] = Math.round((B + o) * 255);
  };
  const cloth = new Uint8Array(D.length / 4);
  for (let i = 0; i < D.length; i += 4) cloth[i / 4] = isCloth(i) ? 1 : 0;
  const H = a.c.height;
  for (let p = 0; p < cloth.length; p++) {
    if (!cloth[p]) continue;
    const i = p * 4, X = p % W, Y = Math.floor(p / W), fx = X % F, fy = Y % F;
    const [h0, s0, l0, d] = hsl(D[i] / 255, D[i + 1] / 255, D[i + 2] / 255);
    if (l0 < 0.14) continue; // contorno escuro fica
    // borda: pixel de roupa encostado em pele/vazio dentro do mesmo quadro
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const nx = fx + dx, ny = fy + dy; if (nx < 0 || ny < 0 || nx >= F || ny >= F || X + dx >= W || Y + dy >= H) return false; return !cloth[(Y + dy) * W + X + dx] && D[((Y + dy) * W + X + dx) * 4 + 3] > 0; });
    if (style === 'placas') { // armadura: aço claro, rebites e quina brilhante
      const rivet = fx % 8 === 3 && fy % 8 === 3;
      put(i, 215, 0.12, rivet ? 0.25 : edge ? 0.82 : 0.5 + 0.22 * (l0 - 0.4) + (((fx >> 2) + (fy >> 2)) & 1 ? 0.06 : 0));
      continue;
    }
    if (style === 'borda' && edge) { D[i] = 0xf5; D[i + 1] = 0xc5; D[i + 2] = 0x42; continue; } // debrum dourado
    if (d < 0.18) continue; // preto, branco e cinzas
    const alt = style === 'listras' ? (Math.floor(fy / 3) & 1) : style === 'xadrez' ? (((fx >> 2) + (fy >> 2)) & 1) : 0;
    put(i, (h0 + hue + (alt ? 150 : 0)) % 360, Math.min(1, s0 * (alt ? 0.9 : 1)), alt ? Math.min(0.85, l0 + 0.12) : l0);
  }
  a.x.putImageData(a.d, 0, 0);
  const tex = scene.textures.addCanvas(key, a.c)!;
  const n = (a.c.width / rig.frame) * (a.c.height / rig.frame);
  for (let f = 0; f < n; f++) tex.add(f, 0, (f % rig.cols) * rig.frame, Math.floor(f / rig.cols) * rig.frame, rig.frame, rig.frame);
  animsFor(scene.anims, key);
  return key;
}

/** Arma desenhada em pixel art por código (textura 24x32, cabo embaixo): forma, sombreado em 3 tons, contorno e efeito. */
export function weaponArtKey(scene: Phaser.Scene, id: string, art: WeaponArt): string {
  const key = `arma-${id}`;
  if (scene.textures.exists(key)) return key;
  const W = 24, H = 32, cx = 12, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const tone = (hex: string, k: number) => `rgb(${rgb(hex).map((v) => Math.min(255, Math.round(v * k))).join(',')})`;
  const L = tone(art.metal, 1.35), M = tone(art.metal, 1), D = tone(art.metal, 0.6), O = '#1a1020', A = art.accent, AD = tone(A, 0.6);
  const wood = art.wood ?? '#8a5a30', WL = tone(wood, 1.3), WD = tone(wood, 0.65);
  const px = (X: number, Y: number, col: string) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
  const rect = (X: number, Y: number, w: number, h: number, col: string) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
  const has = (X: number, Y: number) => X >= 0 && Y >= 0 && X < W && Y < H && x.getImageData(X, Y, 1, 1).data[3] > 0;
  const outline = () => { // contorno escuro em volta de tudo que foi desenhado
    const pts: [number, number][] = [];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) if (!has(X, Y) && (has(X + 1, Y) || has(X - 1, Y) || has(X, Y + 1) || has(X, Y - 1))) pts.push([X, Y]);
    for (const [X, Y] of pts) px(X, Y, O);
  };
  const grip = (y0: number, y1: number) => { for (let Y = y0; Y <= y1; Y++) { px(cx - 1, Y, WL); px(cx, Y, Y % 2 ? WD : wood); } };
  const shaft = (y0: number, y1: number) => grip(y0, y1);
  const blade = (y0: number, y1: number, w: number, serra = false) => {
    const half = (w - 1) / 2;
    for (let Y = y0; Y <= y1; Y++) {
      const t = Y - y0, hw = t < 3 ? Math.min(half, t * (half / 3) + (t === 0 ? 0 : 0.5)) : half, n = Math.max(1, Math.round(hw * 2 + 1));
      const left = cx - Math.floor(n / 2) - (w % 2 ? 0 : 0);
      for (let i = 0; i < n; i++) px(left + i, Y, n === 1 ? M : i === 0 ? L : i === n - 1 ? D : M);
      if (serra && Y > y0 + 3 && Y % 3 === 0) { px(left + n, Y, M); px(left - 1, Y + 1, L); }
    }
    for (let Y = y0 + 3; Y < y1 - 1; Y++) if (w >= 5) px(cx, Y, L); // sulco central das lâminas largas
  };
  const guard = (y: number, style: string) => {
    if (style === 'disco') { rect(cx - 3, y, 7, 2, A); rect(cx - 2, y + 2, 5, 1, AD); px(cx, y, '#ffffffcc'); }
    else if (style === 'asas') { rect(cx - 5, y + 1, 11, 2, A); px(cx - 6, y, A); px(cx + 6, y, A); px(cx - 5, y + 3, AD); px(cx + 5, y + 3, AD); rect(cx - 3, y, 7, 1, AD); }
    else { rect(cx - 4, y, 9, 2, A); rect(cx - 4, y + 2, 9, 1, AD); px(cx - 4, y, '#ffffffaa'); }
  };
  const orb = (cy: number, r: number, col: string) => { for (let Y = -r; Y <= r; Y++) for (let X = -r; X <= r; X++) if (X * X + Y * Y <= r * r + 1) px(cx + X, cy + Y, Y < 0 && X < 0 ? tone(col, 1.5) : Y > 0 && X > 0 ? tone(col, 0.6) : col); px(cx - 1, cy - 1, '#ffffffcc'); };
  const k = art.kind;
  if (k === 'espada' || k === 'adaga') {
    const len = art.len ?? (k === 'adaga' ? 11 : 17), w = art.w ?? 3, yb = 21 - len + (k === 'adaga' ? 2 : 0), yg = 21 + (k === 'adaga' ? 2 : 0);
    blade(yb, yg - 1, k === 'adaga' ? 3 : w, art.serra); guard(yg, k === 'adaga' ? 'cruz' : art.guard ?? 'cruz'); grip(yg + 3, yg + 6); rect(cx - 1, yg + 7, 2, 2, A);
  } else if (k === 'gemeas') {
    for (const dx of [-4, 4]) { const sx = cx; const ox = dx; x.save(); x.translate(ox, 0);
      blade(10, 20, 3, false); rect(cx - 2, 21, 5, 1, A); grip(22, 26); rect(cx - 1, 27, 2, 1, A); x.restore(); void sx; }
  } else if (k === 'machado' || k === 'machado2') {
    shaft(5, 29); rect(cx - 1, 29, 2, 1, A);
    const head = [3, 5, 6, 7, 7, 6, 5, 3];
    for (let i = 0; i < head.length; i++) for (let j = 0; j < head[i]; j++) { px(cx - 2 - j, 4 + i, j === head[i] - 1 ? L : j === 0 ? D : M); if (k === 'machado2') px(cx + 1 + j, 4 + i, j === head[i] - 1 ? D : j === 0 ? D : M); }
    px(cx - 1, 6, A); px(cx, 6, A);
  } else if (k === 'picareta') {
    shaft(6, 29);
    for (let X = -9; X <= 9; X++) { const Y = 4 + Math.floor((X * X) / 18); px(cx + X, Y, X < 0 ? L : M); px(cx + X, Y + 1, D); }
    px(cx - 1, 5, A); px(cx, 5, A);
  } else if (k === 'martelo') {
    shaft(10, 29); rect(cx - 6, 3, 12, 7, M); rect(cx - 6, 3, 12, 1, L); rect(cx - 6, 9, 12, 1, D); rect(cx - 6, 3, 1, 7, L); rect(cx + 5, 3, 1, 7, D); rect(cx - 6, 5, 12, 1, A); px(cx - 1, 6, '#ffffffcc');
  } else if (k === 'arco') {
    for (let Y = 3; Y <= 29; Y++) { const t = (Y - 16) / 13, X = cx + 5 - Math.round(7 * (1 - t * t)); px(X, Y, Y % 2 ? WL : wood); px(X - 1, Y, WD); }
    for (let Y = 4; Y <= 28; Y++) px(cx + 5, Y, A); // corda
    px(cx + 4, 3, A); px(cx + 4, 29, A);
    rect(cx - 4, 14, 2, 4, '#4a2a18');
  } else if (k === 'cajado') {
    shaft(10, 30);
    const top = art.top ?? 'orbe';
    if (top === 'orbe') { orb(6, 4, A); for (let X = -5; X <= 5; X++) if (Math.abs(X) > 3) px(cx + X, 6, M); rect(cx - 2, 10, 4, 1, M); }
    else if (top === 'lua') { for (let a = 0.6; a < 5.7; a += 0.25) px(cx + Math.round(Math.cos(a) * 5), 6 - Math.round(Math.sin(a) * 5), a < 2 ? L : a < 4 ? M : D); orb(6, 2, A); }
    else if (top === 'folha') { for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { px(cx + sx * (1 + i), 8 - i, i % 2 ? M : L); px(cx + sx * (1 + i), 9 - i, D); } orb(5, 2, A); }
    else if (top === 'cristal') { for (let i = 0; i <= 5; i++) { rect(cx - i, 6 - 5 + i * 1, 1 + i * 2, 1, i < 2 ? L : M); } for (let i = 0; i < 5; i++) rect(cx - 4 + i, 6 + i, 9 - i * 2, 1, i < 2 ? M : D); px(cx - 1, 3, '#ffffffcc'); }
    else if (top === 'totem') { rect(cx - 3, 2, 7, 4, M); rect(cx - 3, 2, 7, 1, L); px(cx - 2, 3, A); px(cx + 1, 3, A); rect(cx - 2, 5, 5, 1, D); rect(cx - 2, 6, 5, 3, wood); px(cx - 1, 7, A); px(cx + 1, 7, A); }
    else { orb(6, 4, '#e8e1cf'); px(cx - 2, 6, O); px(cx + 1, 6, O); rect(cx - 1, 8, 3, 1, O); }
  } else if (k === 'cetro') {
    shaft(12, 30); rect(cx - 3, 10, 7, 2, A); rect(cx - 2, 12, 5, 1, AD); orb(6, 3, art.accent);
    for (const dx of [-4, -2, 0, 2, 4]) { px(cx + dx, 2 + Math.abs(dx) / 2, M); px(cx + dx, 3 + Math.abs(dx) / 2, L); }
  } else if (k === 'tocha') {
    shaft(14, 30); rect(cx - 2, 11, 5, 3, M); for (let i = 0; i < 9; i++) px(cx - 2 + (i % 5), 2 + Math.floor(i / 3) * 3 + (i % 2), i % 2 ? '#ffe27a' : A);
  } else if (k === 'livro') { // grimório: livro aberto-fechado com fecho
    rect(cx - 5, 8, 11, 15, M); rect(cx - 5, 8, 11, 1, L); rect(cx - 5, 22, 11, 1, D); rect(cx - 5, 8, 1, 15, L); rect(cx + 5, 8, 1, 15, D);
    rect(cx - 3, 9, 7, 13, tone(art.metal, 0.8)); rect(cx - 5, 12, 1, 3, A); orb(15, 2, A); rect(cx - 4, 10, 1, 11, A); rect(cx + 3, 10, 1, 11, A);
  } else { // bastão com faixas
    shaft(3, 29);
    for (let Y = 5; Y < 28; Y += 4) { rect(cx - 1, Y, 2, 2, A); }
    rect(cx - 1, 2, 2, 1, M);
  }
  outline();
  if (art.deco !== 'nenhum') { // halo do elemento colado ao desenho (fogo, gelo, raio...)
    const halo: [number, number][] = [];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) if (!has(X, Y) && (has(X - 1, Y) || has(X + 1, Y) || has(X, Y - 1) || has(X, Y + 1))) halo.push([X, Y]);
    x.globalAlpha = 0.4; for (const [X, Y] of halo) px(X, Y, A); x.globalAlpha = 1;
  }
  // efeito em volta da arma
  const ys: number[] = []; for (let Y = 0; Y < H; Y++) if ([...Array(W).keys()].some((X) => has(X, Y))) ys.push(Y);
  const top = ys[0] ?? 2, mid = Math.round(((ys[0] ?? 2) + (ys.at(-1) ?? 28)) / 2);
  switch (art.deco) {
    case 'chamas': for (let i = 0; i < 9; i++) { const fx = cx - 4 + ((i * 5) % 9), fy = Math.max(0, top - 1 - (i % 3)); px(fx, fy, i % 2 ? A : '#ffe27a'); px(fx, fy + 1, A); } break;
    case 'raio': for (let i = 0; i < 9; i++) px(cx - 4 + i, mid - 3 + (i % 2) * 2 + (i > 4 ? 1 : 0), A); break;
    case 'runas': for (let Y = top + 3; Y < top + 15; Y += 3) { px(cx - 3, Y, A); px(cx + 3, Y + 1, A); } break;
    case 'gelo': for (let i = 0; i < 5; i++) { px(cx - 5 + i * 2, mid - 3 - (i % 2) * 3, '#ffffff'); px(cx - 5 + i * 2, mid - 2 - (i % 2) * 3, A); } break;
    case 'sombra': for (let i = 0; i < 8; i++) px(cx - 6 + ((i * 7) % 13), top + ((i * 5) % 20), A); break;
    case 'veneno': for (let i = 0; i < 4; i++) { px(cx + 3, mid + i * 3, A); px(cx + 3, mid + i * 3 + 1, AD); } break;
    case 'folhas': for (const [dx, dy] of [[-3, 0], [3, -5], [-3, 7], [4, 6]]) { px(cx + dx, mid + dy, A); px(cx + dx + 1, mid + dy - 1, AD); } break;
    case 'espinhos': for (let Y = mid - 4; Y <= mid + 4; Y += 4) { px(cx - 5, Y, A); px(cx + 5, Y, A); } break;
    case 'dourado': for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) if (has(X, Y) && x.getImageData(X, Y, 1, 1).data[0] === 26 && (X * 7 + Y * 3) % 11 === 0) px(X, Y, '#fff6c0'); break; // brilho dourado
    case 'gema': px(cx, 21, A); px(cx + 1, 21, A); break;
    default: break;
  }
  scene.textures.addCanvas(key, c);
  scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}
const shadeHex = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.6).toString(16).padStart(2, '0')).join('')}`;

/** Arma na mão do porquinho (pixel art em canvas): forma pelo nome da arma, cor da gema pela raridade. */
export function weaponKey(scene: Phaser.Scene, shape: 'espada' | 'cajado' | 'machado' | 'arco', gem: string): string {
  const key = `arma-${shape}-${gem}`;
  if (scene.textures.exists(key)) return key;
  const c = document.createElement('canvas'); c.width = 9; c.height = 16;
  const x = c.getContext('2d')!, r = (col: string, a: number, b: number, w: number, h: number) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  if (shape === 'espada') { r('#d9dee6', 4, 0, 2, 10); r('#8b94a3', 5, 0, 1, 10); r(gem, 2, 10, 6, 1); r('#6b4a2b', 4, 11, 2, 4); r(gem, 4, 15, 2, 1); }
  else if (shape === 'cajado') { r('#6b4a2b', 4, 4, 2, 12); r(gem, 3, 0, 4, 4); r('#ffffff88', 4, 1, 1, 1); }
  else if (shape === 'machado') { r('#6b4a2b', 4, 2, 2, 14); r('#c9d0da', 0, 1, 4, 6); r('#8b94a3', 0, 6, 4, 1); r(gem, 4, 2, 2, 1); }
  else { r('#6b4a2b', 5, 1, 1, 14); r('#6b4a2b', 4, 0, 1, 2); r('#6b4a2b', 4, 14, 1, 2); r(gem, 3, 3, 1, 10); r('#e8e1cf', 3, 2, 1, 1); }
  scene.textures.addCanvas(key, c);
  return key;
}

/** Capa cosmética em pixel art (cor principal, barra mais escura e fecho dourado), desenhada em canvas. */
export function capeKey(scene: Phaser.Scene, color: string): string {
  const key = `cape-${color}`;
  if (scene.textures.exists(key)) return key;
  const c = document.createElement('canvas'); c.width = 14; c.height = 17;
  const x = c.getContext('2d')!;
  for (let y = 0; y < 16; y++) {
    const half = 4 + Math.floor(y / 3); // alarga para baixo
    x.fillStyle = y > 12 ? '#00000055' : color; x.fillStyle = y > 12 ? shade(color) : color;
    x.fillRect(7 - half, y, half * 2, 1);
    x.fillStyle = shade(color); x.fillRect(7 - half, y, 1, 1); x.fillRect(6 + half, y, 1, 1); // quinas
  }
  x.fillStyle = '#f5c542'; x.fillRect(5, 0, 4, 2); // fecho
  scene.textures.addCanvas(key, c);
  return key;
}
const shade = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.65).toString(16).padStart(2, '0')).join('')}`;

/** Chapéus cosméticos em pixel art (cada letra é uma cor), desenhados uma vez em canvas. */
const HATS: Record<string, { rows: string[]; pal: Record<string, string> }> = {
  coroa: { rows: ['.o.oo.o.', '.oooooo.', 'oorooroo', 'oooooooo'], pal: { o: '#f5c542', r: '#d6334a' } },
  cartola: { rows: ['..kkkk..', '..kkkk..', '..krrk..', 'kkkkkkkk'], pal: { k: '#2a2433', r: '#c2513f' } },
  festa: { rows: ['...y....', '..bbb...', '.bbpbb..', 'bbbbbbb.'], pal: { y: '#ffe066', b: '#4ea8de', p: '#ff6fb5' } },
};
export function hatKey(scene: Phaser.Scene, id: string): string | null {
  const h = HATS[id], key = `hat-${id}`;
  if (!h) return null;
  if (scene.textures.exists(key)) return key;
  const c = document.createElement('canvas'); c.width = h.rows[0].length; c.height = h.rows.length;
  const x = c.getContext('2d')!;
  h.rows.forEach((row, y) => [...row].forEach((ch, i) => { if (h.pal[ch]) { x.fillStyle = h.pal[ch]; x.fillRect(i, y, 1, 1); } }));
  scene.textures.addCanvas(key, c);
  return key;
}

/** Animações criadas uma vez para todos (o gerenciador de animações é global). */
export function createPackAnims(scene: Phaser.Scene) {
  const A = scene.anims;
  const keys = [...CLASSES.flatMap((c) => SKIN_NAMES.map((_, s) => charKey(c.id, s))), ...NPC_IDS.map((n) => charKey(n))];
  for (const k of keys) animsFor(A, k);
  // monstros: colunas = direção, linhas = quadros; na batalha eles olham para a esquerda (coluna 2)
  for (const m of Object.keys(SMALL_MONSTERS).map((id) => `mon-${id}`)) {
    A.create({ key: `${m}:idle`, frames: A.generateFrameNumbers(m, { frames: [2, 6, 10, 14] }), frameRate: 6, repeat: -1 });
  }
  // javalis: folha de lado com 2 quadros, olhando para a direita (a cena espelha)
  for (const m of ['mon-javali', 'mon-rei_javali']) A.create({ key: `${m}:idle`, frames: A.generateFrameNumbers(m, {}), frameRate: 4, repeat: -1 });
  for (const id of Object.keys(BIG_MONSTERS)) {
    A.create({ key: `mon-${id}:idle`, frames: A.generateFrameNumbers(`mon-${id}`, {}), frameRate: 6, repeat: -1 });
    A.create({ key: `mon-${id}:hit`, frames: A.generateFrameNumbers(`mon-${id}-hit`, {}), frameRate: 12, repeat: 0 });
  }
  for (const a of ['pig', 'pig_black', 'chicken', 'chicken_brown', 'cat', 'cow']) A.create({ key: `an-${a}`, frames: A.generateFrameNumbers(`an-${a}`, {}), frameRate: 4, repeat: -1 });
  for (const k of ['ripples', 'flag', 'flag_blue']) A.create({ key: k, frames: A.generateFrameNumbers(k, {}), frameRate: 6, repeat: -1 });
  for (const k of Object.keys(FX)) A.create({ key: `fx-${k}`, frames: A.generateFrameNumbers(`fx-${k}`, {}), frameRate: 16, repeat: 0 });

  // recortes do tileset de casas (em tiles de 16px): [coluna, linha, largura, altura]
  const house = scene.textures.get('house');
  for (const [name, [x, y, w, h]] of Object.entries(HOUSE_STAMPS)) house.add(name, 0, x * 16, y * 16, w * 16, h * 16);
  for (const t of ['floor', 'nature', 'house', 'water', 'element', 'field', 'ripples', 'flag', 'flag_blue', 'an-pig', 'an-pig_black', 'an-chicken', 'an-chicken_brown', 'an-cat', 'an-cow', ...keys, ...Object.keys(SMALL_MONSTERS).map((id) => `mon-${id}`), 'relief', 'dungeon', 'mon-javali', 'mon-rei_javali', ...Object.keys(BIG_MONSTERS).flatMap((id) => [`mon-${id}`, `mon-${id}-hit`]), ...Object.keys(FX).map((k) => `fx-${k}`), 'fx-arrow']) {
    scene.textures.get(t).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  for (const w of ['potion', 'coin']) scene.textures.get(`it-${w}`).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

/** Monstros 16x16 do pacote (4 colunas = direções, 4 linhas = quadros). */
const SMALL_MONSTERS: Record<string, string> = {
  lodinho: 'slime', cogumelo_bravo: 'mushroom', toupeira: 'mole', morcego: 'bat', caveira: 'skull', ciclope: 'cyclope', urso: 'bear', fera: 'beast',
  caveira_sombria: 'skull_blue', olho_vigia: 'eye', alma_penada: 'spirit', chama_viva: 'flam', dragaozinho: 'dragon', lagarto_brasa: 'reptile',
  serpente: 'snake', coruja: 'owl', fogo_fatuo: 'spirit2',
};

/** Chefes grandes do pacote: [arquivo (sem _idle/_hit), largura do quadro, altura]. */
const BIG_MONSTERS: Record<string, [string, number, number]> = {
  lodo_anciao: ['giantslime', 62, 52], ciclope_demonio: ['democyclop', 50, 50], brasa_ancestral: ['giantflam', 50, 50], espirito_ancestral: ['giantspirit', 50, 50],
};

export const HOUSE_STAMPS: Record<string, [number, number, number, number]> = {
  casa_laranja: [0, 0, 4, 3], casa_bege: [4, 0, 4, 3], casa_laranja2: [8, 0, 4, 3], forja: [12, 0, 4, 3],
  loja: [16, 0, 3, 3], casa_escura: [19, 0, 4, 3], casa_pedra: [23, 0, 3, 3], casa_madeira: [26, 0, 3, 3], quadro: [29, 0, 4, 3],
  guilda: [25, 14, 4, 5], portal: [29, 20, 3, 2], palco: [1, 5, 2, 2], masmorra: [0, 8, 3, 2], estatua: [1, 15, 2, 3],
};
