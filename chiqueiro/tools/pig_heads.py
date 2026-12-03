"""Cabeças de porquinho desenhadas pixel a pixel (arte própria do projeto): 4 direções, 6 pelagens e 6 expressões.

Uso: from pig_heads import heads, palette, EXPR  →  heads(pelagem)[expressão][direção] (numpy RGBA 15x14;
direções: 0 baixo, 1 cima, 2 direita, 3 esquerda).
"""
import colorsys

import numpy as np

# ---- pelagens -------------------------------------------------------------------------------
K, E, W = (24, 24, 24), (40, 24, 44), (255, 255, 255)
MOUTH = (150, 52, 78)
PINK = {'P': (246, 166, 178), 'L': (255, 214, 220), 'D': (214, 112, 132), 'S': (255, 192, 202),
        'N': (150, 60, 80), 'C': (238, 126, 146),
        # rampa do corpo (clara, média, escura)
        'b0': (255, 206, 214), 'b1': (238, 150, 168), 'b2': (196, 98, 122)}
# (matiz em graus ou None = mantém, multiplicador de saturação, multiplicador de brilho)
SKINS = [(None, 1, 1), (40, 1.5, 1.0), (24, 1.7, 0.86), (32, 0.3, 1.04), (18, 1.2, 0.62), (250, 0.2, 0.48)]
SPOT = (122, 78, 52)  # mancha do Malhado


def tone(c, skin):
    h, s, v = colorsys.rgb_to_hsv(*(x / 255 for x in c))
    hue, sm, vm = SKINS[skin]
    if hue is not None:
        h = hue / 360
    r, g, b = colorsys.hsv_to_rgb(h, min(1, s * sm), min(1, v * vm))
    return tuple(int(round(x * 255)) for x in (r, g, b))


def palette(skin):
    p = {k: tone(c, skin) for k, c in PINK.items()}
    p.update(K=K, E=E, W=W, M=MOUTH)
    return p


# Cabeças 15x14. K contorno, P/L/D pelo (base/luz/sombra), C bochecha e orelha, S focinho, N narina/boca aberta,
# M boquinha, E olho, W brilho do olho.
FRONT = ["..KK.......KK..",
         ".KCDK.....KDCK.",
         ".KCCDKKKKKDCCK.",
         "..KDLLLPPPPDK..",
         ".KLLLPPPPPPPPK.",
         "KPLPEWPPPEWPPPK",
         "KPPPEEPPPEEPPPK",
         "KPPPEEPPPEEPPPK",
         "KPCCPPDDDPPCCPK",
         "KPCCPDNSNDPCCPK",
         "KDPPPDSSSDPPPDK",
         ".KDPPPDDDPPPDK.",
         "..KDDDDDDDDDK..",
         "...KKKKKKKKK..."]
BACK = ["..KK.......KK..",
        ".KPDK.....KDPK.",
        ".KPPDKKKKKDPPK.",
        "..KDLLLPPPPDK..",
        ".KLLLPPPPPPPPK.",
        "KPLPPPPPPPPPPPK",
        "KPPPPPPPPPPPPPK",
        "KPPPPPPPPPPPPPK",
        "KDPPPPPPPPPPPDK",
        "KDPPPPPPPPPPPDK",
        "KDDPPPPPPPPPDDK",
        ".KDDPPPPPPPDDK.",
        "..KDDDDDDDDDK..",
        "...KKKKKKKKK..."]
SIDE = ["...KK..........",
        "..KCDK.........",
        "..KCCDKKKKK....",
        "...KDLLLPPPK...",
        "..KPLLPPPPPPK..",
        ".KPPLPPPPEWPK..",
        ".KPPPPPPPEEPPK.",
        ".KPPPPPPPEEPKKK",
        ".KPPPPPPCCDSSSK",
        ".KDPPPPPCCDSSNK",
        ".KDPPPPPPPPDSSK",
        "..KDPPPPPPMDKK.",
        "...KDDDDDDDK...",
        "....KKKKKKK...."]
