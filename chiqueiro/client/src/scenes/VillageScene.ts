// Vila do Chiqueiro: ponto social. Rua com parallax, construções interativas, moradores e jogadores reais.
import Phaser from 'phaser';
import { REGIONS } from '../../../shared/world.ts';
import type { PresenceView } from '../../../shared/protocol.ts';
import { NPC_KITS } from '../pixel/pig.ts';
import { PX } from '../pixel/textures.ts';
import { net } from '../game/net.ts';
import { Pig } from '../game/Pig.ts';
import { closePanel, esc, isPanelOpen, mount, mountHud, panel, toast } from '../ui/ui.ts';

const WORLD_W = 3200;
const STREET_Y = 598;  // onde as construções se apoiam
const WALK_Y = 660;    // linha dos pés dos personagens
// posição de cada construção e pontos de luz/efeito (frações da imagem)
const BUILDINGS: { id: string; key: string; x: number }[] = [
  { id: 'portal', key: 'b_portal', x: 320 }, { id: 'forja', key: 'b_forja', x: 800 }, { id: 'loja', key: 'b_loja', x: 1250 },
  { id: 'praca', key: 'b_fonte', x: 1700 }, { id: 'quadro', key: 'b_quadro', x: 2060 }, { id: 'guilda', key: 'b_guilda', x: 2420 },
  { id: 'palco', key: 'b_palco', x: 2790 }, { id: 'masmorra', key: 'b_masmorra', x: 3060 },
];
const SPEED = 280;

interface Spot { id: string; x: number; label: string; npc: string; kit: string; lines: string[]; open: () => void }

export class VillageScene extends Phaser.Scene {
  private me!: Pig;
  private targetX: number | null = null;
  private keys!: Record<'left' | 'right' | 'a' | 'd' | 'e', Phaser.Input.Keyboard.Key>;
  private spots: Spot[] = [];
  private near: Spot | null = null;
  private prompt!: HTMLElement;
  private others = new Map<number, { pig: Pig; label: Phaser.GameObjects.Text }>();
  private myLabel!: Phaser.GameObjects.Text;
  private lastSent = 0;
  private sentX = -1;

  constructor() { super('village'); }

  create() {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, 720);
    this.buildWorld();
    this.buildSpots();

    const c = net.character!;
    const startX = net.players.find((p) => p.id === c.id)?.x ?? 1600;
    this.me = new Pig(this, startX, WALK_Y, { classId: c.classId, appearance: c.appearance }).setDepth(WALK_Y + 1);
    this.myLabel = this.nameLabel(`${c.name} · Nv ${c.level}`, '#E9B95E');
    cam.startFollow(this.me, true, 0.08, 0.08, 0, 120);
    cam.fadeIn(400, 33, 27, 42);

