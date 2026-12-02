"""Gera os porquinhos do jogo a partir das folhas do gerador LPC (cabeça "Pig").

Entrada: folhas "Universal LPC" baixadas por tools/lpc_download.cjs (pasta passada como argumento).
Saída:   client/public/lpc/<id>_<pelo>.png  (classes, 6 cores de pelo) e <npc>.png, + CREDITS.csv

Cada folha de saída tem quadros de 64x64:
  linhas 0-3 andar · 4-7 golpe · 8-11 magia · 12-15 tiro · 16 dano   (direções: cima, esquerda, baixo, direita)
Acabamento estilo "Tiny RPG": contorno preto e cores mais vivas e contrastadas.
Uso: python3 tools/build_lpc.py /caminho/das/folhas
"""
import csv
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'client' / 'public' / 'lpc'
CHARS = json.loads((ROOT / 'tools' / 'lpc_chars.json').read_text())
F = 64
# (linha inicial na folha Universal LPC, quantidade de linhas, quadros)
ANIMS = [(8, 4, 9), (12, 4, 6), (0, 4, 7), (16, 4, 13), (20, 1, 6)]
COLS = 13

# tons de pele LPC (do escuro ao claro). O gerador baixa tudo em "light"; aqui trocamos a rampa.
RAMPS = {
    'light': ['#271920', '#99423c', '#cc8665', '#E4A47C', '#F9D5BA', '#FAECE7'],
    'amber': ['#281716', '#9E3E37', '#D28144', '#EA9F54', '#FDD082', '#FBE7A4'],
    'olive': ['#271920', '#442725', '#7F4C31', '#AE6B3F', '#D38B59', '#E4A47C'],
    'taupe': ['#271920', '#503734', '#785946', '#936849', '#BA8454', '#C7935F'],
    'bronze': ['#1A1213', '#442725', '#644133', '#7F4C31', '#AE6B3F', '#D38B59'],
    'brown': ['#120E10', '#412B29', '#5F4539', '#76513A', '#9C663E', '#B8773F'],
}
SKINS = ['light', 'amber', 'olive', 'taupe', 'bronze', 'brown']

def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def recolor_skin(a, ramp):
    out = a.copy()
    for src, dst in zip(RAMPS['light'], RAMPS[ramp]):
        s = rgb(src)
        m = (a[..., 0] == s[0]) & (a[..., 1] == s[1]) & (a[..., 2] == s[2]) & (a[..., 3] > 0)
        out[m, :3] = rgb(dst)
    return out

def vivid(a, sat=1.35, con=1.12):
    im = Image.fromarray(a, 'RGBA').convert('RGB')
    im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(sat)).enhance(con)
    return np.dstack([np.asarray(im), a[..., 3]])

def outline(a):
    m = a[..., 3] > 0
    o = np.zeros_like(m)
    o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
    a = a.copy()
    a[o & ~m] = (12, 10, 16, 255)
    return a

def compact(sheet):
    """Recorta só as animações usadas e aplica o acabamento quadro a quadro."""
    rows = sum(n for _, n, _ in ANIMS)
    out = np.zeros((rows * F, COLS * F, 4), np.uint8)
    r = 0
    for start, n, frames in ANIMS:
        for k in range(n):
            for c in range(frames):
                cell = sheet[(start + k) * F:(start + k + 1) * F, c * F:(c + 1) * F]
                out[r * F:(r + 1) * F, c * F:(c + 1) * F] = outline(vivid(cell))
            r += 1
    return out

def main():
    src = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/packs/lpc')
    OUT.mkdir(parents=True, exist_ok=True)
    credits = {}
    for name in CHARS:
        sheet = np.asarray(Image.open(src / f'{name}.png').convert('RGBA'))
        skins = SKINS if not name.startswith('npc_') else [SKINS[len(name) % len(SKINS)]]
        for i, skin in enumerate(skins):
            out = compact(recolor_skin(sheet, skin))
            fn = f'{name}_{i}.png' if not name.startswith('npc_') else f'{name}.png'
            Image.fromarray(out, 'RGBA').save(OUT / fn, optimize=True)
        with open(src / f'{name}.csv', newline='', encoding='utf8') as f:
            rows = list(csv.reader(f))
        for row in rows[1:]:
            credits[tuple(row)] = True
        header = rows[0]
    with open(OUT / 'CREDITS.csv', 'w', newline='', encoding='utf8') as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(sorted(credits))
    print('ok', len(list(OUT.glob('*.png'))), 'folhas;', len(credits), 'créditos')

if __name__ == '__main__':
    main()
