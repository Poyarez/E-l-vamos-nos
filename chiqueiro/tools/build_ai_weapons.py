"""Armas geradas por IA (tools/art/ia_armas.png, grade 4x3) viram ícones do jogo:
  weapons/inv/<id>.png  32 px, cores reduzidas (inventário)
  weapons/hand/<id>.png 24 px, 8 cores, sem pixels soltos e com contorno (na mão do porquinho)
Uso: python3 tools/build_ai_weapons.py"""
import pathlib
from collections import deque
from itertools import product
import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools/art/ia_armas.png'
OUT = ROOT / 'client/public/weapons'
# posição na grade (linha*4 + coluna) -> arma do jogo; 11 (tocha) fica sem uso
GRID = {0: 'lamina_magma', 1: 'lamina_espiritual', 2: 'presa_fundador', 3: 'machado_demonio', 4: 'arma_paladino', 5: 'arma_cacador',
        6: 'arma_mago', 7: 'cajado_templo', 8: 'cetro_rei', 9: 'arma_bruxo', 10: 'arma_ladino'}
OUTLINE = (26, 16, 32)

def cutout(t, bg):
    h, w = t.shape[:2]
    near = np.abs(t[..., :3].astype(int) - bg).sum(-1) < 70
    seen = np.zeros((h, w), bool)
    q = deque([(y, x) for x in range(w) for y in (0, h - 1)] + [(y, x) for y in range(h) for x in (0, w - 1)])
    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or seen[y, x] or not near[y, x]: continue
        seen[y, x] = True; q.extend([(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)])
    t = t.copy(); t[seen, 3] = 0
    return Image.fromarray(t)

def inventory(t):
    t = t.crop(t.getbbox()); s = min(30 / t.width, 30 / t.height)
    t = t.resize((max(1, round(t.width * s)), max(1, round(t.height * s))), Image.BOX)
    al = t.getchannel('A').point(lambda v: 255 if v > 110 else 0)
    rgb = t.convert('RGB').quantize(16, method=Image.MEDIANCUT).convert('RGB'); rgb.putalpha(al)
    c = Image.new('RGBA', (32, 32), (0, 0, 0, 0)); c.alpha_composite(rgb, ((32 - rgb.width) // 2, (32 - rgb.height) // 2))
    return c

def hand(t, size=24):
    t = t.crop(t.getbbox()); s = min((size - 2) / t.width, (size - 2) / t.height)
    t = t.resize((max(1, round(t.width * s)), max(1, round(t.height * s))), Image.BOX)
    m = np.array(t.getchannel('A')) > 120
    arr = np.array(t.convert('RGB').filter(ImageFilter.MedianFilter(3)).quantize(8, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB'))
    for y, x in product(range(m.shape[0]), range(m.shape[1])):
        if m[y, x] and sum(1 for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= y + dy < m.shape[0] and 0 <= x + dx < m.shape[1] and m[y + dy, x + dx]) <= 1: m[y, x] = False
    arr = np.clip((arr.astype(int) - 128) * 1.18 + 136, 0, 255).astype(np.uint8)
    o = np.zeros((size, size, 4), np.uint8); oy, ox = (size - m.shape[0]) // 2, (size - m.shape[1]) // 2
    o[oy:oy + m.shape[0], ox:ox + m.shape[1], :3] = arr; o[oy:oy + m.shape[0], ox:ox + m.shape[1], 3] = m * 255
    A = o[..., 3] > 0; edge = np.zeros_like(A)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): edge |= np.roll(np.roll(A, dy, 0), dx, 1)
    edge &= ~A; o[edge, :3] = OUTLINE; o[edge, 3] = 255
    return Image.fromarray(o)

def main():
    im = Image.open(SRC).convert('RGBA'); a = np.array(im); bg = a[2, 2, :3].astype(int)
    for d in ('inv', 'hand'): (OUT / d).mkdir(parents=True, exist_ok=True)
    for i, wid in GRID.items():
        r, c = divmod(i, 4)
        t = cutout(a[round(r * 66.67):round((r + 1) * 66.67), c * 50:c * 50 + 50], bg)
        inventory(t).save(OUT / 'inv' / f'{wid}.png'); hand(t).save(OUT / 'hand' / f'{wid}.png')
    print(len(GRID), 'armas')

if __name__ == '__main__':
    main()
