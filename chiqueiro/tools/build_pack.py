"""Copia do pacote gratuito Ninja Adventure (CC0, pixel-boy e AAA) só o que o jogo usa:
tiles da vila e do bosque, monstros, efeitos, poção, moeda e músicas — com cores mais vivas.
Os personagens vêm do LPC (ver tools/build_lpc.py).

Uso: python3 tools/build_pack.py "/caminho/Ninja Adventure - Asset Pack"
"""
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'client' / 'public' / 'pack'


def hue_shift(path, degrees):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im).copy()
    hsv = np.asarray(im.convert('RGB').convert('HSV')).astype(int)
    m = (hsv[..., 1] > 40) & (a[..., 3] > 0)
    hsv[..., 0] = (hsv[..., 0] + int(degrees / 360 * 255)) % 256
    rgb = np.asarray(Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB'))
    a[m, :3] = rgb[m]
    Image.fromarray(a, 'RGBA').save(path)


def vivid(path, sat, con):
    im = Image.open(path).convert('RGBA')
    rgb = ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(con)
    Image.fromarray(np.dstack([np.asarray(rgb), np.asarray(im)[..., 3]]), 'RGBA').save(path)


def main():
    pack = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/na/x/Ninja Adventure - Asset Pack')
    if OUT.exists():
        shutil.rmtree(OUT)
    for sub in ('tiles', 'monsters', 'fx', 'items', 'audio'):
        (OUT / sub).mkdir(parents=True)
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
    for dst, src in copies.items():
        shutil.copy(pack / src, OUT / dst)
    # Lodinho é verde: gira o matiz do slime azul do pacote
    for name in ('slime.png', 'giantslime_idle.png', 'giantslime_hit.png'):
        hue_shift(OUT / 'monsters' / name, -95 if name == 'slime.png' else -60)
    # cores mais vivas e contrastadas em cenário e monstros
    for f in [*OUT.glob('tiles/*.png'), *OUT.glob('monsters/*.png')]:
        vivid(f, 1.08 if 'tiles' in str(f) else 1.25, 1.06)
    shutil.copy(pack / 'LICENSE.txt', OUT / 'LICENSE-CC0.txt')
    (OUT / 'CREDITS.md').write_text('Ninja Adventure Asset Pack — pixel-boy e AAA (CC0). https://pixel-boy.itch.io/ninja-adventure-asset-pack\n')
    print('ok', sum(1 for _ in OUT.rglob('*.*')), 'arquivos')


if __name__ == '__main__':
    main()
