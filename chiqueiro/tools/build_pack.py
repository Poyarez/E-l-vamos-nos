"""Monta os assets do jogo a partir do pacote gratuito Ninja Adventure (CC0, pixel-boy e AAA).

- Os 10 aventureiros nascem do porquinho do pacote ("Pig"): chapéus de classe desenhados à mão
  pixel a pixel no estilo do pacote, roupa recolorida na cor da classe e 6 cores de pelo.
- Copia só o que o jogo usa (tiles, monstros, efeitos, itens, músicas) para client/public/pack/.

Uso: python3 tools/build_pack.py "/caminho/Ninja Adventure - Asset Pack"
"""
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'client' / 'public' / 'pack'
F = 24          # quadro final (o porco tem 16px; sobra espaço para chapéu e chifres)
PAD = 4         # margem do quadro de 16 dentro do de 24 (horizontal); vertical: 8 em cima
DIRS = 4        # baixo, cima, esquerda, direita (ordem do pacote)

# ---------- paletas ----------
SKIN_BASE = [(242, 173, 125), (207, 115, 109), (252, 226, 202)]
SKINS = [
    [(242, 173, 125), (207, 115, 109), (252, 226, 202)],  # Pêssego (original)
    [(246, 166, 176), (212, 112, 130), (255, 218, 224)],  # Rosado
    [(234, 128, 150), (186, 82, 110), (252, 196, 208)],   # Rosa-choque
    [(214, 160, 110), (168, 108, 78), (240, 212, 170)],   # Caramelo
    [(150, 106, 86), (108, 72, 60), (192, 152, 126)],     # Javali
    [(250, 214, 205), (218, 168, 164), (255, 242, 236)],  # Leitão
]
PANTS = (200, 150, 107)   # short do porco original → cor da classe
SHOES = (78, 72, 74)
K = (20, 27, 27)          # contorno do pacote

