// Música de fundo do pacote. Navegadores só liberam áudio após a primeira interação.
import Phaser from 'phaser';

let current: Phaser.Sound.BaseSound | null = null;
let currentKey = '';
let muted = (() => { try { return localStorage.getItem('chiqueiro.mudo') === '1'; } catch { return false; } })();

export function playMusic(scene: Phaser.Scene, key: string) {
  scene.sound.mute = muted;
  if (currentKey === key && current?.isPlaying) return;
  current?.stop();
  current = scene.sound.add(key, { loop: true, volume: 0.28 });
  currentKey = key;
  if (scene.sound.locked) scene.sound.once(Phaser.Sound.Events.UNLOCKED, () => current?.play());
  else current.play();
}

export function toggleMute(scene: Phaser.Scene) {
  muted = !muted;
  scene.sound.mute = muted;
  try { localStorage.setItem('chiqueiro.mudo', muted ? '1' : '0'); } catch { /* sem storage */ }
  return muted;
}
