"""Porquinhos sobre o corpo, roupas e animações do Cute Fantasy RPG (Kenmi, licença paga, SEM redistribuição).

Lê o pacote em vendor/cute_fantasy (fora do git) e grava client/public/cf/ (também fora do git):
  <classe>_<pelo>.png, npc_*.png e manifest.json.
A cabeça de porquinho e os chapéus são desenhos nossos (estilo do porquinho do Ninja Adventure) e cobrem a cabeça humana.

Folha de saída: quadros 64x64, 8 colunas; cada animação ocupa 4 linhas (baixo, cima, esquerda, direita).
Uso: python3 tools/build_cf_pigs.py
"""
import json
import pathlib
import sys
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
CF = ROOT / 'vendor/cute_fantasy/Cute_Fantasy/Cute_Fantasy/Player'
OUT = ROOT / 'client/public/cf'
F, COLS = 64, 8

A = (14, 7, 27)                                   # contorno do pacote
HUMAN = ((210, 159, 112), (246, 202, 159), (233, 188, 149))  # pele humana: sombra, luz, meio-tom
# pelagens na ordem de SKIN_NAMES: sombra, luz, focinho, orelha interna, mancha
SKINS = [
    ((226, 128, 150), (250, 184, 196), (214, 112, 136), (196, 86, 116), None),          # Rosado
    ((214, 150, 70), (248, 204, 112), (200, 128, 86), (184, 100, 70), None),            # Dourado
    ((178, 106, 58), (220, 150, 92), (160, 88, 48), (140, 70, 40), None),               # Caramelo
    ((214, 196, 176), (250, 240, 226), (210, 160, 156), (190, 130, 130), (120, 80, 60)),  # Malhado
    ((110, 70, 48), (150, 100, 66), (96, 58, 40), (90, 50, 40), None),                  # Javali
    ((70, 64, 80), (110, 102, 120), (150, 110, 130), (150, 90, 110), None),             # Carvão
]
# cabeças em caixa de 11 colunas; linha 2 da grade = contorno do topo da cabeça humana
FRONT = [".aa.....aa.",
         "aeba...abea",
         "abaaaaaaaba",
         ".abcccccba.",
         "abcccccccba",
         "acMcccccMca",
         "accEcccEcca",
         "accEcccEcca",
         "aRcSSSSScRa",
         "abcSNSNScba",
         ".abSSSSSba.",
         "..aaaaaaa.."]
SIDE = ["......aa...",
        ".....abea..",
        "..aaaaaba..",
        ".abcccccba.",
        "abcccccccba",
        "accMcccccca",
        "accccccEcca",
        "accccccEcSa",
        "acccccRcSSN",
        "abccccccSSa",
        ".abcccccba.",
        "..aaaaaaa.."]
BACK = [".aa.....aa.",
        "abba...abba",
        "abaaaaaaaba",
        ".abcccccba.",
        "abcMcccccba",
        "accccccccca",
        "accccccccca",
        "accccccccca",
        "accccccccca",
        "abcccccccba",
        ".abbbbbbba.",
        ".aaaaaaaaa."]
