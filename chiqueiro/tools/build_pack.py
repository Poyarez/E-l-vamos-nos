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
    for sub in ('tiles', 'monsters', 'fx', 'items', 'audio', 'animals'):
        (OUT / sub).mkdir(parents=True)
    copies = {
        'tiles/floor.png': 'Backgrounds/Tilesets/TilesetFloor.png',
        'tiles/nature.png': 'Backgrounds/Tilesets/TilesetNature.png',
        'tiles/house.png': 'Backgrounds/Tilesets/TilesetHouse.png',
        'tiles/water.png': 'Backgrounds/Tilesets/TilesetWater.png',
        'tiles/element.png': 'Backgrounds/Tilesets/TilesetElement.png',
        'tiles/field.png': 'Backgrounds/Tilesets/TilesetField.png',
        'tiles/ripples.png': 'Backgrounds/Animated/Water Ripples/SpriteSheet16x16.png',
        'tiles/flag.png': 'Backgrounds/Animated/Flag/FlagRed16x16.png',
        'tiles/flag_blue.png': 'Backgrounds/Animated/Flag/FlagBlue16x16.png',
        'animals/pig.png': 'Actor/Animal/Pig/SpriteSheetPink.png',
        'animals/pig_black.png': 'Actor/Animal/Pig/SpriteSheetBlack.png',
        'animals/chicken.png': 'Actor/Animal/Chicken/SpriteSheetWhite.png',
        'animals/chicken_brown.png': 'Actor/Animal/Chicken/SpriteSheetBrown.png',
        'animals/cow.png': 'Actor/Animal/Cow/SpriteSheetWhiteSide.png',
        'animals/cat.png': 'Actor/Animal/Cat/SpriteSheet.png',
        'monsters/slime.png': 'Actor/Monster/Slime/Slime.png',
        'monsters/mushroom.png': 'Actor/Monster/Mushroom/mushroom.png',
        'monsters/giantslime_idle.png': 'Actor/Boss/GiantSlime/Idle.png',
        'monsters/giantslime_hit.png': 'Actor/Boss/GiantSlime/Hit.png',
        'monsters/mole.png': 'Actor/Monster/Mole/Mole.png',
        'monsters/bat.png': 'Actor/Monster/BlueBat/SpriteSheet.png',
        'monsters/skull.png': 'Actor/Monster/Skull/SpriteSheet.png',
        'monsters/cyclope.png': 'Actor/Monster/Cyclope/SpriteSheet.png',
        'monsters/bear.png': 'Actor/Monster/Bear/SpriteSheet.png',
        'monsters/beast.png': 'Actor/Monster/Beast/Beast.png',
        'monsters/boar.png': 'Actor/Animal/WildBoar/SpriteSheet.png',
        'monsters/boar_gray.png': 'Actor/Animal/WildBoar/SpriteSheetGray.png',
        'monsters/skull_blue.png': 'Actor/Monster/SkullBlue/SpriteSheet.png',
        'monsters/eye.png': 'Actor/Monster/Eye/Eye.png',
        'monsters/spirit.png': 'Actor/Monster/Spirit/SpriteSheet.png',
        'monsters/flam.png': 'Actor/Monster/Flam/SpriteSheet.png',
        'monsters/dragon.png': 'Actor/Monster/Dragon/SpriteSheet.png',
        'monsters/reptile.png': 'Actor/Monster/Reptile/Reptile.png',
        'monsters/snake.png': 'Actor/Monster/Snake/Snake.png',
        'monsters/owl.png': 'Actor/Monster/Owl/Owl.png',
        'monsters/spirit2.png': 'Actor/Monster/Spirit2/SpriteSheet.png',
        'monsters/democyclop_idle.png': 'Actor/Boss/DemonCyclop/Idle.png',
        'monsters/democyclop_hit.png': 'Actor/Boss/DemonCyclop/Hit.png',
        'monsters/giantflam_idle.png': 'Actor/Boss/GiantFlam/Idle.png',
        'monsters/giantflam_hit.png': 'Actor/Boss/GiantFlam/Hit.png',
        'monsters/giantspirit_idle.png': 'Actor/Boss/GiantSpirit/Idle.png',
        'monsters/giantspirit_hit.png': 'Actor/Boss/GiantSpirit/Hit.png',
        'tiles/relief.png': 'Backgrounds/Tilesets/TilesetRelief.png',
        'tiles/dungeon.png': 'Backgrounds/Tilesets/TilesetDungeon.png',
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
        'audio/cave.ogg': 'Audio/Musics/2 - The Cave.ogg',
    }
    for dst, src in copies.items():
        shutil.copy(pack / src, OUT / dst)
    # Lodinho é verde: gira o matiz do slime azul do pacote
    for name in ('slime.png', 'giantslime_idle.png', 'giantslime_hit.png'):
        hue_shift(OUT / 'monsters' / name, -95 if name == 'slime.png' else -60)
    # a borda do lago usa a grama clara; troca pelas cores da grama escura da vila
    floor = np.asarray(Image.open(OUT / 'tiles' / 'floor.png').convert('RGBA'))
    tile = lambda c, r: floor[r * 16:(r + 1) * 16, c * 16:(c + 1) * 16].reshape(-1, 4)
    def ranked(t):
        cols, n = np.unique(t[t[:, 3] > 0][:, :3], axis=0, return_counts=True)
        return [tuple(c) for c in cols[np.argsort(-n)]]
    light, dark = ranked(np.vstack([tile(0, 12), tile(2, 12)])), ranked(np.vstack([tile(11, 12), tile(12, 12)]))
    water = np.asarray(Image.open(OUT / 'tiles' / 'water.png').convert('RGBA')).copy()
    for a, b in zip(light[:3], dark[:3]):
        m = (water[..., 0] == a[0]) & (water[..., 1] == a[1]) & (water[..., 2] == a[2])
        water[m, :3] = b
    Image.fromarray(water, 'RGBA').save(OUT / 'tiles' / 'water.png')
    # cores mais vivas e contrastadas em cenário e monstros
    for f in [*OUT.glob('tiles/*.png'), *OUT.glob('monsters/*.png'), *OUT.glob('animals/*.png')]:
        vivid(f, 1.08 if 'tiles' in str(f) else 1.25, 1.06)
    shutil.copy(pack / 'LICENSE.txt', OUT / 'LICENSE-CC0.txt')
    (OUT / 'CREDITS.md').write_text('Ninja Adventure Asset Pack — pixel-boy e AAA (CC0). https://pixel-boy.itch.io/ninja-adventure-asset-pack\n')
    print('ok', sum(1 for _ in OUT.rglob('*.*')), 'arquivos')


if __name__ == '__main__':
    main()
