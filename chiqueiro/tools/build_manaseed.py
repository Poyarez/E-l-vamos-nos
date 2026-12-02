"""Gera os porquinhos do jogo a partir do Mana Seed Character Base (Seliel the Shaper).

O Mana Seed NÃO pode ser redistribuído: a saída vai para client/public/ms/ (fora do git).
Quem clonar o repositório precisa ter o pacote (demo grátis ou completo) e rodar:

    python3 tools/build_manaseed.py "/caminho/do/mana seed"

Sem essas folhas o jogo usa os porquinhos LPC (client/public/lpc) automaticamente.

Cada porquinho = corpo recolorido + pancinha + cabeça de porco desenhada aqui (4 direções)
+ roupa/chapéu/arma/escudo do pacote, empilhados na ordem que os guias do pacote mandam.

Folha de saída (quadros 64x64, 8 colunas; linha % 4 = direção baixo, cima, direita, esquerda):
  linhas  0-7   página 1   (0-3: parado na col 0 · 4-7: andar cols 0-5)
  linhas  8-11  pONE1      (sacar 0-2 · aparar 3 · esquiva 4 · dano 5 · caído 6-7)
  linhas 12-15  pONE2      (guarda de combate 0-3 · passo de combate 4-7)
  linhas 16-23  pONE3      (16-19: golpe 1 cols 0-3, golpe 2 cols 4-7 · 20-23: estocada 0-3, escudada 4-7)
  linhas 24-27  expressões (parado piscando 0 · parado feliz 1 · guarda feliz 2 · guarda piscando 3)
Expressões do rosto: normal (andar), determinado (combate), dor, nocaute, feliz (vitória) e piscando.
"""
import colorsys
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'client' / 'public' / 'ms'
F = 64
PAGES = [('char_a_p1', 'page 1', 8), ('char_a_pONE1', 'page ONE-hand 1', 4),
         ('char_a_pONE2', 'page ONE-hand 2', 4), ('char_a_pONE3', 'page ONE-hand 3', 8)]
DEAD = {('char_a_pONE1', 6), ('char_a_pONE1', 7)}  # quadros deitados: o jogo só usa o último (coluna 7)
# coluna 7 (caído): centro da cabeça humana por direção e para que lado as orelhas apontam (1 = esquerda, -1 = direita)
KO_HEAD = {0: (39, 30, -1, 0), 1: (24, 42, 1, 1), 2: (21, 34, 1, 0), 3: (41, 34, -1, 0)}

# ---- pelagens -------------------------------------------------------------------------------
K, E, W = (24, 24, 24), (40, 24, 44), (255, 255, 255)
MOUTH = (150, 52, 78)
PINK = {'P': (246, 166, 178), 'L': (255, 214, 220), 'D': (214, 112, 132), 'S': (255, 192, 202),
        'N': (150, 60, 80), 'C': (238, 126, 146),
        # rampa do corpo humano (clara, média, escura) -> rosa
        'b0': (255, 206, 214), 'b1': (238, 150, 168), 'b2': (196, 98, 122)}
BODY_SRC = [(248, 208, 152), (208, 136, 96), (136, 80, 56)]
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


