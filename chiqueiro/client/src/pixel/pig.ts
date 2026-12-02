// Aventureiro suíno em pixel art, desenhado ponto a ponto e animado quadro a quadro.
// Cada quadro é gerado a partir de uma "pose" (pernas, braços, inclinação, olhos), o que mantém
// todas as animações consistentes. Arte original do Chiqueiro, inspirada nos conceitos aprovados.
import { CLASS_BY_ID, type ClassId } from '../../../shared/classes.ts';
import { INK, Raster, mix, ramp, rgba, type Ramp } from './raster.ts';

export const FW = 64, FH = 56;          // tamanho do quadro (em unidades de desenho)
export const FOOT_X = 26, FOOT_Y = 53;   // ponto dos pés dentro do quadro
export const HI = 2;                     // resolução real = 2x as unidades: sobra espaço para detalhes finos

export const SKINS = ['#f2a7a7', '#e98c99', '#dca27d', '#b97d5c', '#8d5a48', '#f4c7bb'];
export const SKIN_NAMES = ['Rosado', 'Rosa-choque', 'Caramelo', 'Malhado', 'Javali', 'Leitão'];
export const EYE_NAMES = ['Brilhantes', 'Redondos', 'Sonolentos'];

export interface Outfit { tunic: string; trim: string; pants: string; head: string | null; weapon: string | null; offhand?: string }

export interface NpcKit { id: string; outfit: Outfit }
export const NPC_KITS: NpcKit[] = [
  { id: 'npc_guarda', outfit: { tunic: '#283653', trim: '#E9B95E', pants: '#3a3347', head: 'npc_elmo', weapon: 'lanca' } },
  { id: 'npc_ferreira', outfit: { tunic: '#7a4a2a', trim: '#3a3347', pants: '#3a3347', head: 'npc_bandana', weapon: 'martelo_ferreiro' } },
  { id: 'npc_mercador', outfit: { tunic: '#547F75', trim: '#F4E5BD', pants: '#5e3a20', head: 'npc_boina', weapon: null } },
  { id: 'npc_anciao', outfit: { tunic: '#77618E', trim: '#F4E5BD', pants: '#3d2f52', head: 'npc_capuz', weapon: 'bengala' } },
  { id: 'npc_mineiro', outfit: { tunic: '#8f8aa0', trim: '#E9B95E', pants: '#4a4458', head: 'npc_capacete', weapon: 'picareta' } },
  { id: 'npc_bardo', outfit: { tunic: '#B94F3D', trim: '#E9B95E', pants: '#3a3347', head: 'chapeu_pena', weapon: 'alaude' } },
];

export function classOutfit(id: ClassId): Outfit {
  const c = CLASS_BY_ID[id];
  return { tunic: c.colors.tunic, trim: c.colors.trim, pants: mix(c.colors.accent, '#211B2A', 0.25), head: c.gear.head, weapon: c.gear.weapon, offhand: id === 'guerreiro' ? 'escudo' : undefined };
}

export interface Pose {
  bob: number; lift: number; lean: number;
  legB: [number, number]; legF: [number, number];
  armB: number; armF: number; wpn: number;
  blink: boolean; squint: boolean; mouth: 'smile' | 'open' | 'grit';
  glow: boolean; draw: number;
}
const P0: Pose = { bob: 0, lift: 0, lean: 0, legB: [0, 0], legF: [0, 0], armB: 1.8, armF: 1.3, wpn: -1.15, blink: false, squint: false, mouth: 'smile', glow: false, draw: 0 };
const pose = (p: Partial<Pose>): Pose => ({ ...P0, ...p });