    this.keys = this.input.keyboard!.addKeys({ left: 'LEFT', right: 'RIGHT', a: 'A', d: 'D', e: 'E' }) as typeof this.keys;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!isPanelOpen()) this.targetX = Phaser.Math.Clamp(p.worldX, 60, WORLD_W - 60); });
    this.keys.e.on('down', () => this.near && !isPanelOpen() && this.near.open());

    const unHud = mountHud({ menu: true });
    this.prompt = mount('<div class="prompt"></div>');
    this.prompt.addEventListener('click', () => this.near?.open());

    const onPresence = () => this.syncOthers(net.players);
    const onChar = () => this.myLabel.setText(`${net.character!.name} · Nv ${net.character!.level}`);
    const onHunt = (m: { hunt: unknown; reason?: string }) => {
      if (m.hunt) { closePanel(); cam.fadeOut(300, 33, 27, 42); cam.once('camerafadeoutcomplete', () => this.scene.start('hunt')); }
      else if (m.reason) toast(m.reason, 'err');
    };
    net.on('presence', onPresence);
    net.on('character', onChar);
    net.on('hunt.state', onHunt);
    this.syncOthers(net.players);
    this.events.once('shutdown', () => {
      net.off('presence', onPresence); net.off('character', onChar); net.off('hunt.state', onHunt);
      unHud(); this.prompt.remove(); closePanel(); this.others.clear();
    });
  }

  private nameLabel(text: string, color: string) {
    return this.add.text(0, 0, text, { fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '17px', color, stroke: '#211B2A', strokeThickness: 5 })
      .setOrigin(0.5, 1).setResolution(2).setDepth(900);
  }

  // ---------------- mundo ----------------
  private tops: Record<string, number> = {};

  private buildWorld() {
    // fundo fixo: céu ao pôr do sol, montanhas, castelo e rio
    this.add.image(0, 0, 'v_backdrop').setOrigin(0).setScale(PX).setScrollFactor(0);
    // fileira de casas ao fundo (parallax)
    for (let i = 0; i < 4; i++) {
      this.add.image(i * 272 * PX - 40, STREET_Y - 6, 'v_houses').setOrigin(0, 1).setScale(PX).setScrollFactor(0.55, 1).setTint(0xd9cfe6);
    }
    // rua de pedras com borda de grama
    this.add.tileSprite(0, STREET_Y - 16, WORLD_W, 140, 'px-cobble').setOrigin(0).setTileScale(PX);
    this.add.tileSprite(0, STREET_Y - 34, WORLD_W, 24, 'px-grass-edge').setOrigin(0).setTileScale(PX);

    const fx = (id: string, fxr: number, fyr: number) => {
      const b = BUILDINGS.find((v) => v.id === id)!;
      const t = this.textures.get(b.key).getSourceImage();
      return { x: b.x + (fxr - 0.5) * t.width * PX, y: STREET_Y - (1 - fyr) * t.height * PX };
    };
    for (const b of BUILDINGS) {
      const img = this.add.image(b.x, STREET_Y + 6, b.key).setOrigin(0.5, 1).setScale(PX);
      this.tops[b.id] = img.y - img.displayHeight;
    }

    // luzes e vida: fogo da forja, portal, janelas, tochas, fonte, fumaça
    const forge = fx('forja', 0.4, 0.78);
    this.glowAt(forge.x, forge.y, 3.2, 0xff8a3a, true);
    this.particlesAt(forge.x, forge.y, 'px-spark', { speedY: { min: -90, max: -40 }, speedX: { min: -20, max: 20 }, lifespan: 700, frequency: 260, scale: { start: PX * 0.4, end: 0 }, tint: 0xffb040 });
    const chim = fx('forja', 0.18, 0.02);
    this.particlesAt(chim.x, chim.y, 'px-smoke', { speedY: { min: -50, max: -25 }, speedX: { min: 5, max: 22 }, scale: { start: PX * 0.6, end: PX * 1.4 }, alpha: { start: 0.75, end: 0 }, lifespan: 3200, frequency: 480 });
    const portal = fx('portal', 0.5, 0.55);
    this.glowAt(portal.x, portal.y, 3.6, 0xb48cff, true);
    this.particlesAt(portal.x, portal.y, 'px-spark', { speed: { min: 10, max: 40 }, lifespan: 1400, frequency: 140, scale: { start: PX * 0.5, end: 0 }, tint: 0xd9c2ff, gravityY: -30,
      emitZone: { type: 'random', source: new Phaser.Geom.Ellipse(0, 0, 90, 130), quantity: 1 } as never });
    const fountain = fx('praca', 0.5, 0.18);
    this.particlesAt(fountain.x, fountain.y, 'px-drop', { speedY: { min: -150, max: -90 }, speedX: { min: -80, max: 80 }, gravityY: 380, lifespan: 800, frequency: 55, scale: PX });
    for (const [id, a, b, s, c] of [['loja', 0.5, 0.33, 1.4, 0xffd98a], ['loja', 0.78, 0.35, 0.9, 0xffd98a], ['guilda', 0.3, 0.43, 1, 0xffd98a], ['guilda', 0.7, 0.43, 1, 0xffd98a],
      ['forja', 0.53, 0.32, 0.9, 0xffd98a], ['masmorra', 0.13, 0.62, 1.6, 0xffa040], ['masmorra', 0.87, 0.62, 1.6, 0xffa040], ['quadro', 0.04, 0.6, 1.1, 0xffd98a], ['palco', 0.07, 0.45, 1, 0xffd98a], ['palco', 0.93, 0.45, 1, 0xffd98a]] as const) {
      const p = fx(id, a, b);
      this.glowAt(p.x, p.y, s, c, true);
    }

    // adereços: postes, feno, banco, vasos, cerca
    for (const x of [560, 1030, 1480, 1930, 2610, 2950]) {
      this.add.image(x, WALK_Y - 18, 'px-lamp').setOrigin(0.5, 1).setScale(PX).setDepth(WALK_Y - 40);
      this.glowAt(x, WALK_Y - 18 - 54 * PX, 2, 0xffd98a, true);
    }
    const prop = (key: string, x: number, y = WALK_Y - 22) => this.add.image(x, y, key).setOrigin(0.5, 1).setScale(PX).setDepth(y - 40);
    prop('px-hay', 1530); prop('px-hay', 1585, WALK_Y - 26); prop('px-bench', 1880); prop('px-pot-0', 1010); prop('px-pot-1', 2250); prop('px-pot-2', 2600);
    prop('px-fence', 120); prop('px-fence', 2930);

    // vaga-lumes e primeiro plano
    this.add.particles(0, 0, 'fx-firefly', {
      x: { min: 0, max: WORLD_W }, y: { min: 300, max: 620 }, lifespan: 5000, frequency: 120, speedX: { min: -14, max: 14 }, speedY: { min: -20, max: 6 },
      scale: { start: 0.3, end: 0.1 }, alpha: { start: 0, end: 1, ease: 'Sine.easeInOut' }, blendMode: 'ADD',
    }).setDepth(800);
    this.add.tileSprite(0, 720 - 66, WORLD_W * 1.2, 66, 'px-fore').setOrigin(0).setTileScale(PX).setScrollFactor(1.12, 1).setDepth(1000);
  }

  private glowAt(x: number, y: number, scale: number, tint: number, pulse = false) {
    const g = this.add.image(x, y, 'fx-glow').setScale(0.5 * scale).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6).setDepth(5);
    if (pulse) this.tweens.add({ targets: g, alpha: 0.35, scale: 0.5 * scale * 0.9, duration: 700 + Math.random() * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return g;
  }

  private particlesAt(x: number, y: number, key: string, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) {
    return this.add.particles(x, y, key, cfg).setDepth(6);
  }

  // ---------------- pontos de interesse e moradores ----------------
  private buildSpots() {
    const wip = (what: string, phase: string) => `<div class="wip">🛠 ${esc(what)}<small>Em construção — previsto para a ${esc(phase)}. Nada aqui é simulado: quando abrir, funcionará de verdade.</small></div>`;
    const npcBox = (s: Spot, line: string) => `<div class="npc"><div><b>${esc(s.npc)}</b><br>“${esc(line)}”</div></div>`;
    const say = (s: Spot) => s.lines[Math.floor(Math.random() * s.lines.length)];

    this.spots = [
      { id: 'portal', x: 320, label: 'Portal das Regiões', npc: 'Guarda Pernil', kit: 'npc_guarda',
        lines: ['O Bosque dos Lodos está aberto. O resto... ainda tem andaime.', 'Volte inteiro. Ou pelo menos com o focinho.'],
        open: () => this.regionPanel() },
      { id: 'forja', x: 800, label: 'Ferraria da Brasa', npc: 'Ferreira Brasa', kit: 'npc_ferreira',
        lines: ['Traga Gosma de Lodo e Coração de Lodo. Logo isso vira lâmina!', 'Cuidado com a bigorna. Ela morde.'],
        open: () => panel('Ferraria da Brasa', npcBox(this.spots[1], say(this.spots[1])) + wip('Forjar e aprimorar equipamentos com materiais das caçadas.', 'Fase 5 (Profissões: Ferraria)')) },
      { id: 'loja', x: 1250, label: 'Lavagem & Cia.', npc: 'Seu Toicinho', kit: 'npc_mercador',
        lines: ['Poção de Lavagem fresquinha... ok, de ontem.', 'Ouro aqui volta pro chiqueiro, nada de inflação!'],
        open: () => panel('Lavagem & Cia.', npcBox(this.spots[2], say(this.spots[2])) + wip('Comprar poções e vender materiais (o principal escoadouro de ouro da economia).', 'Fase 5 (Economia)')) },
      { id: 'praca', x: 1700, label: 'Praça do Focinho Dourado', npc: 'Estátua do Fundador', kit: '',
        lines: ['Aqui se reúnem os aventureiros da live.'],
        open: () => this.plazaPanel() },
      { id: 'quadro', x: 2060, label: 'Quadro de Missões', npc: 'Vovó Banha', kit: 'npc_anciao',
        lines: ['Meu netinho sumiu no bosque... brincadeira, ele só foi caçar lodos.', 'Missão de hoje: derrote lodos. Amanhã: derrote mais lodos.'],
        open: () => panel('Quadro de Missões', npcBox(this.spots[4], say(this.spots[4])) + `<p><b>Primeiros passos:</b> atravesse o Portal das Regiões, cace no Bosque dos Lodos e volte com experiência e saque.</p>` + wip('Missões com objetivos, recompensas e progresso salvo.', 'Fase 5 (Missões)')) },
      { id: 'guilda', x: 2420, label: 'Guilda dos Ofícios', npc: 'Mestre Torresmo', kit: 'npc_mineiro',
        lines: ['Mineração e Ferraria: o primeiro par de ofícios do chiqueiro.', 'Picareta afiada, focinho atento.'],
        open: () => panel('Guilda dos Ofícios', npcBox(this.spots[5], say(this.spots[5])) + wip('Profissões: Mineração (coletar minérios nas Minas Esquecidas) e Ferraria.', 'Fase 5 (Profissões)')) },
      { id: 'palco', x: 2790, label: 'Palco dos Eventos', npc: 'Bardo Chouriço', kit: 'npc_bardo',
        lines: ['Quando a live pega fogo, este palco também pega!', 'Seguiu o canal? Aqui tem festa de boas-vindas.'],
        open: () => panel('Palco dos Eventos', npcBox(this.spots[6], say(this.spots[6])) + wip('Eventos da comunidade ligados a seguidores, inscrições, presentes, bits e Kicks — sem vender poder.', 'Fases 6 e 7 (Integrações e Eventos)')) },
      { id: 'masmorra', x: 3060, label: 'Caverna do Rei Javali', npc: 'Placa rabiscada', kit: '',
        lines: ['“Não entre. Assinado: o Rei.”'],
        open: () => panel('Caverna do Rei Javali', `<p>Um bafo quente sai da caverna. Ao fundo, algo enorme ronca.</p><p class="tag" style="display:inline-block">Requer nível 10 · masmorra em grupo</p>` + wip('Primeira masmorra com chefe de fases, recompensas coletivas e registro de participantes.', 'Fase 5 (Chefes)')) },
    ];

    for (const s of this.spots) {
      const t = this.add.text(s.x, (this.tops[s.id] ?? 300) - 22, s.label, {
        fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '24px', color: '#F4E5BD', stroke: '#211B2A', strokeThickness: 7,
      }).setOrigin(0.5).setResolution(2).setDepth(850);
      t.setShadow(0, 3, '#211B2A', 0, true, true);
      if (!s.kit) continue;
      const kit = NPC_KITS.find((k) => k.id === s.kit)!;
      const npc = new Pig(this, s.x + (s.id === 'portal' ? 150 : -120), WALK_Y - 10, { classId: 'guerreiro', appearance: { skin: (s.x / 100) % 6 | 0, eyes: (s.x / 300) % 3 | 0 }, npc: kit })
        .setDepth(WALK_Y - 10);
      npc.setFacing(s.id === 'portal' ? -1 : 1);
      this.nameLabel(s.npc, '#F4E5BD').setPosition(npc.x, npc.y - 128).setDepth(850).setFontSize(15);
      this.time.addEvent({ delay: 7000 + Math.random() * 6000, loop: true, callback: () => this.bubble(npc.x, npc.y - 148, s.lines[Math.floor(Math.random() * s.lines.length)]) });
    }
  }

  private bubble(x: number, y: number, text: string) {
    const t = this.add.text(x, y, text, { fontFamily: 'Pixelify Sans', fontSize: '16px', color: '#211B2A', wordWrap: { width: 230 }, align: 'center' })
      .setOrigin(0.5, 1).setResolution(2).setDepth(951);
    const b = t.getBounds();
    const g = this.add.graphics().setDepth(950);
    g.fillStyle(0xf4e5bd).lineStyle(3, 0x211b2a);
    g.fillRect(b.x - 12, b.y - 8, b.width + 24, b.height + 16).strokeRect(b.x - 12, b.y - 8, b.width + 24, b.height + 16);
    g.fillTriangle(x - 8, b.bottom + 8, x + 8, b.bottom + 8, x, b.bottom + 20).lineBetween(x - 8, b.bottom + 8, x, b.bottom + 20).lineBetween(x + 8, b.bottom + 8, x, b.bottom + 20);
    for (const o of [t, g]) { o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 200, hold: 3400, yoyo: true, onComplete: () => o.destroy() }); }
  }

  private regionPanel() {
    const c = net.character!;
    const body = panel('Portal das Regiões', `${net.gate.active ? '' : '<p class="wip" style="background:#f3c6bd">A live está offline: as caçadas abrem quando o Poyarex estiver ao vivo na Twitch ou na Kick.</p>'}
      <div class="regions">${REGIONS.map((r) => {
        const locked = !r.playable || c.level < r.minLevel;
        const why = !r.playable ? 'Em construção' : c.level < r.minLevel ? `Nível ${r.minLevel}` : 'Aberta';
        return `<div class="region ${locked ? 'locked' : ''}"><div class="grow"><h3>${esc(r.name)}</h3><p>${esc(r.description)}</p></div>
          ${locked ? `<span class="tag">${why}</span>` : `<button class="btn green" data-r="${r.id}" ${net.gate.active ? '' : 'disabled'}>Caçar</button>`}</div>`;
      }).join('')}</div>`, 'Escolha para onde o portal vai te levar.');
    body.addEventListener('click', (e) => {
      const r = (e.target as HTMLElement).closest<HTMLElement>('[data-r]')?.dataset.r;
      if (r) net.send({ type: 'hunt.start', regionId: r });
    });
  }

  private plazaPanel() {
    const here = net.players;
    panel('Praça do Focinho Dourado', `<p>A estátua do Fundador cospe água há 200 anos. Ninguém sabe de onde ela vem.</p>
      <p><b>Aventureiros conectados agora (${here.length}):</b></p>
      <div class="inv">${here.map((p) => `<div class="item"><span class="n">${esc(p.name)}</span><span class="d">Nível ${p.level} · ${p.scene === 'caca' ? 'caçando' : 'na vila'}</span></div>`).join('')}</div>`,
    'Jogadores reais conectados ao servidor — nenhum é simulado.');
  }

  // ---------------- outros jogadores ----------------
  private syncOthers(list: PresenceView[]) {
    const myId = net.character?.id;
    const seen = new Set<number>();
    for (const p of list) {
      if (p.id === myId || p.scene !== 'vila') continue;
      seen.add(p.id);
      let o = this.others.get(p.id);
      if (!o) {
        const pig = new Pig(this, p.x, WALK_Y + 10, { classId: p.classId, appearance: p.appearance }).setDepth(WALK_Y);
        o = { pig, label: this.nameLabel(`${p.name} · Nv ${p.level}`, '#ffffff') };
        this.others.set(p.id, o);
      }
      o.label.setText(`${p.name} · Nv ${p.level}`);
      const pig = o.pig;
      if (Math.abs(pig.x - p.x) > 2) {
        pig.setFacing(p.x > pig.x ? 1 : -1);
        pig.walking = true;
        this.tweens.killTweensOf(pig);
        this.tweens.add({ targets: pig, x: p.x, duration: (Math.abs(pig.x - p.x) / SPEED) * 1000, onComplete: () => (pig.walking = false) });
      }
    }
    for (const [id, o] of this.others) if (!seen.has(id)) { o.pig.destroy(); o.label.destroy(); this.others.delete(id); }
  }

  update(_t: number, delta: number) {
    const k = this.keys;
    let dir = 0;
    if (!isPanelOpen()) {
      if (k.left.isDown || k.a.isDown) dir = -1;
      if (k.right.isDown || k.d.isDown) dir = 1;
    }
    if (dir) this.targetX = null;
    else if (this.targetX !== null) {
      const dx = this.targetX - this.me.x;
      if (Math.abs(dx) < 6) this.targetX = null;
      else dir = Math.sign(dx);
    }
    if (dir) {
      this.me.x = Phaser.Math.Clamp(this.me.x + dir * SPEED * (delta / 1000), 60, WORLD_W - 60);
      this.me.setFacing(dir as 1 | -1);
    }
    this.me.walking = dir !== 0;
    this.myLabel.setPosition(this.me.x, this.me.y - 128);
    for (const o of this.others.values()) o.label.setPosition(o.pig.x, o.pig.y - 128);

    const now = this.time.now;
    if (Math.round(this.me.x) !== this.sentX && now - this.lastSent > 250) {
      this.sentX = Math.round(this.me.x);
      this.lastSent = now;
      net.send({ type: 'move', x: this.sentX });
    }

    const near = this.spots.find((s) => Math.abs(s.x - this.me.x) < 170) ?? null;
    if (near !== this.near) {
      this.near = near;
      this.prompt.innerHTML = near ? `<button class="btn">${near.id === 'portal' ? '🌀' : '💬'} ${esc(near.label)} <kbd>E</kbd></button>` : '';
    }
  }
}
