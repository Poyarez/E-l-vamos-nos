import Phaser from 'phaser';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/800.css';
import './styles.css';
import { net } from './game/net.ts';
import { BootScene } from './scenes/BootScene.ts';
import { CreateScene } from './scenes/CreateScene.ts';
import { VillageScene } from './scenes/VillageScene.ts';
import { HuntScene } from './scenes/HuntScene.ts';
import { detectCuteFantasy } from './pack/assets.ts';
import { mountLive } from './ui/live.ts';
import { mountRaid } from './ui/ui.ts';

await Promise.all(['700 20px "Pixelify Sans"', '400 20px "Pixelify Sans"', '800 20px "Alegreya Sans"'].map((f) => document.fonts.load(f))).catch(() => {});
await detectCuteFantasy();
net.connect();
net.on('welcome', mountLive);
mountRaid();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#211B2A',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, roundPixels: true },
  scene: [BootScene, CreateScene, VillageScene, HuntScene],
});
(window as unknown as { game: Phaser.Game }).game = game;
