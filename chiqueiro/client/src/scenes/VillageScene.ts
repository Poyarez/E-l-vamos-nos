// Vila do Chiqueiro (vista de cima, tiles do pacote Ninja Adventure): ponto social com construções,
// moradores e os jogadores reais conectados.
import Phaser from 'phaser';
import { REGIONS } from '../../../shared/world.ts';
import { gearLayers } from '../../../shared/gearlook.ts';
import { ITEMS, weaponLook } from '../../../shared/items.ts';
/** Nome e nível, com a sigla da guilda embaixo. */
const tagText = (name: string, level: number, tag?: string) => `${name} · Nv ${level}${tag ? `\n[${tag}]` : ''}`;
const petTex = (id?: string) => (id ? ITEMS[id]?.pet : undefined);
import type { PresenceView } from '../../../shared/protocol.ts';
import { HOUSE_STAMPS, S, type Dir } from '../pack/assets.ts';
import { playMusic, toggleMute } from '../pack/music.ts';
import { net } from '../game/net.ts';
import { Pig } from '../game/Pig.ts';
import { birds, butterflies, ripples, smoke } from '../game/ambient.ts';
import { closePanel, esc, isPanelOpen, mount, mountHud, forgePanel, panel, questPanel, guildPanel, shopPanel, toast } from '../ui/ui.ts';

export const MAP_W = 48, MAP_H = 30;
const T = 16 * S;                 // um tile na tela
const SPEED = 300;
const GRASS = [275, 275, 275, 275, 275, 276, 277];
const DIRT = { tl: 165, t: 166, tr: 167, l: 187, c: 188, r: 189, bl: 209, b: 210, br: 211 };
// regiões especiais (em tiles): lago, jardim e curral
const POND = { x: 15, y: 22, w: 6, h: 5 };
const GARDEN = { x: 26, y: 23, w: 4, h: 3 };
const PEN = { x: 40, y: 3, w: 6, h: 5 };

interface Spot { id: string; label: string; npc: string; kit: string; lines: string[]; open: () => void; stamp: string; tx: number; ty: number; npcAt?: [number, number] }
type Rect = [number, number, number, number];

export class VillageScene extends Phaser.Scene {
  private me!: Pig;
  private target: Phaser.Math.Vector2 | null = null;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'e', Phaser.Input.Keyboard.Key>;
  private spots: Spot[] = [];
  private near: Spot | null = null;
  private prompt!: HTMLElement;
  private others = new Map<number, { pig: Pig; label: Phaser.GameObjects.Text }>();
  private myLabel!: Phaser.GameObjects.Text;
  private blocks: Rect[] = [];
  private doors = new Map<string, Phaser.Math.Vector2>();
  private lastSent = 0;
  private sent = '';

  constructor() { super('village'); }

  create() {
    this.blocks = [];
    this.others.clear();
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MAP_W * T, MAP_H * T).setBackgroundColor('#5d8a52').setZoom(0.75); // 3 px de tela por pixel da arte: mostra mais da vila
    this.buildGround();
    this.buildSpots();
    this.buildLife();
    this.buildScenery();

