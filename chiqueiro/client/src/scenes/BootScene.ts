import Phaser from 'phaser';
import { monsterTextures, fxTextures } from '../art/monsters.ts';
import { pigTextures } from '../art/pig.ts';
import { villageTextures } from '../art/village.ts';
import { forestTextures } from '../art/forest.ts';
import { dataUri } from '../art/svg.ts';
import { net } from '../game/net.ts';

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  preload() {
    const { width: w, height: h } = this.scale;
    this.add.text(w / 2, h / 2 - 60, 'Chiqueiro RPG Idle', { fontFamily: 'Grenze Gotisch', fontSize: '72px', color: '#E9B95E', stroke: '#211B2A', strokeThickness: 10 }).setOrigin(0.5).setResolution(2);
    const label = this.add.text(w / 2, h / 2 + 30, 'Pintando o mundo…', { fontFamily: 'Alegreya Sans', fontStyle: '800', fontSize: '24px', color: '#F4E5BD' }).setOrigin(0.5).setResolution(2);
    const bar = this.add.rectangle(w / 2 - 200, h / 2 + 70, 0, 16, 0xe9b95e).setOrigin(0, 0.5);
    this.add.rectangle(w / 2, h / 2 + 70, 404, 20).setStrokeStyle(3, 0xf4e5bd);
    this.load.on('progress', (p: number) => (bar.width = 400 * p));
    this.load.on('complete', () => label.setText('Procurando o servidor…'));
    const all = { ...pigTextures(), ...monsterTextures(), ...fxTextures(), ...villageTextures(), ...forestTextures() };
    for (const [key, s] of Object.entries(all)) this.load.svg(key, dataUri(s));
  }

  create() {
    const go = () => {
      if (!net.welcomed) return;
      net.off('welcome', go);
      if (!net.character) this.scene.start('create');
      else this.scene.start(net.hunt ? 'hunt' : 'village');
    };
    net.on('welcome', go);
    // hunt.state chega logo após welcome quando existe caçada em andamento
    this.time.delayedCall(250, go);
  }
}
