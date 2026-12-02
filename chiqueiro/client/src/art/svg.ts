// Utilidades de arte vetorial. Toda a arte do jogo é SVG gerado em código (sem assets de terceiros):
// contorno de tinta grossa, cores chapadas com uma sombra e um brilho — linguagem de livro ilustrado.

export const RES = 2; // as texturas são rasterizadas em 2x e exibidas em 0.5 para ficarem nítidas

export const P = {
  navy: '#283653',
  gold: '#E9B95E',
  red: '#B94F3D',
  green: '#547F75',
  violet: '#77618E',
  ink: '#211B2A',
  paper: '#F4E5BD',
  white: '#ffffff',
  wood: '#8a5a33',
  woodDark: '#5e3a20',
  stone: '#9d97a6',
  stoneDark: '#6d6779',
  leaf: '#6b8f4e',
  leafDark: '#3e5a2c',
  glow: '#ffd98a',
};

export const INK = `stroke="${P.ink}" stroke-linejoin="round" stroke-linecap="round"`;
export const ink = (w = 3) => `${INK} stroke-width="${w}"`;

export function svg(w: number, h: number, body: string, defs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * RES}" height="${h * RES}" viewBox="0 0 ${w} ${h}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
}

export function dataUri(s: string) {
  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(s)));
}

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Escurece/clareia uma cor hex (-1..1). */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt);
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export const hexNum = (hex: string) => parseInt(hex.slice(1), 16);

let uid = 0;
/** Gradiente linear vertical inline: devolve [defs, url]. */
export function vgrad(stops: [number, string][]) {
  const id = `g${uid++}`;
  return [
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`,
    `url(#${id})`,
  ] as const;
}

export function rgrad(stops: [number, string, number?][]) {
  const id = `r${uid++}`;
  return [
    `<radialGradient id="${id}">${stops.map(([o, c, op = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${op}"/>`).join('')}</radialGradient>`,
    `url(#${id})`,
  ] as const;
}

/** Textura de papel sutil (feTurbulence) para dar cara de ilustração. */
export function paperFilter() {
  const id = `p${uid++}`;
  return [
    `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.13  0 0 0 0 0.1  0 0 0 0 0.16  0 0 0 0.07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>`,
    `url(#${id})`,
  ] as const;
}