# ---- visual das classes e NPCs ---------------------------------------------------------------
# roupa, chapéu, arma (6tla), escudo (7tlb); None = sem
LOOKS = {
    'guerreiro': ('fstr_v01', None, 'sw01_v01', 'sh01_v01'),
    'paladino': ('fstr_v04', None, 'mc01_v05', 'sh03_v05'),
    'cacador': ('fstr_v05', None, 'sw01_v03', None),
    'ladino': ('fstr_v03', None, 'sw01_v02', None),
    'sacerdote': ('pfpn_v05', None, 'mc01_v01', 'sh02_v01'),
    'xama': ('pfpn_v01', None, 'ax01_v04', None),
    'mago': ('fstr_v02', 'pnty_v01', 'mc01_v04', None),
    'bruxo': ('pfpn_v03', 'pnty_v04', 'ax01_v02', None),
    'druida': ('pfpn_v02', 'pnty_v03', 'ax01_v03', None),
    'monge': ('boxr_v01', None, None, None),
}
# o capuz "pfht" do pacote cobre a cara inteira do porquinho: não usamos
NPCS = {  # npc: (visual, pelagem)
    'npc_guarda': (('fstr_v03', None, 'sw01_v01', 'sh01_v02'), 4),
    'npc_ferreira': (('pfpn_v01', None, 'mc01_v02', None), 2),
    'npc_mercador': (('fstr_v04', 'pnty_v02', None, None), 1),
    'npc_anciao': (('pfpn_v05', 'pnty_v05', None, None), 3),
    'npc_mineiro': (('pfpn_v03', None, 'ax01_v01', None), 5),
    'npc_bardo': (('fstr_v02', 'pnty_v04', None, None), 0),
}

HAT_LIFT = 4  # a cabeça de porco é mais alta que a humana: chapéus sobem um pouco para não tapar os olhos


class Pack:
    def __init__(self, root):
        self.root = Path(root)
        self.cache = {}

    def layer(self, page, code, item):
        """Camada do pacote ou None se essa página não tiver o item (ex.: armas na página 1)."""
        if item is None:
            return None
        p = self.root / page / code / f'{page}_{code}_{item}.png'
        if p not in self.cache:
            self.cache[p] = np.asarray(Image.open(p).convert('RGBA')).copy() if p.exists() else None
        return self.cache[p]

    def body(self, page):
        return np.asarray(Image.open(self.root / page / f'{page}_0bas_humn_v01.png').convert('RGBA')).copy()

    def front(self, guide, r, c):
        """Guia de ordem das camadas: fundo vermelho = na frente do corpo, azul = atrás."""
        p = self.root / 'guides' / f'layer order, {guide}.png'
        if p not in self.cache:
            self.cache[p] = np.asarray(Image.open(p).convert('RGB')) if p.exists() else None
        g = self.cache[p]
        if g is None:
            return True
        px = g[r * F + 2, c * F + 2]
        return int(px[0]) > int(px[2])


def over(dst, src):
    m = src[..., 3] > 0
    dst[m] = src[m]


def belly(doll, top, d):
    """Pancinha: 1px a mais na frente da barriga nas vistas de lado (3 linhas, abaixo do peito)."""
    if d < 2:
        return
    step = 1 if d == 2 else -1
    for y in range(top + 15, top + 18):
        xs = np.where(doll[y, :, 3] > 0)[0]
        if len(xs) < 3:
            continue
        x = xs.max() if step > 0 else xs.min()
        if not (0 < x + step < F):
            continue
        doll[y, x + step] = doll[y, x]          # contorno anda 1px para fora
        doll[y, x] = doll[y, x - step]          # e o miolo preenche o lugar


def expression(page, c):
    if page == 'char_a_p1':
        return 'normal'
    if page == 'char_a_pONE1':
        return 'normal' if c <= 2 else 'dor' if c == 5 else 'nocaute' if c >= 6 else 'determinado'
    return 'determinado'


# linhas extras no fim da folha (por direção): col 0 parado piscando · 1 parado feliz · 2 guarda feliz · 3 guarda piscando
EXTRA = [('char_a_p1', 0, 'piscando'), ('char_a_p1', 0, 'feliz'), ('char_a_pONE2', 0, 'feliz'), ('char_a_pONE2', 0, 'piscando')]