// ---------------- animações ----------------
export const ANIMS = {
  idle: [pose({}), pose({}), pose({ bob: 1 }), pose({ bob: 1, armF: 1.35 }), pose({ bob: 1 }), pose({ blink: true })],
  walk: [0, 1, 2, 3, 4, 5].map((i) => {
    const s = Math.sin((i / 6) * Math.PI * 2);
    return pose({ bob: i % 3 === 1 ? -1 : 0, legB: [Math.round(-s * 2), s > 0.3 ? -1 : 0], legF: [Math.round(s * 2), s < -0.3 ? -1 : 0], armF: 1.3 - s * 0.55, armB: 1.8 + s * 0.55 });
  }),
  melee: [
    pose({ armF: -2.3, wpn: -2.6, lean: -1, armB: 2.2, mouth: 'grit' }),
    pose({ armF: -1.5, wpn: -1.7, lean: 0, mouth: 'grit' }),
    pose({ armF: -0.3, wpn: -0.35, lean: 2, legF: [2, 0], mouth: 'open' }),
    pose({ armF: 0.7, wpn: 0.75, lean: 2, legF: [2, 0], mouth: 'open' }),
    pose({ armF: 0.9, wpn: 0.3, lean: 1 }),
  ],
  shoot: [
    pose({ armF: 0.05, armB: 0.35, wpn: 0, draw: 1, mouth: 'grit' }),
    pose({ armF: 0, armB: 0.2, wpn: 0, draw: 3, lean: -1, mouth: 'grit', squint: true }),
    pose({ armF: 0, armB: 1.4, wpn: 0, draw: 0, lean: 1, mouth: 'open' }),
    pose({ armF: 0.4, armB: 1.7, wpn: -0.6 }),
  ],
  cast: [
    pose({ armF: -0.5, armB: -0.6, wpn: -0.9 }),
    pose({ armF: -1.0, armB: -1.7, wpn: -1.0, glow: true, bob: -1, lift: 1 }),
    pose({ armF: -1.1, armB: -1.9, wpn: -1.05, glow: true, bob: -1, lift: 2, mouth: 'open' }),
    pose({ armF: -0.2, armB: 1.0, wpn: -0.5, lean: 2, glow: true, mouth: 'open' }),
    pose({ armF: 0.6, wpn: -0.9, lean: 1 }),
  ],
  hurt: [pose({ lean: -3, squint: true, mouth: 'open', armF: 2.4, armB: 2.6, bob: 1 }), pose({ lean: -1, squint: true, mouth: 'grit' })],
  victory: [pose({ bob: 1, armF: 1.1 }), pose({ lift: 4, armF: -1.6, wpn: -1.5, mouth: 'open' }), pose({ lift: 6, armF: -1.65, armB: -1.2, wpn: -1.5, mouth: 'open' }), pose({ lift: 1, armF: -1.5, wpn: -1.4, mouth: 'open' })],
};
export type AnimName = keyof typeof ANIMS;
export const ANIM_ORDER = Object.keys(ANIMS) as AnimName[];

