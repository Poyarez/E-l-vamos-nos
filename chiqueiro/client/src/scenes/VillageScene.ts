// Vila do Chiqueiro: ponto social. Rua com parallax, construções interativas, moradores e jogadores reais.
import Phaser from 'phaser';
import { REGIONS } from '../../../shared/world.ts';
import type { PresenceView } from '../../../shared/protocol.ts';
import { NPC_KITS } from '../art/pig.ts';
import { RES } from '../art/svg.ts';
import { GROUND_Y, TILE, WALK_Y } from '../art/village.ts';
import { net } from '../game/net.ts';
import { Pig } from '../game/Pig.ts';
import { closePanel, esc, isPanelOpen, mount, mountHud, panel, toast } from '../ui/ui.ts';

const S = 1 / RES;
const WORLD_W = 3200;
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
    this.me = new Pig(this, startX, WALK_Y, { classId: c.classId, appearance: c.appearance }).setScale(0.82).setDepth(WALK_Y + 1);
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
    return this.add.text(0, 0, text, { fontFamily: 'Alegreya Sans', fontStyle: '800', fontSize: '17px', color, stroke: '#211B2A', strokeThickness: 5 })
      .setOrigin(0.5, 1).setResolution(2).setDepth(900);
  }

  // ---------------- mundo ----------------
  private buildWorld() {
    const img = (x: number, y: number, key: string, sf = 1, ox = 0, oy = 0, scale = 1) =>
      this.add.image(x, y, key).setOrigin(ox, oy).setScale(S * scale).setScrollFactor(sf, 1);

    img(0, 0, 'v-sky', 0);
    for (let i = 0; i < 5; i++) {
      const c = img(i * 330 - 100, 40 + (i % 3) * 55, `v-cloud-${(i % 3) + 1}`, 0.08, 0.5, 0.5, 0.7 + (i % 2) * 0.3);
      this.tweens.add({ targets: c, x: c.x + 220, duration: 60000 + i * 9000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    img(0, 0, 'v-mountains', 0.2);
    for (let i = 0; i < 3; i++) img(i * TILE, 20, `v-hills-${i}`, 0.45);

    // fileira de casas ao fundo (parallax 0.75)
    for (let i = 0; i < 8; i++) {
      const h = img(140 + i * 330, GROUND_Y - 6, `v-house-${i % 3}`, 0.75, 0.5, 1, 0.78);
      h.setTint(0xd8cce0);
    }
    for (let i = 0; i < 4; i++) img(i * TILE, 0, `v-ground-${i}`, 1);

    // carvalhos atrás das construções
    for (const [x, k] of [[60, 0], [520, 1], [1430, 0], [1830, 1], [2230, 0], [2620, 1], [3160, 0]] as const) img(x, GROUND_Y + 22, `v-oak-${k}`, 1, 0.5, 1, 0.95);

    // construções
    const B = (x: number, key: string, scale = 1, yOff = 0) => img(x, GROUND_Y + 30 + yOff, key, 1, 0.5, 1, scale);
    B(320, 'v-portal', 1);
    const swirl = img(320, GROUND_Y - 112, 'v-swirl', 1, 0.5, 0.5, 1.02);
    this.tweens.add({ targets: swirl, angle: 360, duration: 6000, repeat: -1 });
    this.tweens.add({ targets: swirl, scale: S * 1.1, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.glowAt(320, GROUND_Y - 110, 3.4, 0xc58bff);
    this.particlesAt(320, GROUND_Y - 110, 'fx-spark', { speed: { min: 10, max: 50 }, lifespan: 1600, frequency: 160, scale: { start: S * 0.7, end: 0 }, tint: 0xd9c2ff, gravityY: -30, emitZone: { type: 'random', source: new Phaser.Geom.Circle(0, 0, 70), quantity: 1 } as never });

    B(800, 'v-forge');
    this.particlesAt(800 - 200 + 322, GROUND_Y + 30 - 380 + 30, 'fx-smoke', { speedY: { min: -60, max: -30 }, speedX: { min: 5, max: 25 }, scale: { start: S * 0.5, end: S * 1.6 }, alpha: { start: 0.8, end: 0 }, lifespan: 3200, frequency: 420, gravityY: 0 });
    this.glowAt(800 - 30, GROUND_Y - 10, 3.2, 0xff8a3a, true);
    img(930, GROUND_Y + 82, 'v-anvil', 1, 0.5, 1, 0.9).setDepth(WALK_Y - 1);

    B(1250, 'v-shop');
    img(1080, GROUND_Y + 72, 'v-barrel', 1, 0.5, 1).setDepth(WALK_Y - 2);
    img(1420, GROUND_Y + 66, 'v-crate', 1, 0.5, 1).setDepth(WALK_Y - 2);

    B(1700, 'v-fountain', 1, 26);
    this.particlesAt(1700, GROUND_Y - 120, 'fx-drop', { speedY: { min: -180, max: -120 }, speedX: { min: -90, max: 90 }, gravityY: 420, lifespan: 900, frequency: 45, scale: { start: S * 0.9, end: S * 0.5 } });
    img(1520, GROUND_Y + 78, 'v-bench', 1, 0.5, 1).setDepth(WALK_Y - 2);
    img(1880, GROUND_Y + 78, 'v-hay', 1, 0.5, 1).setDepth(WALK_Y - 2);

    B(2060, 'v-board');
    B(2420, 'v-guild');
    B(2790, 'v-stage', 1, 4);
    for (const x of [2640, 2940]) {
      const b = img(x, GROUND_Y - 150, 'v-banner', 1, 0.5, 0);
      this.tweens.add({ targets: b, scaleX: S * 0.9, duration: 900 + x % 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    B(3080, 'v-dungeon', 0.95, 4);
    for (const x of [3080 - 95, 3080 + 95]) {
      const f = img(x, GROUND_Y - 72, 'v-torch', 1, 0.5, 1);
      this.tweens.add({ targets: f, scaleY: S * 1.25, scaleX: S * 0.9, duration: 140 + (x % 7) * 10, yoyo: true, repeat: -1 });
      this.glowAt(x, GROUND_Y - 90, 1.6, 0xffa040, true);
    }
    img(1990, GROUND_Y + 110, 'v-mud', 1, 0.5, 1, 0.9).setDepth(WALK_Y - 3);

    // postes de luz com brilho pulsante
    for (const x of [560, 1030, 1480, 1950, 2600, 2960]) {
      img(x, GROUND_Y + 40, 'v-lamp', 1, 0.5, 1, 0.9).setDepth(WALK_Y - 4);
      this.glowAt(x + 1, GROUND_Y - 140, 1.8, 0xffd98a, true);
    }

    // vaga-lumes e folhas
    this.add.particles(0, 0, 'fx-firefly', {
      x: { min: 0, max: WORLD_W }, y: { min: 300, max: 620 }, lifespan: 5000, frequency: 120, speedX: { min: -14, max: 14 }, speedY: { min: -20, max: 6 },
      scale: { start: S * 0.6, end: S * 0.2 }, alpha: { start: 0, end: 1, ease: 'Sine.easeInOut' }, blendMode: 'ADD',
    }).setDepth(800);

    // primeiro plano
    for (let i = 0; i < 5; i++) img(i * TILE - 40, 652, `v-fore-${i % 4}`, 1.12).setDepth(1000);
  }

  private glowAt(x: number, y: number, scale: number, tint: number, pulse = false) {
    const g = this.add.image(x, y, 'fx-glow').setScale(S * scale).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
    if (pulse) this.tweens.add({ targets: g, alpha: 0.4, scale: S * scale * 0.9, duration: 700 + Math.random() * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return g;
  }

  private particlesAt(x: number, y: number, key: string, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) {
    return this.add.particles(x, y, key, cfg);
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
      { id: 'masmorra', x: 3080, label: 'Caverna do Rei Javali', npc: 'Placa rabiscada', kit: '',
        lines: ['“Não entre. Assinado: o Rei.”'],
        open: () => panel('Caverna do Rei Javali', `<p>Um bafo quente sai da caverna. Ao fundo, algo enorme ronca.</p><p class="tag" style="display:inline-block">Requer nível 10 · masmorra em grupo</p>` + wip('Primeira masmorra com chefe de fases, recompensas coletivas e registro de participantes.', 'Fase 5 (Chefes)')) },
    ];

    for (const s of this.spots) {
      const t = this.add.text(s.x, GROUND_Y - (s.id === 'praca' ? 210 : s.id === 'quadro' ? 330 : 400), s.label, {
        fontFamily: 'Grenze Gotisch', fontSize: '26px', color: '#F4E5BD', stroke: '#211B2A', strokeThickness: 7,
      }).setOrigin(0.5).setResolution(2).setDepth(850);
      t.setShadow(0, 3, '#211B2A', 0, true, true);
      if (!s.kit) continue;
      const kit = NPC_KITS.find((k) => k.id === s.kit)!;
      const npc = new Pig(this, s.x + (s.id === 'portal' ? 130 : -110), WALK_Y - 6, { classId: 'guerreiro', appearance: { skin: (s.x / 100) % 6 | 0, eyes: (s.x / 300) % 3 | 0 }, npc: kit })
        .setScale(0.78).setDepth(WALK_Y - 5);
      npc.setFacing(s.id === 'portal' ? -1 : 1);
      this.nameLabel(s.npc, '#F4E5BD').setPosition(npc.x, npc.y - 150).setDepth(850).setFontSize(15);
      this.time.addEvent({ delay: 7000 + Math.random() * 6000, loop: true, callback: () => this.bubble(npc.x, npc.y - 168, s.lines[Math.floor(Math.random() * s.lines.length)]) });
    }
  }

  private bubble(x: number, y: number, text: string) {
    const t = this.add.text(x, y, text, { fontFamily: 'Alegreya Sans', fontStyle: '800', fontSize: '16px', color: '#211B2A', wordWrap: { width: 230 }, align: 'center' })
      .setOrigin(0.5, 1).setResolution(2).setDepth(951);
    const b = t.getBounds();
    const g = this.add.graphics().setDepth(950);
    g.fillStyle(0xf4e5bd).lineStyle(3, 0x211b2a);
    g.fillRoundedRect(b.x - 12, b.y - 8, b.width + 24, b.height + 16, 14).strokeRoundedRect(b.x - 12, b.y - 8, b.width + 24, b.height + 16, 14);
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
        const pig = new Pig(this, p.x, WALK_Y + 8, { classId: p.classId, appearance: p.appearance }).setScale(0.78).setDepth(WALK_Y);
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
    this.myLabel.setPosition(this.me.x, this.me.y - 138);
    for (const o of this.others.values()) o.label.setPosition(o.pig.x, o.pig.y - 132);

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