def sprite(pack, look, skin, hd):
    outfit, hat, weapon, shield = look
    rows_total = sum(n for _, _, n in PAGES) + 4
    sheet = np.zeros((rows_total * F, 8 * F, 4), np.uint8)
    pal = palette(skin)
    body_map = [(s, pal[k]) for s, k in zip(BODY_SRC, ('b0', 'b1', 'b2'))]
    pages = {}
    for page, guide, _ in PAGES:
        body = pack.body(page)
        for s, d in body_map:
            m = (body[..., 0] == s[0]) & (body[..., 1] == s[1]) & (body[..., 2] == s[2])
            body[m, :3] = d
        L = {k: pack.layer(page, code, item) for k, code, item in
             (('out', '1out', outfit), ('hat', '5hat', hat), ('wpn', '6tla', weapon), ('shd', '7tlb', shield))}
        pages[page] = (guide, body, L)

    def compose(page, r, c, expr):
        guide, body, L = pages[page]
        cut = lambda a: a[r * F:(r + 1) * F, c * F:(c + 1) * F]
        fb = cut(body)
        if not fb[..., 3].any():
            return None
        d = r % 4
        doll = fb.copy()
        if L['out'] is not None:
            over(doll, cut(L['out']))
        frame = np.zeros_like(fb)
        wf = L['wpn'] is not None and pack.front(f'{guide} (sword)', r, c)
        sf = L['shd'] is not None and pack.front(f'{guide} (shield)', r, c)
        if L['shd'] is not None and not sf:
            over(frame, cut(L['shd']))
        if L['wpn'] is not None and not wf:
            over(frame, cut(L['wpn']))
        if (page, c) not in DEAD:
            ys, xs = np.where(fb[..., 3] > 0)
            top = ys.min()
            cx = int(round(xs[ys <= top + 3].mean()))
            belly(doll, top, d)
            # apaga a cabeça humana e cola a de porco (encostada no tronco, sem pescoço)
            region = doll[top:top + 11, cx - 7:cx + 8]
            region[fb[top:top + 11, cx - 7:cx + 8][..., 3] > 0] = 0
            over(frame, doll)
            h = hd[expr][d]
            over(frame[top - 1:top - 1 + h.shape[0], cx - 7:cx + 8], h)
        elif c == 7:
            x0, y0, k, view = KO_HEAD[d]
            yy, xx = np.mgrid[0:F, 0:F]
            doll[((yy - y0) ** 2 + (xx - x0) ** 2 <= 36) & (fb[..., 3] > 0)] = 0
            over(frame, doll)
            h = np.rot90(hd[expr][view], k)
            hy, hx = y0 - h.shape[0] // 2, x0 - h.shape[1] // 2
            over(frame[hy:hy + h.shape[0], hx:hx + h.shape[1]], h)
        else:
            over(frame, doll)
        if L['hat'] is not None:
            hat_px = np.zeros_like(fb)
            lift = 0 if (page, c) in DEAD else HAT_LIFT
            hat_px[:F - lift] = cut(L['hat'])[lift:]
            over(frame, hat_px)
        if L['shd'] is not None and sf:
            over(frame, cut(L['shd']))
        if L['wpn'] is not None and wf:
            over(frame, cut(L['wpn']))
        return frame

    def put(R, c, frame):
        if frame is not None:
            sheet[R * F:(R + 1) * F, c * F:(c + 1) * F] = frame

    base_row = 0
    for page, _, nrows in PAGES:
        for r in range(nrows):
            for c in range(8):
                put(base_row + r, c, compose(page, r, c, expression(page, c)))
        base_row += nrows
    for d in range(4):
        for c, (page, col, expr) in enumerate(EXTRA):
            put(base_row + d, c, compose(page, d, col, expr))
    return sheet


def main():
    src = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/ms/x')
    pack = Pack(src)
    OUT.mkdir(parents=True, exist_ok=True)
    hds = [heads(s) for s in range(len(SKINS))]
    for cid, look in LOOKS.items():
        for s in range(len(SKINS)):
            Image.fromarray(sprite(pack, look, s, hds[s]), 'RGBA').save(OUT / f'{cid}_{s}.png', optimize=True)
    for npc, (look, s) in NPCS.items():
        Image.fromarray(sprite(pack, look, s, hds[s]), 'RGBA').save(OUT / f'{npc}.png', optimize=True)
    print('ok', len(list(OUT.glob('*.png'))), 'folhas em', OUT)


if __name__ == '__main__':
    main()