// ---------------- desenho ----------------
function headgear(r: Raster, id: string | null, hx: number, hy: number) {
  const top = hy - 9;
  switch (id) {
    case 'elmo_chifres':
      r.poly([[hx - 8, hy - 6], [hx - 13, hy - 14], [hx - 11, hy - 18], [hx - 6, hy - 9]], ramp('#efe3c4'));
      r.poly([[hx + 6, hy - 8], [hx + 9, hy - 16], [hx + 12, hy - 18], [hx + 9, hy - 6]], ramp('#efe3c4'));
      r.ellipse(hx, hy - 3, 10.5, 9, ramp('#8f8aa0'), 0.45, hy - 6);
      r.rect(hx - 10, hy - 6, 21, 2, '#E9B95E');
      for (const dx of [-6, 0, 6]) r.px(hx + dx, hy - 6, '#a87f36');
      r.rect(hx + 1, hy - 5, 2, 3, '#6d6779');
      break;
    case 'elmo_alado':
      r.poly([[hx - 9, hy - 6], [hx - 16, hy - 12], [hx - 15, hy - 5], [hx - 9, hy - 2]], ramp('#ffffff'));
      r.poly([[hx + 8, hy - 7], [hx + 14, hy - 15], [hx + 15, hy - 7], [hx + 9, hy - 3]], ramp('#ffffff'));
      r.ellipse(hx, hy - 3, 10.5, 9, ramp('#E9B95E'), 0.45, hy - 6);
      r.rect(hx - 10, hy - 6, 21, 2, '#f6dc9c');
      r.rect(hx, hy - 12, 1, 6, '#b98a3a');
      break;
    case 'chapeu_pena':
      r.poly([[hx + 1, hy - 9], [hx + 10, hy - 20], [hx + 12, hy - 18], [hx + 4, hy - 8]], ramp('#B94F3D'));
      r.poly([[hx - 8, hy - 4], [hx - 4, hy - 13], [hx + 5, hy - 14], [hx + 9, hy - 5]], ramp('#5d8f5e'));
      r.rect(hx - 11, hy - 4, 22, 2, '#3d5f47');
      r.rect(hx - 5, hy - 7, 12, 1, '#8a5a33');
      break;
    case 'capuz_mascara':
      r.ellipse(hx - 2, hy - 1, 11, 10.5, ramp('#4a3f63'));
      r.poly([[hx - 12, hy + 2], [hx - 15, hy + 7], [hx - 9, hy + 6]], ramp('#4a3f63'));
      break;
    case 'aureola_capuz':
      r.ellipse(hx - 2, hy - 1, 11, 10.5, ramp('#f7f0dc'));
      r.rect(hx - 1, hy - 10, 2, 6, '#E9B95E'); r.rect(hx - 3, hy - 8, 6, 2, '#E9B95E');
      for (let a = 0; a < Math.PI * 2; a += 0.2) r.px(hx + Math.cos(a) * 6, hy - 15 + Math.sin(a) * 1.6, a > Math.PI ? '#fff3c4' : '#E9B95E');
      break;
    case 'mascara_osso':
      r.poly([[hx - 8, hy - 7], [hx - 14, hy - 13], [hx - 12, hy - 17], [hx - 6, hy - 10]], ramp('#efe3c4'));
      r.poly([[hx + 7, hy - 9], [hx + 12, hy - 15], [hx + 14, hy - 12], [hx + 9, hy - 6]], ramp('#efe3c4'));
      r.ellipse(hx + 1, hy - 4, 10.5, 8, ramp('#efe3c4'), 0.45, hy - 6);
      r.rect(hx - 3, hy - 9, 2, 2, INK); r.rect(hx + 3, hy - 9, 2, 2, INK);
      r.rect(hx - 9, hy - 6, 20, 1, '#c9b98f');
      r.px(hx - 10, hy + 1, '#B94F3D'); r.px(hx - 10, hy + 3, '#E9B95E'); r.px(hx - 9, hy + 5, '#6fb2c9');
      break;
    case 'chapeu_pontudo':
      r.poly([[hx - 7, hy - 5], [hx - 1, hy - 17], [hx + 4, hy - 23], [hx + 11, hy - 20], [hx + 5, hy - 17], [hx + 7, hy - 5]], ramp('#2f3f66'));
      r.ellipse(hx, hy - 5, 13, 2.5, ramp('#1f2a44'));
      r.rect(hx - 6, hy - 8, 13, 2, '#E9B95E');
      r.px(hx + 1, hy - 13, '#E9B95E'); r.px(hx, hy - 12, '#fff3c4'); r.px(hx + 2, hy - 12, '#E9B95E'); r.px(hx + 1, hy - 11, '#E9B95E');
      r.px(hx + 4, hy - 18, '#fff3c4');
      break;
    case 'capuz_chifres':
      r.ellipse(hx - 2, hy - 1, 11, 10.5, ramp('#77618E'));
      r.poly([[hx - 7, hy - 8], [hx - 10, hy - 15], [hx - 5, hy - 12]], ramp('#2b2233'));
      r.poly([[hx + 4, hy - 10], [hx + 6, hy - 17], [hx + 8, hy - 10]], ramp('#2b2233'));
      r.px(hx, hy - 7, '#7fd36b'); r.px(hx - 1, hy - 6, '#7fd36b'); r.px(hx + 1, hy - 6, '#7fd36b');
      break;
    case 'coroa_galhos':
      for (const [sx, ex, ey, bx, by] of [[-5, -10, -18, -13, -14], [5, 8, -19, 12, -15]]) {
        r.line(hx + sx, top + 2, hx + ex, hy + ey, '#6e4527', 2);
        r.line(hx + (sx + ex) / 2, (top + 2 + hy + ey) / 2, hx + bx, hy + by, '#6e4527', 1);
      }
      r.rect(hx - 9, top + 2, 19, 2, '#4e7a3a');
      for (const dx of [-8, -4, 0, 4, 8]) r.ellipse(hx + dx, top + 2, 2, 1.5, ramp('#8fc36a'));
      r.px(hx + 1, top + 1, '#f29bb2');
      break;
    case 'faixa':
      r.rect(hx - 9, hy - 6, 19, 3, '#c8463a');
      r.rect(hx - 9, hy - 6, 19, 1, '#e06a5c');
      r.poly([[hx - 9, hy - 5], [hx - 15, hy - 2], [hx - 14, hy + 1], [hx - 9, hy - 3]], ramp('#c8463a'));
      r.px(hx + 2, hy - 5, '#E9B95E');
      break;
    case 'npc_boina':
      r.ellipse(hx - 1, hy - 7, 11, 5, ramp('#B94F3D'), 0.45, hy - 5);
      r.px(hx + 1, hy - 11, '#E9B95E');
      break;
    case 'npc_bandana':
      r.ellipse(hx - 1, hy - 4, 10.5, 8, ramp('#6fb2c9'), 0.45, hy - 6);
      r.poly([[hx - 9, hy - 3], [hx - 13, hy + 1], [hx - 9, hy]], ramp('#6fb2c9'));
      r.px(hx - 4, hy - 7, '#fff'); r.px(hx + 3, hy - 8, '#fff');
      break;
    case 'npc_capuz':
      r.ellipse(hx - 2, hy - 1, 11, 10.5, ramp('#8a5a33'));
      break;
    case 'npc_elmo':
      r.ellipse(hx, hy - 3, 10.5, 9, ramp('#9da6b8'), 0.45, hy - 6);
      r.rect(hx - 10, hy - 6, 21, 2, '#6d7589');
      r.rect(hx - 1, hy - 12, 2, 3, '#B94F3D');
      break;
    case 'npc_capacete':
      r.ellipse(hx, hy - 4, 10.5, 8, ramp('#E9B95E'), 0.45, hy - 6);
      r.rect(hx - 11, hy - 6, 22, 2, '#b98a3a');
      r.ellipse(hx + 4, hy - 7, 2, 1.5, ramp('#fff3c4'));
      break;
  }
}

