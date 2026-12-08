// Aventureiro suíno: sprite de 4 direções com andar, guarda, golpe, magia, tiro e caído (folhas descritas pelo rig).
import { handMap } from '../pack/assets.ts';
import { ELEM_AURA, STYLE_AURA, startAura } from './auras.ts';
import Phaser from 'phaser';
import { CLASS_BY_ID, type ClassId } from '../../../shared/classes.ts';
import type { Appearance } from '../../../shared/protocol.ts';
import type { WeaponArt } from '../../../shared/weaponart.ts';
import { weaponArtKey, weaponKey, capeKey, charKey, hatKey, outfitKey, rig, S, type Dir, type OutfitStyle } from '../pack/assets.ts';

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
  /** em combate fica em guarda (animação de espera com arma) em vez de parado */
  combat = false;

  constructor(scene: Phaser.Scene, x: number, y: number, look: PigLook, size = 1) {
    super(scene, x, y);
    scene.add.existing(this);
    this.size = size;
    this.shadow = scene.add.ellipse(0, -1 * this.unit, rig.shadow[0] * this.unit, rig.shadow[1] * this.unit, 0x0c0a10, 0.3);
    // a origem fica na linha dos pés do quadro
    this.sprite = scene.add.sprite(0, 0, '__DEFAULT').setOrigin(0.5, rig.foot / rig.frame).setScale(this.unit);
    this.add([this.shadow, this.sprite]);
    this.build(look);
  }

  get unit() { return rig.scale * this.size; }
  get facing(): 1 | -1 { return this.dir === 'left' ? -1 : 1; }
  /** altura aproximada do personagem na tela (para posicionar nomes) */
  private bubble?: Phaser.GameObjects.Text;
  /** Balão com a mensagem que o dono escreveu no chat da live. */
  say(text: string) {
    this.bubble?.destroy();
    const b = this.scene.add.text(0, -this.tall - 34, text, {
      fontFamily: 'Pixelify Sans', fontSize: '15px', color: '#211B2A', backgroundColor: '#F4E5BD',
      padding: { x: 8, y: 5 }, wordWrap: { width: 220 }, align: 'center',
    }).setOrigin(0.5, 1).setResolution(2);
    this.add(b);
    this.bubble = b;
    this.scene.time.delayedCall(6000, () => { if (this.bubble === b) this.bubble = undefined; b.destroy(); });
  }

  get tall() { return rig.tall * this.unit; }

  private outfit?: { hue: number; hat?: string; style?: OutfitStyle; cape?: string };
  private cape?: Phaser.GameObjects.Image;
  private hat?: Phaser.GameObjects.Image;
  /** Traje cosmético: roupas de outra cor e, se tiver, um chapéu na cabeça. */
  setOutfit(o?: { hue: number; hat?: string; style?: string; cape?: string }) {
    if (JSON.stringify(o) === JSON.stringify(this.outfit)) return;
    this.outfit = o as typeof this.outfit;
    this.hat?.destroy(); this.hat = undefined;
    this.cape?.destroy(); this.cape = undefined;
    this.build(this.look);
    if (o?.cape) {
      this.cape = this.scene.add.image(0, this.sprite.y - this.tall * 0.72, capeKey(this.scene, o.cape)).setOrigin(0.5, 0).setScale(this.unit);
      this.addAt(this.cape, 1); // atrás do corpo
      this.capeFace();
    }
    const hk = o?.hat && hatKey(this.scene, o.hat);
    if (hk) {
      this.hat = this.scene.add.image(0, this.sprite.y - this.tall + this.unit * 5, hk).setOrigin(0.5, 1).setScale(this.unit * 1.6);
      this.add(this.hat);
    }
  }

  private gear: Phaser.GameObjects.Sprite[] = [];
  private gearId = '';
  private gearSync = false;
  /** Armadura do pacote: uma camada por peça (pés, pernas, peito), com o mesmo quadro do corpo. */
  setGear(keys?: string[]) {
    const id = (keys ?? []).join(',');
    if (id === this.gearId) return;
    this.styleFx(keys ?? []);
    this.gearId = id; this.gear.forEach((g) => g.destroy()); this.gear = [];
    for (const k of keys ?? []) {
      if (!this.scene.textures.exists(`gear-${k}`)) continue;
      const s = this.scene.add.sprite(this.sprite.x, this.sprite.y, `gear-${k}`).setOrigin(this.sprite.originX, this.sprite.originY);
      this.addAt(s, this.getIndex(this.sprite) + 1 + this.gear.length);
      this.gear.push(s);
    }
    if (this.gear.length && !this.gearSync) {
      this.gearSync = true;
      this.scene.events.on('postupdate', this.syncGear, this);
      this.once('destroy', () => this.scene?.events.off('postupdate', this.syncGear, this));
    }
    this.syncGear();
  }
  private syncGear() {
    const f = this.sprite.frame.name;
    for (const g of this.gear) g.setFrame(f).setPosition(this.sprite.x, this.sprite.y).setScale(this.sprite.scaleX, this.sprite.scaleY).setAngle(this.sprite.angle).setVisible(this.sprite.visible).setAlpha(this.sprite.alpha);
  }

  private weapon?: Phaser.GameObjects.Image;
  /** Arma equipada na mão (só aparece de frente e de lado). */
  setWeapon(w?: { shape: 'espada' | 'cajado' | 'machado' | 'arco'; gem: string; icon: number; id?: string; art?: WeaponArt; element?: string; kind?: string }) {
    const k = w && `${w.id ?? w.shape}${w.gem}${w.icon}`;
    if (this.weaponId === k) return;
    this.weaponId = k; this.weapon?.destroy(); this.weapon = undefined;
    this.stopWeaponFx?.(); this.stopWeaponFx = undefined;
    if (!w) return;
    const pack = this.scene.textures.exists('cf-tools');
    const ai = w.id && this.scene.textures.exists(`wai-${w.id}`);
    this.weapon = (ai ? this.scene.add.image(0, 0, `wai-${w.id}`).setOrigin(0.12, 0.88).setScale(this.unit * 0.9)
      : pack && w.art && w.id ? this.scene.add.image(0, 0, weaponArtKey(this.scene, w.id, w.art)).setOrigin(0.5, 0.88).setScale(this.unit * 0.62 * (w.art.scale ?? 1))
      : pack ? this.scene.add.image(0, 0, 'cf-tools', w.icon).setOrigin(0.5, 0.85).setScale(this.unit * 0.95)
      : this.scene.add.image(0, 0, weaponKey(this.scene, w.shape, w.gem)).setOrigin(0.5, 0.85).setScale(this.unit * 0.8));
    this.weaponKind = w.kind ?? w.shape; this.weaponBusy = false;
    this.add(this.weapon); this.weaponFace();
    if (!this.idleOn) { this.idleOn = true; this.scene.events.on('postupdate', this.weaponIdle, this); this.once('destroy', () => this.scene?.events.off('postupdate', this.weaponIdle, this)); }
    const aura = w.element && ELEM_AURA[w.element];
    if (aura) { // elemento: partículas saindo da arma, como se ela estivesse em chamas/gelo/raios
      const wp = this.weapon;
      this.stopWeaponFx = startAura(this.scene, this, aura, () => ({ x: wp.x + (wp.flipX ? -1 : 1) * this.unit * 3, y: wp.y - wp.displayHeight * 0.55, visible: wp.visible }), this.unit);
    }
  }
  private stopWeaponFx?: () => void;
  private stopGearFx?: () => void;
  private gearStyle = '';
  /** Conjunto de armadura (3+ peças do mesmo estilo): aura em volta do corpo. */
  private styleFx(keys: string[]) {
    const names = ['bastiao', 'furia', 'arcano', 'agil'];
    const n = names.map((_, i) => keys.filter((k) => k.endsWith(`_${13 + i}`)).length);
    const best = n.findIndex((c) => c >= 3);
    const st = best >= 0 ? names[best] : '';
    if (st === this.gearStyle) return;
    this.gearStyle = st; this.stopGearFx?.(); this.stopGearFx = undefined;
    if (st) this.stopGearFx = startAura(this.scene, this, STYLE_AURA[st], () => ({ x: 0, y: this.sprite.y - this.tall * 0.28, visible: true }), this.unit);
  }
  private weaponId?: string;
  private weaponFace() {
    if (!this.weapon) return;
    this.weapon.setVisible(this.dir !== 'up');
    const ai0 = this.weapon.texture.key.startsWith('wai-');
    this.weapon.x = this.dir === 'down' ? this.unit * (ai0 ? 5 : 8) : this.facing * this.unit * (ai0 ? 5 : 9);
    this.weapon.y = this.sprite.y - this.tall * (ai0 ? 0.1 : 0.2);
    // arte da IA é diagonal (cabo embaixo à esquerda, ponta em cima à direita): só espelha, sem girar
    const ai = this.weapon.texture.key.startsWith('wai-');
    this.weapon.setFlipX(ai && this.facing < 0);
    this.weapon.setAngle(ai ? 0 : this.facing * 35);
    this.wBase = { x: this.weapon.x, y: this.weapon.y, a: this.weapon.angle };
  }

  /** A capa fica atrás: some de frente, aparece inteira de costas e estreita de lado. */
  private capeFace() {
    if (!this.cape) return;
    this.cape.setVisible(this.dir !== 'down');
    this.cape.setScale(this.unit * (this.dir === 'up' ? 1 : 0.55), this.unit);
    this.cape.x = this.dir === 'up' ? 0 : -this.facing * this.unit * 3;
  }

  /** Cosmético: tinge o porquinho. */
  setTint(c?: number) { if (c) this.sprite.setTint(c); else this.sprite.clearTint(); }

  private mountSp?: Phaser.GameObjects.Sprite;
  /** Montaria: o bicho fica embaixo e o porquinho sobe nele (a sombra e o balão acompanham). */
  setMount(tex?: string) {
    if (this.mountSp?.texture.key === tex) return;
    this.mountSp?.destroy(); this.mountSp = undefined;
    const lift = tex ? this.unit * 7 : 0;
    this.sprite.y = -lift;
    if (this.hat) this.hat.y = this.sprite.y - this.tall + this.unit * 5;
    if (this.cape) this.cape.y = this.sprite.y - this.tall * 0.72;
    this.weaponFace();
    if (!tex || !this.scene.textures.exists(tex)) { this.sprite.y = 0; return; }
    const anim = tex.startsWith('mon-') ? `${tex}:idle` : tex;
    this.mountSp = this.scene.add.sprite(0, 0, tex).setOrigin(0.5, 1).setScale(S * this.size * 1.1).play(anim);
    this.addAt(this.mountSp, 1);
  }

  private pet?: Phaser.GameObjects.Sprite;
  /** Mascote: bichinho ao lado do porquinho (textura de 16 px). */
  setPet(tex?: string) {
    if (this.pet?.texture.key === tex) return;
    this.pet?.destroy(); this.pet = undefined;
    if (!tex || !this.scene.textures.exists(tex)) return;
    const anim = tex.startsWith('mon-') ? `${tex}:idle` : tex;
    this.pet = this.scene.add.sprite(-this.unit * 14, 0, tex).setOrigin(0.5, 1).setScale(S * this.size * 0.8).play(anim);
    this.addAt(this.pet, 1);
  }

  build(look: PigLook) {
    this.look = look;
    const base = look.npc ? charKey(look.npc) : charKey(look.classId, look.appearance.skin % 6);
    this.key = this.outfit && !look.npc ? outfitKey(this.scene, base, this.outfit.hue, this.outfit.style) : base;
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
    this.capeFace(); this.weaponFace();
    if (this.busy || this.ko) return;
    if (this._walking) this.sprite.play(`${this.key}:walk-${this.dir}`, true);
    else if (this.combat && rig.anims.guard) this.sprite.play(`${this.key}:guard-${this.dir}`, true);
    else if (rig.anims.idle) {
      // pisca de vez em quando; cada porquinho começa num ponto diferente para não piscarem juntos
      this.sprite.play({ key: `${this.key}:idle-${this.dir}`, startFrame: 0 }, true);
      if (this.sprite.anims.getProgress() === 0) this.sprite.anims.setProgress(Math.random() * 0.9);
    } else { this.sprite.stop(); this.sprite.setTexture(this.key, rig.idle(rig.dir[this.dir])); }
  }

  /** Toca uma animação uma vez; `trigger` dispara no quadro do impacto. */
  private act(name: string, onTrigger?: () => void) {
    const anim = `${this.key}:${name}-${this.dir}`, triggerFrame = rig.trigger[name] ?? 0;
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

  private weaponBusy = false;
  private wBase = { x: 0, y: 0, a: 0 };
  private wOff = { x: 0, y: 0, a: 0 };
  private weaponKind = 'espada';
  private idleOn = false;

  /** Movimento da arma casado com a animação do corpo: preparar, golpear, firmar e voltar (tempos iguais aos dos quadros do porquinho). */
  private weaponAct(act: 'slash' | 'slash2' | 'cast' | 'shoot') {
    const w = this.weapon; if (!w) return;
    const k = this.weaponKind;
    const heavy = /machado|martelo|picareta/.test(k), stab = /adaga|gemeas|cetro|cajado|tocha|livro/.test(k) && act !== 'cast';
    type St = [dx: number, dy: number, da: number, ms: number, ease: string];
    const steps: St[] = act === 'cast' ? [[-1, -5, -20, 160, 'Sine.easeOut'], [0, -6, -10, 140, 'Sine.easeInOut'], [4, -3, 35, 110, 'Cubic.easeIn'], [0, 0, 0, 200, 'Sine.easeInOut']]
      : act === 'shoot' ? [[-2, 0, 12, 260, 'Sine.easeOut'], [3, 0, 14, 60, 'Cubic.easeIn'], [0, 0, 0, 180, 'Sine.easeInOut']]
      : heavy ? [[-1, -3, -60, 170, 'Sine.easeOut'], [3, 2, 100, 110, 'Cubic.easeIn'], [3, 2, 95, 60, 'Linear'], [0, 0, 0, 240, 'Sine.easeInOut']]
      : stab ? [[-2, 0, -10, 100, 'Sine.easeOut'], [5, 0, 30, 90, 'Cubic.easeIn'], [5, 0, 30, 60, 'Linear'], [0, 0, 0, 200, 'Sine.easeInOut']]
      : [[-1, -1, -40, act === 'slash2' ? 140 : 120, 'Sine.easeOut'], [3, 1, 90, 140, 'Cubic.easeIn'], [0, 0, 0, 200, 'Sine.easeInOut']];
    this.scene.tweens.killTweensOf(this.wOff); this.weaponBusy = true;
    const f = this.facing, u = this.unit;
    this.scene.tweens.chain({ targets: this.wOff, tweens: steps.map(([dx, dy, da, ms, ease]) => ({ x: dx * u * f, y: dy * u, a: da * f, duration: ms, ease })),
      onComplete: () => { this.weaponBusy = false; this.wOff.x = this.wOff.y = this.wOff.a = 0; } });
  }

  /** A arma segue a mão do porquinho quadro a quadro (posição medida na folha do pacote) e, parada ou andando, balança de leve. */
  private weaponIdle() {
    const w = this.weapon;
    if (!w || !w.active) return;
    const fr = Number(this.sprite.frame?.name), hand = handMap[fr];
    let bx = this.wBase.x, by = this.wBase.y;
    if (hand && this.dir !== 'up') {
      bx = this.sprite.x + (hand[0] - 32) * this.sprite.scaleX + (this.dir === 'down' ? 0 : this.facing * this.unit * 1);
      by = this.sprite.y + (hand[1] - rig.foot) * this.sprite.scaleY;
    }
    const t = this.scene.time.now, walk = this._walking, idle = this.weaponBusy ? 0 : 1;
    w.x = bx + this.wOff.x;
    w.y = by + this.wOff.y + idle * Math.sin(t * (walk ? 0.022 : 0.004)) * this.unit * (walk ? 0.8 : 0.25);
    w.angle = this.wBase.a + this.wOff.a + idle * this.facing * Math.sin(t * (walk ? 0.011 : 0.003)) * (walk ? 6 : 2);
  }

  async attackMelee(onImpact?: () => void, big = false) {
    this.lunge(big ? 10 : 5, big ? 160 : 120); this.weaponAct(big ? 'slash2' : 'slash');
    await this.act(big ? 'slash2' : 'slash', onImpact);
  }

  /** Arqueiros atiram; quem não tem arco golpeia. */
  attackRanged(onRelease?: () => void) {
    const archer = !this.look.npc && CLASS_BY_ID[this.look.classId].style === 'distancia';
    if (archer) this.weaponAct('shoot');
    return archer ? this.act('shoot', onRelease) : this.attackMelee(onRelease);
  }

  async cast(onRelease?: () => void, _big = false) {
    this.weaponAct('cast'); await this.act('cast', onRelease); }

  hurt() {
    if (this.ko) return;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.sprite.clearTint());
    if (rig.hurt && !this.busy && !this._walking) {
      this.sprite.stop();
      this.sprite.setTexture(this.key, rig.hurt(rig.dir[this.dir]));  // cara de dor
      this.scene.time.delayedCall(280, () => { if (!this.busy && !this.ko) this.refresh(); });
    }
    this.lunge(-4, 80);
  }

  async victory() {
    if (this.ko) return;
    this.scene.tweens.add({ targets: this.sprite, y: -8 * this.unit, duration: 200, yoyo: true, ease: 'Quad.easeOut' });
    await this.act(rig.anims.victory ? 'victory' : 'cast');
  }

  knockOut() {
    this.ko = true;
    this.sprite.stop();
    this.sprite.setTexture(this.key, rig.ko(rig.dir[this.dir]));
  }

  revive() { this.ko = false; this.refresh(); }

  handPoint() {
    return new Phaser.Math.Vector2(this.x + this.facing * rig.hand[0] * this.unit, this.y - rig.hand[1] * this.unit);
  }
}
