// Caçada no Bosque dos Lodos. O servidor simula; esta cena só anima os eventos recebidos, em ordem.
import Phaser from 'phaser';
import { CLASS_BY_ID, type SkillKind } from '../../../shared/classes.ts';
import { gearLayers } from '../../../shared/gearlook.ts';
import { ITEMS, RARITY, weaponLook } from '../../../shared/items.ts';
import { ELITES, type EliteId, type HuntEvent } from '../../../shared/hunt.ts';
import { MONSTERS, REGION_BY_ID } from '../../../shared/world.ts';
import type { HuntView } from '../../../shared/protocol.ts';
import { S } from '../pack/assets.ts';
import { playMusic } from '../pack/music.ts';
import { basicFx, burst, castFx, damageNumber, floatText, wait } from '../game/fx.ts';
import { net } from '../game/net.ts';
import { birds, butterflies } from '../game/ambient.ts';
import { Pig } from '../game/Pig.ts';
import { esc, mount, mountHud, toast } from '../ui/ui.ts';

const GROUND = 620;
const PX = S;
const SLOTS = [800, 980, 1150];
const SIZE: Record<string, number> = { lodinho: 1.4, cogumelo_bravo: 1.4, lodo_anciao: 0.85, toupeira: 1.5, morcego: 1.4, caveira: 1.5, ciclope: 2.5, javali: 2.2, urso: 1.7, fera: 1.7, rei_javali: 5.2,
  caveira_sombria: 1.6, olho_vigia: 1.6, alma_penada: 1.6, chama_viva: 1.7, dragaozinho: 1.8, lagarto_brasa: 1.7, serpente: 1.7, coruja: 1.7, fogo_fatuo: 1.7,
  ciclope_demonio: 1.5, brasa_ancestral: 1.6, espirito_ancestral: 1.6 };
// cenário de cada região: base (bosque ou galeria), cor do chão e um véu de cor por cima
const SCENERY: Record<string, { cave: boolean; floor?: number; veil?: number }> = {
  bosque_lodos: { cave: false }, minas_esquecidas: { cave: true }, caverna_rei_javali: { cave: true, floor: 0xb08878 },
  fortaleza_porcos_sombrios: { cave: true, floor: 0x8a7a9a, veil: 0x6a4a8a }, vulcao_brasa: { cave: true, floor: 0xc07050, veil: 0xff5a2a },
  templo_espiritos: { cave: false, veil: 0x5a7aff },
};
const FLIP = new Set(['javali', 'rei_javali']); // folhas que olham para a direita
// voam: flutuam acima do chão com a sombra pulsando embaixo
const FLY = new Set(['morcego', 'olho_vigia', 'alma_penada', 'fogo_fatuo', 'chama_viva', 'coruja', 'espirito_ancestral']);

interface Mon {
  uid: number; defId: string; hp: number; maxHp: number; sprite: Phaser.GameObjects.Sprite; bar: Phaser.GameObjects.Graphics; name: Phaser.GameObjects.Text;
  homeX: number; homeY: number; dead: boolean; enraged?: boolean; elite?: EliteId;
  shadow: Phaser.GameObjects.Ellipse; aura?: Phaser.GameObjects.Particles.ParticleEmitter; idle?: Phaser.Tweens.Tween;
}

export class HuntScene extends Phaser.Scene {
  private hero!: Pig;
  private mons = new Map<number, Mon>();
  private queue: HuntEvent[] = [];
  private busy = false;
  private hp = 0;
  private maxHp = 1;
  private skillReadyAt = 0;
  private ui!: { bar: HTMLElement; log: HTMLElement; wave: HTMLElement; pause: HTMLElement | null };
  private leaving = false;

  constructor() { super('hunt'); }