function weapon(r: Raster, id: string | null, x: number, y: number, a: number, p: Pose) {
  const perp = a + Math.PI / 2;
  const back = (d: number) => [x - Math.cos(a) * d, y - Math.sin(a) * d] as const;
  switch (id) {
    case 'espada': {
      const [gx, gy] = back(2);
      r.line(gx, gy, x, y, '#5e3a20', 2);
      const [ex, ey] = r.ray(x, y, a, 13, '#dfe3ee', 2);
      r.ray(x + Math.cos(a), y + Math.sin(a), a, 11, '#aab0c4', 1);
      r.px(ex, ey, '#ffffff');
      r.line(x - Math.cos(perp) * 3, y - Math.sin(perp) * 3, x + Math.cos(perp) * 3, y + Math.sin(perp) * 3, '#E9B95E', 1);
      break;
    }
    case 'martelo': case 'martelo_ferreiro': {
      const gold = id === 'martelo';
      const [ex, ey] = r.ray(x, y, a, 11, '#8a5a33', 2);
      r.line(ex - Math.cos(perp) * 4, ey - Math.sin(perp) * 4, ex + Math.cos(perp) * 4, ey + Math.sin(perp) * 4, gold ? '#E9B95E' : '#6d6779', 4);
      r.px(ex, ey, gold ? '#fff3c4' : '#9d97a6');
      break;
    }
    case 'lanca': case 'bengala': case 'picareta': {
      const [sx, sy] = back(6);
      const len = id === 'lanca' ? 22 : 12;
      const [ex, ey] = r.ray(sx, sy, -1.45, len, id === 'bengala' ? '#6e4527' : '#8a5a33', 2);
      if (id === 'lanca') r.poly([[ex - 2, ey + 1], [ex, ey - 5], [ex + 2, ey + 1]], ramp('#dfe3ee'));
      if (id === 'picareta') r.poly([[ex - 6, ey + 2], [ex, ey - 2], [ex + 6, ey + 2], [ex, ey]], ramp('#9da6b8'));
      if (id === 'bengala') r.rect(ex - 2, ey - 1, 4, 2, '#6e4527');
      break;
    }
    case 'alaude':
      r.ellipse(x + 1, y + 2, 4, 3, ramp('#c98f4a'));
      r.px(x + 1, y + 2, INK);
      r.ray(x + 3, y, -0.5, 6, '#6e4527', 1);
      break;
    case 'arco': {
      const d = p.draw;
      const pts: [number, number][] = [];
      for (let t = -1; t <= 1.001; t += 0.125) pts.push([x + 1 + (1 - t * t) * 4, y + t * 10]);
      for (let i = 0; i + 1 < pts.length; i++) r.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], '#8a5a33', 2);
      r.line(x + 1, y - 10, x - d, y, '#F4E5BD', 1);
      r.line(x - d, y, x + 1, y + 10, '#F4E5BD', 1);
      if (d > 0) { r.line(x - d, y, x + 9, y, '#c98f4a', 1); r.px(x + 10, y, '#dfe3ee'); }
      break;
    }
    case 'adagas': {
      r.ray(x, y, a, 7, '#dfe3ee', 2);
      r.line(x - Math.cos(perp) * 2, y - Math.sin(perp) * 2, x + Math.cos(perp) * 2, y + Math.sin(perp) * 2, '#B94F3D', 1);
      break;
    }
    case 'cetro': {
      const [sx, sy] = back(4);
      const [ex, ey] = r.ray(sx, sy, a, 20, '#f3ead2', 2);
      for (let k = 0; k < 8; k++) r.ray(ex, ey, (k / 8) * Math.PI * 2, 3, '#E9B95E', 1);
      r.ellipse(ex, ey, 2, 2, p.glow ? '#ffffff' : '#fff3c4');
      break;
    }
    case 'totem': {
      const [sx, sy] = back(4);
      const [ex, ey] = r.ray(sx, sy, a, 20, '#8a5a33', 2);
      r.rect(ex - 2, ey - 3, 5, 6, '#2f5f7a');
      r.px(ex - 1, ey - 1, '#E9B95E'); r.px(ex + 1, ey - 1, '#E9B95E'); r.rect(ex - 1, ey + 1, 3, 1, INK);
      r.px(ex - 3, ey - 3, '#B94F3D'); r.px(ex + 3, ey - 3, '#B94F3D');
      break;
    }
    case 'varinha': {
      const [sx, sy] = back(4);
      const [ex, ey] = r.ray(sx, sy, a, 20, '#5e3a20', 2);
      r.ellipse(ex, ey, p.glow ? 3.5 : 2.6, p.glow ? 3.5 : 2.6, p.glow ? ['#ffffff', '#bcd4ff', '#5b7bd5'] : ['#bcd4ff', '#7fa6ff', '#3f5fb5']);
      r.px(ex - 1, ey - 1, '#ffffff');
      break;
    }
    case 'grimorio':
      r.rect(x - 1, y - 3, 7, 6, '#3d2f52');
      r.rect(x, y - 2, 5, 4, '#efe3c4'); r.rect(x + 2, y - 2, 1, 4, '#77618E');
      r.ellipse(x + 3, y - 6, p.glow ? 2.5 : 1.5, p.glow ? 3 : 2, ['#eaffd8', '#7fd36b', '#3f8a3a']);
      break;
    case 'cajado_folhas': {
      const [sx, sy] = back(4);
      const [ex, ey] = r.ray(sx, sy, a, 20, '#6e4527', 2);
      r.ray(ex, ey, a - 0.9, 3, '#6e4527', 1);
      for (const [dx, dy] of [[-2, -1], [2, 0], [0, -3], [-1, 2]]) r.ellipse(ex + dx, ey + dy, 1.6, 1.2, ramp('#8fc36a'));
      r.px(ex, ey - 1, p.glow ? '#fff8c0' : '#E9B95E');
      break;
    }
  }
}