for _g in (FRONT, BACK, SIDE):
    assert all(len(r) == 15 for r in _g) and len(_g) == 14

# Expressões: pixels trocados sobre a cabeça base. Frente: olho esquerdo (o direito é espelhado); lado: olho único.
EXPR = ('normal', 'piscando', 'feliz', 'determinado', 'dor', 'nocaute')
_E = {  # expressão: (pixels do olho, pixels da boca) — (linha, coluna, cor)
    'front': {
        'piscando': ([(6, 4, 'E'), (6, 5, 'E')], []),
        'feliz': ([(6, 3, 'E'), (5, 4, 'E'), (6, 5, 'E')], [(11, 7, 'N'), (12, 7, 'N')]),
        'determinado': ([(4, 4, 'K'), (5, 5, 'K'), (5, 4, 'E'), (6, 4, 'E'), (6, 5, 'E'), (7, 4, 'E'), (7, 5, 'E')], []),
        'dor': ([(5, 3, 'E'), (5, 4, 'E'), (6, 5, 'E'), (7, 3, 'E'), (7, 4, 'E')], [(11, 7, 'N')]),
        'nocaute': ([(5, 3, 'E'), (5, 5, 'E'), (6, 4, 'E'), (7, 3, 'E'), (7, 5, 'E')], []),
    },
    'side': {
        'piscando': ([(6, 9, 'E'), (6, 10, 'E')], []),
        'feliz': ([(6, 8, 'E'), (5, 9, 'E'), (6, 10, 'E')], [(11, 9, 'M'), (11, 10, 'N')]),
        'determinado': ([(4, 8, 'K'), (4, 9, 'K'), (5, 10, 'K'), (6, 9, 'E'), (6, 10, 'W'), (7, 9, 'E'), (7, 10, 'E')], []),
        'dor': ([(5, 8, 'E'), (5, 9, 'E'), (6, 10, 'E'), (7, 8, 'E'), (7, 9, 'E')], [(11, 10, 'N')]),
        'nocaute': ([(5, 8, 'E'), (5, 10, 'E'), (6, 9, 'E'), (7, 8, 'E'), (7, 10, 'E')], [(11, 10, 'N')]),
    },
}


def with_expr(rows, view, expr):
    if expr == 'normal' or view == 'back':
        return rows
    g = [list(r) for r in rows]
    eyes, mouth = _E[view][expr]
    cols = [(4, 5), (9, 10)] if view == 'front' else [(9, 10)]
    for y in (5, 6, 7):  # apaga os olhos da base
        for pair in cols:
            for x in pair:
                g[y][x] = 'P'
    for y, x, ch in eyes:
        g[y][x] = ch
        if view == 'front':
            g[y][14 - x] = ch
    for y, x, ch in mouth:
        g[y][x] = ch
    return [''.join(r) for r in g]


# Malhado: mancha em volta de um olho (frente) / na nuca (costas) / atrás do olho (lado)
SPOTS = {0: [(r, c) for r in range(3, 9) for c in range(8, 13)], 1: [(r, c) for r in range(3, 8) for c in range(3, 8)],
         2: [(r, c) for r in range(3, 8) for c in range(3, 7)]}


def head(rows, pal, spots=(), flip=False):
    a = np.zeros((len(rows), 15, 4), np.uint8)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != '.':
                a[y, x] = (*(SPOT if (y, x) in spots and ch in 'PLD' else pal[ch]), 255)
    return a[:, ::-1] if flip else a


def heads(skin):
    """{expressão: [baixo, cima, direita, esquerda]}"""
    pal = palette(skin)
    sp = SPOTS if skin == 3 else {}
    out = {}
    for ex in EXPR:
        f, s = with_expr(FRONT, 'front', ex), with_expr(SIDE, 'side', ex)
        out[ex] = [head(f, pal, sp.get(0, ())), head(BACK, pal, sp.get(1, ())),
                   head(s, pal, sp.get(2, ())), head(s, pal, sp.get(2, ()), flip=True)]
    return out