def hx(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

# ---------- chapéus (frente e perfil olhando para a direita) ----------
HATS = {
    'guerreiro': ({'W': '#efe3c4', 'G': '#8f8aa0', 'L': '#c9c4d6', 'Y': '#E9B95E'}, [
        "K..........K",
        "WK..KKKK..KW",
        ".WKKLLGGKKW.",
        "..KLLGGGGK..",
        "..KGGGGGGK..",
        ".KYYYYYYYYK.",
        ".KKKKKKKKKK.",
    ], [
        "..K.........",
        ".KWK.KKKK...",
        ".KWKKLLGGK..",
        "..KKLGGGGGK.",
        "..KGGGGGGGK.",
        ".KYYYYYYYYYK",
        ".KKKKKKKKKKK",
    ]),
    'paladino': ({'W': '#ffffff', 'Y': '#E9B95E', 'L': '#fff3c4', 'O': '#f6dc9c'}, [
        "WK........KW",
        "WWK.KKKK.KWW",
        ".WKKYLYYKKW.",
        "..KYLYYYYK..",
        "..KYYYYYYK..",
        ".KOOOOOOOOK.",
        ".KKKKKKKKKK.",
    ], [
        "WK..........",
        "WWK.KKKK....",
        ".WKKLYYYK...",
        "..KYYYYYYK..",
        "..KYYYYYYYK.",
        ".KOOOOOOOOOK",
        ".KKKKKKKKKKK",
    ]),
    'cacador': ({'R': '#d9503d', 'G': '#5d8f5e', 'L': '#8fbf7a', 'D': '#3d5f47'}, [
        "........RK..",
        ".......RRK..",
        "....KKKRK...",
        "..KKGGGGKK..",
        ".KGLGGGGGGK.",
        "KDDDDDDDDDDK",
        "KKKKKKKKKKKK",
    ], [
        "RK..........",
        "RRK.........",
        ".RRKKKKK....",
        "..KGLGGGGK..",
        "..KGGGGGGGK.",
        ".KDDDDDDDDDK",
        ".KKKKKKKKKKK",
    ]),
    'ladino': ({'P': '#4a3f63', 'L': '#6a5f86'}, [
        "...KKKKKK...",
        "..KPPPPPPK..",
        ".KPLPPPPPPK.",
        "KPPPPPPPPPPK",
        "KPPK....KPPK",
        "KPK......KPK",
        "KK........KK",
    ], [
        "...KKKKK....",
        "..KPPPPPK...",
        ".KPLPPPPPK..",
        "KPPPPPPPPPK.",
        "KPPPPPPK....",
        "KPPPPK......",
        "KPPK........",
    ]),
    'sacerdote': ({'W': '#f7f0dc', 'L': '#ffffff', 'Y': '#E9B95E', 'H': '#ffe08a'}, [
        "..HHHHHHHH..",
        "............",
        "...KKKKKK...",
        "..KWWWWWWK..",
        ".KWLWWWWWWK.",
        "KWWWWYWWWWWK",
        "KWWK....KWWK",
        "KWK......KWK",
    ], [
        "..HHHHHHHH..",
        "............",
        "...KKKKKK...",
        "..KWWWWWWK..",
        ".KWLWWWWWWK.",
        "KWWWWWWWWWK.",
        "KWWWWWK.....",
        "KWWWK.......",
    ]),
    'xama': ({'B': '#efe3c4', 'L': '#ffffff', 'T': '#6fb2c9'}, [
        "K..........K",
        "BK........KB",
        ".BKKKKKKKKB.",
        ".KBLBBBBBBK.",
        "KBBKKBBKKBBK",
        "KBBBBBBBBBBK",
        ".KTKKKKKKTK.",
    ], [
        ".K..........",
        "BK..........",
        ".BKKKKKK....",
        ".KBLBBBBBK..",
        "KBBBBBKKBBK.",
        "KBBBBBBBBBBK",
        ".KTKKKKKKKK.",
    ]),
    'mago': ({'N': '#2f3f66', 'Y': '#E9B95E', 'D': '#1f2a44', 'L': '#4a5f8f'}, [
        ".....KK.....",
        "....KNNK....",
        "....KLNK....",
        "...KNNNNK...",
        "...KNYNNK...",
        "..KNNNNNNK..",
        "..KYYYYYYK..",
        "KKNNNNNNNNKK",
        "KDDDDDDDDDDK",
        ".KKKKKKKKKK.",
    ], [
        "KK..........",
        "KNK.........",
        ".KNKK.......",
        "..KLNK......",
        "..KNNNK.....",
        "..KNYNNK....",
        "..KYYYYYK...",
        "KKNNNNNNNKK.",
        "KDDDDDDDDDDK",
        ".KKKKKKKKKK.",
    ]),
    'bruxo': ({'X': '#2b2233', 'P': '#77618E', 'L': '#9c86b5', 'G': '#7fd36b'}, [
        ".K........K.",
        "KXK......KXK",
        ".KXKKKKKKXK.",
        "..KPPPPPPK..",
        ".KPLPPPPPPK.",
        "KPPPPGPPPPPK",
        "KPPK....KPPK",
        "KPK......KPK",
    ], [
        "....K.......",
        "...KXK......",
        "...KXKKKK...",
        "..KPPPPPPK..",
        ".KPLPPPPPPK.",
        "KPPPPPPPPPK.",
        "KPPPPPPK....",
        "KPPPK.......",
    ]),
    'druida': ({'B': '#8a5a33', 'L': '#8fc36a', 'G': '#5d8a52', 'F': '#f29bb2'}, [
        "K.K......K.K",
        "KBK......KBK",
        ".KBK....KBK.",
        ".KBKKKKKKBK.",
        "..KBBBBBBK..",
        ".KLLFLLLLLK.",
        "KLGLGLGLGLGK",
        ".KKKKKKKKKK.",
    ], [
        "..K.K.......",
        "..KBK.K.....",
        "...KBKBK....",
        "...KBBK.....",
        "....KBK.....",
        ".KLLFLLLLLK.",
        "KLGLGLGLGLGK",
        ".KKKKKKKKKK.",
    ]),
    'monge': ({'R': '#c8463a', 'Y': '#E9B95E'}, [
        "KKKKKKKKKKKK",
        "KRRRRYRRRRRK",
        "KKKKKKKKKKKK",
    ], [
        "..KKKKKKKKKK",
        "KKRRRRRRRRRK",
        "KRRKKKKKKKKK",
        "KRK.........",
        ".K..........",
    ]),
}
HOODS = {'ladino', 'sacerdote', 'bruxo', 'npc_anciao'}  # costas do capuz são fechadas
# quanto o chapéu desce sobre a cabeça (linhas abaixo do topo das orelhas)
DEPTH = {'monge': 5, 'mago': 4}

CLASS_COLORS = {  # roupa (short) de cada classe
    'guerreiro': '#B94F3D', 'paladino': '#F4E5BD', 'cacador': '#547F75', 'ladino': '#3a3347', 'sacerdote': '#f7f0dc',
    'xama': '#2f5f7a', 'mago': '#283653', 'bruxo': '#77618E', 'druida': '#6b8f4e', 'monge': '#E9B95E',
}

def variant(base, colors=None, drop=None):
    pal, front, side = HATS[base]
    pal = dict(pal, **(colors or {}))
    if drop:  # remove partes (ex.: chifres) trocando a letra por transparente
        front = [r.replace(drop, '.') for r in front]
        side = [r.replace(drop, '.') for r in side]
    return pal, front, side

NPCS = {
    'npc_guarda': (variant('guerreiro', drop='W'), '#283653'),
    'npc_ferreira': (variant('monge', {'R': '#4a9ab5'}), '#7a4a2a'),
    'npc_mercador': (variant('cacador', {'G': '#B94F3D', 'L': '#d9705c', 'D': '#7a2f24', 'R': '#E9B95E'}), '#547F75'),
    'npc_anciao': (variant('ladino', {'P': '#8a5a33', 'L': '#a87448'}), '#77618E'),
    'npc_mineiro': (variant('paladino', {'Y': '#E9B95E', 'O': '#b98a3a'}, drop='W'), '#8f8aa0'),
    'npc_bardo': (variant('cacador', {'G': '#77618E', 'L': '#9c86b5', 'D': '#3d2f52'}), '#B94F3D'),
}

def grid_img(rows, pal, fill_hood=False):
    h, w = len(rows), max(len(r) for r in rows)
    a = np.zeros((h, w, 4), np.uint8)
    main = next(iter(pal.values()))
    for y, row in enumerate(rows):
        row = row.ljust(w, '.')
        if fill_hood:  # nas costas, o rosto do capuz vira tecido
            cells = [i for i, c in enumerate(row) if c != '.']
            if cells:
                row = ''.join(('P' if (c == '.' and cells[0] < i < cells[-1]) else c) for i, c in enumerate(row))
        for x, c in enumerate(row):
            if c == '.':
                continue
            col = K if c == 'K' else hx(main if c == 'P' and 'P' not in pal else pal[c])
            a[y, x] = (*col, 255)
    return a

def paste(dst, src, x, y):
    h, w = src.shape[:2]
    for j in range(h):
        for i in range(w):
            if src[j, i, 3] and 0 <= y + j < dst.shape[0] and 0 <= x + i < dst.shape[1]:
                dst[y + j, x + i] = src[j, i]

def recolor(a, mapping):
    out = a.copy()
    for src, dst in mapping.items():
        m = (a[..., 0] == src[0]) & (a[..., 1] == src[1]) & (a[..., 2] == src[2]) & (a[..., 3] > 0)
        out[m, :3] = dst
    return out

def shade(rgb, k):
    return tuple(max(0, min(255, int(c * k))) for c in rgb)

def build_character(pig_dir: Path, hat, outfit_hex, skin):
    """Folha: 4 linhas (baixo, cima, esquerda, direita) x 10 colunas
    (0 parado, 1-4 andar, 5 ataque, 6 pulo, 7 magia, 8 vitória, 9 nocaute)."""
    anim = lambda n: np.asarray(Image.open(pig_dir / 'SeparateAnim' / f'{n}.png').convert('RGBA'))
    idle, walk, atk, jump = anim('Idle'), anim('Walk'), anim('Attack'), anim('Jump')
    sp1, item, dead = anim('Special1'), anim('Item'), anim('Dead')
    cell = lambda img, col, row: img[row * 16:(row + 1) * 16, col * 16:(col + 1) * 16]
    sheet = np.zeros((DIRS * F, 10 * F, 4), np.uint8)
    pal, front, side = hat if hat else (None, None, None)
    outfit = hx(outfit_hex)
    cmap = {SKIN_BASE[i]: skin[i] for i in range(3)}
    cmap[PANTS] = outfit
    cmap[SHOES] = shade(outfit, 0.45)
    for d in range(DIRS):
        frames = [cell(idle, d, 0)] + [cell(walk, d, r) for r in range(4)] + [cell(atk, d, 0), cell(jump, d, 0), cell(sp1, 0, 0), cell(item, 0, 0), cell(dead, 0, 0)]
        for i, f in enumerate(frames):
            canvas = np.zeros((F, F, 4), np.uint8)
            paste(canvas, recolor(f, cmap), PAD, 8)
            if pal and i != 9:
                face_dir = 0 if i in (7, 8) else d
                ys, xs = np.where(f[..., 3] > 0)
                top = ys.min()
                rows = (ys <= top + 5)
                cx = (xs[rows].min() + xs[rows].max()) / 2
                if face_dir in (2, 3):
                    g = grid_img(side, pal)
                    if face_dir == 2:
                        g = g[:, ::-1]
                else:
                    g = grid_img(front, pal, fill_hood=(face_dir == 1 and hat_name(pal) in HOODS))
                depth = DEPTH.get(hat_name(pal), 3)
                paste(canvas, g, int(round(PAD + cx - (g.shape[1] - 1) / 2)), 8 + top + depth - g.shape[0] + 1)
            sheet[d * F:(d + 1) * F, i * F:(i + 1) * F] = canvas
    return Image.fromarray(sheet, 'RGBA')

def hue_shift(path, degrees):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im).copy()
    hsv = np.asarray(im.convert('RGB').convert('HSV')).astype(int)
    m = (hsv[..., 1] > 40) & (a[..., 3] > 0)
    hsv[..., 0] = (hsv[..., 0] + int(degrees / 360 * 255)) % 256
    rgb = np.asarray(Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB'))
    a[m, :3] = rgb[m]
    Image.fromarray(a, 'RGBA').save(path)

_names = {}
def hat_name(pal):
    return _names.get(id(pal))

def main():
    pack = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/na/x/Ninja Adventure - Asset Pack')
    if OUT.exists():
        shutil.rmtree(OUT)
    for sub in ('chars', 'tiles', 'monsters', 'fx', 'items', 'audio'):
        (OUT / sub).mkdir(parents=True)
    pig = pack / 'Actor' / 'Character' / 'Pig'

    for cid, color in CLASS_COLORS.items():
        hat = HATS[cid]
        _names[id(hat[0])] = cid
        for s, skin in enumerate(SKINS):
            build_character(pig, hat, color, skin).save(OUT / 'chars' / f'{cid}_{s}.png')
    for nid, (hat, color) in NPCS.items():
        _names[id(hat[0])] = nid
        build_character(pig, hat, color, SKINS[(len(nid) * 7) % 6]).save(OUT / 'chars' / f'{nid}.png')
    shutil.copy(pig / 'Faceset.png', OUT / 'chars' / 'faceset.png')

    copies = {
        'tiles/floor.png': 'Backgrounds/Tilesets/TilesetFloor.png',
        'tiles/nature.png': 'Backgrounds/Tilesets/TilesetNature.png',
        'tiles/house.png': 'Backgrounds/Tilesets/TilesetHouse.png',
        'monsters/slime.png': 'Actor/Monster/Slime/Slime.png',
        'monsters/mushroom.png': 'Actor/Monster/Mushroom/mushroom.png',
        'monsters/giantslime_idle.png': 'Actor/Boss/GiantSlime/Idle.png',
        'monsters/giantslime_hit.png': 'Actor/Boss/GiantSlime/Hit.png',
        'fx/slash.png': 'FX/Slash/SpriteSheetSlash01.png',
        'fx/arc.png': 'FX/Slash/SpriteSheetArc.png',
        'fx/fireball.png': 'FX/Projectile/Fireball.png',
        'fx/energyball.png': 'FX/Projectile/EnergyBall.png',
        'fx/arrow.png': 'FX/Projectile/Arrow.png',
        'fx/thunder.png': 'FX/Elemental/Thunder/SpriteSheet.png',
        'fx/plant.png': 'FX/Elemental/Plant/SpriteSheet.png',
        'fx/explosion.png': 'FX/Elemental/Explosion/SpriteSheet.png',
        'fx/smoke.png': 'FX/Smoke/Smoke/SpriteSheet.png',
        'fx/aura.png': 'FX/Magic/Aura/SpriteSheet.png',
        'fx/spirit.png': 'FX/Magic/Spirit/SpriteSheet.png',
        'fx/leaf.png': 'FX/Particle/Leaf.png',
        'fx/spark.png': 'FX/Particle/Spark.png',
        'items/potion.png': 'Items/Potion/LifePot.png',
        'items/coin.png': 'Items/Treasure/GoldCoin.png',
        'audio/village.ogg': 'Audio/Musics/36 - Village.ogg',
        'audio/forest.ogg': 'Audio/Musics/37 - Dark Forest.ogg',
    }
    for w in ('Sword', 'Hammer', 'Sai', 'Stick', 'Club', 'MagicWand', 'Book', 'Lance', 'Pickaxe'):
        copies[f'items/{w.lower()}.png'] = f'Items/Weapons/{w}/SpriteInHand.png'
    copies['items/bow.png'] = 'Items/Weapons/Bow/Sprite.png'
    for dst, src in copies.items():
        shutil.copy(pack / src, OUT / dst)
    # Lodinho é verde: gira o matiz do slime azul do pacote
    for name in ('slime.png', 'giantslime_idle.png', 'giantslime_hit.png'):
        hue_shift(OUT / 'monsters' / name, -95 if name == 'slime.png' else -60)
    shutil.copy(pack / 'LICENSE.txt', OUT / 'LICENSE-CC0.txt')
    (OUT / 'CREDITS.md').write_text('Ninja Adventure Asset Pack — pixel-boy e AAA (CC0). https://pixel-boy.itch.io/ninja-adventure-asset-pack\n'
                                    'Porquinhos de classe: derivados do personagem "Pig" do pacote, com chapéus e roupas desenhados para o Chiqueiro RPG Idle.\n')
    print('ok', sum(1 for _ in OUT.rglob('*.*')), 'arquivos')

if __name__ == '__main__':
    main()