    const c = net.character!;
    const p = net.players.find((x) => x.id === c.id);
    const start = p && p.y ? new Phaser.Math.Vector2(p.x, p.y) : new Phaser.Math.Vector2(23.5 * T, 18 * T);
    this.me = new Pig(this, start.x, start.y, { classId: c.classId, appearance: c.appearance });
    this.myLabel = this.nameLabel(tagText(c.name, c.level, c.guild?.tag), '#E9B95E').setAlign('center');
    cam.startFollow(this.me, true, 0.1, 0.1);
    cam.fadeIn(400, 20, 27, 27);
    playMusic(this, 'music-village');

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys({ up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D', e: 'E' }) as typeof this.keys;
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => { if (!isPanelOpen()) this.target = new Phaser.Math.Vector2(ptr.worldX, ptr.worldY); });
    this.keys.e.on('down', () => this.near && !isPanelOpen() && this.near.open());

    const unHud = mountHud({ menu: true });
    this.prompt = mount('<div class="prompt"></div>');
    this.prompt.addEventListener('click', () => this.near?.open());
    const mute = mount(`<button class="btn paper mute" aria-label="Som">${this.sound.mute ? '🔇' : '🔊'}</button>`);
    mute.addEventListener('click', () => { mute.textContent = toggleMute(this) ? '🔇' : '🔊'; });

    const onPresence = () => this.syncOthers(net.players);
    const onChar = () => { this.myLabel.setText(tagText(net.character!.name, net.character!.level, net.character!.guild?.tag)); this.me.setPet(petTex(net.character!.equipped.mascote)); this.me.setMount(ITEMS[net.character!.equipped.montaria ?? '']?.mount); this.me.setTint(ITEMS[net.character!.equipped.cosmetico ?? '']?.tint); this.me.setOutfit(ITEMS[net.character!.equipped.traje ?? '']?.outfit); this.me.setWeapon(weaponLook(net.character!.equipped.arma)); this.me.setGear(gearLayers(net.character!.equipped)); };
    onChar();
    const onHunt = (m: { hunt: unknown; reason?: string }) => {
      if (m.hunt) { closePanel(); cam.fadeOut(300, 20, 27, 27); cam.once('camerafadeoutcomplete', () => this.scene.start('hunt')); }
      else if (m.reason) toast(m.reason, 'err');
    };
    net.on('presence', onPresence);
    net.on('character', onChar);
    net.on('hunt.state', onHunt);
    const onChat = (m: { id: number; text: string }) => (m.id === net.character?.id ? this.me : this.others.get(m.id)?.pig)?.say(m.text);
    net.on('chat', onChat);
    this.syncOthers(net.players);
    // Descanso após nocaute: contagem e opção de ficar na vila.
    const rest = mount('<div class="rest" role="status" hidden></div>');
    rest.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) net.send({ type: 'hunt.stop' }); });
    const drawRest = () => {
      rest.hidden = !net.restUntil;
      if (!net.restUntil) return;
      const left = Math.ceil((net.restUntil - net.serverNow()) / 1000);
      const msg = left > 0 ? `💤 Descansando… volta à caçada em ${left} s` : net.gate.active ? '⚔ Voltando à caçada…' : '💤 Volta à caçada quando a live voltar';
      if (rest.dataset.msg !== msg) { rest.dataset.msg = msg; rest.innerHTML = `<span>${msg}</span><button class="btn paper">Ficar na vila</button>`; }
    };
    drawRest();
    const restTimer = this.time.addEvent({ delay: 500, loop: true, callback: drawRest });
    this.events.once('shutdown', () => {
      net.off('presence', onPresence); net.off('character', onChar); net.off('hunt.state', onHunt); net.off('chat', onChat);
      restTimer.remove(); rest.remove();
      unHud(); this.prompt.remove(); mute.remove(); closePanel(); this.others.clear();
    });
  }

  private nameLabel(text: string, color: string) {
    return this.add.text(0, 0, text, { fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '20px', color, stroke: '#141b1b', strokeThickness: 5 })
      .setOrigin(0.5, 1).setResolution(2).setDepth(99999);
  }

  // ---------------- chão: grama + caminhos de terra com bordas automáticas ----------------
  private buildGround() {
    const dirt = (x: number, y: number) =>
      (y >= 14 && y <= 16 && x >= 3 && x <= 45) ||   // rua principal
      (x >= 22 && x <= 24 && y >= 3 && y <= 27) ||   // rua norte–sul
      (x >= 18 && x <= 28 && y >= 11 && y <= 19);    // praça
    const rnd = new Phaser.Math.RandomDataGenerator(['chiqueiro']);
    const data: number[][] = [];
    for (let y = 0; y < MAP_H; y++) {
      const row: number[] = [];
      for (let x = 0; x < MAP_W; x++) {
        if (!dirt(x, y)) { row.push(rnd.pick(GRASS)); continue; }
        const n = dirt(x, y - 1), s = dirt(x, y + 1), w = dirt(x - 1, y), e = dirt(x + 1, y);
        row.push(!n && !w ? DIRT.tl : !n && !e ? DIRT.tr : !s && !w ? DIRT.bl : !s && !e ? DIRT.br : !n ? DIRT.t : !s ? DIRT.b : !w ? DIRT.l : !e ? DIRT.r : DIRT.c);
      }
      data.push(row);
    }
    const map = this.make.tilemap({ data, tileWidth: 16, tileHeight: 16 });
    const ts = map.addTilesetImage('floor', 'floor', 16, 16, 0, 0)!;
    map.createLayer(0, ts, 0, 0)!.setScale(S).setDepth(-10);
  }

  /** Coloca um recorte de tileset (casa, árvore…) com os pés na linha de baixo e bloqueia a parte de baixo. */
  private stamp(tex: string, frame: string | number, tx: number, ty: number, wTiles: number, hTiles: number, blockRows = Math.max(1, hTiles - 1)) {
    const x = tx * T, yBottom = (ty + hTiles) * T;
    const img = this.add.image(x, yBottom, tex, frame).setOrigin(0, 1).setScale(S).setDepth(yBottom);
    this.blocks.push([x + 6, yBottom - blockRows * T, wTiles * T - 12, blockRows * T - 6]);
    return img;
  }

  private natureFrame(name: string, col: number, row: number, w: number, h: number) {
    const t = this.textures.get('nature');
    if (!t.has(name)) t.add(name, 0, col * 16, row * 16, w * 16, h * 16);
    return name;
  }

  private buildScenery() {
    const rnd = new Phaser.Math.RandomDataGenerator(['arvores']);
    const tree = this.natureFrame('arvore', 0, 0, 2, 2);
    const tree2 = this.natureFrame('arvore2', 16, 0, 2, 2);
    const pine = this.natureFrame('pinheiro', 2, 0, 2, 2);
    const bush = this.natureFrame('arbusto', 0, 10, 1, 1);
    const flowers = [this.natureFrame('girassol', 0, 11, 1, 1), this.natureFrame('flor', 6, 11, 1, 1), this.natureFrame('tulipa', 3, 11, 1, 1)];
    const inZone = (tx: number, ty: number, w: number, h: number) => [POND, GARDEN, PEN].some((z) => tx < z.x + z.w + 1 && tx + w > z.x - 1 && ty < z.y + z.h + 1 && ty + h > z.y - 2);
    const free = (tx: number, ty: number, w = 2, h = 2) => !inZone(tx, ty, w, h) && !this.blocks.some(([bx, by, bw, bh]) => tx * T < bx + bw + T && (tx + w) * T > bx - T && ty * T < by + bh + T && (ty + h) * T > by - T * 2)
      && !((ty + h >= 13 && ty <= 17) || (tx + w >= 21 && tx <= 25) || (tx + w >= 17 && tx <= 29 && ty + h >= 10 && ty <= 20));
    // moldura de árvores em volta do mapa
    for (let x = 0; x < MAP_W; x += 2) {
      this.stamp('nature', rnd.pick([tree, tree2, pine]), x, -1, 2, 2, 1);
      this.stamp('nature', rnd.pick([tree, tree2, pine]), x, MAP_H - 2, 2, 2, 1);
    }
    for (let y = 1; y < MAP_H - 2; y += 2) {
      if (y < 13 || y > 16) this.stamp('nature', rnd.pick([tree, pine]), 0, y, 2, 2, 1);
      this.stamp('nature', rnd.pick([tree, pine]), MAP_W - 2, y, 2, 2, 1);
    }
    // bosquezinhos e flores espalhados
    for (let i = 0; i < 26; i++) {
      const tx = rnd.between(3, MAP_W - 5), ty = rnd.between(2, MAP_H - 5);
      if (free(tx, ty)) this.stamp('nature', rnd.pick([tree, tree2]), tx, ty, 2, 2, 1);
    }
    for (let i = 0; i < 70; i++) {
      const tx = rnd.between(2, MAP_W - 3), ty = rnd.between(2, MAP_H - 3);
      if (!free(tx, ty, 1, 1)) continue;
      const k = rnd.frac() < 0.35 ? bush : rnd.pick(flowers);
      this.add.image(tx * T, (ty + 1) * T, 'nature', k).setOrigin(0, 1).setScale(S).setDepth((ty + 1) * T - 20);
    }
    // vaga-lumes ao entardecer
    this.add.particles(0, 0, 'fx-glow', {
      x: { min: 0, max: MAP_W * T }, y: { min: 0, max: MAP_H * T }, lifespan: 5000, frequency: 160, speedX: { min: -14, max: 14 }, speedY: { min: -14, max: 14 },
      scale: { start: 0.12, end: 0.03 }, alpha: { start: 0, end: 0.9 }, tint: 0xfff3a0, blendMode: 'ADD',
    }).setDepth(99990);
  }

  /** Vida na vila: lago com vitórias-régias, jardim florido, curral com bichos, bandeiras, adereços e sombras de nuvens. */
  private buildLife() {
    const nine = (z: { x: number; y: number; w: number; h: number }, tex: string, cols: number, c0: number, r0: number) => {
      const data: number[][] = [];
      for (let y = 0; y < MAP_H; y++) data.push(Array.from({ length: MAP_W }, (_, x) => {
        if (x < z.x || x >= z.x + z.w || y < z.y || y >= z.y + z.h) return -1;
        const col = x === z.x ? 0 : x === z.x + z.w - 1 ? 2 : 1, row = y === z.y ? 0 : y === z.y + z.h - 1 ? 2 : 1;
        return (r0 + row) * cols + c0 + col;
      }));
      const map = this.make.tilemap({ data, tileWidth: 16, tileHeight: 16 });
      map.createLayer(0, map.addTilesetImage(tex, tex, 16, 16, 0, 0)!, 0, 0)!.setScale(S).setDepth(-9);
    };
    // lago
    nine(POND, 'water', 28, 0, 6);
    this.blocks.push([POND.x * T + 10, POND.y * T + 10, POND.w * T - 20, POND.h * T - 20]);
    for (const [x, y] of [[16.3, 23.4], [18.6, 24.6], [17.2, 25.2]]) this.add.image(x * T, y * T, 'water', 3 * 28 + 11).setScale(S).setDepth(-8);
    // brilho suave na água
    for (const [x, y] of [[17.5, 23.6], [19.2, 24.8]]) {
      const g = this.add.image(x * T, y * T, 'fx-glow').setScale(0.5).setTint(0xdff6ff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setDepth(-8);
      this.tweens.add({ targets: g, alpha: 0.1, duration: 1600 + x * 40, yoyo: true, repeat: -1 });
    }
    // jardim florido cercado
    nine(GARDEN, 'field', 5, 0, 6);
    const flowers = [this.natureFrame('girassol', 0, 11, 1, 1), this.natureFrame('flor', 6, 11, 1, 1), this.natureFrame('tulipa', 3, 11, 1, 1)];
    for (let x = GARDEN.x; x < GARDEN.x + GARDEN.w; x++) for (let y = GARDEN.y; y < GARDEN.y + GARDEN.h; y++) {
      this.add.image(x * T + T / 2, (y + 1) * T - 6, 'nature', flowers[(x + y) % 3]).setOrigin(0.5, 1).setScale(S * 0.9).setDepth((y + 1) * T - 6);
    }
    // curral com bichos
    const el = this.textures.get('element');
    const elFrame = (name: string, c: number, r: number, w: number, h: number) => { if (!el.has(name)) el.add(name, 0, c * 16, r * 16, w * 16, h * 16); return name; };
    const fence = elFrame('cerca', 11, 2, 3, 2);
    for (let x = PEN.x; x < PEN.x + PEN.w; x += 3) {
      this.stamp('element', fence, x, PEN.y - 1, 3, 2, 1);
      this.stamp('element', fence, x, PEN.y + PEN.h - 1, 3, 2, 1);
    }
    this.add.image(PEN.x * T, (PEN.y + 1) * T, 'element', elFrame('palha', 12, 4, 4, 3)).setOrigin(0, 0).setScale(S).setDepth(-7);
    const critter = (key: string, zone: { x: number; y: number; w: number; h: number }) => {
      const pos = () => new Phaser.Math.Vector2((zone.x + 0.5 + Math.random() * (zone.w - 1)) * T, (zone.y + 1 + Math.random() * (zone.h - 1.6)) * T);
      const p0 = pos();
      const sp = this.add.sprite(p0.x, p0.y, `an-${key}`).setOrigin(0.5, 1).setScale(S).play({ key: `an-${key}`, startFrame: Math.floor(Math.random() * 2) });
      const go = () => {
        const p = pos();
        sp.setFlipX(p.x < sp.x).play(`an-${key}`, true);
        this.tweens.add({ targets: sp, x: p.x, y: p.y, duration: (p.distance(sp) / 40) * 1000, onUpdate: () => sp.setDepth(sp.y), onComplete: () => { sp.stop(); this.time.delayedCall(1200 + Math.random() * 3000, go); } });
      };
      this.time.delayedCall(Math.random() * 2000, go);
    };
    for (const k of ['pig', 'pig', 'pig_black', 'cow', 'chicken', 'chicken_brown']) critter(k, PEN);
    for (const k of ['chicken', 'chicken_brown', 'cat']) critter(k, { x: 5, y: 15.5, w: 12, h: 3 });
    // adereços espalhados
    const props: [string, number, number, number, number, number, number][] = [
      ['barril', 0, 0, 1, 1, 14.2, 13.6], ['barril2', 0, 0, 1, 1, 19, 13.4], ['jarro', 3, 0, 1, 1, 19.6, 13.6], ['caixote', 8, 0, 1, 1, 13.4, 13.7],
      ['carroca', 0, 3, 2, 2, 41, 9.5], ['varal', 14, 2, 2, 2, 8.5, 22.3], ['placa', 6, 3, 1, 2, 25.2, 17.2],
      ['feno', 12, 5, 1, 1, 46, 8.5], ['vaso', 0, 7, 1, 2, 28.2, 13.5], ['vaso2', 0, 7, 1, 2, 21.2, 10.2],
    ];
    for (const [n, c, r, w, h, x, y] of props) {
      const img = this.add.image(x * T, y * T, 'element', elFrame(n, c, r, w, h)).setOrigin(0, 1).setScale(S).setDepth(y * T);
      this.blocks.push([img.x + 6, img.y - T * 0.6, w * T - 12, T * 0.5]);
    }
    // ondinhas no lago, borboletas no jardim e nas flores, pássaros cruzando o céu
    ripples(this, { x: (POND.x + 0.8) * T, y: (POND.y + 0.8) * T, w: (POND.w - 1.6) * T, h: (POND.h - 1.6) * T }, -7);
    butterflies(this, { x: (GARDEN.x - 2) * T, y: (GARDEN.y - 2) * T, w: (GARDEN.w + 4) * T, h: (GARDEN.h + 3) * T }, 5, S * 0.3);
    butterflies(this, { x: 2 * T, y: 14 * T, w: (MAP_W - 4) * T, h: 12 * T }, 6, S * 0.3);
    birds(this, MAP_W * T, [T, MAP_H * T * 0.6], S * 0.4, 99985, MAP_H * T * 0.5);
    // sombras de nuvens passando
    for (let i = 0; i < 4; i++) {
      const c = this.add.ellipse(Math.random() * MAP_W * T, Math.random() * MAP_H * T, 520 + i * 90, 260, 0x0c1a10, 0.07).setDepth(99980);
      this.tweens.add({ targets: c, x: c.x + MAP_W * T * 0.6, duration: 90000 + i * 15000, repeat: -1, onRepeat: () => (c.x = -400) });
    }
  }

  // ---------------- pontos de interesse e moradores ----------------
  private buildSpots() {
    const wip = (what: string, phase: string) => `<div class="wip">🛠 ${esc(what)}<small>Em construção — previsto para a ${esc(phase)}. Nada aqui é simulado: quando abrir, funcionará de verdade.</small></div>`;
    const npcBox = (s: Spot, line: string) => `<div class="npc"><div><b>${esc(s.npc)}</b><br>“${esc(line)}”</div></div>`;
    const say = (s: Spot) => s.lines[Math.floor(Math.random() * s.lines.length)];
    const sp = (id: string) => this.spots.find((s) => s.id === id)!;

    this.spots = [
      { id: 'portal', stamp: 'portal', tx: 3, ty: 11, npcAt: [7, 13], label: 'Portal das Regiões', npc: 'Guarda Pernil', kit: 'npc_guarda',
        lines: ['O Bosque dos Lodos está aberto. O resto... ainda tem andaime.', 'Volte inteiro. Ou pelo menos com o focinho.'],
        open: () => this.regionPanel() },
      { id: 'forja', stamp: 'forja', tx: 9, ty: 10, npcAt: [13.5, 13], label: 'Oficina de Profissões', npc: 'Ferreira Brasa', kit: 'npc_ferreira',
        lines: ['Traga Gosma de Lodo e Coração de Lodo. Logo isso vira lâmina!', 'Minério e cristal das Minas? Agora sim, metal de verdade!', 'Cuidado com a bigorna. Ela morde.', 'Duas profissões por porquinho. Escolha com o focinho, não com a barriga!'],
        open: () => forgePanel(npcBox(sp('forja'), say(sp('forja')))) },
      { id: 'loja', stamp: 'loja', tx: 15, ty: 10, npcAt: [18.5, 12.6], label: 'Lavagem & Cia.', npc: 'Seu Toicinho', kit: 'npc_mercador',
        lines: ['Poção de Lavagem fresquinha... ok, de ontem.', 'Compro gosma, esporo, coração... até graveto!', 'Ouro aqui volta pro chiqueiro, nada de inflação!'],
        open: () => shopPanel(npcBox(sp('loja'), say(sp('loja')))) },
      { id: 'praca', stamp: 'estatua', tx: 25, ty: 11, label: 'Praça do Focinho Dourado', npc: 'Estátua do Fundador', kit: '',
        lines: ['Aqui se reúnem os aventureiros da live.'], open: () => this.plazaPanel() },
      { id: 'quadro', stamp: 'quadro', tx: 29, ty: 10, npcAt: [33.5, 13], label: 'Quadro de Missões', npc: 'Vovó Banha', kit: 'npc_anciao',
        lines: ['Meu netinho sumiu no bosque... brincadeira, ele só foi caçar lodos.', 'Missão de hoje: derrote lodos. Amanhã: derrote mais lodos.'],
        open: () => questPanel(npcBox(sp('quadro'), say(sp('quadro')))) },
      { id: 'guilda', stamp: 'guilda', tx: 36, ty: 8, npcAt: [40.5, 13], label: 'Guilda dos Ofícios', npc: 'Mestre Torresmo', kit: 'npc_mineiro',
        lines: ['Cada abate conta. Um dia você ainda vira Lenda do Chiqueiro.', 'Picareta afiada, focinho atento.'],
        open: () => guildPanel(npcBox(sp('guilda'), say(sp('guilda')))) },
      { id: 'palco', stamp: 'palco', tx: 12, ty: 19, npcAt: [15, 20.6], label: 'Palco dos Eventos', npc: 'Bardo Chouriço', kit: 'npc_bardo',
        lines: ['Quando a live pega fogo, este palco também pega!', 'Seguiu o canal? Aqui tem festa de boas-vindas.'],
        open: () => panel('Palco dos Eventos', npcBox(sp('palco'), say(sp('palco'))) + (net.gate.boostUntil
          ? `<p class="wip" style="background:#ffe9a8">⚡ <b>XP e ouro em dobro</b> em todas as caçadas até ${new Date(net.gate.boostUntil).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}! Corra para o portal.</p>`
          : '<p>Nenhum evento agora. Quando o Poyarex anunciar um <b>evento do Palco</b> na live, todas as caçadas rendem XP e ouro em dobro.</p>')
          + wip('Eventos automáticos ligados a seguidores, inscrições, presentes, bits e Kicks — sem vender poder.', 'Fase 6 (Integrações)')) },
      { id: 'masmorra', stamp: 'masmorra', tx: 43, ty: 17, label: 'Caverna do Rei Javali', npc: 'Placa rabiscada', kit: '',
        lines: ['“Não entre. Assinado: o Rei.”'],
        open: () => panel('Caverna do Rei Javali', `<p>Um bafo quente sai da caverna. Ao fundo, algo enorme ronca.</p><p class="tag" style="display:inline-block">Nível 10+ · entre pelo Portal das Regiões</p><p>Javalis da Guarda, Ursos Capangas e Feras das Presas protegem o trono. A cada 6 ondas o <b>Rei Javali</b> aparece; com metade da vida ele fica <b>furioso</b> e bate mais rápido. Derrube-o para ganhar a <b>Coroa Amassada</b>, que a Ferraria transforma no Manto e no Cetro do Rei.</p>`) },
    ];
    // casas dos moradores
    for (const [k, tx, ty] of [['casa_laranja', 4, 4], ['casa_bege', 11, 3], ['casa_escura', 27, 3], ['casa_madeira', 32, 4], ['casa_laranja2', 4, 20], ['casa_pedra', 30, 20], ['casa_bege', 36, 21]] as const) {
      const [, , w, h] = HOUSE_STAMPS[k];
      const img = this.stamp('house', k, tx, ty, w, h);
      if (tx % 2 === 0) smoke(this, img.x + img.displayWidth * 0.3, img.y - img.displayHeight * 0.9, 99970, 0xd8d0e0);
    }

    for (const s of this.spots) {
      const [, , w, h] = HOUSE_STAMPS[s.stamp];
      const img = this.stamp('house', s.stamp, s.tx, s.ty, w, h, s.id === 'portal' || s.id === 'palco' ? 1 : h - 1);
      if (s.id === 'portal') {
        const g = this.add.image(img.x + img.displayWidth / 2, img.y - img.displayHeight * 0.45, 'fx-glow').setScale(1.4).setTint(0xb48cff).setBlendMode(Phaser.BlendModes.ADD).setDepth(img.depth + 1);
        this.tweens.add({ targets: g, alpha: 0.4, scale: 1.2, duration: 900, yoyo: true, repeat: -1 });
        this.blocks.pop(); // dá para atravessar o portal
      }
      if (s.id === 'palco') this.blocks.pop();
      if (s.id === 'forja') smoke(this, img.x + img.displayWidth * 0.3, img.y - img.displayHeight * 0.9, 99970, 0xb8aec4, true);
      if (['forja', 'loja', 'guilda', 'quadro'].includes(s.id)) {
        this.add.sprite(img.x + img.displayWidth - 30, img.y - img.displayHeight + 10, s.id === 'guilda' ? 'flag_blue' : 'flag').setOrigin(0.5, 1).setScale(S).setDepth(img.depth + 1).play({ key: s.id === 'guilda' ? 'flag_blue' : 'flag', startFrame: s.tx % 4 });
      }
      this.doors.set(s.id, new Phaser.Math.Vector2(img.x + img.displayWidth / 2, img.y + T * 0.4));
      this.add.text(img.x + img.displayWidth / 2, img.y - img.displayHeight - 10, s.label, {
        fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '26px', color: '#F4E5BD', stroke: '#141b1b', strokeThickness: 6,
      }).setOrigin(0.5, 1).setResolution(2).setDepth(99998);
      if (!s.kit || !s.npcAt) continue;
      const npc = new Pig(this, s.npcAt[0] * T, s.npcAt[1] * T, { classId: 'guerreiro', appearance: { skin: 0, eyes: 0 }, npc: s.kit }).setDepth(s.npcAt[1] * T);
      this.nameLabel(s.npc, '#F4E5BD').setPosition(npc.x, npc.y - npc.tall - 4).setFontSize(13);
      this.time.addEvent({ delay: 2500 + Math.random() * 3000, loop: true, callback: () => npc.setDir(Phaser.Math.RND.pick(['down', 'left', 'right', 'down'] as Dir[])) });
      this.time.addEvent({ delay: 7000 + Math.random() * 6000, loop: true, callback: () => this.bubble(npc.x, npc.y - npc.tall - 24, s.lines[Math.floor(Math.random() * s.lines.length)]) });
    }
  }

  private bubble(x: number, y: number, text: string) {
    const t = this.add.text(x, y, text, { fontFamily: 'Pixelify Sans', fontSize: '19px', color: '#141b1b', wordWrap: { width: 220 }, align: 'center' })
      .setOrigin(0.5, 1).setResolution(2).setDepth(100001);
    const b = t.getBounds();
    const g = this.add.graphics().setDepth(100000);
    g.fillStyle(0xf4e5bd).lineStyle(3, 0x141b1b);
    g.fillRect(b.x - 10, b.y - 6, b.width + 20, b.height + 12).strokeRect(b.x - 10, b.y - 6, b.width + 20, b.height + 12);
    g.fillTriangle(x - 7, b.bottom + 6, x + 7, b.bottom + 6, x, b.bottom + 16);
    for (const o of [t, g]) { o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 200, hold: 3400, yoyo: true, onComplete: () => o.destroy() }); }
  }

  private regionPanel() {
    const c = net.character!;
    const body = panel('Portal das Regiões', `${net.gate.active ? '' : '<p class="wip" style="background:#f3c6bd">A live está offline: as caçadas abrem quando o Poyarex estiver ao vivo na Twitch ou na Kick.</p>'}
      <div class="regions">${REGIONS.map((r) => {
        const locked = !r.playable || c.level < r.minLevel;
        const why = !r.playable ? 'Em construção' : c.level < r.minLevel ? `Nível ${r.minLevel}` : 'Aberta';
        return `<div class="region ${locked ? 'locked' : ''}"><div class="grow"><h3>${esc(r.name)}</h3><p>${r.playable ? `<b>Nível ${r.minLevel}+</b> · ` : ''}${esc(r.description)}</p></div>
          ${locked ? `<span class="tag">${why}</span>` : `<button class="btn green" data-r="${r.id}" ${net.gate.active ? '' : 'disabled'}>Caçar</button>`}</div>`;
      }).join('')}</div>`, 'Escolha para onde o portal vai te levar.');
    body.addEventListener('click', (e) => {
      const r = (e.target as HTMLElement).closest<HTMLElement>('[data-r]')?.dataset.r;
      if (r) net.send({ type: 'hunt.start', regionId: r });
    });
  }

  private plazaPanel() {
    const here = net.players;
    const body = panel('Praça do Focinho Dourado', `<p>A estátua do Fundador vigia a praça há 200 anos. Ninguém sabe quem a esculpiu.</p>
      <h3>🏅 Temporada ${net.character?.season.number ?? ''}</h3><div class="season">Carregando…</div>
      <h3>🏆 Mural dos Heróis</h3><div class="rank">Carregando…</div>
      <h3>Conectados agora (${here.length})</h3>
      <div class="inv">${here.map((p) => `<div class="item"><span class="n">${esc(p.name)}</span><span class="d">Nível ${p.level} · ${p.scene === 'caca' ? 'caçando' : 'na vila'}</span></div>`).join('')}</div>`,
    'Jogadores reais conectados ao servidor — nenhum é simulado.');
    void fetch('/api/overlay').then((r) => r.json()).then((s: { top: { name: string; classId: string; level: number; kills: number }[]; season: { top: { name: string; kills: number }[] } }) => {
      const se = body.querySelector('.season');
      if (se) se.innerHTML = s.season.top.length ? `<ol>${s.season.top.map((p) => `<li><b>${esc(p.name)}</b> · ${p.kills} abates</li>`).join('')}</ol>` : '<p class="hint">Ninguém pontuou ainda. Cada abate conta.</p>';
      const box = body.querySelector('.rank');
      if (box) box.innerHTML = `<ol>${s.top.map((p) => `<li><b>${esc(p.name)}</b> · Nível ${p.level} · ${p.kills} abates</li>`).join('')}</ol>`;
    }).catch(() => { const box = body.querySelector('.rank'); if (box) box.textContent = 'Mural indisponível agora.'; });
  }

  // ---------------- outros jogadores ----------------
  private syncOthers(list: PresenceView[]) {
    const myId = net.character?.id;
    const seen = new Set<number>();
    for (const p of list) {
      if (p.id === myId || p.scene !== 'vila' || !p.y) continue;
      seen.add(p.id);
      let o = this.others.get(p.id);
      if (!o) {
        const pig = new Pig(this, p.x, p.y, { classId: p.classId, appearance: p.appearance });
        o = { pig, label: this.nameLabel(tagText(p.name, p.level, p.tag), '#ffffff').setAlign('center') };
        this.others.set(p.id, o);
      }
      o.label.setText(tagText(p.name, p.level, p.tag));
      o.pig.setPet(p.pet); o.pig.setMount(p.mount); o.pig.setTint(p.tint); o.pig.setOutfit(p.outfit); o.pig.setWeapon(weaponLook(p.weapon)); o.pig.setGear(p.gear);
      const pig = o.pig;
      const dx = p.x - pig.x, dy = p.y - pig.y;
      if (Math.hypot(dx, dy) > 2) {
        pig.setDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
        pig.walking = true;
        this.tweens.killTweensOf(pig);
        this.tweens.add({ targets: pig, x: p.x, y: p.y, duration: (Math.hypot(dx, dy) / SPEED) * 1000, onComplete: () => (pig.walking = false) });
      }
    }
    for (const [id, o] of this.others) if (!seen.has(id)) { o.pig.destroy(); o.label.destroy(); this.others.delete(id); }
  }

  private blocked(x: number, y: number) {
    if (x < T || y < T || x > (MAP_W - 1) * T || y > (MAP_H - 1.2) * T) return true;
    return this.blocks.some(([bx, by, bw, bh]) => x > bx && x < bx + bw && y > by && y < by + bh);
  }

  update(_t: number, delta: number) {
    const k = this.keys;
    let vx = 0, vy = 0;
    if (!isPanelOpen()) {
      if (k.left.isDown || k.a.isDown) vx -= 1;
      if (k.right.isDown || k.d.isDown) vx += 1;
      if (k.up.isDown || k.w.isDown) vy -= 1;
      if (k.down.isDown || k.s.isDown) vy += 1;
    }
    if (vx || vy) this.target = null;
    else if (this.target) {
      const dx = this.target.x - this.me.x, dy = this.target.y - this.me.y;
      if (Math.hypot(dx, dy) < 6) this.target = null;
      else { vx = dx; vy = dy; }
    }
    const len = Math.hypot(vx, vy);
    if (len) {
      const step = (SPEED * delta) / 1000 / len;
      const nx = this.me.x + vx * step, ny = this.me.y + vy * step;
      let moved = false;
      if (!this.blocked(nx, this.me.y)) { this.me.x = nx; moved = true; }
      if (!this.blocked(this.me.x, ny)) { this.me.y = ny; moved = true; }
      if (!moved) this.target = null;
      this.me.setDir(Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : vy > 0 ? 'down' : 'up');
    }
    this.me.walking = len > 0;
    this.me.setDepth(this.me.y);
    this.myLabel.setPosition(this.me.x, this.me.y - this.me.tall - 4);
    for (const o of this.others.values()) { o.pig.setDepth(o.pig.y); o.label.setPosition(o.pig.x, o.pig.y - o.pig.tall - 4); }

    const now = this.time.now;
    const key = `${Math.round(this.me.x)},${Math.round(this.me.y)}`;
    if (key !== this.sent && now - this.lastSent > 250) {
      this.sent = key;
      this.lastSent = now;
      net.send({ type: 'move', x: Math.round(this.me.x), y: Math.round(this.me.y) });
    }

    let best: Spot | null = null, bestD = T * 2.4;
    for (const s of this.spots) {
      const d = this.doors.get(s.id)!.distance(this.me);
      if (d < bestD) { best = s; bestD = d; }
    }
    if (best !== this.near) {
      this.near = best;
      this.prompt.innerHTML = best ? `<button class="btn">${best.id === 'portal' ? '🌀' : '💬'} ${esc(best.label)} <kbd>E</kbd></button>` : '';
    }
  }
}
