// Rig animado do aventureiro suíno. Animação procedural (respirar, andar, piscar) + golpes por tween.
import Phaser from 'phaser';
import { CLASS_BY_ID, type ClassId } from '../../../shared/classes.ts';
import type { Appearance } from '../../../shared/protocol.ts';
import { EAR_PIVOT, EYE_LINE, HEAD_FRAME, SKINS, WEAPON_ORIGIN, type NpcKit } from '../art/pig.ts';
import { RES, hexNum } from '../art/svg.ts';

const S = 1 / RES;
const HEAD_ORIGIN_Y = HEAD_FRAME.cy / HEAD_FRAME.h;

export interface PigLook { classId: ClassId; appearance: Appearance; npc?: NpcKit }

export class Pig extends Phaser.GameObjects.Container {
  look!: PigLook;
  private rig!: Phaser.GameObjects.Container;
  private shadow!: Phaser.GameObjects.Ellipse;
  private legB!: Phaser.GameObjects.Image;
  private legF!: Phaser.GameObjects.Image;
  private bodyImg!: Phaser.GameObjects.Image;
  private headC!: Phaser.GameObjects.Container;
  private earB!: Phaser.GameObjects.Image;
  private earF!: Phaser.GameObjects.Image;
  private eyes!: Phaser.GameObjects.Image;
  private armB!: Phaser.GameObjects.Container;
  private armF!: Phaser.GameObjects.Container;
  private weapon!: Phaser.GameObjects.Image;
  private skinParts: Phaser.GameObjects.Image[] = [];