function offhand(r: Raster, id: string | undefined, x: number, y: number) {
  if (id === 'escudo') {
    r.ellipse(x - 1, y, 4.5, 5.5, ramp('#8a5a33'));
    r.rect(x - 5, y - 1, 9, 1, '#6d6779');
    r.ellipse(x - 1, y, 1.5, 1.5, ramp('#9da6b8'));
  }
}

/** Olhos grandes e expressivos, desenhados em alta resolução (d = raster sem escala, coordenadas x2). */
function eyes(d: Raster, style: number, cx: number, cy: number, big: boolean, p: Pose) {
  const rx = big ? 3.1 : 2.5, ry = big ? 4.3 : 3.7;
  if (p.blink) { for (let i = -2; i <= 2; i++) d.raw(cx + i, cy + 1 + (Math.abs(i) === 2 ? -1 : 0), INK); return; }
  if (p.squint) { for (let i = 0; i < 3; i++) { d.raw(cx - 1 + i, cy - 1 + i, INK); d.raw(cx - 1 + i, cy + 3 - i, INK); } return; }
  if (style === 1) {
    d.ellipse(cx, cy, rx + 0.8, ry + 0.4, '#ffffff');
    d.ellipse(cx + 1, cy + 0.5, rx - 0.6, ry - 1, '#1d1830');
    d.raw(cx + 1, cy - 1, '#ffffff');
    return;
  }
  d.ellipse(cx, cy, rx, ry, '#1d1830');
  d.ellipse(cx, cy + ry * 0.45, rx - 0.7, ry * 0.45, '#3d5a9a');
  if (style === 2) { for (let x = -4; x <= 4; x++) for (let y = -5; y <= -1; y++) d.raw(cx + x, cy + y, 0); for (let x = -2; x <= 2; x++) d.raw(cx + x, cy - 1, '#1d1830'); }
  d.raw(cx + 1, cy - (style === 2 ? 0 : 2), '#ffffff'); d.raw(cx + 2, cy - (style === 2 ? 0 : 2), '#ffffff');
  if (style !== 2) { d.raw(cx + 1, cy - 1, '#ffffff'); d.raw(cx + 2, cy - 1, '#ffffff'); }
  d.raw(cx - 1, cy + 2, '#bcd0ff');
}

