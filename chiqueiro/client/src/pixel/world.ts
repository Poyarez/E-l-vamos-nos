// Monstros, efeitos e adereços em pixel art (desenhados ponto a ponto, com animação por quadros).
import { INK, Raster, mix, ramp, rgba, sheet, type Ramp } from './raster.ts';

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
}

const bigEye = (r: Raster, x: number, y: number, w: number, h: number, look: number, angry = false) => {
  r.rect(x, y, w, h, '#ffffff');
  r.rect(x + Math.max(0, Math.floor((w - 2) / 2) + look), y + Math.floor(h / 3), 2, Math.ceil(h * 0.6), '#2a2350');
  r.px(x + Math.max(0, Math.floor((w - 2) / 2) + look), y + Math.floor(h / 3), '#ffffff');
  if (angry) r.line(x - 1, y - 2, x + w, y, INK, 1);
};

// ---------------- Lodinho ----------------
export const SLIME = { w: 40, h: 32, frames: { idle: [0, 3], attack: [4, 6], hurt: [7, 7] } };
function slimeFrame(sx: number, sy: number, lean: number, squint: boolean, mouthOpen: boolean): Raster {
  const r = new Raster(SLIME.w, SLIME.h);
  const g: Ramp = ['#b9ec96', '#7cc46a', '#3f8a4d'];
  const cx = 20 + lean, rx = 13 * sx, ry = 12 * sy, cy = 30 - ry + 1;
  r.ellipse(cx, cy + 2, rx, ry + 2, g, 0.5, 29);
  r.poly([[cx - 2, cy - ry + 2], [cx + 1, cy - ry - 3], [cx + 3, cy - ry + 3]], g);
  r.rect(cx - rx + 2, 29, rx * 2 - 3, 1, '#3f8a4d');
  r.px(cx - rx * 0.5, cy - ry * 0.4, '#e6ffd2'); r.px(cx - rx * 0.5 + 1, cy - ry * 0.4, '#e6ffd2'); r.px(cx - rx * 0.5, cy - ry * 0.4 + 1, '#e6ffd2');
  const ey = Math.round(cy - 2);
  if (squint) { r.rect(cx - 7, ey + 2, 4, 1, INK); r.rect(cx + 1, ey + 2, 4, 1, INK); }
  else { bigEye(r, cx - 8, ey, 4, 5, -1); bigEye(r, cx, ey, 4, 5, -1); }
  if (mouthOpen) r.rect(cx - 4, ey + 7, 4, 3, '#5a2b33'); else { r.px(cx - 5, ey + 7, INK); r.rect(cx - 4, ey + 8, 3, 1, INK); r.px(cx - 1, ey + 7, INK); }
  return r.rimLight(0.2, [rgba(INK)]).outline();
}
export function slimeSheet() {
  return sheet([
    slimeFrame(1, 1, 0, false, false), slimeFrame(1.06, 0.94, 0, false, false), slimeFrame(1.1, 0.88, 0, false, false), slimeFrame(1.04, 0.97, 0, false, false),
    slimeFrame(0.9, 1.1, 2, false, false), slimeFrame(1.15, 0.85, -4, false, true), slimeFrame(1.05, 0.95, -2, false, true),
    slimeFrame(1.2, 0.75, 1, true, true),
  ]);
}

// ---------------- Cogumelo Rabugento ----------------
export const SHROOM = { w: 40, h: 44, frames: { idle: [0, 3], attack: [4, 6], hurt: [7, 7] } };
function shroomFrame(dy: number, lean: number, squint: boolean, squash: number): Raster {
  const r = new Raster(SHROOM.w, SHROOM.h);
  const base = 42;
  // pezinhos
  r.ellipse(15 + lean, base - 1, 3.5, 1.8, ['#8a5a33', '#5e3a20', '#3f2615']);
  r.ellipse(25 + lean, base - 1, 3.5, 1.8, ['#8a5a33', '#5e3a20', '#3f2615']);
  const top = base - 3 + dy;
  // caule
  r.ellipse(20 + lean, top - 8, 8 + squash, 9 - squash, ['#fff7e2', '#f3e2c0', '#cdb68c']);
  // chapéu
  const capY = top - 15 + squash;
  r.ellipse(20 + lean * 1.5, capY, 17 + squash, 11 - squash, ['#e0786a', '#B94F3D', '#7a2f24'], 0.4, capY + 3);
  r.rect(5 + lean * 1.5, capY + 3, 31 + squash * 2, 1, '#7a2f24');
  for (const [dx, ddy, rr] of [[-8, -4, 2.6], [3, -8, 3], [10, -2, 2.2], [-2, -1, 1.8]]) r.ellipse(20 + lean * 1.5 + dx, capY + ddy, rr, rr * 0.8, ['#ffffff', '#F4E5BD', '#d8c39b']);
  // rosto bravo
  const ey = top - 10;
  if (squint) { r.rect(13 + lean, ey + 2, 3, 1, INK); r.rect(19 + lean, ey + 2, 3, 1, INK); }
  else { bigEye(r, 13 + lean, ey, 3, 4, -1, true); bigEye(r, 19 + lean, ey, 3, 4, -1); r.line(19 + lean, ey - 1, 22 + lean, ey - 2, INK); }
  r.rect(15 + lean, ey + 6, 4, 1, INK); r.px(14 + lean, ey + 7, INK);
  return r.rimLight(0.2, [rgba(INK)]).outline();
}
export function shroomSheet() {
  return sheet([
    shroomFrame(0, 0, false, 0), shroomFrame(-1, 0, false, 0), shroomFrame(-3, 0, false, -1), shroomFrame(-1, 0, false, 0),
    shroomFrame(0, 2, false, 1), shroomFrame(-2, -4, false, -1), shroomFrame(0, -2, false, 0),
    shroomFrame(1, 2, true, 2),
  ]);
}