  private giant: Phaser.GameObjects.Sprite | null = null;
  create() {
    this.mons.clear(); this.queue = []; this.busy = false; this.leaving = false;
    const h = net.hunt;
    const c = net.character;
    if (!h || !c) { this.scene.start('village'); return; }

    const look = SCENERY[h.regionId] ?? SCENERY.bosque_lodos;
    const mine = look.cave;
    if (mine) this.buildMine(look.floor); else this.buildForest();
    if (look.veil) this.add.rectangle(640, 360, 1280, 720, look.veil, 0.3).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(980);
    playMusic(this, mine ? 'music-cave' : 'music-forest');
    this.add.particles(0, 0, 'fx-glow', {
      x: { min: 0, max: 1280 }, y: { min: 120, max: 640 }, lifespan: 4000, frequency: mine ? 260 : 180, speedX: { min: -20, max: 20 }, speedY: { min: -20, max: 10 },
      scale: { start: 0.14, end: 0.04 }, alpha: { start: 0, end: 0.9 }, blendMode: 'ADD', tint: mine ? [0x9ad8ff, 0xffd59a] : [0xd9ff9a, 0x9affe0],
    }).setDepth(900);
    if (!mine) this.add.particles(0, 0, 'fx-leaf', {
      frame: 0, x: { min: 0, max: 1280 }, y: -10, lifespan: 9000, frequency: 700, speedY: { min: 30, max: 60 }, speedX: { min: -30, max: 30 }, scale: PX, rotate: { min: 0, max: 360 },
    }).setDepth(900);

    this.ambient(h.regionId, mine);

    this.hero = new Pig(this, 330, GROUND, { classId: c.classId, appearance: c.appearance }, 1.2).setDepth(GROUND);
    this.hero.combat = true;
    this.hero.setDir('right');
    const pet = c.equipped.mascote; if (pet) this.hero.setPet(ITEMS[pet]?.pet);
    this.hero.setMount(ITEMS[c.equipped.montaria ?? '']?.mount);
    this.hero.setTint(ITEMS[c.equipped.cosmetico ?? '']?.tint);
    this.hero.setOutfit(ITEMS[c.equipped.traje ?? '']?.outfit);
    this.hero.setWeapon(weaponLook(c.equipped.arma));
    this.hero.setGear(gearLayers(c.equipped));
    this.add.text(330, GROUND - this.hero.tall - 18, c.guild ? `${c.name}\n[${c.guild.tag}]` : c.name, { fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '20px', color: '#E9B95E', stroke: '#211B2A', strokeThickness: 6, align: 'center' }).setOrigin(0.5).setResolution(2).setDepth(950);
    this.cameras.main.fadeIn(400, 33, 27, 42);

    this.ui = this.mountUi();
    const unHud = mountHud({ menu: false });
    this.applyState(h);

    this.queue.push(...net.backlog.splice(0));
    void this.pump();
    const onEvents = (m: { events: HuntEvent[]; hp: number; skillReadyAt: number }) => {
      this.queue.push(...net.backlog.splice(0));
      this.skillReadyAt = m.skillReadyAt;
      void this.pump();
    };
    const onState = (m: { hunt: HuntView | null; reason?: string }) => {
      if (m.hunt) this.applyState(m.hunt);
      else this.leave(m.reason);
    };
    const onLevel = (m: { level: number }) => this.levelUp(m.level);
    net.on('hunt.events', onEvents);
    net.on('hunt.state', onState);
    net.on('levelup', onLevel);
    const onChat = (m: { id: number; text: string }) => { if (m.id === net.character?.id) this.hero.say(m.text); };
    net.on('chat', onChat);
    // Chefe da Live: gigante ao fundo da caçada, recebendo os golpes de todo mundo
    const onRaid = (m: { raid: { bossId: string } | null }) => {
      if (!m.raid) { if (this.giant) this.tweens.add({ targets: this.giant, alpha: 0, y: this.giant.y + 60, duration: 900, onComplete: (_t, [g]) => g.destroy() }); this.giant = null; return; }
      if (this.giant || !this.textures.exists(`mon-${m.raid.bossId}`)) return;
      this.giant = this.add.sprite(930, 400, `mon-${m.raid.bossId}`).setOrigin(0.5, 1).setScale(PX * 3.6).setDepth(5).setAlpha(0).setTint(0xd08a8a);
      this.giant.play(`mon-${m.raid.bossId}:idle`);
      this.tweens.add({ targets: this.giant, alpha: 0.6, duration: 1200 });
      this.cameras.main.shake(500, 0.006);
    };
    if (net.raid) onRaid({ raid: net.raid });
    net.on('raid', onRaid);
    this.events.once('shutdown', () => {
      net.off('raid', onRaid); this.giant = null;
      net.off('hunt.events', onEvents); net.off('hunt.state', onState); net.off('levelup', onLevel); net.off('chat', onChat);
      unHud(); this.ui.bar.remove(); this.ui.log.remove(); this.ui.wave.remove(); this.ui.pause?.remove();
      this.tweens.killAll();
    });
  }

