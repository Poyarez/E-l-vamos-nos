"""Camadas de armadura do Cute Fantasy RPG (Kenmi, licença paga, SEM redistribuição) alinhadas aos porquinhos.

Cada peça do pacote (peito, pernas, sapatos) vira uma folha com a MESMA grade das folhas dos porquinhos
(quadros 64x64, 8 colunas, mesmas linhas), esticada igual ao corpo do porquinho, para o jogo empilhar em cima do corpo.
Grava client/public/cf/gear/<chave>.png, cf/gear.json (lista de chaves) e cf/tools.png (ícones de ferramentas/armas).
Uso: python3 tools/build_cf_gear.py   (depois de build_cf_pigs.py)
"""
import json
import pathlib
import shutil
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_cf_pigs as B

PLAYER = B.CF
ICONS = B.ROOT / 'vendor/cute_fantasy/Cute_Fantasy/Cute_Fantasy/Icons/Outline/Tool_Icons_Outline.png'
OUT = B.OUT / 'gear'
# (pasta, prefixo do arquivo, chave)
FAMILIES = [
    ('Chest/Farmer_Shirt', 'Farmer_Shirt_1_', 'farmer_shirt'), ('Chest/Lumberjack_Shirt', 'Lumberjack_Shirt_1_', 'lumber_shirt'),
    ('Chest/OG_Shirt', 'Shirt_1_', 'og_shirt'), ('Chest/Plate_Chest', 'Plate_Chest_', 'plate_chest'), ('Chest/Royal_Shirt', 'Royal_Shirt_1_', 'royal_shirt'),
    ('Legs/Farmer_Pants', 'Farmer_Pants_1_', 'farmer_pants'), ('Legs/OG_Pants', 'Pants_1_', 'og_pants'),
    ('Legs/Plate_Legs', 'Plate_Legs_', 'plate_legs'), ('Legs/Royal_Pants', 'Royal_Pants_1_', 'royal_pants'),
    ('Feet', 'Shoes_1_', 'shoes'),
]

# paletas: luz, tom médio, sombra, destaque. 0-5 = tiers; 6-12 = armaduras especiais
PALS = [
    ((236, 178, 108), (192, 122, 62), (120, 70, 40), (255, 224, 130)),    # 0 bronze
    ((214, 222, 234), (150, 162, 178), (88, 98, 116), (255, 255, 255)),   # 1 ferro
    ((150, 196, 255), (80, 130, 222), (40, 70, 142), (205, 232, 255)),    # 2 aço azul
    ((255, 140, 140), (204, 62, 72), (120, 30, 46), (255, 214, 120)),     # 3 carmim
    ((255, 238, 150), (240, 192, 62), (170, 116, 30), (255, 255, 214)),   # 4 ouro
    ((214, 156, 255), (150, 82, 222), (82, 42, 142), (120, 255, 204)),    # 5 místico
    ((170, 226, 120), (96, 168, 70), (50, 100, 50), (255, 230, 120)),     # 6 sapo
    ((190, 245, 255), (96, 200, 235), (50, 120, 170), (255, 255, 255)),   # 7 cristal
    ((130, 110, 170), (74, 60, 112), (36, 28, 66), (190, 140, 255)),      # 8 sombria
    ((200, 70, 60), (120, 30, 40), (50, 14, 24), (255, 160, 60)),         # 9 demônio
    ((120, 220, 200), (60, 150, 150), (30, 90, 100), (230, 255, 200)),    # 10 escamas
    ((255, 250, 232), (226, 212, 170), (160, 140, 96), (255, 210, 90)),   # 11 templo
    ((220, 240, 255), (150, 190, 235), (90, 120, 180), (255, 255, 255)),  # 12 espiritual
    ((140, 176, 216), (70, 100, 150), (34, 50, 86), (255, 224, 130)),     # 13 estilo Bastião (aço azul pesado)
    ((220, 80, 80), (130, 28, 40), (40, 12, 20), (255, 200, 80)),         # 14 estilo Fúria (carmim e preto)
    ((190, 130, 255), (110, 60, 200), (50, 30, 110), (90, 240, 255)),     # 15 estilo Arcano (roxo e ciano)
    ((160, 200, 110), (96, 140, 70), (54, 78, 44), (230, 200, 120)),      # 16 estilo Ágil (verde e couro)
]
STYLE0 = 13
MATS = ['tecido', 'couro', 'malha', 'placa']
OUTLINE = (22, 12, 32)
BROWN = (150, 104, 62)

def pal_for(mat, idx):
    l, m, d, a = PALS[idx]
    mix = lambda c, t, k: tuple(int(c[i] * (1 - k) + t[i] * k) for i in range(3))
    if mat == 'couro': l, m, d = mix(l, BROWN, .5), mix(m, BROWN, .55), mix(d, (70, 44, 28), .5)
    if mat == 'tecido': l, m, d = mix(l, (255, 255, 255), .3), mix(m, (255, 255, 255), .15), d
    return l, m, d, a