// ---------------- Lodo Ancião ----------------
export const ELDER = { w: 76, h: 64, frames: { idle: [0, 3], attack: [4, 6], hurt: [7, 7] } };
function elderFrame(sx: number, sy: number, lean: number, squint: boolean, open: boolean): Raster {
  const r = new Raster(ELDER.w, ELDER.h);
  const g: Ramp = ['#8fae73', '#5e7d4f', '#33472f'];
  const cx = 38 + lean, rx = 30 * sx, ry = 26 * sy, cy = 62 - ry;
  r.ellipse(cx, cy + 3, rx, ry + 3, g, 0.5, 61);
  r.rect(cx - rx + 3, 61, rx * 2 - 5, 1, '#33472f');
  // caveira afundada no lodo
  r.ellipse(cx + 12, cy + 14, 5, 4.5, mix('#efe3c4', '#5e7d4f', 0.45));
  r.rect(cx + 9, cy + 13, 2, 2, mix(INK, '#5e7d4f', 0.4)); r.rect(cx + 14, cy + 13, 2, 2, mix(INK, '#5e7d4f', 0.4));
  // coroa de musgo
  for (let i = 0; i < 7; i++) r.ellipse(cx - 12 + i * 4, cy - ry + 6 + (i % 2), 3, 2.5, ['#a9d98a', '#6b8f4e', '#3e5a2c']);
  r.ellipse(cx - 6, cy - ry + 4, 2, 2, ['#ff9b86', '#B94F3D', '#7a2f24']);
  r.ellipse(cx + 8, cy - ry + 4, 1.6, 1.6, ['#fff3c4', '#E9B95E', '#a87f36']);
  // olhos (três)
  const ey = Math.round(cy - 6);
  if (squint) { r.rect(cx - 16, ey + 3, 7, 1, INK); r.rect(cx - 4, ey + 3, 7, 1, INK); }
  else { bigEye(r, cx - 16, ey, 7, 8, -2, true); bigEye(r, cx - 4, ey, 7, 8, -2, true); bigEye(r, cx - 9, ey - 9, 4, 5, -1); }
  // boca com dentes
  const my = ey + 12;
  r.rect(cx - 16, my, 18, open ? 7 : 4, '#2b1a22');
  for (let x = cx - 15; x < cx + 2; x += 3) { r.rect(x, my, 2, 2, '#fff7e2'); if (open) r.rect(x + 1, my + 5, 2, 2, '#fff7e2'); }
  r.px(cx - rx * 0.6, cy - ry * 0.3, '#c9e8b0'); r.px(cx - rx * 0.6 + 1, cy - ry * 0.3, '#c9e8b0');
  return r.rimLight(0.2, [rgba(INK)]).outline();
}
export function elderSheet() {
  return sheet([
    elderFrame(1, 1, 0, false, false), elderFrame(1.03, 0.96, 0, false, false), elderFrame(1.06, 0.92, 0, false, false), elderFrame(1.03, 0.97, 0, false, false),
    elderFrame(0.95, 1.06, 3, false, false), elderFrame(1.1, 0.88, -6, false, true), elderFrame(1.04, 0.96, -3, false, true),
    elderFrame(1.12, 0.84, 2, true, true),
  ]);
}

