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
K, E, W = (24, 24, 24), (24, 24, 24), (255, 255, 255)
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
    p.update(K=K, E=E, W=W)
    return p


FRONT = ["..KK.......KK..", ".KPDK.....KDPK.", ".KPPDKKKKKDPPK.", "..KDLLPPPPPDK..", ".KPLLPPPPPPPPK.", "KPPPPPPPPPPPPPK",
         "KPPPWEPPPWEPPPK", "KPPPEEPPPEEPPPK", "KCCPPSSSSSPPCCK", "KPPPSNSSSNSPPPK", "KDPPPSSSSSPPPDK", ".KDPPPPPPPPPDK.",
         "..KDDDDDDDDDK..", "...KKKKKKKKK..."]
BACK = ["..KK.......KK..", ".KPDK.....KDPK.", ".KPPDKKKKKDPPK.", "..KDPPPPPPPDK..", ".KPPPPPPPPPPPK.", "KPPPPPPPPPPPPPK",
        "KPPPPPPPPPPPPPK", "KPPPPPPPPPPPPPK", "KDPPPPPPPPPPPDK", "KDPPPPPPPPPPPDK", "KDDPPPPPPPPPDDK", ".KDDPPPPPPPDDK.",
        "..KDDDDDDDDDK..", "...KKKKKKKKK..."]
SIDE = ["...KK..........", "..KDPK.........", "..KPDPKKKKK....", "...KPLLPPPPK...", "..KPLLPPPPPPK..", ".KPPPPPPPPPPPK.",
        ".KPPPPPPPWEPPK.", ".KPPPPPPPEEPPKK", ".KCCPPPPPPPSSSK", ".KPPPPPPPPSNSSK", ".KDPPPPPPPPSSK.", "..KDPPPPPPPPK..",
        "...KDDDDDDDK...", "....KKKKKKK...."]
# Malhado: mancha em volta de um olho (frente) / na nuca (costas) / atrás do olho (lado)
SPOTS = {0: [(r, c) for r in range(4, 9) for c in range(8, 13)], 1: [(r, c) for r in range(3, 8) for c in range(3, 8)],
         2: [(r, c) for r in range(3, 8) for c in range(3, 7)]}


def head(rows, pal, spots=(), flip=False):
    a = np.zeros((len(rows), 15, 4), np.uint8)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r.ljust(15, '.')):
            if ch != '.':
                a[y, x] = (*(SPOT if (y, x) in spots and ch in 'PLD' else pal[ch]), 255)
    return a[:, ::-1] if flip else a


def heads(skin):
    pal = palette(skin)
    sp = SPOTS if skin == 3 else {}
    return [head(FRONT, pal, sp.get(0, ())), head(BACK, pal, sp.get(1, ())),
            head(SIDE, pal, sp.get(2, ())), head(SIDE, pal, sp.get(2, ()), flip=True)]  # baixo, cima, direita, esquerda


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


def sprite(pack, look, skin, hd):
    outfit, hat, weapon, shield = look
    rows_total = sum(n for _, _, n in PAGES)
    sheet = np.zeros((rows_total * F, 8 * F, 4), np.uint8)
    pal = palette(skin)
    body_map = [(s, pal[k]) for s, k in zip(BODY_SRC, ('b0', 'b1', 'b2'))]
    base_row = 0
    for page, guide, nrows in PAGES:
        body = pack.body(page)
        for s, d in body_map:
            m = (body[..., 0] == s[0]) & (body[..., 1] == s[1]) & (body[..., 2] == s[2])
            body[m, :3] = d
        L = {k: pack.layer(page, code, item) for k, code, item in
             (('out', '1out', outfit), ('hat', '5hat', hat), ('wpn', '6tla', weapon), ('shd', '7tlb', shield))}
        for r in range(nrows):
            for c in range(8):
                cut = lambda a: a[r * F:(r + 1) * F, c * F:(c + 1) * F]
                fb = cut(body)
                if not fb[..., 3].any():
                    continue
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
                    h = hd[d]
                    over(frame[top - 1:top - 1 + h.shape[0], cx - 7:cx + 8], h)
                elif c == 7:
                    x0, y0, k, view = KO_HEAD[d]
                    yy, xx = np.mgrid[0:F, 0:F]
                    doll[((yy - y0) ** 2 + (xx - x0) ** 2 <= 36) & (fb[..., 3] > 0)] = 0
                    over(frame, doll)
                    h = np.rot90(hd[view], k)
                    hy, hx = y0 - h.shape[0] // 2, x0 - h.shape[1] // 2
                    over(frame[hy:hy + h.shape[0], hx:hx + h.shape[1]], h)
                else:
                    over(frame, doll)
                if L['hat'] is not None:
                    hat_px = np.zeros_like(fb)
                    lift = 0 if (page, c) in DEAD else HAT_LIFT
                    hat_px[:F - lift] = cut(L["hat"])[lift:]
                    over(frame, hat_px)
                if L['shd'] is not None and sf:
                    over(frame, cut(L['shd']))
                if L['wpn'] is not None and wf:
                    over(frame, cut(L['wpn']))
                R = base_row + r
                sheet[R * F:(R + 1) * F, c * F:(c + 1) * F] = frame
        base_row += nrows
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
