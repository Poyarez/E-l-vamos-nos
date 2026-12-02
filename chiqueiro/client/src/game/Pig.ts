// Aventureiro suíno em pixel art: sprite animado quadro a quadro + pequenos tweens (avanço, pulo).
import Phaser from 'phaser';
import type { ClassId } from '../../../shared/classes.ts';
import type { Appearance } from '../../../shared/protocol.ts';
import { FH, FOOT_X, FOOT_Y, FW, HI, type NpcKit } from '../pixel/pig.ts';
import { PX, ensurePig } from '../pixel/textures.ts';

export interface PigLook { classId: ClassId; appearance: Appearance; npc?: NpcKit }

export class Pig extends Phaser.GameObjects.Container {
  look!: PigLook;
  private sprite!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private key = '';
  private busy = false;
  private _walking = false;
  facing: 1 | -1 = 1;
  ko = false;

  /** `size`: multiplicador sobre a escala de pixel padrão (3x). */
  constructor(scene: Phaser.Scene, x: number, y: number, look: PigLook, size = 1) {
    super(scene, x, y);
    scene.add.existing(this);
    this.shadow = scene.add.ellipse(0, 0, 18 * PX * size, 4 * PX * size, 0x211b2a, 0.3);
    this.sprite = scene.add.sprite(0, 0, '__DEFAULT');
    this.add([this.shadow, this.sprite]);
    this.build(look, size);
  }

  /** tamanho na tela de uma unidade de desenho */
  get unit() { return this.sprite.scaleY * HI; }

  build(look: PigLook, size = this.unit / PX || 1) {
    this.look = look;
    this.key = ensurePig(this.scene, look);
    this.sprite.setTexture(this.key, 0).setScale((PX * size) / HI);
    this.ko = false;
    this.busy = false;
    this.setFacing(this.facing);
    this.sprite.play(`${this.key}:${this._walking ? 'walk' : 'idle'}`);
    return this;
  }

  setFacing(dir: 1 | -1) {
    this.facing = dir;
    this.sprite.setFlipX(dir < 0);
    this.sprite.setOrigin(dir > 0 ? FOOT_X / FW : 1 - FOOT_X / FW, FOOT_Y / FH);
  }

  get walking() { return this._walking; }
  set walking(v: boolean) {
    if (v === this._walking) return;
    this._walking = v;
    if (!this.busy && !this.ko) this.sprite.play(`${this.key}:${v ? 'walk' : 'idle'}`);
  }

  private act(anim: string, triggerFrame: number, onTrigger?: () => void) {
    if (this.ko) { onTrigger?.(); return Promise.resolve(); }
    this.busy = true;
    return new Promise<void>((resolve) => {
      const s = this.sprite;
      let fired = false;
      const onFrame = (_a: Phaser.Animations.Animation, f: Phaser.Animations.AnimationFrame) => {
        if (!fired && f.index - 1 >= triggerFrame) { fired = true; onTrigger?.(); }
      };
      s.off(Phaser.Animations.Events.ANIMATION_UPDATE);
      s.off(Phaser.Animations.Events.ANIMATION_COMPLETE);
      s.on(Phaser.Animations.Events.ANIMATION_UPDATE, onFrame);
      s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        s.off(Phaser.Animations.Events.ANIMATION_UPDATE, onFrame);
        if (!fired) onTrigger?.();
        this.busy = false;
        if (!this.ko) s.play(`${this.key}:${this._walking ? 'walk' : 'idle'}`);
        resolve();
      });
      s.play(`${this.key}:${anim}`);
    });
  }

  private nudge(dx: number, ms: number) {
    this.scene.tweens.add({ targets: this.sprite, x: dx * this.facing, duration: ms, yoyo: true, ease: 'Quad.easeOut' });
  }

  async attackMelee(onImpact?: () => void, big = false) {
    this.nudge(big ? 28 : 14, big ? 160 : 120);
    await this.act('melee', 3, onImpact);
  }

  attackRanged(onRelease?: () => void) { return this.act('shoot', 2, onRelease); }

  async cast(onRelease?: () => void, _big = false) { await this.act('cast', 3, onRelease); }

  hurt() {
    if (this.ko) return;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => this.sprite.clearTint());
    this.nudge(-8, 80);
    if (!this.busy) void this.act('hurt', 0);
  }

  async victory() {
    this.scene.tweens.add({ targets: this.sprite, y: -8 * this.unit, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
    await this.act('victory', 0);
  }

  knockOut() {
    this.ko = true;
    this.sprite.stop();
    this.sprite.setTexture(`${this.key}-ko`).setFlipX(false).setOrigin(0.5, 0.8);
    this.scene.tweens.add({ targets: this.sprite, angle: { from: -20, to: 0 }, duration: 300, ease: 'Bounce.easeOut' });
  }

  revive() {
    this.ko = false;
    this.sprite.setTexture(this.key, 0);
    this.setFacing(this.facing);
    this.sprite.play(`${this.key}:idle`);
  }

  /** Mão/arma em coordenadas do mundo (origem de projéteis). */
  handPoint() {
    const u = this.unit * this.scaleX;
    return new Phaser.Math.Vector2(this.x + this.facing * 11 * u, this.y - 16 * u);
  }
}
