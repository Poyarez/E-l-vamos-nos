// Criação de personagem: prévia animada à esquerda, formulário de pergaminho à direita.
import Phaser from 'phaser';
import { CLASSES, CLASS_BY_ID, type ClassId } from '../../../shared/classes.ts';
import { validateName } from '../../../shared/rules.ts';
import { S, SKIN_COLORS, SKIN_NAMES } from '../pack/assets.ts';
import { playMusic } from '../pack/music.ts';
import { net, useIdentity } from '../game/net.ts';
import { Pig } from '../game/Pig.ts';
import { esc, logoHtml, mount, toast } from '../ui/ui.ts';
import { castFx } from '../game/fx.ts';

export class CreateScene extends Phaser.Scene {
  constructor() { super('create'); }

  create() {
    // clareira com tiles do pacote
    const rnd = new Phaser.Math.RandomDataGenerator(['criar']);
    const data = Array.from({ length: 12 }, (_, y) => Array.from({ length: 20 }, (_, x) => (y >= 8 && y <= 9 && x < 12 ? (y === 8 ? 155 : 199) : rnd.pick([264, 264, 264, 265, 266, 267]))));
    const map = this.make.tilemap({ data, tileWidth: 16, tileHeight: 16 });
    map.createLayer(0, map.addTilesetImage('floor', 'floor', 16, 16, 0, 0)!, 0, 0)!.setScale(S);
    const tex = this.textures.get('nature');
    if (!tex.has('arvore')) tex.add('arvore', 0, 0, 0, 32, 32);
    if (!tex.has('pinheiro')) tex.add('pinheiro', 0, 32, 0, 32, 32);
    for (const [x, y, f] of [[-20, 230, 'arvore'], [80, 140, 'pinheiro'], [560, 150, 'arvore'], [-30, 720, 'pinheiro'], [600, 760, 'arvore'], [250, 120, 'arvore']] as const) {
      this.add.image(x, y, 'nature', f).setOrigin(0, 1).setScale(S).setDepth(y);
    }
    playMusic(this, 'music-village');

    const state = { classId: 'guerreiro' as ClassId, skin: 0, eyes: 0 };
    const pig = new Pig(this, 280, 560, { classId: state.classId, appearance: { skin: 0, eyes: 0 } }, 2).setDepth(560);
    pig.combat = true;
    pig.setDir('right');
    const dummy = this.add.sprite(560, 560, 'mon-lodinho').setOrigin(0.5, 1).setScale(S * 1.6).setDepth(560);
    dummy.play('mon-lodinho:idle');

    const showOff = () => {
      const c = CLASS_BY_ID[state.classId];
      const target = new Phaser.Math.Vector2(560, 525);
      const hit = () => castFx(this, c.id, c.skill.kind, pig.handPoint(), [target], true);
      if (c.style === 'corpo') void pig.attackMelee(hit, true);
      else if (c.style === 'distancia') void pig.attackRanged(hit);
      else void pig.cast(hit, true);
    };

    const logo = mount(`<div class="create-logo">${logoHtml()}</div>`);
    this.events.once('shutdown', () => logo.remove());
    const root = mount(`<div class="create"><div class="panel">
      <h2>Novo aventureiro</h2><p class="lead">Todo espectador vira um pequeno herói suíno. Escolha bem: seu progresso fica salvo entre as lives.</p>
      <label class="f" for="nm">Nome</label><input id="nm" class="name" maxlength="16" autocomplete="off" placeholder="Ex.: Torresmo" />
      <label class="f">Classe</label><div class="classes" role="group" aria-label="Classe">${CLASSES.map((c) => `<button class="cls" data-c="${c.id}" aria-pressed="false"><i style="background:${c.colors.tunic}"></i>${esc(c.name)}</button>`).join('')}</div>
      <div class="skillbox" id="desc"></div>
      <label class="f">Cor do pelo</label><div class="swatches" role="group" aria-label="Cor">${SKIN_COLORS.map((s, i) => `<button class="sw" data-s="${i}" style="background:${s}" title="${SKIN_NAMES[i]}" aria-label="${SKIN_NAMES[i]}" aria-pressed="false"></button>`).join('')}</div>
      <button class="btn" id="go" style="width:100%;font-size:20px">Entrar na Vila do Chiqueiro</button>
      ${net.login.twitch || net.login.kick
        ? `<div id="oauth" style="display:flex;gap:8px;margin-top:10px">${net.login.twitch ? '<a class="btn paper" href="/auth/twitch" style="flex:1;text-align:center;text-decoration:none">Entrar com a Twitch</a>' : ''}${net.login.kick ? '<a class="btn paper" href="/auth/kick" style="flex:1;text-align:center;text-decoration:none">Entrar com a Kick</a>' : ''}</div>`
        : '<button class="btn paper" id="chatlogin" style="width:100%;margin-top:10px">💬 Já joguei: entrar pela conta da Twitch ou Kick</button>'}
      <div class="skillbox" id="chatcode" hidden></div>
      <button class="linkbtn" id="rec">Tenho o código de recuperação</button>
    </div></div>`);

    const refresh = () => {
      root.querySelectorAll<HTMLElement>('[data-c]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === state.classId)));
      root.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.s) === state.skin)));
      const c = CLASS_BY_ID[state.classId];
      root.querySelector('#desc')!.innerHTML = `<b>${esc(c.name)}</b> · ${esc(c.role)}<br>${esc(c.tagline)}<br><small>Habilidade: <b style="font-size:16px">${esc(c.skill.name)}</b> — ${esc(c.skill.description)}</small>`;
      pig.build({ classId: state.classId, appearance: { skin: state.skin, eyes: state.eyes } });
    };
    root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      if (b.dataset.c) { state.classId = b.dataset.c as ClassId; refresh(); showOff(); }
      if (b.dataset.s) { state.skin = Number(b.dataset.s); refresh(); }
      if (b.id === 'rec') {
        const code = prompt('Cole o código de recuperação (fica em Personagem → Jogar em outro aparelho):');
        if (code) { const err = useIdentity(code); if (err) toast(err, 'err'); }
      }
      if (b.id === 'chatlogin') net.send({ type: 'login.code' });
      if (b.id === 'go') {
        const name = (root.querySelector('#nm') as HTMLInputElement).value.trim();
        const err = validateName(name);
        if (err) return toast(err, 'err');
        net.send({ type: 'create', name, classId: state.classId, appearance: { skin: state.skin, eyes: state.eyes } });
      }
    });
    refresh();
    this.time.addEvent({ delay: 3200, loop: true, callback: showOff });

    const onChar = () => { if (net.character) this.scene.start('village'); };
    const onCode = (m: { code: string }) => {
      const box = root.querySelector<HTMLElement>('#chatcode')!;
      box.hidden = false;
      box.innerHTML = `Digite no chat da live, com a conta onde seu porquinho está ligado:<br><b style="font-size:24px;user-select:all">!porco ${esc(m.code)}</b><br><small>Vale por 10 minutos. Assim que você mandar, o jogo abre sozinho.</small>`;
      box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    // conta nova voltando da Twitch/Kick: já está conectada, só falta criar o porquinho
    const onAccount = (m: { platform: string; user: string }) => {
      const where = m.platform === 'kick' ? 'Kick' : 'Twitch';
      const box = root.querySelector<HTMLElement>('#chatcode')!;
      box.hidden = false;
      box.innerHTML = `✅ Conectado pela <b>${where}</b> como <b>${esc(m.user)}</b>.<br>Agora escolha nome, classe e cor e toque em <b>Entrar na Vila do Chiqueiro</b>.`;
      root.querySelector('#oauth')?.remove();
      root.querySelector('#chatlogin')?.remove();
      const nm = root.querySelector('#nm') as HTMLInputElement;
      if (!nm.value && !validateName(m.user)) nm.value = m.user;
      nm.focus();
    };
    net.on('character', onChar);
    net.on('login.code', onCode);
    net.on('login.account', onAccount);
    if (net.account) onAccount(net.account); // chegou antes desta tela abrir
    this.events.once('shutdown', () => { net.off('character', onChar); net.off('login.code', onCode); net.off('login.account', onAccount); root.remove(); });
  }
}