  walking = false;
  facing: 1 | -1 = 1;
  ko = false;
  // deslocamentos de pose controlados pelos tweens de ação
  pose = { armF: 0, armB: 0, lean: 0, lunge: 0, jump: 0, squash: 0, head: 0 };
  private t = Math.random() * 10;
  private walkPhase = 0;
  private nextBlink = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, look: PigLook) {
    super(scene, x, y);
    scene.add.existing(this);
    this.addToUpdateList();
    this.build(look);
  }

  private img(key: string, x = 0, y = 0, ox = 0.5, oy = 0.5) {
    return this.scene.add.image(x, y, key).setOrigin(ox, oy).setScale(S);
  }

  build(look: PigLook) {
    this.look = look;
    this.removeAll(true);
    this.skinParts = [];
    const cls = CLASS_BY_ID[look.classId];
    const c = look.npc
      ? { id: look.npc.id, gear: { head: look.npc.head ?? '', weapon: look.npc.weapon ?? 'punhos' } }
      : { id: cls.id, gear: cls.gear };
    const bare = look.npc && !look.npc.weapon;
    const skin = hexNum(SKINS[look.appearance.skin] ?? SKINS[0]);

    this.shadow = this.scene.add.ellipse(0, 0, 70, 16, 0x211b2a, 0.28);
    this.rig = this.scene.add.container(0, 0);
    this.add([this.shadow, this.rig]);

    const arm = (x: number, y: number, front: boolean) => {
      const a = this.scene.add.container(x, y);
      a.add(this.img(`pig-sleeve-${c.id}`, 0, 0, 0.5, 0.08));
      if (front && c.gear.weapon !== 'punhos') {
        const [ox, oy] = WEAPON_ORIGIN[c.gear.weapon];
        this.weapon = this.img(`weapon-${c.gear.weapon}`, 2, 32, ox, oy).setRotation(0.6);
        a.add(this.weapon);
      }
      a.add(this.img('pig-glove', 0, 30, 0.5, 0.4));
      if (c.gear.weapon === 'punhos' && !bare) a.add(this.img('pig-wraps', 0, 30, 0.5, 0.4));
      return a;
    };

    this.armB = arm(-20, -84, false);
    this.legB = this.img(`pig-leg-${c.id}`, -10, -36, 0.5, 0);
    this.legF = this.img(`pig-leg-${c.id}`, 10, -36, 0.5, 0);
    this.bodyImg = this.img(`pig-body-${c.id}`, 0, -24, 0.5, 1);

    this.headC = this.scene.add.container(4, -112);
    this.earB = this.img('pig-ear-back', 0, 0, EAR_PIVOT.back.x, EAR_PIVOT.back.y);
    this.earB.setPosition((EAR_PIVOT.back.x - 0.5) * HEAD_FRAME.w, (EAR_PIVOT.back.y - HEAD_ORIGIN_Y) * HEAD_FRAME.h);
    const head = this.img('pig-head', 0, 0, 0.5, HEAD_ORIGIN_Y);
    const face = this.img('pig-face', 0, 0, 0.5, HEAD_ORIGIN_Y);
    this.eyes = this.img(`pig-eyes-${look.appearance.eyes}`, 0, (EYE_LINE - HEAD_ORIGIN_Y) * HEAD_FRAME.h, 0.5, EYE_LINE);
    this.earF = this.img('pig-ear-front', 0, 0, EAR_PIVOT.front.x, EAR_PIVOT.front.y);
    this.earF.setPosition((EAR_PIVOT.front.x - 0.5) * HEAD_FRAME.w, (EAR_PIVOT.front.y - HEAD_ORIGIN_Y) * HEAD_FRAME.h);
    this.headC.add([this.earB, head, face, this.eyes, this.earF]);
    if (c.gear.head) this.headC.add(this.img(`gear-${c.gear.head}`, 0, 0, 0.5, HEAD_ORIGIN_Y));
    this.skinParts.push(head, this.earB, this.earF);
    for (const p of this.skinParts) p.setTint(skin);

    this.armF = arm(18, -82, true);
    this.rig.add([this.armB, this.legB, this.legF, this.bodyImg, this.headC, this.armF]);
    return this;
  }

  setFacing(dir: 1 | -1) {
    this.facing = dir;
    this.rig.scaleX = dir;
  }

  preUpdate(_time: number, delta: number) {
    const dt = delta / 1000;
    this.t += dt;
    const p = this.pose;
    if (this.ko) return;
    let bob = Math.sin(this.t * 2.4) * 1.6;
    let legB = 0, legF = 0, armSwing = Math.sin(this.t * 2.4) * 0.06;
    if (this.walking) {
      this.walkPhase += dt * 11;
      const s = Math.sin(this.walkPhase);
      legB = s * 0.55; legF = -s * 0.55;
      armSwing = s * 0.7;
      bob = -Math.abs(Math.cos(this.walkPhase)) * 6;
    }
    this.legB.rotation = legB;
    this.legF.rotation = legF;
    const lift = -p.jump;
    this.bodyImg.y = -24 + bob * 0.6 + lift;
    this.bodyImg.scaleY = S * (1 + Math.sin(this.t * 2.4) * 0.015 - p.squash);
    this.bodyImg.scaleX = S * (1 + p.squash * 0.8);
    this.headC.y = -112 + bob + lift + p.squash * 30;
    this.headC.rotation = Math.sin(this.t * 1.3) * 0.04 + p.head - p.lean * 0.5;
    this.armB.y = -84 + bob * 0.6 + lift;
    this.armF.y = -82 + bob * 0.6 + lift;
    this.armB.rotation = armSwing + p.armB;
    this.armF.rotation = -armSwing + p.armF;
    this.legB.y = this.legF.y = -36 + Math.min(0, lift);
    this.rig.rotation = p.lean * this.facing;
    this.rig.x = p.lunge * this.facing;
    this.shadow.scaleX = 1 - Math.min(0.5, p.jump / 120);

    // orelhas balançam com o passo; piscadas aleatórias
    this.earF.rotation = Math.sin(this.t * 3 + 1) * 0.06 + (this.walking ? Math.sin(this.walkPhase) * 0.18 : 0);
    this.earB.rotation = Math.sin(this.t * 3) * 0.05;
    if (this.t > this.nextBlink) {
      this.nextBlink = this.t + 2 + Math.random() * 3;
      this.scene.tweens.add({ targets: this.eyes, scaleY: S * 0.1, duration: 70, yoyo: true });
    }
  }

  private anim(props: Partial<typeof this.pose>, duration: number, ease = 'Sine.easeOut') {
    return new Promise<void>((resolve) => this.scene.tweens.add({ targets: this.pose, ...props, duration, ease, onComplete: () => resolve() }));
  }

  /** Golpe corpo a corpo: prepara, avança, acerta, volta. Resolve no instante do impacto. */
  async attackMelee(onImpact?: () => void, big = false) {
    await this.anim({ armF: -2.4, lean: -0.12, squash: 0.06 }, big ? 220 : 140);
    await this.anim({ armF: 1.3, lean: 0.14, lunge: big ? 70 : 38, squash: -0.04 }, 90, 'Back.easeOut');
    onImpact?.();
    await this.anim({ armF: 0, lean: 0, lunge: 0, squash: 0 }, 260, 'Sine.easeInOut');
  }

  async attackRanged(onRelease?: () => void) {
    await this.anim({ armF: -1.45, armB: -1.25, lean: -0.06 }, 180);
    await this.anim({ armB: -0.9 }, 140);
    onRelease?.();
    await this.anim({ armB: -1.6, lean: -0.1 }, 60);
    await this.anim({ armF: 0, armB: 0, lean: 0 }, 260);
  }

  async cast(onRelease?: () => void, big = false) {
    await this.anim({ armF: -2.6, armB: -2.2, jump: 8, head: -0.1 }, big ? 320 : 200);
    onRelease?.();
    await this.anim({ armF: -1.2, lean: 0.08, jump: 0 }, 120);
    await this.anim({ armF: 0, armB: 0, lean: 0, head: 0 }, 280);
  }

  hurt() {
    const parts = this.allImages();
    for (const p of parts) p.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => { for (const p of parts) p.clearTint(); for (const p of this.skinParts) p.setTint(hexNum(SKINS[this.look.appearance.skin])); });
    this.scene.tweens.add({ targets: this.pose, lunge: -14, squash: 0.08, duration: 80, yoyo: true });
  }

  async victory() {
    await this.anim({ squash: 0.12 }, 120);
    await this.anim({ jump: 46, squash: -0.08, armF: -2.8 }, 220, 'Quad.easeOut');
    await this.anim({ jump: 0, squash: 0.1 }, 200, 'Quad.easeIn');
    await this.anim({ squash: 0, armF: 0 }, 200, 'Back.easeOut');
  }

  knockOut() {
    this.ko = true;
    this.scene.tweens.add({ targets: this.rig, rotation: -1.45 * this.facing, y: -20, duration: 420, ease: 'Bounce.easeOut' });
  }

  revive() {
    this.ko = false;
    this.rig.y = 0;
  }

  /** Ponta da arma/mão em coordenadas do mundo (origem de projéteis). */
  handPoint() {
    const m = this.armF.getWorldTransformMatrix();
    return new Phaser.Math.Vector2(m.tx, m.ty).add(new Phaser.Math.Vector2(0, 30).rotate(this.armF.rotation).scale(this.scaleX));
  }

  private allImages() {
    const out: Phaser.GameObjects.Image[] = [];
    const walk = (c: Phaser.GameObjects.Container) => c.each((o: Phaser.GameObjects.GameObject) => {
      if (o instanceof Phaser.GameObjects.Image) out.push(o);
      else if (o instanceof Phaser.GameObjects.Container) walk(o);
    });
    walk(this.rig);
    return out;
  }
}