def shift(m, dy, dx):
    o = np.zeros_like(m)
    H, W = m.shape
    o[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = m[max(0, -dy):H + min(0, -dy), max(0, -dx):W + min(0, -dx)]
    return o
def erode(m): return m & shift(m, 1, 0) & shift(m, -1, 0) & shift(m, 0, 1) & shift(m, 0, -1)
def dilate(m): return m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)

def shape(a, part, mat, idx, vi, y0, y1, x0, x1):
    """Muda a SILHUETA (não só a cor): cada material e cada estilo acrescenta ou tira volume da peça."""
    cx = (x0 + x1) // 2
    st = idx - STYLE0 if idx >= STYLE0 else None
    def put(y, x):
        if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]: a[y, x] = True
    def row(y, xa, xb):
        for x in range(xa, xb + 1): put(y, x)
    if part == 'h':
        if st == 1:    # Fúria: chifres
            for k in range(4):
                for w in range(3 - k // 2 if k < 4 else 1):
                    put(y0 - 1 - k, x0 - 1 - k // 2 + w); put(y0 - 1 - k, x1 + 1 + k // 2 - w)
        elif st == 0:  # Bastião: elmo de cume alto
            for k in range(3): row(y0 - 1 - k, cx - 1, cx)
        elif st == 2:  # Arcano: capuz pontudo de mago
            for k in range(6): row(y0 - 1 - k, cx - 2 + k // 2, cx + 1 - k // 2)
        elif st == 3:  # Ágil: tiara com ponta caída
            a[y0 + 2:, :] = False
            for k in range(1, 4): put(y0 + 1 + k // 2, x1 + k)
        elif mat == 'placa' and idx >= 2:  # placas: crista
            for k in range(2): row(y0 - 1 - k, cx, cx)
        elif mat == 'tecido':  # tecido: chapéu de ponta curta
            for k in range(3): row(y0 - 1 - k, cx - 1 + k // 2, cx + (1 - k // 2) - 1)
        elif mat == 'malha':   # malha: gorjal caindo nas laterais
            for k in range(1, 4): put(y0 + (y1 - y0) // 2 + k, x0); put(y0 + (y1 - y0) // 2 + k, x1)
        elif mat == 'couro':   # couro: capuz que desce até as bochechas
            for k in range(1, 5): put(y0 + (y1 - y0) // 2 + k, x0 - 1); put(y0 + (y1 - y0) // 2 + k, x1 + 1)
    elif part == 's':
        if st == 1:    # Fúria: espinhos
            for k in range(4):
                for w in range(2 if k < 3 else 1): put(y0 - 1 - k, x0 - 1 + w); put(y0 - 1 - k, x1 + 1 - w)
        elif st == 0:  # Bastião: espaldares redondos enormes
            for yy in range(y0 - 2, y0 + 5): row(yy, x0 - 3, x0 + 2); row(yy, x1 - 2, x1 + 3)
        elif st == 2:  # Arcano: cristais flutuando
            for k in range(5): put(y0 - 2 - k, x0); put(y0 - 2 - k, x1)
        elif st == 3:  # Ágil: só uma tira fina
            a[y0 + 2:, :] = False
        elif mat == 'placa': row(y0 - 1, x0 - 2, x0 + 1); row(y0 - 1, x1 - 1, x1 + 2)
    elif part == 'c':
        if st == 0:    # Bastião: tabardo
            for yy in range(y1 + 1, y1 + 5): row(yy, cx - 2, cx + 1)
        elif st == 1:  # Fúria: barra serrilhada
            for x in range(x0, x1 + 1, 2): put(y1 + 1, x); put(y1 + 2, x)
        elif st == 2:  # Arcano: túnica longa
            for yy in range(y1 + 1, y1 + 5): row(yy, x0 - 1 + (yy - y1) // 3, x1 + 1 - (yy - y1) // 3)
        elif st == 3:  # Ágil: cai a barra, cinto curto
            a[y1 - 1:, :] = False
        elif mat == 'tecido':
            for yy in range(y1 + 1, y1 + 4): row(yy, x0 - 1, x1 + 1)       # saia de manto
        elif mat == 'malha':
            for x in range(x0, x1 + 1): put(y1 + 1, x)
            for x in range(x0, x1 + 1, 2): put(y1 + 2, x)               # barra de malha
        elif mat == 'placa':
            for yy in (y1 + 1, y1 + 2):
                row(yy, x0, cx - 1); row(yy, cx + 1, x1)                 # faldões com fresta
        elif mat == 'couro':
            for yy in range(y0, y0 + 2): put(yy, x0 - 1); put(yy, x1 + 1)  # gola alta

def paint(fr, part, mat, idx, vi):
    """Pinta a peça por cima da máscara do pacote: contorno, bisel de luz/sombra, textura do material, ombreiras e cinto."""
    a = fr[..., 3] > 0
    if part in ('c', 's'): a = dilate(a)  # peito/ombros mais volumosos
    if a.sum() < 8: return
    ys, xs = np.where(a); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); cx = (x0 + x1) // 2
    shape(a, part, mat, idx, vi, y0, y1, x0, x1)
    ys, xs = np.where(a); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    L, M, D, A = pal_for(mat, idx)
    if part == 'c' and vi != 1 and y0 > 3:  # ombreiras nos cantos de cima
        for sx in (x0 - 1, x1 - 1):
            for dy, dx in [(-1, 0), (-1, 1), (0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (1, 2), (0, -1) if sx < cx else (0, 3)]:
                yy, xx = y0 + dy, sx + dx
                if 0 <= xx < 64: a[yy, xx] = True
    e1 = erode(a); e2 = erode(e1)
    out = np.zeros_like(fr)
    out[a] = OUTLINE + (255,)
    ring = e1 & ~e2
    for y, x in zip(*np.where(e1)):
        top_left = not a[y - 2, x] or not a[y, x - 2]
        c = M
        if ring[y, x]: c = L if top_left else D
        elif mat == 'placa':
            if (y - y0) % 4 == 3: c = D
            elif (y - y0) % 4 == 1 and (x - x0) % 5 == 2: c = A  # rebites
            elif x < cx - 2 and (y - y0) % 4 == 0: c = L
        elif mat == 'malha': c = D if (x + y) % 2 == 0 else M
        elif mat == 'couro':
            if x == cx and y % 2 == 0: c = A  # costura central
            elif (y - y0) % 6 == 5: c = D
        else:  # tecido: dobras
            if (x - x0) % 5 == 0: c = D
            elif (x - x0) % 5 == 1: c = L
        if idx >= STYLE0 and not ring[y, x]:  # detalhes de estilo
            st, ry, rx = idx - STYLE0, y - y0, x - x0
            if st == 0 and (ry % 3 == 0 and part == 'c') or (st == 0 and rx % 6 == 0 and ry % 3 == 1): c = D if st == 0 and ry % 3 == 0 else A  # faixas e rebites grossos
            elif st == 1 and (rx + ry) % 6 == 0: c = D  # listras diagonais escuras
            elif st == 1 and ry == 0 and rx % 3 == 0: c = A  # pontas
            elif st == 2 and (x == cx or (ry % 5 == 4 and rx % 2 == 0)): c = A  # runas brilhantes
            elif st == 3 and abs((x - cx) - (ry - 3)) <= 0 and part == 'c': c = BROWN  # tira diagonal
            elif st == 3 and rx % 4 == 0 and part != 'c': c = BROWN
        out[y, x] = c + (255,)
    if part == 'c' and idx == STYLE0 + 1:  # Fúria: espinhos nos ombros
        for sx in (x0 - 1, x1):
            for dy in (-2, -1):
                if 0 <= y0 + dy and 0 <= sx < 64: out[y0 + dy, sx] = OUTLINE + (255,); 
            if 0 <= sx < 64 and y0 >= 2: out[y0 - 1, sx] = A + (255,)
    if part == 'c' and vi == 0 and idx >= STYLE0 and y1 - y0 > 7:  # emblema do estilo no peito
        ey = y0 + 3
        EM = {0: [(0,-1),(0,0),(0,1),(1,0),(2,0),(-1,0)],  # Bastião: cruz de escudo
              1: [(0,-1),(0,1),(1,-1),(1,1),(2,0),(1,0)],  # Fúria: presas
              2: [(-1,0),(0,-1),(0,0),(0,1),(1,0),(2,0)],  # Arcano: gema
              3: [(0,-1),(0,1),(1,0),(2,-1),(2,1)]}        # Ágil: X
        for dy, dx in EM[idx - STYLE0]:
            yy, xx = ey + dy, cx + dx
            if a[yy, xx] and 0 <= xx < 64:
                out[yy, xx] = (L if (dx + dy) % 2 else A) + (255,)
        if idx - STYLE0 == 2: out[ey, cx] = (255, 255, 255, 255)
    if part == 'c' and y1 - y0 > 5:  # cinto com fivela
        for x in range(x0 + 1, x1):
            if a[y1 - 2, x]: out[y1 - 2, x] = (70, 44, 28, 255)
        if vi != 2: out[y1 - 2, cx] = A + (255,); out[y1 - 2, cx + 1] = A + (255,)
    if part == 'b':  # cano da bota
        for x in range(x0 + 1, x1):
            if a[y0, x]: out[y0, x] = L + (255,)
    fr[:] = out

def cut(fr, part):
    """Ombreiras (cantos de cima do peito) e cinto (faixa de baixo), tirados da máscara do peito."""
    a = fr[..., 3] > 0
    if a.sum() < 8: return
    ys, xs = np.where(a); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); cx = (x0 + x1) // 2
    keep = np.zeros_like(a)
    if part == 'h':  # só a calota: o focinho do porquinho continua à mostra
        keep[y0:y0 + max(3, int((y1 - y0) * 0.5)), :] = True
    elif part == 's':
        keep[y0:y0 + 6, :] = True
        keep[:, cx - 2:cx + 3] = False
    else:
        keep[max(y1 - 3, 0):y1 - 1, :] = True
    fr[~(a & keep), 3] = 0

HANDS = {}  # índice do quadro -> [x, y] da mão que segura a arma (pixels do quadro 64x64)

def gear_sheet(layer, base, part="", mat="", idx=0, rec=False):
    """Mesma montagem de B.build, só com a peça: tira a pele humana, estica e aplica a pancinha."""
    if part != 'g':  # luvas usam a própria mão (pele) como máscara
        for src in B.HUMAN:
            layer[(layer[..., :3] == src).all(-1) & (layer[..., 3] > 0), 3] = 0
    sheet = np.zeros((len(B.ORDER) * 4 * B.F, B.COLS * B.F, 4), np.uint8)
    for ai, name in enumerate(B.ORDER):
        rows, n, _ = B.SRC[name]
        for vi, r in enumerate(rows):
            for k in range(n):
                c = B.KO_COL if name == 'ko' else k
                fr = B.cell(layer, r, c).copy()
                y, x = B.head_box(B.cell(base, r, c))
                if name != 'ko':
                    fr, sh = B.stretch(fr, y); y -= sh
                    if B.BELLY: B.belly(fr, y + 12, x + 5 + (vi == 1))
                    if rec:
                        ys, xs = np.where(fr[..., 3] > 0)
                        for d in {0: ['down'], 2: ['up'], 1: ['right', 'left']}[vi]:
                            if len(xs) and d != 'up':
                                m = xs if d != 'left' else 63 - xs  # espelha para 'left'
                                sel = m >= np.median(m) if d != 'down' else m >= 32
                                if sel.any(): HANDS[(ai * 4 + B.OUT_DIRS.index(d)) * B.COLS + k] = [round(float(m[sel].mean() if d != 'left' else 63 - m[sel].mean()), 1), round(float(ys[sel].mean()), 1)]
                    if part in ('s', 't', 'h'): cut(fr, part)
                    if part: paint(fr, part, mat, idx, vi)
                for d in {0: ['down'], 2: ['up'], 1: ['right', 'left']}[vi]:
                    f2 = fr[:, ::-1] if d == 'left' else fr
                    R = ai * 4 + B.OUT_DIRS.index(d)
                    sheet[R * B.F:(R + 1) * B.F, k * B.F:(k + 1) * B.F] = f2
    return sheet

def main():
    if not B.CF.exists(): sys.exit('Pacote Cute Fantasy não encontrado (veja build_cf_pigs.py).')
    shutil.rmtree(OUT, ignore_errors=True); OUT.mkdir(parents=True, exist_ok=True)
    base = B.load('Player_Base/Player_Base_animations.png')
    masks = {'h': 'Head/Plate_Helmet_1/Plate_Helmet_1_Iron.png', 'g': 'Hands/Hands_1_Bare.png', 's': 'Chest/Plate_Chest/Plate_Chest_Iron.png', 't': 'Chest/Plate_Chest/Plate_Chest_Iron.png', 'c': 'Chest/Plate_Chest/Plate_Chest_Iron.png', 'l': 'Legs/Plate_Legs/Plate_Legs_Iron.png', 'b': 'Feet/Shoes_1_Black.png'}
    keys = []
    for part, f in masks.items():
        for mat in MATS:
            # peito/pernas: tiers 0-5 (+ especiais 6-12 só no peito); botas: só tiers
            for idx in ([*range(6), *range(STYLE0, STYLE0 + 4)] if part != 'c' else range(len(PALS))):
                if part == 'b' and mat != 'couro': continue
                key = f'{part}_{mat}_{idx}'
                Image.fromarray(gear_sheet(B.load(f), base, part, mat, idx)).save(OUT / f'{key}.png', optimize=True)
                keys.append(key)
    gear_sheet(B.load(masks['g']), base, 'g', 'couro', 0, True)  # só para medir onde fica a mão em cada quadro
    (B.OUT / 'hands.json').write_text(json.dumps(HANDS))
    (B.OUT / 'gear.json').write_text(json.dumps(keys))
    shutil.copy(ICONS, B.OUT / 'tools.png')
    print(f'{len(keys)} camadas em {OUT}')

if __name__ == '__main__':
    main()
