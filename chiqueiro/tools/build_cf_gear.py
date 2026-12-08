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

def gear_sheet(layer, base):
    """Mesma montagem de B.build, só com a peça: tira a pele humana, estica e aplica a pancinha."""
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
                for d in {0: ['down'], 2: ['up'], 1: ['right', 'left']}[vi]:
                    f2 = fr[:, ::-1] if d == 'left' else fr
                    R = ai * 4 + B.OUT_DIRS.index(d)
                    sheet[R * B.F:(R + 1) * B.F, k * B.F:(k + 1) * B.F] = f2
    return sheet

def main():
    if not B.CF.exists(): sys.exit('Pacote Cute Fantasy não encontrado (veja build_cf_pigs.py).')
    OUT.mkdir(parents=True, exist_ok=True)
    base = B.load('Player_Base/Player_Base_animations.png')
    keys = []
    for folder, prefix, fam in FAMILIES:
        for p in sorted((PLAYER / folder).glob(f'{prefix}*.png')):
            key = f'{fam}_{p.stem[len(prefix):].lower()}'
            Image.fromarray(gear_sheet(B.load(f'{folder}/{p.name}'), base)).save(OUT / f'{key}.png', optimize=True)
            keys.append(key)
    (B.OUT / 'gear.json').write_text(json.dumps(keys))
    shutil.copy(ICONS, B.OUT / 'tools.png')
    print(f'{len(keys)} camadas em {OUT}')

if __name__ == '__main__':
    main()
