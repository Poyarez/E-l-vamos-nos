import Phaser from 'phaser';
import { lightTextures } from '../art/light.ts';
import { dataUri } from '../art/svg.ts';
import { net } from '../game/net.ts';
import * as W from '../pixel/world.ts';
import { addRaster, nearest } from '../pixel/textures.ts';

export const BG = ['v_backdrop', 'v_houses', 'f_backdrop', 'b_forja', 'b_loja', 'b_fonte', 'b_quadro', 'b_portal', 'b_guilda', 'b_palco', 'b_masmorra'];

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  preload() {
    const { width: w, height: h } = this.scale;
    this.add.text(w / 2, h / 2 - 60, 'Chiqueiro RPG Idle', { fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '64px', color: '#E9B95E', stroke: '#211B2A', strokeThickness: 10 }).setOrigin(0.5).setResolution(2);
    const label = this.add.text(w / 2, h / 2 + 30, 'Pintando o mundo…', { fontFamily: 'Pixelify Sans', fontSize: '24px', color: '#F4E5BD' }).setOrigin(0.5).setResolution(2);
    const bar = this.add.rectangle(w / 2 - 200, h / 2 + 70, 0, 12, 0xe9b95e).setOrigin(0, 0.5);
    this.add.rectangle(w / 2, h / 2 + 70, 408, 20).setStrokeStyle(4, 0xf4e5bd);
    this.load.on('progress', (p: number) => (bar.width = 400 * p));
    this.load.on('complete', () => label.setText('Procurando o servidor…'));
    for (const k of BG) this.load.image(k, `art/${k}.png`);
    for (const [key, s] of Object.entries(lightTextures())) this.load.svg(key, dataUri(s));
  }

  create() {
    nearest(this, BG);
    addRaster(this, 'mon-lodinho', W.slimeSheet(), W.SLIME.w, W.SLIME.h);
    addRaster(this, 'mon-cogumelo_bravo', W.shroomSheet(), W.SHROOM.w, W.SHROOM.h);
    addRaster(this, 'mon-lodo_anciao', W.elderSheet(), W.ELDER.w, W.ELDER.h);
    for (const [k, r] of Object.entries(W.fxPixels())) addRaster(this, k, r);
    addRaster(this, 'px-cobble', W.cobbleTile());
    addRaster(this, 'px-grass-edge', W.grassEdge());
    addRaster(this, 'px-fore', W.foreGrass());
    addRaster(this, 'px-lamp', W.lampPost());
    addRaster(this, 'px-hay', W.hayBale());
    addRaster(this, 'px-bench', W.bench());
    addRaster(this, 'px-fence', W.fence());
    for (let i = 0; i < 3; i++) addRaster(this, `px-pot-${i}`, W.flowerPot(i + 1));
    for (const [id, m] of [['lodinho', W.SLIME], ['cogumelo_bravo', W.SHROOM], ['lodo_anciao', W.ELDER]] as const) {
      for (const [a, [s, e]] of Object.entries(m.frames)) {
        this.anims.create({ key: `mon-${id}:${a}`, frames: this.anims.generateFrameNumbers(`mon-${id}`, { start: s, end: e }), frameRate: a === 'idle' ? 6 : 12, repeat: a === 'idle' ? -1 : 0 });
      }
    }

    const go = () => {
      if (!net.welcomed) return;
      net.off('welcome', go);
      if (!net.character) this.scene.start('create');
      else this.scene.start(net.hunt ? 'hunt' : 'village');
    };
    net.on('welcome', go);
    this.time.delayedCall(250, go);
  }
}