function snoutAndFace(r: Raster, skin: string, eyeStyle: number, hx: number, hy: number, p: Pose) {
  const d = r.view(1), H = HI;
  eyes(d, eyeStyle, (hx + 1.5) * H, (hy - 2) * H, false, p);
  eyes(d, eyeStyle, (hx + 5.5) * H, (hy - 2) * H, true, p);
  if (p.mouth === 'grit' || p.squint) { d.line((hx + 0.5) * H, (hy - 6) * H, (hx + 2.5) * H, (hy - 5) * H + 1, INK); d.line((hx + 4.5) * H, (hy - 5) * H + 1, (hx + 7) * H, (hy - 6) * H, INK); }
  // focinho: disco com brilho e narinas
  const sx = (hx + 8.5) * H, sy = (hy + 3) * H;
  d.ellipse(sx, sy, 5.4, 4.8, ramp(mix(skin, '#ffffff', 0.22)));
  d.ellipse(sx - 2, sy + 0.5, 0.9, 1.6, '#6b3c40'); d.ellipse(sx + 2.2, sy + 0.5, 0.9, 1.6, '#6b3c40');
  d.raw(sx - 2, sy - 3, '#ffffff'); d.raw(sx - 1, sy - 3, mix(skin, '#ffffff', 0.6));
  // bochecha (pontilhado)
  const blush = mix(skin, '#e8505a', 0.5);
  for (let x = 0; x < 5; x++) for (let y = 0; y < 3; y++) if ((x + y) % 2 === 0) d.raw((hx + 2) * H + x, (hy + 2) * H + y, blush);
  // boca
  const mx = (hx + 4) * H, my = (hy + 6) * H;
  if (p.mouth === 'open') { d.ellipse(mx + 3, my + 1.5, 2.4, 2.4, '#5a2b33'); d.ellipse(mx + 3, my + 3, 1.6, 1, '#e8707a'); }
  else if (p.mouth === 'grit') { d.rect(mx, my, 7, 3, INK); d.rect(mx + 1, my + 1, 5, 1, '#ffffff'); }
  else for (let i = 0; i <= 6; i++) d.raw(mx + i, my + Math.round(Math.sin((i / 6) * Math.PI) * 1.6), INK);
}