  // ---------------- interface ----------------
  private mountUi() {
    const c = net.character!;
    const cls = CLASS_BY_ID[c.classId];
    const region = REGION_BY_ID[net.hunt!.regionId];
    const bar = mount(`<div class="hunt-bar">
      <div class="hud-card" style="position:static;min-width:220px"><div style="flex:1"><div class="hud-sub">${esc(region.name)}</div>
        <div class="bar hp" style="height:18px"><i id="hpb"></i><span id="hpt" style="line-height:15px;font-size:12px"></span></div></div></div>
      <button class="skill-btn" id="sk" title="${esc(c.activeSkill.description)}">${esc(c.activeSkill.name)}<div class="cd" id="cd"></div></button>
      <button class="btn red" id="pot" title="Recupera 40% da vida">🧪 <span id="potn"></span></button>
      <button class="btn paper" id="back">🏠 Vila</button></div>`);
    bar.querySelector('#sk')!.addEventListener('click', () => net.send({ type: 'hunt.skill' }));
    bar.querySelector('#pot')!.addEventListener('click', () => net.send({ type: 'hunt.potion' }));
    bar.querySelector('#back')!.addEventListener('click', () => net.send({ type: 'hunt.stop' }));
    this.input.keyboard!.on('keydown-SPACE', () => net.send({ type: 'hunt.skill' }));
    this.input.keyboard!.on('keydown-Q', () => net.send({ type: 'hunt.potion' }));
    const log = mount('<div class="log" aria-live="polite"></div>');
    const wave = mount('<div class="wave"></div>');
    return { bar, log, wave, pause: null as HTMLElement | null };
  }

  private logLine(html: string, cls = '') {
    this.ui.log.prepend(Object.assign(document.createElement('div'), { className: cls, innerHTML: html }));
    while (this.ui.log.childElementCount > 40) this.ui.log.lastElementChild!.remove();
  }

  private setHp(hp: number) {
    this.hp = hp;
    const b = this.ui.bar.querySelector<HTMLElement>('#hpb')!;
    b.style.width = `${(hp / this.maxHp) * 100}%`;
    this.ui.bar.querySelector('#hpt')!.textContent = `${hp} / ${this.maxHp}`;
  }

  private applyState(h: HuntView) {
    this.maxHp = h.maxHp;
    this.skillReadyAt = h.skillReadyAt;
    this.setHp(h.hp);
    this.ui.wave.textContent = h.wave ? `Onda ${h.wave}` : '';
    // sincroniza monstros (reconexão / retomada)
    if (!this.busy && !this.queue.length) {
      for (const m of this.mons.values()) this.removeMon(m, false);
      h.monsters.forEach((m, i) => this.spawn(m, i, false));
    }
    if (h.paused && !this.ui.pause) {
      this.ui.pause = mount(`<div class="pause"><div class="panel"><h2>Caçada pausada</h2><p>O Poyarex não está ao vivo agora. O mundo do Chiqueiro descansa até a próxima live — seu personagem e o progresso estão salvos.</p><button class="btn paper" id="pv">🏠 Voltar à vila</button></div></div>`);
      this.ui.pause.querySelector('#pv')!.addEventListener('click', () => net.send({ type: 'hunt.stop' }));
      this.tweens.pauseAll();
    } else if (!h.paused && this.ui.pause) {
      this.ui.pause.remove(); this.ui.pause = null;
      this.tweens.resumeAll();
    }
  }