VIEWS = {0: FRONT, 1: SIDE, 2: BACK}
# expressões: troca de pixels (linha, coluna, letra) sobre a vista de frente / de lado
EXPR = {
    'piscando': {0: [(6, 3, 'c'), (6, 7, 'c'), (7, 2, 'E'), (7, 4, 'E'), (7, 6, 'E'), (7, 8, 'E')]},
    'feliz': {0: [(6, 3, 'E'), (7, 3, 'c'), (7, 2, 'E'), (7, 4, 'E'), (6, 7, 'E'), (7, 7, 'c'), (7, 6, 'E'), (7, 8, 'E')],
              1: [(6, 7, 'E'), (7, 7, 'c'), (7, 6, 'E'), (7, 8, 'E')]},
    'dor': {0: [(5, 2, 'E'), (6, 3, 'E'), (7, 2, 'E'), (7, 3, 'c'), (5, 8, 'E'), (6, 7, 'E'), (7, 8, 'E'), (7, 7, 'c')],
            1: [(5, 6, 'E'), (6, 7, 'E'), (7, 6, 'E'), (7, 7, 'c')]},
    'nocaute': {0: [(5, 2, 'E'), (5, 4, 'E'), (6, 3, 'E'), (7, 2, 'E'), (7, 4, 'E'), (7, 3, 'c'), (5, 6, 'E'), (5, 8, 'E'), (6, 7, 'E'), (7, 6, 'E'), (7, 8, 'E'), (7, 7, 'c')],
                1: [(5, 6, 'E'), (5, 8, 'E'), (6, 7, 'E'), (7, 6, 'E'), (7, 8, 'E')]},
}
# chapéus (grade, linha da grade da cabeça onde começa); letras: a contorno, B cor, C detalhe
HATS = {
    'pontudo': (["......a....",
                 ".....aBa...",
                 ".....aBa...",
                 "....aBBBa..",
                 "....aBBBa..",
                 "...aBBBBBa.",
                 "..aBBBBBBBa",
                 "aaaaaaaaaaa",
                 "aCCCCCCCCCa",
                 "aaaaaaaaaaa"], -5),
    'gorro': ([".......aa..",
               "..aaaaaaCa.",
               ".aBBBBBBBa.",
               "aBBBBBBBBBa",
               "aaaaaaaaaaa"], 0),
    'coroa': (["..a..a..a..",
               ".aBaaBaaBa.",
               ".aBBaBBBaBa",
               ".aBBBCBBBa.",
               ".aaaaaaaaa."], 0),
    'faixa': (["aBBBBBBBBBa"], 4),
    'elmo': (["..aaaaaaa..",
              ".aCBBBBBBa.",
              "aBCBBBBBBBa",
              "aBBBBBBBBBa",
              "aaaaaaaaaaa",
              "a.........a"], 0),
    'folhas': (["..B..C..B..",
                ".BCB.B.BCB.",
                "aBaBaBaBaBa"], 1),
}

def tone(c, k): return tuple(max(0, min(255, int(v * k))) for v in c)

def head(view, skin, expr=None):
    b, c, s, e, spot = SKINS[skin]
    pal = {'a': A, 'b': b, 'c': c, 'S': s, 'e': e, 'N': (40, 16, 30), 'E': (20, 12, 24), 'R': (232, 74, 92),
           'M': spot or c}
    g = [list(r) for r in VIEWS[view]]
    for y, x, ch in EXPR.get(expr, {}).get(view, []): g[y][x] = ch
    out = np.zeros((len(g), 11, 4), np.uint8)
    for y, r in enumerate(g):
        for x, ch in enumerate(r):
            if ch != '.': out[y, x] = (*pal[ch], 255)
    return out

def hat(name, color, detail):
    g, y0 = HATS[name]
    pal = {'a': A, 'B': color, 'C': detail}
    out = np.zeros((len(g), 11, 4), np.uint8)
    for y, r in enumerate(g):
        for x, ch in enumerate(r):
            if ch != '.': out[y, x] = (*pal[ch], 255)
    return out, y0

def load(p):
    return np.asarray(Image.open(CF / p).convert('RGBA')).copy()