const BEHIND_HEAD = new Set(['martelo', 'lanca', 'picareta', 'bengala']);
// cajados ficam inclinados para a frente, passando por baixo do focinho (nunca cobrem o rosto)
const STAFFS = new Set(['cetro', 'totem', 'varinha', 'cajado_folhas']);

/** Desenha um quadro do porco numa pose. */
export function drawPig(outfit: Outfit, skin: string, eyeStyle: number, p: Pose): Raster {
  const r = new Raster(FW * HI, FH * HI, HI);
  const d = r.view(1), H = HI;
  const sk: Ramp = ramp(skin);
  const cx = FOOT_X, fy = FOOT_Y - p.lift;
  const bob = p.bob;
  const tun = ramp(outfit.tunic), trim = ramp(outfit.trim), pants = ramp(outfit.pants);
  const boots: Ramp = ['#8a5a33', '#5e3a20', '#3f2615'];
  const tx = cx + Math.round(p.lean / 2), ty = fy - 10 + bob;
  const hx = cx + 1 + p.lean, hy = fy - 23 + bob;
  const shB = [tx - 5, ty - 4] as const, shF = [tx + 4, ty - 4] as const;
  const hand = (s: readonly [number, number], ang: number) => [s[0] + Math.cos(ang) * 6, s[1] + Math.sin(ang) * 6] as const;

  // braço de trás
  const hB = hand(shB, p.armB);
  r.line(shB[0], shB[1], hB[0], hB[1], tun[2], 3);
  if (outfit.offhand) offhand(r, outfit.offhand, hB[0], hB[1]);
  else r.ellipse(hB[0], hB[1], 1.7, 1.7, sk[2]);

  // pernas e botas
  for (const [lx, l, shadeIt] of [[-3, p.legB, true], [3, p.legF, false]] as const) {
    const bx = cx + lx + l[0], by = fy - 2 + l[1];
    r.rect(bx - 1, ty + 3, 3, by - ty - 3, shadeIt ? pants[2] : pants[1]);
    r.ellipse(bx + 1, by, 3.2, 2.2, boots);
    d.rect((bx - 2) * H, (by + 1.5) * H, 9, 1, '#2a1a10');          // sola
    d.raw((bx + 2) * H, (by - 1) * H, '#b98a5a'); d.raw((bx + 2) * H + 1, (by - 1) * H, '#b98a5a'); // brilho na ponta
  }

  // tronco (túnica com barra e cinto)
  const torso = new Raster(FW * HI, FH * HI, HI);
  const td = torso.view(1);
  torso.ellipse(tx, ty, 7.5, 7, tun);
  for (let y = ty + 4; y <= ty + 7; y++) for (let x = tx - 8; x <= tx + 8; x++) if (torso.get(x, y)) torso.px(x, y, y === ty + 4 ? trim[0] : trim[1]);
  for (let x = tx - 8; x <= tx + 8; x++) if (torso.get(x, ty + 2)) torso.px(x, ty + 2, '#4a2f1c');
  torso.rect(tx + 1, ty + 1, 3, 3, '#E9B95E');
  td.rect((tx + 1.5) * H, (ty + 1.5) * H, 3, 3, '#a87f36');
  // pregas do tecido, pespontos na barra e sombra do queixo
  for (const fx of [tx - 3, tx + 5]) for (let y = 0; y < 6; y++) if (td.at(fx * H, (ty - 3) * H + y)) td.raw(fx * H, (ty - 3) * H + y, tun[2]);
  for (let x = (tx - 8) * H; x <= (tx + 8) * H; x += 2) if (td.at(x, (ty + 5) * H)) td.raw(x, (ty + 5) * H, mix(outfit.trim, '#ffffff', 0.45));
  const chin = Math.round((hy + 8.5) * H);
  for (let y = chin; y < chin + 3; y++) for (let x = 0; x < torso.w; x++) if (td.at(x, y)) td.raw(x, y, tun[2]);
  r.blit(torso, 0, 0);

  // cajados e martelos ficam atrás da cabeça para não cobrir o rosto
  const hF = hand(shF, p.armF);
  const behind = !!outfit.weapon && BEHIND_HEAD.has(outfit.weapon);
  const wpnAng = outfit.weapon && STAFFS.has(outfit.weapon) && p.wpn === P0.wpn ? -0.85 : p.wpn;
  if (behind) weapon(r, outfit.weapon, hF[0], hF[1], wpnAng, p);

  // cabeça: orelha de trás, cabeça, focinho, rosto, orelha da frente
  r.poly([[hx - 7, hy - 4], [hx - 10, hy - 12], [hx - 2, hy - 7]], [sk[1], sk[2], sk[2]]);
  r.ellipse(hx, hy, 9.5, 8.5, sk);
  snoutAndFace(r, skin, eyeStyle, hx, hy, p);
  r.poly([[hx + 1, hy - 7], [hx + 5, hy - 14], [hx + 7, hy - 6]], sk);
  d.poly([[(hx + 2.5) * H, (hy - 7.5) * H], [(hx + 4.8) * H, (hy - 12.5) * H], [(hx + 6) * H, (hy - 7) * H]], mix(skin, '#e8505a', 0.35));
  if (!outfit.head || outfit.head === 'faixa') for (const [ox, oy] of [[-1, -1], [0, -2], [1, -1]]) d.line((hx - 1) * H + ox * 2, (hy - 8.5) * H, (hx - 1) * H + ox * 3, (hy - 8.5) * H + oy * 3 - 2, sk[2]);
  headgear(r, outfit.head, hx, hy);
  // capuzes: reabrem o rosto
  if (outfit.head && /capuz/.test(outfit.head)) {
    const face = new Raster(FW * HI, FH * HI, HI);
    face.ellipse(hx + 3, hy + 2, 7, 6.5, sk);
    snoutAndFace(face, skin, eyeStyle, hx, hy, p);
    if (outfit.head === 'capuz_mascara') face.rect(hx - 1, hy + 6, 12, 3, '#B94F3D');
    r.blit(face, 0, 0);
  }

  // braço da frente + arma
  r.line(shF[0], shF[1], hF[0], hF[1], tun[1], 3);
  r.px(shF[0], shF[1] - 1, tun[0]);
  if (!behind) weapon(r, outfit.weapon, hF[0], hF[1], wpnAng, p);
  r.ellipse(hF[0], hF[1], 1.8, 1.8, outfit.weapon === 'punhos' ? ['#ffffff', '#F4E5BD', '#c9b98f'] : sk);
  if (outfit.weapon === 'punhos') for (let i = -1; i <= 1; i++) d.raw(hF[0] * H + i * 2, hF[1] * H, '#c9b98f');
  return d.rimLight(0.22, [rgba(INK), rgba('#1d1830'), rgba('#ffffff')]).outline();
}

/** Quadro de nocaute: a pose de dor deitada (rotação de 90° sem perda). */
export function drawKo(outfit: Outfit, skin: string, eyeStyle: number) {
  const f = drawPig(outfit, skin, eyeStyle, pose({ squint: true, mouth: 'open', armF: 2.6, armB: 2.8 }));
  return f.rot90();
}
