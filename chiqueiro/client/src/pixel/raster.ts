// Mini-motor de pixel art: desenha formas direto numa grade de pixels (sem suavização),
// com sombreamento em 3 tons e contorno seletivo automático. Puro TS (testável no Node).

export type Ramp = readonly [hi: string, base: string, shadow: string];

export const INK = '#211B2A';

const cache = new Map<string, number>();
export function rgba(hex: string): number {
  let v = cache.get(hex);
  if (v === undefined) {
    v = ((parseInt(hex.slice(1, 7), 16) << 8) | 0xff) >>> 0;
    cache.set(hex, v);
  }
  return v;
}

export function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}

/** Rampa de 3 tons a partir de uma cor base (luz quente, sombra fria — como nos RPGs de 16 bits). */
export function ramp(base: string): Ramp {
  return [mix(base, '#fff3c4', 0.35), base, mix(base, '#2a2350', 0.38)];
}

export class Raster {
  readonly data: Uint32Array;
  readonly w: number;
  readonly h: number;
  /** Escala de desenho: coordenadas e tamanhos são multiplicados por `k` (formas em alta resolução). */
  readonly k: number;
  constructor(w: number, h: number, k = 1, data?: Uint32Array) {
    this.w = w; this.h = h; this.k = k;
    this.data = data ?? new Uint32Array(w * h);
  }

  /** Outra "lente" sobre os mesmos pixels, desenhando em unidades k vezes maiores. */
  view(k: number) { return new Raster(this.w, this.h, k, this.data); }

  /** Pixel na resolução real (ignora a escala). */
  raw(x: number, y: number, c: string | number) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = typeof c === 'number' ? c : rgba(c);
  }

  px(x: number, y: number, c: string | number) {
    const k = this.k;
    if (k === 1) return this.raw(x, y, c);
    x = Math.round(x) * k; y = Math.round(y) * k;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) this.raw(x + i, y + j, c);
  }

  get(x: number, y: number) {
    x = Math.round(x * this.k); y = Math.round(y * this.k);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[y * this.w + x];
  }

  rect(x: number, y: number, w: number, h: number, c: string) {
    const k = this.k;
    x = Math.round(x * k); y = Math.round(y * k);
    for (let j = 0; j < Math.round(h * k); j++) for (let i = 0; i < Math.round(w * k); i++) this.raw(x + i, y + j, c);
  }

  /** Elipse cheia; com rampa, sombreia com luz vinda de cima/esquerda. */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string | Ramp, light = 0.45, maxY = Infinity): void {
    const k = this.k;
    if (k !== 1) return this.view(1).ellipse(cx * k, cy * k, rx * k, ry * k, c, light, maxY === Infinity ? maxY : maxY * k + k - 1);
    for (let y = Math.floor(cy - ry); y <= Math.min(maxY, Math.ceil(cy + ry)); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        if (typeof c === 'string') { this.px(x, y, c); continue; }
        const v = nx * 0.55 + ny * 0.85;
        this.px(x, y, v > light ? c[2] : v < -0.62 ? c[0] : c[1]);
      }
    }
  }

  /** Polígono cheio (scanline). Com rampa: tom por posição relativa (topo claro, base escura). */
  poly(pts: [number, number][], c: string | Ramp): void {
    if (this.k !== 1) return this.view(1).poly(pts.map(([x, y]) => [x * this.k, y * this.k]), c);
    const ys = pts.map((p) => p[1]);
    const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    const xs0 = pts.map((p) => p[0]);
    const x0 = Math.min(...xs0), x1 = Math.max(...xs0);
    for (let y = y0; y <= y1; y++) {
      const sy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) {
          if (typeof c === 'string') { this.px(x, y, c); continue; }
          const v = ((x - x0) / Math.max(1, x1 - x0)) * 0.5 + ((y - y0) / Math.max(1, y1 - y0)) * 0.9;
          this.px(x, y, v > 0.95 ? c[2] : v < 0.25 ? c[0] : c[1]);
        }
      }
    }
  }

  /** Linha com pincel quadrado de espessura `t`. */
  line(x0: number, y0: number, x1: number, y1: number, c: string, t = 1): void {
    const k = this.k;
    if (k !== 1) return this.view(1).line(x0 * k, y0 * k, x1 * k, y1 * k, c, t * k);
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const o = Math.floor((t - 1) / 2);
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
      this.rect(x - o, y - o, t, t, c);
    }
  }

  /** Segmento a partir de um ponto, num ângulo (radianos, 0 = direita, positivo = horário). */
  ray(x: number, y: number, ang: number, len: number, c: string, t = 1) {
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    this.line(x, y, ex, ey, c, t);
    return [ex, ey] as const;
  }

  /** Contorno seletivo: pixels vazios vizinhos de cheios recebem a tinta escura (tom do vizinho escurecido). */
  outline(ink = INK) {
    const out = this.data.slice();
    const inkV = rgba(ink);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.data[y * this.w + x]) continue;
        if (this.at(x - 1, y) || this.at(x + 1, y) || this.at(x, y - 1) || this.at(x, y + 1)) out[y * this.w + x] = inkV;
      }
    }
    this.data.set(out);
    return this;
  }

  /** Cola outro raster (pixels vazios são transparentes). */
  blit(src: Raster, dx: number, dy: number, flipX = false) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const v = src.data[y * src.w + (flipX ? src.w - 1 - x : x)];
      if (v) this.raw(dx + x, dy + y, v);
    }
  }

  /** Pixel na resolução real, sem escala (0 = vazio). */
  at(x: number, y: number) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.data[y * this.w + x];
  }

  /** Luz de contorno: clareia a borda de cima/esquerda de cada forma (acabamento estilo 16 bits moderno). */
  rimLight(amount = 0.28, skip: number[] = []) {
    const out = this.data.slice();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const v = this.data[y * this.w + x];
      if (!v || skip.includes(v)) continue;
      if (!this.at(x, y - 1) || !this.at(x - 1, y)) {
        const lift = (c: number) => Math.round(c + (255 - c) * amount);
        out[y * this.w + x] = ((lift(v >>> 24) << 24) | (lift((v >>> 16) & 255) << 16) | (lift((v >>> 8) & 255) << 8) | 0xff) >>> 0;
      }
    }
    this.data.set(out);
    return this;
  }

  /** Rotação de 90° sem perda (usada no nocaute). */
  rot90(): Raster {
    const r = new Raster(this.h, this.w);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) r.data[x * r.w + (this.h - 1 - y)] = this.data[y * this.w + x];
    return r;
  }

  toRGBA(): Uint8ClampedArray<ArrayBuffer> {
    const a = new Uint8ClampedArray(this.w * this.h * 4);
    for (let i = 0; i < this.data.length; i++) {
      const v = this.data[i];
      a[i * 4] = v >>> 24; a[i * 4 + 1] = (v >>> 16) & 255; a[i * 4 + 2] = (v >>> 8) & 255; a[i * 4 + 3] = v & 255;
    }
    return a;
  }
}

/** Junta quadros lado a lado numa folha de sprites. */
export function sheet(frames: Raster[]): Raster {
  const fw = frames[0].w, fh = frames[0].h;
  const s = new Raster(fw * frames.length, fh);
  frames.forEach((f, i) => s.blit(f, i * fw, 0));
  return s;
}
