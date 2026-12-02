// Aventureiro suíno (porquinho LPC): sprite de 4 direções com andar, golpe, magia, tiro e dano.
import Phaser from 'phaser';
import { CLASS_BY_ID, type ClassId } from '../../../shared/classes.ts';
import type { Appearance } from '../../../shared/protocol.ts';
import { CF, CS, KO_FRAME, charKey, idleFrame, type Dir } from '../pack/assets.ts';

export interface PigLook { classId: ClassId; appearance: Appearance; npc?: string }

export class Pig extends Phaser.GameObjects.Container {
  look!: PigLook;
  dir: Dir = 'down';
  ko = false;
  private sprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Ellipse;
  private key = '';
  private busy = false;
  private _walking = false;
  private size: number;

  constructor(scene: Phaser.Scene, x: number, y: number, look: PigLook, size = 1) {
    super(scene, x, y);
    scene.add.existing(this);
    this.size = size;
    this.shadow = scene.add.ellipse(0, -2 * this.unit, 22 * this.unit, 7 * this.unit, 0x0c0a10, 0.3);
    // os pés ficam ~2px acima da borda de baixo do quadro LPC
    this.sprite = scene.add.sprite(0, 2 * this.unit, '__DEFAULT').setOrigin(0.5, 1).setScale(this.unit);
    this.add([this.shadow, this.sprite]);
    this.build(look);
  }

  get unit() { return CS * this.size; }
  get facing(): 1 | -1 { return this.dir === 'left' ? -1 : 1; }
  /** altura aproximada do personagem na tela (para posicionar nomes) */
  get tall() { return (CF - 14) * this.unit; }

  build(look: PigLook) {
    this.look = look;
    this.key = look.npc ? charKey(look.npc) : charKey(look.classId, look.appearance.skin % 6);
    this.ko = false;
    this.busy = false;
    this.sprite.setAngle(0);
    this.refresh();
    return this;
  }

  setDir(d: Dir) {
    if (d === this.dir) return;
    this.dir = d;
    this.refresh();
  }

  setFacing(f: 1 | -1) { this.setDir(f > 0 ? 'right' : 'left'); }

  get walking() { return this._walking; }
  set walking(v: boolean) {
    if (v === this._walking) return;
    this._walking = v;
    this.refresh();
  }

  private refresh() {
    if (this.busy || this.ko) return;
    if (this._walking) this.sprite.play(`${this.key}:walk-${this.dir}`, true);
    else { this.sprite.stop(); this.sprite.setTexture(this.key, idleFrame(this.dir)); }
  }

  /** Toca uma animação uma vez; `trigger` dispara no quadro do impacto. */
  private act(anim: string, triggerFrame: number, onTrigger?: () => void) {
    if (this.ko) { onTrigger?.(); return Promise.resolve(); }
    this.busy = true;
    return new Promise<void>((resolve) => {
      const s = this.sprite;
      let fired = false;
      s.off(Phaser.Animations.Events.ANIMATION_UPDATE);
      s.off(Phaser.Animations.Events.ANIMATION_COMPLETE);
      s.on(Phaser.Animations.Events.ANIMATION_UPDATE, (_a: unknown, f: Phaser.Animations.AnimationFrame) => {
        if (!fired && f.index - 1 >= triggerFrame) { fired = true; onTrigger?.(); }
      });
      s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        s.off(Phaser.Animations.Events.ANIMATION_UPDATE);
        if (!fired) onTrigger?.();
        this.busy = false;
        this.refresh();
        resolve();
      });
      s.play(anim);
    });
  }

  private lunge(px: number, ms: number) {
    this.scene.tweens.add({ targets: this.sprite, x: px * this.facing * this.unit, duration: ms, yoyo: true, ease: 'Quad.easeOut' });
  }

  async attackMelee(onImpact?: () => void, big = false) {
    this.lunge(big ? 10 : 5, big ? 160 : 120);
    await this.act(`${this.key}:slash-${this.dir}`, 3, onImpact);
  }

  /** Arqueiros atiram; quem não tem arco golpeia. */
  attackRanged(onRelease?: () => void) {
    const archer = !this.look.npc && CLASS_BY_ID[this.look.classId].style === 'distancia';
    return archer ? this.act(`${this.key}:shoot-${this.dir}`, 8, onRelease) : this.attackMelee(onRelease);
  }

  async cast(onRelease?: () => void, _big = false) { await this.act(`${this.key}:cast-${this.dir}`, 4, onRelease); }

  hurt() {
    if (this.ko) return;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.sprite.clearTint());
    this.lunge(-4, 80);
  }

  async victory() {
    if (this.ko) return;
    this.scene.tweens.add({ targets: this.sprite, y: -8 * this.unit, duration: 200, yoyo: true, ease: 'Quad.easeOut' });
    await this.act(`${this.key}:cast-${this.dir}`, 0);
  }

  knockOut() {
    this.ko = true;
    this.sprite.stop();
    this.sprite.setTexture(this.key, KO_FRAME);
  }

  revive() { this.ko = false; this.refresh(); }

  handPoint() {
    return new Phaser.Math.Vector2(this.x + this.facing * 12 * this.unit, this.y - 28 * this.unit);
  }
}