  // ---------------- monstros ----------------
  private spawn(m: { uid: number; defId: string; hp: number; maxHp: number; elite?: EliteId }, slot: number, entrance = true) {
    const x = SLOTS[slot] ?? SLOTS[2];
    const el = m.elite ? ELITES[m.elite] : null;
    const k = (SIZE[m.defId] ?? 1) * (m.elite === 'gigante' ? 1.35 : el ? 1.12 : 1);
    const fly = FLY.has(m.defId);
    const homeY = GROUND + 4 - (fly ? 34 : 0);
    const sprite = this.add.sprite(x, homeY, `mon-${m.defId}`).setOrigin(0.5, 1).setScale(PX * k).setDepth(GROUND + slot).setFlipX(FLIP.has(m.defId));
    sprite.play({ key: `mon-${m.defId}:idle`, startFrame: slot % 4 });
    const shadow = this.add.ellipse(x, GROUND + 6, Math.max(40, sprite.displayWidth * 0.7), Math.max(10, sprite.displayWidth * 0.16), 0x0c0a10, 0.35).setDepth(GROUND - 1);
    const label = el ? `${MONSTERS[m.defId].name} ${el.name}` : MONSTERS[m.defId].name;
    const name = this.add.text(x, 0, label, { fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '16px', color: el ? '#' + el.color.toString(16).padStart(6, '0') : '#F4E5BD', stroke: '#211B2A', strokeThickness: 5 }).setOrigin(0.5).setResolution(2).setDepth(30);
    const bar = this.add.graphics().setDepth(30);
    const mon: Mon = { ...m, sprite, bar, name, homeX: x, homeY, dead: false, shadow };
    if (el) {
      // elite: brilho da cor do afixo e faíscas subindo
      sprite.preFX?.addGlow(el.color, 3, 0, false, 0.1, 10);
      mon.aura = this.add.particles(0, 0, 'fx-glow', {
        follow: sprite, followOffset: { x: 0, y: -sprite.displayHeight / 2 }, lifespan: 900, frequency: 110, speedY: { min: -60, max: -20 }, speedX: { min: -25, max: 25 },
        emitZone: { type: 'random', source: new Phaser.Geom.Circle(0, 0, sprite.displayWidth / 2) } as Phaser.Types.GameObjects.Particles.EmitZoneData,
        scale: { start: 0.12, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: el.color, blendMode: 'ADD',
      }).setDepth(GROUND + slot - 1);
    }
    this.mons.set(m.uid, mon);
    this.drawBar(mon);
    const breathe = () => {
      if (!sprite.active) return;
      // voadores flutuam; os outros respiram (estica e encolhe de leve)
      mon.idle = fly
        ? this.tweens.add({ targets: sprite, y: homeY - 12, duration: 900 + slot * 120, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
            onUpdate: () => shadow.setScale(1 - (homeY - sprite.y) / 60) })
        : this.tweens.add({ targets: sprite, scaleY: PX * k * 1.05, scaleX: PX * k * 0.97, duration: 700 + slot * 140, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    };
    if (entrance) {
      sprite.y = GROUND - 420;
      sprite.alpha = 0;
      shadow.setScale(0.2).setAlpha(0);
      this.tweens.add({ targets: shadow, scale: 1, alpha: 0.35, duration: 420, delay: slot * 110 });
      this.tweens.add({ targets: sprite, y: homeY, alpha: 1, duration: 420, ease: 'Bounce.easeOut', delay: slot * 110, onComplete: () => {
        burst(this, x, GROUND, 'fx-smoke', 4, { gravityY: -30, speed: { min: 30, max: 90 } });
        if (el) { floatText(this, x, homeY - sprite.displayHeight - 40, `ELITE ${el.name.toUpperCase()}`, name.style.color as string, 22, 40); this.cameras.main.shake(160, 0.003); }
        breathe();
      } });
    } else breathe();
  }

  private drawBar(m: Mon) {
    const w = MONSTERS[m.defId].boss ? 220 : m.defId === 'lodo_anciao' || m.defId === 'ciclope' ? 150 : 100;
    const top = m.sprite.y - m.sprite.displayHeight - 16;
    m.name.setPosition(m.homeX, top - 14);
    m.bar.clear();
    m.bar.fillStyle(0x211b2a).fillRoundedRect(m.homeX - w / 2 - 3, top - 3, w + 6, 16, 6);
    m.bar.fillStyle(0x3a3347).fillRoundedRect(m.homeX - w / 2, top, w, 10, 4);
    m.bar.fillStyle(0xb94f3d).fillRoundedRect(m.homeX - w / 2, top, Math.max(0, (m.hp / m.maxHp) * w), 10, 4);
  }

  private removeMon(m: Mon, animate: boolean) {
    this.mons.delete(m.uid);
    m.bar.destroy(); m.name.destroy();
    m.idle?.remove(); m.aura?.destroy();
    if (!animate) { m.sprite.destroy(); m.shadow.destroy(); return; }
    this.tweens.killTweensOf(m.sprite);
    this.tweens.add({ targets: m.shadow, scale: 0, alpha: 0, duration: 320, onComplete: () => m.shadow.destroy() });
    if (m.elite) burst(this, m.homeX, GROUND - 60, 'fx-spark', 14, { gravityY: 200, speed: { min: 120, max: 300 }, tint: ELITES[m.elite].color });
    this.monAnim(m, 'hit');
    this.tweens.add({ targets: m.sprite, scaleY: PX * 0.2, scaleX: PX * 1.6, alpha: 0, duration: 320, ease: 'Back.easeIn', onComplete: () => m.sprite.destroy() });
    burst(this, m.homeX, GROUND - 40, 'fx-smoke', 8, { gravityY: -50, speed: { min: 60, max: 180 } });
  }

  /** Só o Lodo Ancião tem animação de dano no pacote; os outros só piscam. */
  private monAnim(m: Mon, kind: 'hit') {
    const key = `mon-${m.defId}:${kind}`;
    if (!this.anims.exists(key)) return;
    m.sprite.play(key);
    m.sprite.playAfterDelay(`mon-${m.defId}:idle`, 350);
  }

  /** Clareira do Bosque dos Lodos com tiles do pacote: grama escura, trilha de terra e mata fechada. */
  /** Vida própria de cada região: neblina no chão, bichos, gotas, brasas, cinzas e espíritos. */
  private ambient(regionId: string, mine: boolean) {
    const mist = { bosque_lodos: 0xd9f0d0, templo_espiritos: 0xb8c8ff, fortaleza_porcos_sombrios: 0x9a80c0, vulcao_brasa: 0x5a4a50 }[regionId] ?? (mine ? 0xb0a8b8 : 0);
    if (mist) for (let i = 0; i < 5; i++) {
      const m = this.add.image(i * 300 - 60, 610 + (i % 2) * 40, 'amb-smoke').setScale(9, 2.6).setTint(mist).setAlpha(mine ? 0.1 : 0.16).setDepth(GROUND + 5);
      this.tweens.add({ targets: m, x: m.x + 140, alpha: m.alpha * 0.5, duration: 9000 + i * 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (!mine) {
      butterflies(this, { x: 60, y: 380, w: 1160, h: 200 }, regionId === 'templo_espiritos' ? 3 : 6, PX * 0.3, 950);
      birds(this, 1280, [20, 160], PX * 0.4, 960);
    }
    if (regionId === 'templo_espiritos') this.add.particles(0, 0, 'fx-void', {
      x: { min: 0, max: 1280 }, y: 720, lifespan: 7000, frequency: 600, speedY: { min: -70, max: -40 }, speedX: { min: -10, max: 10 },
      scale: { start: 0.22, end: 0.05 }, alpha: { start: 0, end: 0.7 }, tint: [0x9fc0ff, 0xe0d0ff], blendMode: 'ADD',
    }).setDepth(905);
    if (mine && regionId !== 'vulcao_brasa') this.time.addEvent({ delay: 1100, loop: true, callback: () => {
      // gotas pingando do teto e espirrando no chão
      const x = Phaser.Math.Between(40, 1240), y1 = Phaser.Math.Between(560, 690);
      const d = this.add.image(x, 120, 'fx-drip').setScale(PX * 0.5).setDepth(y1).setAlpha(0.85);
      this.tweens.add({ targets: d, y: y1, duration: 260 + (y1 - 120) * 1.4, ease: 'Quad.easeIn', onComplete: () => {
        d.destroy();
        const r = this.add.image(x, y1, 'fx-ring').setScale(0.05, 0.02).setAlpha(0.6).setTint(0xbfe6ff).setDepth(y1);
        this.tweens.add({ targets: r, scaleX: 0.25, scaleY: 0.08, alpha: 0, duration: 600, onComplete: () => r.destroy() });
      } });
    } });
    if (regionId === 'vulcao_brasa') {
      this.add.particles(0, 0, 'fx-glow', {
        x: { min: 0, max: 1280 }, y: 730, lifespan: 5000, frequency: 90, speedY: { min: -160, max: -60 }, speedX: { min: -30, max: 30 },
        scale: { start: 0.12, end: 0.02 }, alpha: { start: 1, end: 0 }, tint: [0xffc04a, 0xff6a2a, 0xff3a1a], blendMode: 'ADD',
      }).setDepth(906);
      const heat = this.add.rectangle(640, 700, 1280, 140, 0xff5a1a, 0.12).setBlendMode(Phaser.BlendModes.ADD).setDepth(904);
      this.tweens.add({ targets: heat, alpha: 0.04, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (regionId === 'vulcao_brasa' || regionId === 'fortaleza_porcos_sombrios') this.add.particles(0, 0, 'fx-ash', {
      x: { min: 0, max: 1280 }, y: -10, lifespan: 12000, frequency: 140, speedY: { min: 25, max: 55 }, speedX: { min: -25, max: 10 },
      scale: { min: 0.6, max: 1.4 }, alpha: { start: 0.7, end: 0 }, rotate: { min: 0, max: 360 }, tint: regionId === 'vulcao_brasa' ? 0x6a5a5a : 0xb8a8d0,
    }).setDepth(907);
  }

  private buildForest() {
    const rnd = new Phaser.Math.RandomDataGenerator(['bosque']);
    const W = 20, H = 12;
    const dirt = (x: number, y: number) => y >= 7 && y <= 10 && x >= -1 && x <= W;
    const data: number[][] = [];
    for (let y = 0; y < H; y++) {
      const row: number[] = [];
      for (let x = 0; x < W; x++) {
        if (!dirt(x, y)) { row.push(rnd.pick([275, 275, 275, 276, 277])); continue; }
        row.push(!dirt(x, y - 1) ? 166 : !dirt(x, y + 1) ? 210 : 188);
      }
      data.push(row);
    }
    const map = this.make.tilemap({ data, tileWidth: 16, tileHeight: 16 });
    map.createLayer(0, map.addTilesetImage('floor', 'floor', 16, 16, 0, 0)!, 0, 0)!.setScale(PX);
    const tex = this.textures.get('nature');
    for (const [n, cx, cy] of [['pinheiro', 2, 0], ['arvore', 0, 0], ['seca', 4, 0], ['bambu', 6, 0]] as const) if (!tex.has(n)) tex.add(n, 0, cx * 16, cy * 16, 32, 32);
    const tint = 0xa8c8b0; // mata mais escura e úmida
    for (let row = 0; row < 3; row++) {
      for (let x = -1; x < W; x += 2) {
        const tx = x + (row % 2), ty = row * 1.6 + 0.4;
        this.add.image(tx * 16 * PX, ty * 16 * PX + 32 * PX, 'nature', rnd.pick(['pinheiro', 'arvore', 'pinheiro', 'seca'])).setOrigin(0, 1).setScale(PX).setTint(row < 1 ? 0x8fb09a : tint).setDepth(ty);
      }
    }
    for (let x = -1; x < W; x += 2) this.add.image(x * 16 * PX, 12.9 * 16 * PX, 'nature', rnd.pick(['pinheiro', 'arvore'])).setOrigin(0, 1).setScale(PX).setTint(0x7f9f8a).setDepth(1000);
    for (const [x, y, c] of [[180, 420, 0x9affe0], [1090, 450, 0xc58bff], [640, 260, 0xd9ffb0]] as const) {
      const g = this.add.image(x, y, 'fx-glow').setScale(2.2).setTint(c).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.25).setDepth(899);
      this.tweens.add({ targets: g, alpha: 0.12, duration: 1800 + x, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  /** Galeria das Minas Esquecidas: chão de terra batida, paredão de rocha, cristais e lampiões. */
  private buildMine(floor = 0xb8a8a0) {
    const rnd = new Phaser.Math.RandomDataGenerator(['minas']);
    const W = 20, H = 12;
    const trail = (x: number, y: number) => y >= 7 && y <= 10 && x >= -1 && x <= W;
    const data: number[][] = [];
    for (let y = 0; y < H; y++) {
      const row: number[] = [];
      for (let x = 0; x < W; x++) {
        if (!trail(x, y)) { row.push(rnd.pick([429, 429, 429, 430, 431])); continue; }
        row.push(!trail(x, y - 1) ? 320 : !trail(x, y + 1) ? 364 : 342);
      }
      data.push(row);
    }
    const map = this.make.tilemap({ data, tileWidth: 16, tileHeight: 16 });
    map.createLayer(0, map.addTilesetImage('floor', 'floor', 16, 16, 0, 0)!, 0, 0)!.setScale(PX).setTint(floor);
    // paredão: 3 fileiras de rocha da TilesetRelief (colunas 4-6, linhas 5-7)
    for (let x = 0; x < W; x++) for (let r = 0; r < 3; r++) {
      const col = 4 + (x % 3);
      for (const [ry, fy] of r === 0 ? [[0, 5], [1, 6]] : [[r + 1, 6]]) this.add.image(x * 16 * PX, ry * 16 * PX, 'relief', fy * 20 + col).setOrigin(0).setScale(PX).setTint(0x9a8a90).setDepth(1);
    }
    for (let x = 0; x < W; x++) this.add.image(x * 16 * PX, 4 * 16 * PX, 'relief', 7 * 20 + 4 + (x % 3)).setOrigin(0).setScale(PX).setTint(0x9a8a90).setDepth(1);
    // cristais e caixotes encostados no paredão
    for (const [x, f, c] of [[1.2, 28, 0x6fb2ff], [4.6, 29, 0xffffff], [9.3, 30, 0xff8a5a], [13.8, 28, 0x6fb2ff], [17.5, 31, 0xffd27a]] as const) {
      this.add.image(x * 16 * PX, 5.6 * 16 * PX, 'dungeon', f).setOrigin(0.5, 1).setScale(PX).setDepth(2);
      const g = this.add.image(x * 16 * PX, 5.1 * 16 * PX, 'fx-glow').setScale(1.6).setTint(c).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setDepth(899);
      this.tweens.add({ targets: g, alpha: 0.15, duration: 1400 + x * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    for (const x of [6.8, 15.6]) this.add.image(x * 16 * PX, 5.8 * 16 * PX, 'dungeon', 14).setOrigin(0.5, 1).setScale(PX).setDepth(2);
    // escuridão nas bordas
    const shade = this.add.graphics().setDepth(990);
    for (let i = 0; i < 10; i++) {
      shade.fillStyle(0x0a0710, 0.06);
      shade.fillRect(0, 0, 1280, 40 + i * 8);
      shade.fillRect(0, 0, 30 + i * 14, 720);
      shade.fillRect(1280 - 30 - i * 14, 0, 30 + i * 14, 720);
    }
  }

  private pos(m: Mon) { return new Phaser.Math.Vector2(m.homeX, m.homeY - m.sprite.displayHeight * 0.5); }
  private heroPos() { return new Phaser.Math.Vector2(this.hero.x + 10, GROUND - 90); }

  // ---------------- fila de eventos ----------------
  private async pump() {
    if (this.busy) return;
    this.busy = true;
    while (this.queue.length && this.scene.isActive()) {
      const fast = this.queue.length > 8; // atrasado (aba em segundo plano): anima mais rápido
      await this.play(this.queue.shift()!, fast);
    }
    this.busy = false;
  }

  private async play(e: HuntEvent, fast: boolean) {
    const cls = CLASS_BY_ID[net.character!.classId];
    switch (e.t) {
      case 'wave': {
        for (const m of this.mons.values()) this.removeMon(m, false);
        e.monsters.forEach((m, i) => this.spawn(m, i, !fast));
        this.ui.wave.textContent = e.boss ? `Onda ${e.wave} · CHEFE` : `Onda ${e.wave}`;
        for (const m of e.monsters) if (m.elite) this.logLine(`⭐ <b>${esc(MONSTERS[m.defId].name)} ${ELITES[m.elite].name}</b>: ${esc(ELITES[m.elite].text)}`, 'bad');
        if (e.boss) {
          this.logLine(`👑 <b>${esc(MONSTERS[e.monsters[0].defId].name)}</b> saiu do trono!`, 'bad');
          if (!fast) { this.cameras.main.shake(500, 0.006); floatText(this, 860, GROUND - 330, 'CHEFE!', '#ff7a6a', 44, 60); }
        }
        if (!fast) await wait(this, 500);
        break;
      }
      case 'skill': {
        floatText(this, this.hero.x, GROUND - 230, e.name, '#E9B95E', 30, 30);
        this.logLine(`✨ <b>${esc(e.name)}</b>${e.auto ? ' <i>(automática)</i>' : ''}`);
        const kind = e.kind as SkillKind;
        const targets = kind === 'cura' ? [this.heroPos()] : [...this.mons.values()].map((m) => this.pos(m));
        const fx = () => castFx(this, cls.id, kind, this.hero.handPoint(), targets, true);
        if (fast) break;
        if (cls.style === 'corpo') await this.hero.attackMelee(() => void fx(), true);
        else await this.hero.cast(() => void fx(), true);
        break;
      }
      case 'hit': {
        if (e.from === 'player' && this.giant) {
          const g = this.giant;
          g.setTintFill(0xffffff);
          this.time.delayedCall(60, () => g.active && g.setTint(0xd08a8a));
        }
        if (e.from === 'player') {
          const m = this.mons.get(e.to as number);
          if (!m) break;
          const land = () => {
            m.hp = e.hp;
            this.drawBar(m);
            damageNumber(this, m.homeX, m.sprite.y - m.sprite.displayHeight - 30, e.dmg, e.crit, false);
            m.sprite.setTintFill(0xffffff);
            this.time.delayedCall(70, () => { m.sprite.clearTint(); if (m.enraged) m.sprite.setTint(0xff7a6a); });
            if (m.hp > 0) this.monAnim(m, 'hit');
            this.tweens.add({ targets: m.sprite, x: m.homeX + 18, duration: 60, yoyo: true });
          };
          if (fast || e.skill) { land(); if (e.skill && !fast) await wait(this, 120); break; }
          const to = this.pos(m);
          if (cls.style === 'corpo') await this.hero.attackMelee(() => { void basicFx(this, cls.id, 'corpo', this.hero.handPoint(), to); land(); });
          else {
            let p: Promise<void> = Promise.resolve();
            const fire = () => { p = basicFx(this, cls.id, cls.style, this.hero.handPoint(), to).then(land); };
            await (cls.style === 'distancia' ? this.hero.attackRanged(fire) : this.hero.cast(fire));
            await p;
          }
        } else {
          const m = this.mons.get(e.from);
          const land = () => {
            if (e.dodge) { floatText(this, this.hero.x, GROUND - 200, 'Esquivou!', '#9fe6ff', 26, 50); return; }
            this.setHp(e.hp);
            this.hero.hurt();
            damageNumber(this, this.hero.x, GROUND - 200, e.dmg, e.crit, true);
            burst(this, this.hero.x + 20, GROUND - 90, 'fx-spark', 5, { gravityY: 0, lifespan: 300 });
          };
          if (!m || fast) { land(); break; }
          // preparação: recua um pouco antes do bote
          await new Promise<void>((r) => this.tweens.add({ targets: m.sprite, x: m.homeX + 18, duration: 110, ease: 'Quad.easeOut', onComplete: () => r() }));
          await new Promise<void>((r) => this.tweens.add({
            targets: m.sprite, x: m.homeX - 70, duration: 160, ease: 'Quad.easeIn', yoyo: true,
            onYoyo: () => land(), onComplete: () => { m.sprite.x = m.homeX; r(); },
          }));
        }
        break;
      }
      case 'enrage': {
        const m = this.mons.get(e.uid);
        if (!m) break;
        m.enraged = true;
        m.sprite.setTint(0xff7a6a);
        this.logLine(`😡 <b>${esc(MONSTERS[m.defId].name)}</b> ficou furioso: ataca mais rápido e mais forte!`, 'bad');
        if (!fast) { this.cameras.main.shake(400, 0.008); floatText(this, m.homeX, m.sprite.y - m.sprite.displayHeight - 50, 'FURIOSO!', '#ff7a6a', 36, 60); }
        break;
      }
      case 'heal':
        this.setHp(e.hp);
        floatText(this, this.hero.x, GROUND - 200, `+${e.amount}`, '#8fe36a', 34);
        if (e.source === 'potion') { this.logLine(`🧪 Poção: +${e.amount} de vida`); burst(this, this.hero.x, GROUND - 80, 'fx-spark', 6, { gravityY: -200, lifespan: 700 }); }
        break;
      case 'mheal': {
        const m = this.mons.get(e.uid);
        if (!m) break;
        m.hp = e.hp;
        this.drawBar(m);
        if (!fast) floatText(this, m.homeX, m.sprite.y - m.sprite.displayHeight - 30, `+${e.amount}`, '#c86aff', 24, 50);
        break;
      }
      case 'kill': {
        const m = this.mons.get(e.uid);
        const def = MONSTERS[e.defId];
        this.logLine(`⚔ ${esc(def.name)} derrotado · <span class="xp">+${e.xp} XP</span> · <span class="gold">+${e.gold} ouro</span>`);
        if (m) {
          const p = this.pos(m);
          this.removeMon(m, !fast);
          if (!fast) {
            floatText(this, p.x, p.y - 30, `+${e.xp} XP`, '#c9b8ff', 26, 90);
            for (let i = 0; i < Math.min(6, e.gold); i++) {
              const coin = this.add.image(p.x, p.y, 'it-coin').setScale(PX).setDepth(2500);
              this.tweens.add({ targets: coin, x: p.x + Phaser.Math.Between(-60, 60), y: p.y - Phaser.Math.Between(60, 140), duration: 260, ease: 'Quad.easeOut', yoyo: false,
                onComplete: () => this.tweens.add({ targets: coin, x: 120, y: 40, scale: PX * 0.6, duration: 520, delay: i * 40, ease: 'Quad.easeIn', onComplete: () => coin.destroy() }) });
            }
          }
          e.loot.forEach((id, i) => {
            const it = ITEMS[id];
            this.logLine(`🎁 <span class="loot" style="color:${RARITY[it.rarity].color}">${esc(it.name)}</span>`, 'loot');
            if (!fast) floatText(this, p.x, p.y - 70 - i * 30, it.name, RARITY[it.rarity].color, 22, 50);
            if (it.rarity !== 'comum') toast(`Saque ${RARITY[it.rarity].name.toLowerCase()}: ${it.name}!`, 'gold');
          });
        }
        if (!this.mons.size && !fast) { this.ui.wave.textContent = 'Onda vencida!'; await this.hero.victory(); }
        break;
      }
      case 'defeat':
        this.logLine('💫 Você foi nocauteado!', 'bad');
        this.hero.knockOut();
        burst(this, this.hero.x, GROUND - 150, 'fx-spark', 6, { gravityY: -80 });
        await wait(this, 900);
        break;
    }
  }

  private levelUp(level: number) {
    this.logLine(`🌟 Subiu para o nível ${level}! +1 ponto de talento (menu 🌳 Talentos na vila)`, 'lvl');
    floatText(this, 640, 300, `NÍVEL ${level}!`, '#E9B95E', 64, 40);
    burst(this, this.hero.x, GROUND - 100, 'fx-spark', 16, { gravityY: -100, speed: { min: 120, max: 320 } });
    this.cameras.main.flash(250, 255, 240, 180);
  }

  private leave(reason?: string) {
    if (this.leaving) return;
    this.leaving = true;
    if (reason) toast(reason, 'err');
    this.time.delayedCall(reason ? 1400 : 0, () => {
      this.cameras.main.fadeOut(350, 33, 27, 42);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('village'));
    });
  }

  update() {
    if (!this.ui) return;
    const left = Math.max(0, this.skillReadyAt - net.serverNow());
    const total = net.character!.activeSkill.cooldownMs;
    const cd = this.ui.bar.querySelector<HTMLElement>('#cd');
    if (cd) {
      cd.style.setProperty('--p', `${(left / total) * 100}%`);
      cd.textContent = left > 0 ? String(Math.ceil(left / 1000)) : '';
    }
    const pots = net.character?.inventory.filter((i) => ITEMS[i.itemId]?.heal).reduce((n, i) => n + i.qty, 0) ?? 0;
    const pn = this.ui.bar.querySelector('#potn');
    if (pn && pn.textContent !== String(pots)) pn.textContent = String(pots);
  }
}
