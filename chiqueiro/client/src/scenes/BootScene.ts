import Phaser from 'phaser';
import { lightTextures } from '../art/light.ts';
import { dataUri } from '../art/svg.ts';
import { net } from '../game/net.ts';
import { createPackAnims, preloadPack } from '../pack/assets.ts';

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  preload() {
    const { width: w, height: h } = this.scale;
    this.add.text(w / 2, h / 2 - 60, 'Chiqueiro RPG Idle', { fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '64px', color: '#E9B95E', stroke: '#141b1b', strokeThickness: 10 }).setOrigin(0.5).setResolution(2);
    const label = this.add.text(w / 2, h / 2 + 30, 'Carregando o chiqueiro…', { fontFamily: 'Pixelify Sans', fontSize: '24px', color: '#F4E5BD' }).setOrigin(0.5).setResolution(2);
    const bar = this.add.rectangle(w / 2 - 200, h / 2 + 70, 0, 12, 0xe9b95e).setOrigin(0, 0.5);
    this.add.rectangle(w / 2, h / 2 + 70, 408, 20).setStrokeStyle(4, 0xf4e5bd);
    this.load.on('progress', (p: number) => (bar.width = 400 * p));
    this.load.on('complete', () => label.setText('Procurando o servidor…'));
    preloadPack(this);
    for (const [key, s] of Object.entries(lightTextures())) this.load.svg(key, dataUri(s));
  }

  create() {
    createPackAnims(this);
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