// ---------------- efeitos ----------------
export function fxPixels(): Record<string, Raster> {
  const t: Record<string, Raster> = {};
  const mk = (w: number, h: number, f: (r: Raster) => void, outline = true) => { const r = new Raster(w, h); f(r); return outline ? r.outline() : r; };
  t['px-spark'] = mk(7, 7, (r) => { r.rect(3, 0, 1, 7, '#fff3c4'); r.rect(0, 3, 7, 1, '#fff3c4'); r.px(3, 3, '#ffffff'); }, false);
  t['px-star'] = mk(11, 11, (r) => { r.poly([[5.5, 0], [7, 4], [11, 4.5], [8, 7], [9, 11], [5.5, 8.5], [2, 11], [3, 7], [0, 4.5], [4, 4]], ['#fff3c4', '#E9B95E', '#a87f36']); });
  t['px-smoke'] = mk(14, 12, (r) => { r.ellipse(5, 7, 4.5, 4, ['#f4efe6', '#d9d2c6', '#a59cae']); r.ellipse(9, 5, 4, 4, ['#f4efe6', '#d9d2c6', '#a59cae']); r.ellipse(8, 8, 4.5, 3, ['#f4efe6', '#d9d2c6', '#a59cae']); });
  t['px-leaf'] = mk(6, 4, (r) => { r.ellipse(3, 2, 2.5, 1.5, ['#b9e08f', '#8fc36a', '#4e7a3a']); });
  t['px-coin'] = mk(7, 7, (r) => { r.ellipse(3.5, 3.5, 3, 3, ['#fff3c4', '#E9B95E', '#a87f36']); r.rect(3, 2, 1, 3, '#a87f36'); });
  t['px-drop'] = mk(3, 4, (r) => { r.px(1, 0, '#bfe8ff'); r.rect(0, 1, 3, 3, '#6fb2ff'); r.px(0, 1, '#bfe8ff'); }, false);
  t['px-plus'] = mk(7, 7, (r) => { r.rect(2, 0, 3, 7, '#8fe36a'); r.rect(0, 2, 7, 3, '#8fe36a'); r.px(3, 3, '#eaffd8'); });
  t['px-arrow'] = mk(16, 5, (r) => { r.rect(0, 2, 12, 1, '#8a5a33'); r.poly([[11, 0], [16, 2.5], [11, 5]], ['#ffffff', '#dfe3ee', '#9da6b8']); r.px(0, 1, '#B94F3D'); r.px(0, 3, '#B94F3D'); r.px(1, 1, '#B94F3D'); r.px(1, 3, '#B94F3D'); });
  t['px-fireball'] = mk(14, 14, (r) => { r.ellipse(7, 7, 6, 6, ['#fff6c0', '#ffb040', '#e2502b']); r.ellipse(6, 6, 3, 3, '#fff6c0'); });
  t['px-void'] = mk(12, 12, (r) => { r.ellipse(6, 6, 5, 5, ['#f2e7ff', '#a57fd6', '#3d2f6e']); r.ellipse(6, 6, 2, 2, '#7fd36b'); });
  t['px-holy'] = mk(12, 12, (r) => { r.ellipse(6, 6, 5, 5, ['#ffffff', '#fff3c4', '#E9B95E']); });
  t['px-nature'] = mk(12, 12, (r) => { r.ellipse(6, 6, 5, 5, ['#eaffd8', '#8fe36a', '#3f8a3a']); });
  t['px-bolt'] = mk(12, 40, (r) => { r.poly([[8, 0], [2, 20], [6, 20], [3, 40], [11, 15], [7, 15], [10, 0]], ['#ffffff', '#fff6a8', '#e9c94e']); });
  t['px-root'] = mk(16, 24, (r) => { r.poly([[2, 24], [7, 2], [9, 0], [14, 24]], ['#8a5a33', '#5e3a20', '#3f2615']); r.ellipse(12, 10, 3, 1.8, ['#b9e08f', '#8fc36a', '#4e7a3a']); });
  t['px-slash'] = mk(28, 28, (r) => {
    for (let a = -2.2; a <= 0.3; a += 0.04) {
      const th = Math.round(1 + (1 - Math.abs(a + 0.95) / 1.25) * 3);
      r.rect(14 + Math.cos(a) * 11, 14 + Math.sin(a) * 11, th, th, a > -0.6 ? '#ffffff' : '#fff3c4');
    }
  }, false);
  return t;
}

