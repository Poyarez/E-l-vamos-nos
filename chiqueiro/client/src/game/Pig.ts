// Aventureiro suíno no estilo do pacote Ninja Adventure: sprite de 4 direções + arma na mão.
import Phaser from 'phaser';
import type { ClassId } from '../../../shared/classes.ts';
import type { Appearance } from '../../../shared/protocol.ts';
import { CF, COL, DIR_ROW, S, WEAPON, charKey, type Dir } from '../pack/assets.ts';

export interface PigLook { classId: ClassId; appearance: Appearance; npc?: string }

// posição da mão (em pixels da arte, relativa aos pés) e rotação da arma por direção
const HAND: Record<Dir, [number, number, number, boolean]> = {
  down: [5, -5, 0, false], up: [-5, -5, 0, true], left: [-6, -5, -0.5, false], right: [6, -5, 0.5, false],
};

export class Pig extends Phaser.GameObjects.Container {
  look!: PigLook;
  dir: Dir = 'down';
  ko = false;
  private sprite: Phaser.GameObjects.Sprite;
  private weapon: Phaser.GameObjects.Image | null = null;
  private shadow: Phaser.GameObjects.Ellipse;
  private key = '';
  private busy = false;
  private _walking = false;
  private size: number;

  constructor(scene: Phaser.Scene, x: number, y: number, look: PigLook, size = 1) {
    super(scene, x, y);
    scene.add.existing(this);
    this.size = size;
    this.shadow = scene.add.ellipse(0, 0, 12 * S * size, 4 * S * size, 0x141b1b, 0.25);
    this.sprite = scene.add.sprite(0, 0, '__DEFAULT').setOrigin(0.5, 1).setScale(S * size);
    this.add([this.shadow, this.sprite]);
    this.build(look);
  }

  get unit() { return S * this.size; }
  get facing(): 1 | -1 { return this.dir === 'left' ? -1 : 1; }

  build(look: PigLook) {
    this.look = look;
    this.key = look.npc ? charKey(look.npc) : charKey(look.classId, look.appearance.skin % 6);
    this.weapon?.destroy();
    const w = WEAPON[look.npc ?? look.classId];
    this.weapon = w ? this.scene.add.image(0, 0, `it-${w}`).setScale(this.unit).setOrigin(0.5, 0.85) : null;
    if (this.weapon) this.add(this.weapon);
    this.ko = false;
    this.busy = false;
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

  private frame(col: number) { return DIR_ROW[this.dir] * 10 + col; }

  /** Volta ao estado de repouso/andar da direção atual. */
  private refresh() {
    if (this.busy || this.ko) return;
    if (this._walking) this.sprite.play(`${this.key}:walk-${this.dir}`, true);
    else { this.sprite.stop(); this.sprite.setTexture(this.key, this.frame(COL.idle)); }
    this.placeWeapon();
  }

  private placeWeapon(angle = 0) {
    if (!this.weapon) return;
    const [hx, hy, rot, behind] = HAND[this.dir];
    this.weapon.setPosition(hx * this.unit, hy * this.unit).setRotation(rot + angle).setFlipX(this.dir === 'left');
    this.moveTo(this.weapon, behind ? 1 : 2);
    this.weapon.setVisible(!this.ko);
  }

  private pose(col: number, ms: number) {
    this.busy = true;
    this.sprite.stop();
    this.sprite.setTexture(this.key, col >= COL.cast ? this.frameFixed(col) : this.frame(col));
    return new Promise<void>((r) => this.scene.time.delayedCall(ms, () => { this.busy = false; this.refresh(); r(); }));
  }

  // magia, vitória e nocaute só existem de frente no pacote
  private frameFixed(col: number) { return col; }

  private lunge(px: number, ms: number) {
    this.scene.tweens.add({ targets: this.sprite, x: px * this.facing * this.unit, duration: ms, yoyo: true, ease: 'Quad.easeOut' });
  }

  async attackMelee(onImpact?: () => void, big = false) {
    if (this.ko) { onImpact?.(); return; }
    this.lunge(big ? 10 : 5, big ? 150 : 110);
    if (this.weapon) this.scene.tweens.add({ targets: this.weapon, rotation: { from: HAND[this.dir][2] - 1.6 * this.facing, to: HAND[this.dir][2] + 1.2 * this.facing }, duration: 160, ease: 'Back.easeOut' });
    this.scene.time.delayedCall(110, () => onImpact?.());
    await this.pose(COL.attack, big ? 380 : 280);
  }

  async attackRanged(onRelease?: () => void) {
    if (this.ko) { onRelease?.(); return; }
    this.scene.time.delayedCall(140, () => onRelease?.());
    await this.pose(COL.attack, 300);
  }

  async cast(onRelease?: () => void, big = false) {
    if (this.ko) { onRelease?.(); return; }
    this.scene.tweens.add({ targets: this.sprite, y: -3 * this.unit, duration: 150, yoyo: true, ease: 'Quad.easeOut' });
    this.scene.time.delayedCall(big ? 260 : 180, () => onRelease?.());
    await this.pose(COL.cast, big ? 520 : 380);
  }

  hurt() {
    if (this.ko) return;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.sprite.clearTint());
    this.lunge(-4, 80);
  }

  async victory() {
    if (this.ko) return;
    this.scene.tweens.add({ targets: this.sprite, y: -8 * this.unit, duration: 200, yoyo: true, ease: 'Quad.easeOut' });
    await this.pose(COL.victory, 600);
  }

  knockOut() {
    this.ko = true;
    this.sprite.stop();
    this.sprite.setTexture(this.key, COL.ko);
    this.weapon?.setVisible(false);
  }

  revive() { this.ko = false; this.refresh(); }

  handPoint() {
    const [hx, hy] = HAND[this.dir];
    return new Phaser.Math.Vector2(this.x + hx * this.unit, this.y + (hy - 4) * this.unit);
  }

  /** altura do personagem na tela (para posicionar nomes) */
  get tall() { return (CF - 4) * this.unit; }
}