def recolor(a, skin):
    b, c = SKINS[skin][:2]
    for src, dst in zip(HUMAN, (b, c, tuple((x + y) // 2 for x, y in zip(b, c)))):
        m = (a[..., :3] == src).all(-1) & (a[..., 3] > 0)
        a[m, :3] = dst
    return a

def over(dst, src, y, x):
    h, w = src.shape[:2]
    y0, x0 = max(0, -y), max(0, -x)
    y1, x1 = min(h, dst.shape[0] - y), min(w, dst.shape[1] - x)
    s = src[y0:y1, x0:x1]
    m = s[..., 3] > 0
    dst[y + y0:y + y1, x + x0:x + x1][m] = s[m]

# animações: nome -> (linhas de origem [baixo, lado(direita), cima], colunas, expressão na vista de frente)
SRC = {
    'idle': ((0, 1, 2), 6, None),
    'walk': ((3, 4, 5), 6, None),
    'slash': ((6, 9, 12), 4, None),
    'slash2': ((7, 10, 13), 4, None),
    'cast': ((23, 24, 25), 5, None),
    'shoot': ((29, 30, 31), 6, None),
    'victory': ((26, 27, 28), 6, 'feliz'),
    'hurt': ((20, 21, 22), 1, 'dor'),
    'ko': ((15, 15, 15), 1, 'nocaute'),
}
KO_COL = 3
ORDER = list(SRC)
OUT_DIRS = ('down', 'up', 'left', 'right')       # linhas de saída por animação
TOOL_ROW0 = {'sword': 6, 'bow': 29}               # linha do corpo onde começa cada folha de arma

def cell(a, r, c): return a[r * F:(r + 1) * F, c * F:(c + 1) * F]

def head_box(base_cell):
    """(y, x) do canto da caixa da cabeça: topo do contorno humano, 2 colunas à esquerda do topo."""
    ys = np.where((base_cell[..., 3] > 0).any(1))[0]
    xs = np.where(base_cell[ys.min(), :, 3] > 0)[0]
    return ys.min(), xs.min() - 2

def build(skin, look, base, layers):
    """Monta a folha de um porquinho. look: dict com outfit, hat, helmet, weapon."""
    body = recolor(base.copy(), skin)
    for lay in layers:
        over(body, lay, 0, 0)
    tools = {}
    if look.get('weapon') == 'sword':
        tools['sword'] = load('Tools/Iron/Iron_Sword.png')
    if look.get('weapon') == 'bow':
        tools['bow'] = load('Tools/Bow/Wooden_Bow.png')
    helmet = load(look['helmet']) if look.get('helmet') else None
    h = hat(*look['hat']) if look.get('hat') else None
    sheet = np.zeros((len(ORDER) * 4 * F, COLS * F, 4), np.uint8)
    for ai, name in enumerate(ORDER):
        rows, n, expr = SRC[name]
        for vi, r in enumerate(rows):                # 0 baixo, 1 lado (direita), 2 cima
            for k in range(n):
                c = KO_COL if name == 'ko' else k
                fr = cell(body, r, c).copy()
                bc = cell(base, r, c)
                y, x = head_box(bc)
                e = expr
                if name == 'idle' and vi == 0 and k == n - 1: e = 'piscando'
                over(fr, head(vi, skin, e), y - 2, x)
                if helmet is not None: over(fr, cell(helmet, r, c), 0, 0)
                if h is not None: over(fr, h[0], y - 2 + h[1], x)
                for tname, t in tools.items():
                    tr = r - TOOL_ROW0[tname]
                    if 0 <= tr < t.shape[0] // F and c < t.shape[1] // F and (name in ('slash', 'slash2') if tname == 'sword' else name == 'shoot'):
                        over(fr, cell(t, tr, c), 0, 0)
                outs = {0: ['down'], 2: ['up'], 1: ['right', 'left']}[vi]
                for d in outs:
                    f2 = fr[:, ::-1] if d == 'left' else fr
                    R = ai * 4 + OUT_DIRS.index(d)
                    sheet[R * F:(R + 1) * F, k * F:(k + 1) * F] = f2
    return sheet

P = lambda kind, name, color: f'{kind}/{name}_{color}.png'
def outfit(chest, legs, shoes, hands=True):
    return [p for p in (shoes and f'Feet/Shoes_1_{shoes}.png', legs, chest, hands and 'Hands/Hands_1_Bare.png') if p]

GOLD, WHITE = (240, 196, 72), (250, 250, 250)
LOOKS = {
    'guerreiro': dict(layers=outfit('Chest/Plate_Chest/Plate_Chest_Iron.png', 'Legs/Plate_Legs/Plate_Legs_Iron.png', 'Black'),
                      hat=('elmo', (150, 160, 180), (220, 226, 236)), weapon='sword'),
    'paladino': dict(layers=outfit('Chest/Plate_Chest/Plate_Chest_Gold.png', 'Legs/Royal_Pants/Royal_Pants_1_White.png', 'White'),
                     hat=('coroa', GOLD, (220, 60, 80)), weapon='sword'),
    'cacador': dict(layers=outfit('Chest/Lumberjack_Shirt/Lumberjack_Shirt_1_Green.png', 'Legs/OG_Pants/Pants_1_Brown.png', 'Brown'),
                    hat=('gorro', (70, 130, 60), (220, 60, 60)), weapon='bow'),
    'ladino': dict(layers=outfit('Chest/OG_Shirt/Shirt_1_Black.png', 'Legs/OG_Pants/Pants_1_Black.png', 'Black'),
                   hat=('faixa', (150, 30, 50), None), weapon='sword'),
    'sacerdote': dict(layers=outfit('Chest/Royal_Shirt/Royal_Shirt_1_White.png', 'Legs/Royal_Pants/Royal_Pants_1_White.png', 'White'),
                      hat=('faixa', GOLD, None)),
    'xama': dict(layers=outfit('Chest/Farmer_Shirt/Farmer_Shirt_1_Orange.png', 'Legs/OG_Pants/Pants_1_Brown.png', 'Brown'),
                 hat=('folhas', (90, 160, 70), (230, 120, 50))),
    'mago': dict(layers=outfit('Chest/Royal_Shirt/Royal_Shirt_1_Blue.png', 'Legs/Royal_Pants/Royal_Pants_1_Blue.png', 'Blue'),
                 hat=('pontudo', (70, 100, 210), GOLD)),
    'bruxo': dict(layers=outfit('Chest/Royal_Shirt/Royal_Shirt_1_Purple.png', 'Legs/Royal_Pants/Royal_Pants_1_Purple.png', 'Purple'),
                  hat=('pontudo', (110, 70, 170), (150, 230, 100))),
    'druida': dict(layers=outfit('Chest/Farmer_Shirt/Farmer_Shirt_1_Green.png', 'Legs/Farmer_Pants/Farmer_Pants_1_Green.png', 'Green'),
                   hat=('folhas', (80, 170, 70), (240, 200, 80))),
    'monge': dict(layers=outfit('Chest/OG_Shirt/Shirt_1_Orange.png', 'Legs/OG_Pants/Pants_1_Orange.png', 'Orange'),
                  hat=('faixa', (220, 60, 50), None)),
}
NPCS = {  # id -> (pelo, look)
    'npc_guarda': (4, dict(layers=outfit('Chest/Plate_Chest/Plate_Chest_Blue.png', 'Legs/Plate_Legs/Plate_Legs_Iron.png', 'Brown'),
                           hat=('elmo', (200, 130, 70), (240, 190, 120)), weapon='sword')),
    'npc_ferreira': (2, dict(layers=outfit('Chest/Lumberjack_Shirt/Lumberjack_Shirt_1_Brown.png', 'Legs/OG_Pants/Pants_1_Brown.png', 'Black'),
                             hat=('faixa', (90, 90, 100), None))),
    'npc_mercador': (1, dict(layers=outfit('Chest/Royal_Shirt/Royal_Shirt_1_Green.png', 'Legs/Royal_Pants/Royal_Pants_1_Green.png', 'Brown'),
                             hat=('gorro', (170, 50, 60), GOLD))),
    'npc_anciao': (3, dict(layers=outfit('Chest/Farmer_Shirt/Farmer_Shirt_1_White_and_Brown.png', 'Legs/Farmer_Pants/Farmer_Pants_1_White_and_Brown.png', 'Brown'))),
    'npc_mineiro': (5, dict(layers=outfit('Chest/Lumberjack_Shirt/Lumberjack_Shirt_1_Orange.png', 'Legs/OG_Pants/Pants_1_Blue.png', 'Black'),
                            hat=('elmo', (220, 180, 60), (250, 230, 140)))),
    'npc_bardo': (0, dict(layers=outfit('Chest/Royal_Shirt/Royal_Shirt_1_Red.png', 'Legs/Royal_Pants/Royal_Pants_1_Black.png', 'Red'),
                          hat=('gorro', (200, 60, 70), GOLD))),
}

def main():
    if not CF.exists():
        sys.exit(f'Pacote Cute Fantasy não encontrado em {CF} (compre em kenmi-art.itch.io e extraia ali).')
    OUT.mkdir(parents=True, exist_ok=True)
    base = load('Player_Base/Player_Base_animations.png')
    jobs = [(f'{cid}_{s}', s, look) for cid, look in LOOKS.items() for s in range(len(SKINS))]
    jobs += [(nid, s, look) for nid, (s, look) in NPCS.items()]
    for name, s, look in jobs:
        layers = [recolor(load(p), s) for p in look['layers']]  # roupas também trazem mãos (pele)
        Image.fromarray(build(s, look, base, layers)).save(OUT / f'{name}.png', optimize=True)
    (OUT / 'manifest.json').write_text(json.dumps({'frame': F, 'cols': COLS, 'anims': ORDER, 'sheets': [j[0] for j in jobs]}))
    (OUT / 'CREDITS.md').write_text('Corpo, roupas, armas e animações: Cute Fantasy RPG — Kenmi (https://kenmi-art.itch.io/). '
                                    'Licença paga, sem redistribuição. Cabeças de porquinho e chapéus: arte própria.\n')
    print(f'{len(jobs)} folhas em {OUT}')

if __name__ == '__main__':
    main()