// ---------------- chão e adereços da vila ----------------
export function cobbleTile(seed = 1): Raster {
  const r = new Raster(64, 46);
  const rand = rng(seed);
  r.rect(0, 0, 64, 46, '#4a3a34');
  for (let row = 0; row < 7; row++) {
    const y = 1 + row * 6 + (row > 4 ? 1 : 0);
    let x = -Math.floor(rand() * 8);
    while (x < 64) {
      const w = 6 + Math.floor(rand() * 7);
      const base = ['#a8977f', '#b8a894', '#9d8c76', '#c4b49c', '#93816d'][Math.floor(rand() * 5)];
      const c = row > 4 ? mix(base, '#4a3a34', 0.25) : base;
      for (let xx = Math.max(0, x); xx < Math.min(64, x + w - 1); xx++) {
        for (let yy = y; yy < y + 5; yy++) {
          const edgeX = xx === x || xx === x + w - 2, edgeY = yy === y || yy === y + 4;
          if (edgeX && edgeY) continue;
          r.px(xx, yy, yy === y ? mix(c, '#fff3c4', 0.3) : yy === y + 4 ? mix(c, '#2a2350', 0.35) : c);
        }
      }
      x += w;
    }
  }
  return r;
}

export function grassEdge(seed = 2): Raster {
  const r = new Raster(64, 8);
  const rand = rng(seed);
  for (let x = 0; x < 64; x++) {
    const h = 3 + Math.floor(rand() * 4);
    for (let y = 8 - h; y < 8; y++) r.px(x, y, y === 8 - h ? '#8fc36a' : y < 6 ? '#5d8a52' : '#3e6a4a');
    if (rand() < 0.08) r.px(x, 8 - h - 1, ['#E9B95E', '#f29bb2', '#ffffff'][Math.floor(rand() * 3)]);
  }
  return r;
}

export function foreGrass(seed = 3): Raster {
  const r = new Raster(128, 22);
  const rand = rng(seed);
  for (let i = 0; i < 34; i++) {
    const x = rand() * 128, h = 8 + rand() * 13, c = ['#2f5a40', '#3e6a4a', '#24403a'][i % 3];
    r.line(x, 22, x + (rand() - 0.5) * 5, 22 - h, c, 2);
  }
  for (let i = 0; i < 5; i++) { const x = 6 + rand() * 116; r.ellipse(x, 6 + rand() * 6, 2, 2, ramp(['#E9B95E', '#f29bb2', '#ffffff'][i % 3])); }
  return r.rimLight(0.2, [rgba(INK)]).outline();
}

export function lampPost(): Raster {
  const r = new Raster(14, 64);
  r.rect(6, 14, 2, 48, '#2b2233');
  r.rect(4, 60, 6, 4, '#2b2233');
  r.rect(3, 4, 8, 10, '#ffe08a');
  r.rect(4, 5, 6, 8, '#fff6c0');
  r.rect(2, 2, 10, 2, '#2b2233'); r.rect(5, 0, 4, 2, '#2b2233'); r.rect(3, 14, 8, 1, '#2b2233');
  r.rect(6, 4, 2, 10, '#c99a3a');
  return r.rimLight(0.2, [rgba(INK)]).outline();
}

export function hayBale(): Raster {
  const r = new Raster(26, 16);
  r.ellipse(13, 9, 12, 7, ['#f6dc8c', '#e9c46a', '#b98a3a'], 0.5, 15);
  for (const x of [6, 11, 16, 20]) r.line(x, 14, x + 2, 5, '#c9a14a');
  r.rect(2, 9, 22, 1, '#a87f36');
  return r.rimLight(0.2, [rgba(INK)]).outline();
}

export function bench(): Raster {
  const r = new Raster(30, 12);
  r.rect(0, 0, 30, 2, '#8a5a33'); r.rect(0, 4, 30, 2, '#a8734a'); r.rect(3, 6, 2, 6, '#5e3a20'); r.rect(25, 6, 2, 6, '#5e3a20');
  return r.rimLight(0.2, [rgba(INK)]).outline();
}

export function fence(): Raster {
  const r = new Raster(32, 14);
  for (const x of [1, 15, 29]) r.rect(x, 0, 2, 14, '#8a5a33');
  r.rect(0, 3, 32, 2, '#a8734a'); r.rect(0, 9, 32, 2, '#a8734a');
  return r.rimLight(0.2, [rgba(INK)]).outline();
}

export function flowerPot(seed: number): Raster {
  const r = new Raster(14, 14);
  const rand = rng(seed);
  r.poly([[2, 8], [12, 8], [10, 14], [4, 14]], ['#d9705c', '#B94F3D', '#7a2f24']);
  r.ellipse(7, 6, 6, 3.5, ['#8fc36a', '#5d8a52', '#3e6a4a']);
  for (let i = 0; i < 4; i++) r.px(2 + rand() * 10, 3 + rand() * 4, ['#E9B95E', '#f29bb2', '#ffffff', '#c58bff'][i]);
  return r.rimLight(0.2, [rgba(INK)]).outline();
}
