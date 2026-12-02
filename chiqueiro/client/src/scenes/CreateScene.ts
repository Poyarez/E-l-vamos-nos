// Criação de personagem: prévia animada à esquerda, formulário de pergaminho à direita.
import Phaser from 'phaser';
import { CLASSES, CLASS_BY_ID, type ClassId } from '../../../shared/classes.ts';
import { validateName } from '../../../shared/rules.ts';
import { EYE_NAMES, SKINS, SKIN_NAMES } from '../pixel/pig.ts';
import { PX } from '../pixel/textures.ts';
import { net } from '../game/net.ts';
import { Pig } from '../game/Pig.ts';
import { esc, mount, toast } from '../ui/ui.ts';
import { castFx } from '../game/fx.ts';

export class CreateScene extends Phaser.Scene {
  constructor() { super('create'); }

  create() {
    this.add.image(0, 0, 'v_backdrop').setOrigin(0).setScale(PX);
    this.add.image(-60, 598, 'v_houses').setOrigin(0, 1).setScale(PX).setTint(0xd9cfe6);
    this.add.image(756, 598, 'v_houses').setOrigin(0, 1).setScale(PX).setTint(0xd9cfe6);
    this.add.tileSprite(0, 582, 1280, 140, 'px-cobble').setOrigin(0).setTileScale(PX);
    this.add.tileSprite(0, 564, 1280, 24, 'px-grass-edge').setOrigin(0).setTileScale(PX);
    this.add.image(90, 640, 'px-lamp').setOrigin(0.5, 1).setScale(PX);
    this.add.image(90, 640 - 54 * PX, 'fx-glow').setScale(1).setTint(0xffd98a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
    this.add.image(640, 650, 'px-hay').setOrigin(0.5, 1).setScale(PX);
    this.add.tileSprite(0, 654, 1280, 66, 'px-fore').setOrigin(0).setTileScale(PX).setDepth(10);

    const state = { classId: 'guerreiro' as ClassId, skin: 0, eyes: 0 };
    const pig = new Pig(this, 330, 660, { classId: state.classId, appearance: { skin: 0, eyes: 0 } }, 2);
    const dummy = this.add.sprite(560, 664, 'mon-lodinho').setOrigin(0.5, 1).setScale(PX * 1.6).setFlipX(false);
    dummy.play('mon-lodinho:idle');

    const showOff = () => {
      const c = CLASS_BY_ID[state.classId];
      const target = new Phaser.Math.Vector2(560, 620);
      const hit = () => castFx(this, c.id, c.skill.kind, pig.handPoint(), [target], true);
      if (c.style === 'corpo') void pig.attackMelee(hit, true);
      else if (c.style === 'distancia') void pig.attackRanged(hit);
      else void pig.cast(hit, true);
    };

    const root = mount(`<div class="create"><div class="panel">
      <h2>Novo aventureiro</h2><p class="lead">Todo espectador vira um pequeno herói suíno. Escolha bem: seu progresso fica salvo entre as lives.</p>
      <label class="f" for="nm">Nome</label><input id="nm" class="name" maxlength="16" autocomplete="off" placeholder="Ex.: Torresmo" />
      <label class="f">Classe</label><div class="classes" role="group" aria-label="Classe">${CLASSES.map((c) => `<button class="cls" data-c="${c.id}" aria-pressed="false"><i style="background:${c.colors.tunic}"></i>${esc(c.name)}</button>`).join('')}</div>
      <div class="skillbox" id="desc"></div>
      <label class="f">Cor do focinho</label><div class="swatches" role="group" aria-label="Cor">${SKINS.map((s, i) => `<button class="sw" data-s="${i}" style="background:${s}" title="${SKIN_NAMES[i]}" aria-label="${SKIN_NAMES[i]}" aria-pressed="false"></button>`).join('')}</div>
      <label class="f">Olhos</label><div class="swatches" role="group" aria-label="Olhos">${EYE_NAMES.map((n, i) => `<button class="opt" data-e="${i}" aria-pressed="false">${n}</button>`).join('')}</div>
      <button class="btn" id="go" style="width:100%;font-size:20px">Entrar na Vila do Chiqueiro</button>
    </div></div>`);

    const refresh = () => {
      root.querySelectorAll<HTMLElement>('[data-c]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === state.classId)));
      root.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.s) === state.skin)));
      root.querySelectorAll<HTMLElement>('[data-e]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.e) === state.eyes)));
      const c = CLASS_BY_ID[state.classId];
      root.querySelector('#desc')!.innerHTML = `<b>${esc(c.name)}</b> · ${esc(c.role)}<br>${esc(c.tagline)}<br><small>Habilidade: <b style="font-size:16px">${esc(c.skill.name)}</b> — ${esc(c.skill.description)}</small>`;
      pig.build({ classId: state.classId, appearance: { skin: state.skin, eyes: state.eyes } });
    };
    root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      if (b.dataset.c) { state.classId = b.dataset.c as ClassId; refresh(); showOff(); }
      if (b.dataset.s) { state.skin = Number(b.dataset.s); refresh(); }
      if (b.dataset.e) { state.eyes = Number(b.dataset.e); refresh(); }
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
    net.on('character', onChar);
    this.events.once('shutdown', () => { net.off('character', onChar); root.remove(); });
  }
}
