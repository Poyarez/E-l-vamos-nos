"""Converte as artes geradas (art-src/) em pixel art de verdade para o jogo (client/public/art/).

Passos: recorta o fundo magenta, reduz para a grade de pixels (média por área),
encaixa as cores numa paleta fechada derivada dos conceitos e grava PNG sem suavização.
Uso: python3 tools/pixelize.py
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'art-src'
OUT = ROOT / 'client' / 'public' / 'art'
CONCEPTS = ROOT / 'docs' / 'concepts'
PIXEL = 3  # cada pixel da arte vira 3x3 na tela de 1280x720

BRAND = ['#283653', '#E9B95E', '#B94F3D', '#547F75', '#77618E', '#211B2A', '#F4E5BD']


def hex_rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def build_palette(n=56):
    imgs = [Image.open(CONCEPTS / f).convert('RGB').resize((384, 216), Image.BOX) for f in ('vila.png', 'bosque.png')]
    imgs += [Image.open(SRC / f).convert('RGB').resize((384, 216), Image.BOX) for f in ('v_backdrop.png', 'f_backdrop.png')]
    sheet = Image.new('RGB', (384, 216 * len(imgs)))
    for i, im in enumerate(imgs):
        sheet.paste(im, (0, 216 * i))
    q = sheet.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:n * 3]).reshape(-1, 3)
    pal = np.vstack([pal, [hex_rgb(h) for h in BRAND]])
    return np.unique(pal, axis=0).astype(np.int32)


def magenta_mask(a):
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (r > 150) & (b > 150) & (g < 110) & (abs(r - b) < 90)


def to_palette(rgb, pal):
    flat = rgb.reshape(-1, 3).astype(np.int32)
    # distância perceptual simples (pesos de luminância)
    w = np.array([0.30, 0.59, 0.11]) * 3
    d = (((flat[:, None, :] - pal[None, :, :]) ** 2) * w).sum(-1)
    return pal[d.argmin(1)].reshape(rgb.shape).astype(np.uint8)


def pixelize(img, size, pal, cut=False):
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    keep = ~magenta_mask(a) if cut else np.ones(a.shape[:2], bool)
    alpha = Image.fromarray((keep * 255).astype(np.uint8)).resize(size, Image.BOX)
    prem = Image.fromarray((a * keep[..., None]).astype(np.uint8)).resize(size, Image.BOX)
    al = np.asarray(alpha).astype(np.float32) / 255
    rgb = np.asarray(prem).astype(np.float32) / np.maximum(al[..., None], 1e-3)
    rgb = to_palette(np.clip(rgb, 0, 255), pal)
    out = np.dstack([rgb, np.where(al > 0.55, 255, 0).astype(np.uint8)])
    if cut:  # sobras de magenta na borda
        out[magenta_mask(out[..., :3]), 3] = 0
    return Image.fromarray(out, 'RGBA')


def split_sprites(img, min_gap=12, cuts=()):
    """Separa os objetos de uma folha com fundo magenta, da esquerda para a direita.
    `cuts`: colunas forçadas como separação (objetos que se encostam)."""
    a = np.asarray(img.convert('RGB'))
    solid = ~magenta_mask(a)
    for c in cuts:
        solid[:, c:c + min_gap] = False
    cols = solid.sum(0) > 4
    boxes, start, gap = [], None, 0
    for x, c in enumerate(list(cols) + [False] * min_gap):
        if c:
            if start is None:
                start = x
            gap = 0
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                end = x - gap + 1
                rows = np.where(solid[:, start:end].sum(1) > 2)[0]
                if end - start > 40:
                    boxes.append((start, rows.min(), end, rows.max() + 1))
                start, gap = None, 0
    return boxes


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    pal = build_palette()
    meta = {'pixel': PIXEL, 'sprites': {}}

    def save(name, im):
        im.save(OUT / f'{name}.png', optimize=True)
        meta['sprites'][name] = list(im.size)
        print(f'{name}: {im.size}')

    W, H = 1280 // PIXEL + 1, 720 // PIXEL
    save('v_backdrop', pixelize(Image.open(SRC / 'v_backdrop.png'), (W, H), pal))
    save('f_backdrop', pixelize(Image.open(SRC / 'f_backdrop.png'), (W, H), pal))

    houses = Image.open(SRC / 'v_houses.png')
    hb = split_sprites(houses, min_gap=10**6)  # um bloco só: corta o céu magenta
    x0, y0, x1, y1 = (0, min(b[1] for b in hb), houses.width, houses.height) if hb else (0, 0, houses.width, houses.height)
    crop = houses.crop((x0, y0, x1, y1))
    th = 96
    save('v_houses', pixelize(crop, (round(crop.width * th / crop.height), th), pal, cut=True))

    heights = {'forja': 112, 'loja': 120, 'fonte': 74, 'quadro': 76, 'portal': 104, 'guilda': 118, 'palco': 92, 'masmorra': 108}
    names = [['forja', 'loja', 'fonte', 'quadro'], ['portal', 'guilda', 'palco', 'masmorra']]
    cuts = {'v_buildings1.png': (800,), 'v_buildings2.png': ()}
    for sheet, group in zip(['v_buildings1.png', 'v_buildings2.png'], names):
        im = Image.open(SRC / sheet)
        boxes = split_sprites(im, cuts=cuts[sheet])
        assert len(boxes) == len(group), f'{sheet}: esperava {len(group)} objetos, achei {len(boxes)} {boxes}'
        for name, box in zip(group, boxes):
            c = im.crop(box)
            h = heights[name]
            save(f'b_{name}', pixelize(c, (round(c.width * h / c.height), h), pal, cut=True))

    (OUT / 'meta.json').write_text(json.dumps(meta, indent=1))
    (ROOT / 'client' / 'src' / 'art' / 'palette.json').write_text(json.dumps(['#%02x%02x%02x' % tuple(c) for c in pal]))


if __name__ == '__main__':
    main()
