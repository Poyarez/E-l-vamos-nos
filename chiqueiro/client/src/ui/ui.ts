import { ELEMENTS, TRAITS } from '../../../shared/arsenal.ts';
import { AI_WEAPONS } from '../../../shared/weaponart.ts';
// Interface em HTML/CSS sobre o canvas: texto sempre nítido e nunca coberto pela arte.
import type Phaser from 'phaser';
import { CLASS_BY_ID } from '../../../shared/classes.ts';
import { ITEMS, RARITY, RECIPES, SHOP, SLOT_NAME, slotOf, type Slot } from '../../../shared/items.ts';
import { ARMOR_NAME, canWear } from '../../../shared/gear.ts';
import type { AuctionView, CharacterView, GateView, RaidRecord, RaidView } from '../../../shared/protocol.ts';
import { REGION_BY_ID } from '../../../shared/world.ts';
import { ACHIEVEMENTS, STAT_NAME } from '../../../shared/achievements.ts';
import { plusStat, UPGRADE_CHANCE, UPGRADE_MAX, upgradeCost } from '../../../shared/upgrade.ts';
import { QUESTS, QUEST_BY_ID } from '../../../shared/quests.ts';
import { TITLES, titleFor } from '../../../shared/titles.ts';
import { respecCost, SKILL_RANK_BONUS, STAT_LABEL, TALENT_START, TALENTS, TIER_REQ, type TalentNode } from '../../../shared/talents.ts';
import { MONSTERS } from '../../../shared/world.ts';
import { BEAST_TIER_NAME, BEAST_TIERS, beastTier, REBIRTH_LEVEL, REBIRTH_MAX, REBIRTH_TOKENS, rebirthMul, TOKEN_SHOP, type Contract } from '../../../shared/journey.ts';
import { identityToken, net, useIdentity } from '../game/net.ts';
import { portrait } from '../pack/assets.ts';
import { GATHER_XP, gatherChance, PROF_IDS, PROF_LIMIT, PROF_MAX, PROF_REQ, PROF_XP, PROFESSIONS, profLevel, profOf, profXpFor, type ProfId } from '../../../shared/professions.ts';

export const root = document.getElementById('ui')!;

export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function el<T extends HTMLElement = HTMLElement>(html: string): T {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as T;
}

export function mount<T extends HTMLElement>(html: string): T {
  const e = el<T>(html);
  root.appendChild(e);
  return e;
}

// ---------- marca ----------
/** Logotipo do jogo em HTML/CSS (fonte do jogo, contorno de tinta, fita azul-marinho e o focinho como emblema). */
export const logoHtml = () => `<div class="logo" role="img" aria-label="Chiqueiro, RPG Idle"><div class="logo-top"><span class="logo-snout"><i></i><i></i></span><span class="logo-word">Chiqueiro</span></div><div class="logo-ribbon"><span>RPG Idle · Crônicas do Lamaçal</span></div></div>`;

// ---------- toasts ----------
let toastBox: HTMLElement | null = null;
export function toast(msg: string, kind: '' | 'err' | 'gold' = '') {
  if (!toastBox || !toastBox.isConnected) toastBox = mount('<div class="toasts" aria-live="polite"></div>');
  const t = el(`<div class="toast ${kind}">${esc(msg)}</div>`);
  toastBox.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}
net.on('error', (m: { message: string }) => toast(m.message, 'err'));
net.on('notice', (m: { text: string }) => toast(`📣 ${m.text}`, 'gold'));

// ---------- painéis ----------
let open: HTMLElement | null = null;
export function closePanel() { open?.remove(); open = null; }
export function isPanelOpen() { return !!open; }
export function panel(title: string, body: string, lead = '') {
  closePanel();
  open = mount(`<div class="overlay" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="panel"><button class="close" aria-label="Fechar">✕</button><h2>${esc(title)}</h2>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}<div class="body">${body}</div></div></div>`);
  open.addEventListener('click', (e) => { if (e.target === open || (e.target as HTMLElement).closest('.close')) closePanel(); });
  (open.querySelector('.close') as HTMLButtonElement).focus();
  return open.querySelector('.body') as HTMLElement;
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

// ---------- HUD ----------
export function classEmblem(classId: string) {
  const c = CLASS_BY_ID[classId as keyof typeof CLASS_BY_ID];
  return `<div class="hud-emblem" style="background:${c.colors.tunic}">${esc(c.name[0])}</div>`;
}

export function mountHud(opts: { menu: boolean }) {
  const card = mount('<div class="hud-card"></div>');
  const gate = mount('<div class="gate" aria-live="polite"></div>');
  const menu = opts.menu ? mount(`<div class="menu">
      <button class="btn paper" data-a="jor">📜 <span class="label">Jornada</span></button>
      <button class="btn paper" data-a="char">🐷 <span class="label">Personagem</span></button>
      <button class="btn paper" data-a="inv">🎒 <span class="label">Inventário</span></button>
      <button class="btn paper" data-a="tal">🌳 <span class="label">Talentos</span></button>
      <button class="btn paper" data-a="auc">⚖️ <span class="label">Leilão</span></button>
      <button class="btn paper" data-a="guild">🏰 <span class="label">Guilda</span></button>
      <button class="btn paper" data-a="party">👥 <span class="label">Grupo</span></button>
      <button class="btn paper" data-a="cred">📜 <span class="label">Créditos</span></button></div>`) : null;
  menu?.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest('button')?.dataset.a;
    if (a === 'jor') journeyPanel();
    if (a === 'char') characterPanel();
    if (a === 'inv') inventoryPanel();
    if (a === 'tal') talentsPanel();
    if (a === 'auc') auctionPanel();
    if (a === 'party') partyPanel();
    if (a === 'guild') communityPanel();
    if (a === 'cred') void creditsPanel();
  });
  const render = () => { renderCard(card, net.character); renderGate(gate, net.gate, net.devGate); };
  render();
  const evs = ['character', 'gate', 'welcome'];
  for (const ev of evs) net.on(ev, render);
  return () => { for (const ev of evs) net.off(ev, render); card.remove(); gate.remove(); menu?.remove(); };
}

/** Conta do chat: já ligada, botões de conectar (se o servidor tem login) ou o código !porco. */
function chatLine(c: CharacterView) {
  if (c.accounts.length) return `<div class="hud-sub">💬 Chat ligado: <b>${c.accounts.map(esc).join(', ')}</b></div>`;
  const btns = (['twitch', 'kick'] as const).filter((p) => net.login[p]).map((p) => `<a class="chip ${p}" href="/auth/${p}" style="pointer-events:auto">Conectar ${p === 'twitch' ? 'Twitch' : 'Kick'}</a>`).join(' ');
  return btns
    ? `<div class="hud-sub">💬 ${btns}</div>`
    : `<div class="hud-sub" title="Digite isto no chat da live (Twitch ou Kick) e suas mensagens aparecem em cima do seu porquinho. Depois: !cacar, !vila, !pocao">💬 No chat da live: <b>!porco ${esc(c.chatCode)}</b></div>`;
}

function renderCard(card: HTMLElement, c: CharacterView | null) {
  if (!c) { card.style.display = 'none'; return; }
  card.style.display = '';
  const cls = CLASS_BY_ID[c.classId];
  const pct = Math.min(100, (c.xp / c.xpToNext) * 100);
  card.innerHTML = `${classEmblem(c.classId)}<div style="flex:1">
    <div class="hud-name">${esc(c.name)}</div>
    <div class="hud-sub">Nível ${c.level} · ${esc(cls.name)}</div>
    <div class="bar" title="Experiência"><i style="width:${pct}%"></i><span>${c.xp} / ${c.xpToNext} XP</span></div>
    <div class="hud-gold">🪙 ${c.gold} ouro · ⚔ ${c.kills} abates</div>
    ${chatLine(c)}</div>`;
}

const PLATFORM_NAME = { twitch: 'Twitch', kick: 'Kick', manual: 'Chave do streamer', dev: 'Dev (servidor)' } as const;
function renderGate(box: HTMLElement, g: GateView, dev: boolean) {
  const chips = g.platforms.map((p) => `<span class="chip ${p.platform} ${p.status}" title="${esc(p.error ?? '')}">${PLATFORM_NAME[p.platform]}: ${p.status === 'online' ? 'ao vivo' : p.status === 'offline' ? 'offline' : 'sem resposta'}</span>`).join('');
  box.innerHTML = `<div class="gate-main ${g.active ? 'on' : 'off'}"><span class="gate-dot"></span>${g.active ? 'AO VIVO · mundo ativo' : 'Live offline · progresso pausado'}</div>
    <div class="gate-chips">${chips || '<span class="chip unknown">Nenhuma plataforma configurada</span>'}</div>
    ${g.boostUntil ? `<div class="gate-chips"><span class="chip boost">⚡ XP em dobro até ${new Date(g.boostUntil).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></div>` : ''}
    ${dev ? '<div class="gate-chips"><span class="chip dev" title="LIVEGATE_DEV no servidor">modo desenvolvimento</span></div>' : ''}`;
}

// ---------- personagem / inventário ----------
export function characterPanel() {
  const c = net.character;
  if (!c) return;
  const cls = CLASS_BY_ID[c.classId];
  const body = panel(c.name, `
    <div class="npc">${classEmblem(c.classId)}<div><b>${esc(cls.name)}</b> · ${esc(cls.role)}<br>${esc(cls.tagline)}</div></div>
    <div class="stats">
      <div class="stat"><span>Nível</span><b>${c.level}</b></div>
      <div class="stat"><span>Vida</span><b>${c.stats.maxHp}</b></div>
      <div class="stat"><span>Ataque</span><b>${c.stats.atk}</b></div>
      <div class="stat"><span>Defesa</span><b>${c.stats.def}</b></div>
      <div class="stat"><span>Ouro</span><b>${c.gold}</b></div>
      <div class="stat"><span>Abates</span><b>${c.kills}</b></div>
      <div class="stat"><span>Temporada ${c.season.number}</span><b>${c.season.kills}${c.season.rank ? ` · #${c.season.rank}` : ''}</b></div>
    </div>
    <div class="skillbox"><b>${esc(cls.skill.name)}</b><br>${esc(cls.skill.description)} <small>(recarga ${cls.skill.cooldownMs / 1000}s)</small></div>
    <p><b>Arma:</b> ${esc(c.equipped.arma ? ITEMS[c.equipped.arma].name : 'mãos limpas')} · <b>Peito:</b> ${esc(c.equipped.peito ? ITEMS[c.equipped.peito].name : 'túnica de classe')}</p>
    <h3>🏅 Conquistas <small>(${c.feats.done.length}/${ACHIEVEMENTS.length})</small></h3>
    <div class="feats">${ACHIEVEMENTS.map((a) => { const v = Math.min(a.goal, c.feats.stats[a.stat] ?? 0), done = c.feats.done.includes(a.id);
      return `<div class="feat${done ? ' done' : ''}"><b>${done ? '🏅' : '▫️'} ${esc(a.name)}</b><span>${esc(a.description)} · 🪙 ${a.gold}</span>
        ${done ? '' : `<div class="bar"><i style="width:${(100 * v) / a.goal}%"></i></div><small>${v}/${a.goal} ${STAT_NAME[a.stat]}</small>`}</div>`; }).join('')}</div>
    <details class="recover"><summary>📱 Jogar em outro aparelho</summary>
      <p>Seu porquinho fica salvo neste navegador. Para continuar no celular ou em outro PC, copie o código e use “Já tenho um porquinho” na tela de criação.
      <b>Não mostre este código na live:</b> quem tiver o código controla o seu personagem.</p>
      <div class="row"><button class="btn paper" data-rec="show">Mostrar código</button><button class="btn paper" data-rec="copy">Copiar</button><button class="btn paper" data-rec="use">Usar outro código</button></div>
      <input class="code" readonly hidden aria-label="Código de recuperação"></details>`,
  `Aventureiro registrado via ${c.platform === 'local' ? 'identidade local (login Twitch/Kick chega na Fase 6)' : c.platform}`);
  body.addEventListener('click', async (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-rec]')?.dataset.rec;
    const input = body.querySelector<HTMLInputElement>('.code')!;
    if (a === 'show') { input.value = identityToken(); input.hidden = !input.hidden; }
    if (a === 'copy') {
      try { await navigator.clipboard.writeText(identityToken()); toast('Código copiado. Guarde em lugar seguro!', 'gold'); }
      catch { input.value = identityToken(); input.hidden = false; input.select(); toast('Selecione e copie o código.', 'err'); }
    }
    if (a === 'use') {
      const code = prompt('Cole o código do porquinho que você quer usar neste aparelho (o atual continua salvo no código dele):');
      if (code) { const err = useIdentity(code); if (err) toast(err, 'err'); }
    }
  });
}

/** "+5 ataque · +4% chance de crítico · só Mago" */
function itemStats(d: (typeof ITEMS)[string]) {
  const parts = [d.atk ? `+${d.atk} ataque` : '', d.def ? `+${d.def} defesa` : '',
    ...Object.entries(d.bonus ?? {}).map(([k, v]) => `+${v}${k === 'crit' || k === 'regen' ? ' pts de' : '%'} ${STAT_LABEL[k as keyof typeof STAT_LABEL]}`)].filter(Boolean);
  if (d.element) parts.push(`elemento ${ELEMENTS[d.element].name} (+40% nos fracos, -30% nos resistentes)`);
  if (d.trait) parts.push(`${TRAITS[d.trait].name}: ${TRAITS[d.trait].text}`);
  if (d.wskill) parts.push(`habilidade da arma: ${d.wskill.name} (${d.wskill.description} Recarga ${d.wskill.cooldownMs / 1000}s)`);
  if (d.classes) parts.push(`só ${d.classes.map((k) => CLASS_BY_ID[k].name).join(', ')}`);
  return parts.join(' · ');
}

const ICON: Record<string, string> = { arma: '⚔️', armadura: '🛡️', amuleto: '📿', consumivel: '🧪', material: '💎',
  peito: '🥋', cabeca: '⛑️', ombros: '🦺', capa: '🧣', maos: '🧤', cintura: '🎗️', pernas: '👖', pes: '👢', secundaria: '🛡️', anel: '💍', berloque: '🔮', mascote: '🐾', montaria: '🐎', cosmetico: '✨', traje: '👘' };
const iconOf = (d: (typeof ITEMS)[string]) => AI_WEAPONS.has(d.id) ? `<img class="wico" src="weapons/inv/${d.id}.png" alt="">` : ICON[slotOf(d) ?? d.kind] ?? ICON[d.kind];
/** item que a classe não pode usar: restrição de classe ou armadura pesada demais */
const cantUse = (d: (typeof ITEMS)[string], cls: Parameters<typeof canWear>[0]) => (!!d.classes && !d.classes.includes(cls)) || !canWear(cls, d.armor);
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Ficha do personagem: porquinho com os espaços de equipamento em volta, atributos ao lado e a mochila embaixo. */
export function inventoryPanel() {
  let sel: number | null = null;
  const body = panel('Inventário', '', 'Toque num item da mochila para ver e equipar. Toque num espaço equipado para tirar. Trocas só na vila.');
  body.closest('.panel')?.classList.add('wide');
  const game = (window as unknown as { game?: Phaser.Game }).game;
  const draw = () => {
    const c = net.character;
    if (!c) return;
    const cls = CLASS_BY_ID[c.classId];
    const slotBox = (slot: Slot) => {
      const id = c.equipped[slot], d = id ? ITEMS[id] : null;
      const p = c.inventory.find((i) => i.equipped && i.itemId === id)?.plus ?? 0;
      return `<button class="slot ${slot}" ${d ? `data-un="${slot}"` : 'disabled'} style="${d ? `border-color:${RARITY[d.rarity].color}` : ''}" title="${esc(d ? `${d.name}: ${itemStats(d)} (toque para tirar)` : `${SLOT_NAME[slot]} vazio`)}">
        <span class="ic">${d ? iconOf(d) : `<span class="ghost">${ICON[slot]}</span>`}</span><span class="sn">${esc(SLOT_NAME[slot])}</span>${p ? `<span class="plus">+${p}</span>` : ''}</button>`;
    };
    const st = c.stats;
    const row = (k: string, v: string, good = false) => `<div class="srow"><span>${k}</span><b${good ? ' class="up"' : ''}>${v}</b></div>`;
    const bag = c.inventory.filter((i) => !i.equipped);
    const pick = bag.find((i) => i.id === sel);
    const detail = (() => {
      if (!pick) return '<p class="hint">Escolha um item da mochila.</p>';
      const d = ITEMS[pick.itemId], slot = slotOf(d), wrong = cantUse(d, c.classId);
      const cur = slot && c.equipped[slot] ? ITEMS[c.equipped[slot]!] : null;
      const diff = (a = 0, b = 0, n: string) => (a - b ? `<span class="${a > b ? 'up' : 'down'}">${a > b ? '+' : ''}${a - b} ${n}</span>` : '');
      const curP = c.inventory.find((i) => i.equipped && slot && i.itemId === c.equipped[slot])?.plus ?? 0;
      const tot = (base = 0, p = 0) => base + plusStat(base, p);
      const cmp = slot && !wrong ? [diff(tot(d.atk, pick.plus), tot(cur?.atk, curP), 'ataque'), diff(tot(d.def, pick.plus), tot(cur?.def, curP), 'defesa')].filter(Boolean).join(' · ') : '';
      const up = slot && pick.plus < UPGRADE_MAX ? `<button class="btn paper" data-up="${pick.id}" ${c.gold >= upgradeCost(d, pick.plus) ? '' : 'disabled'}>🔨 Aprimorar para +${pick.plus + 1} · 🪙 ${upgradeCost(d, pick.plus)} · ${Math.round(UPGRADE_CHANCE[pick.plus] * 100)}% de chance</button>` : '';
      return `<div class="pick" style="border-color:${RARITY[d.rarity].color}"><b>${iconOf(d)} ${esc(d.name)}${pick.plus ? ` +${pick.plus}` : ''}${pick.qty > 1 ? ` ×${pick.qty}` : ''}</b>
        <span class="rar" style="color:${RARITY[d.rarity].color}">${RARITY[d.rarity].name}${itemStats(d) ? ` · ${esc(itemStats(d))}` : ''}</span>
        <span class="d">${esc(d.description)}</span>
        ${cmp ? `<span class="cmp">Comparado com ${esc(cur ? cur.name : 'nada equipado')}: ${cmp}</span>` : ''}
        ${pick.plus ? `<span class="up">Aprimorado: +${plusStat(d.atk, pick.plus) || plusStat(d.def, pick.plus)} ${d.atk ? 'ataque' : 'defesa'}</span>` : ''}
        ${up}
        ${wrong ? `<span class="down">${d.armor && !canWear(c.classId, d.armor) ? `Sua classe não veste ${ARMOR_NAME[d.armor].toLowerCase()}.` : 'Sua classe não pode usar.'}</span>` : slot ? `<button class="btn green" data-eq="${pick.id}">Equipar ${SLOT_NAME[slot].toLowerCase()}</button>` : ''}</div>`;
    })();
    const img = game ? portrait(game, c.classId, c.appearance.skin) : null;
    body.innerHTML = `<div class="sheet">
      <div class="doll">
        <div class="doll-head">${esc(c.name)} · <b>${esc(cls.name)}</b> nível ${c.level}</div>
        <div class="doll-body"><div class="scol">${(['cabeca', 'amuleto', 'ombros', 'capa', 'peito', 'secundaria'] as Slot[]).map(slotBox).join('')}</div><div class="figure">${img ? `<img src="${img.src}" alt="${esc(c.name)}" style="--px:${Math.round(150 / img.tall)}px;margin-bottom:calc(var(--px) * ${(img.foot - 1).toFixed(3)} + 10px)">` : classEmblem(c.classId)}</div><div class="scol">${(['maos', 'cintura', 'pernas', 'pes', 'anel', 'berloque'] as Slot[]).map(slotBox).join('')}</div></div>
        <div class="doll-foot">${slotBox('arma')}${slotBox('mascote')}${slotBox('montaria')}${slotBox('cosmetico')}${slotBox('traje')}</div>
      </div>
      <div class="sstats">
        <h3>Geral</h3>${row('Vida', String(st.maxHp))}${row('Ataque', String(st.atk))}${row('Defesa', String(st.def))}
        ${row('Ataques por segundo', (1000 / st.attackMs).toFixed(2))}${row('Crítico', pct(st.critChance))}
        <h3>Talentos e itens</h3>${row('Roubo de vida', pct(st.leech), st.leech > 0)}${row('Esquiva', pct(st.dodge), st.dodge > 0)}
        ${row('Vida entre ondas', `+${pct(st.regen)}`, st.regen > 0)}${row('Ouro', `×${st.goldMul.toFixed(2)}`, st.goldMul > 1)}${row('Experiência', `×${st.xpMul.toFixed(2)}`, st.xpMul > 1)}
        <h3>Habilidade</h3><div class="srow"><span>${esc(c.activeSkill.name)}</span><b>${c.activeSkill.cooldownMs / 1000}s</b></div>
        <div class="srow"><span>Ouro</span><b>🪙 ${c.gold}</b></div>
        <h3>Profissões</h3>${PROF_IDS.filter((p) => p in c.professions).map((p) => row(`${PROFESSIONS[p].icon} ${PROFESSIONS[p].name}`, `nível ${profLevel(c.professions[p])}`)).join('')}
      </div>
    </div>
    <h3 class="bagh">Mochila <small>(${bag.length})</small></h3>
    ${bag.length ? `<div class="bag">${bag.map((i) => { const d = ITEMS[i.itemId]; const wrong = cantUse(d, c.classId);
      return `<button class="cell ${i.id === sel ? 'on' : ''} ${wrong ? 'no' : ''}" data-sel="${i.id}" style="border-color:${RARITY[d.rarity].color}" title="${esc(d.name)}" aria-label="${esc(d.name)}${i.qty > 1 ? ` ×${i.qty}` : ''}">
        <span class="ic">${iconOf(d)}</span>${i.plus ? `<span class="plus">+${i.plus}</span>` : ''}${i.qty > 1 ? `<span class="q">${i.qty}</span>` : ''}${slotOf(d) && !wrong ? '<span class="eqd">E</span>' : ''}</button>`; }).join('')}</div>` : '<p class="hint">Sua mochila está vazia. Vá caçar!</p>'}
    ${detail}`;
  };
  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.sel) { sel = Number(b.dataset.sel); draw(); }
    if (b.dataset.eq) { net.send({ type: 'equip', invId: Number(b.dataset.eq) }); sel = null; }
    if (b.dataset.up && !b.disabled) net.send({ type: 'upgrade', invId: Number(b.dataset.up) });
    if (b.dataset.un) net.send({ type: 'unequip', slot: b.dataset.un as Slot });
  });
  const onChar = () => { if (body.isConnected) draw(); else net.off('character', onChar); };
  net.on('character', onChar);
  draw();
}

// ---------- créditos ----------
// Campos de uma linha CSV com aspas (o CREDITS.csv do gerador LPC).
export function csvFields(line: string) {
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => m[1]?.replace(/""/g, '"') ?? m[2] ?? '');
}

async function text(url: string) {
  try { const r = await fetch(url); return r.ok ? await r.text() : ''; } catch { return ''; }
}

async function creditsPanel() {
  const body = panel('Créditos', '<p>Carregando…</p>');
  const [cf, lpc] = await Promise.all([text('cf/CREDITS.md'), text('lpc/CREDITS.csv')]);
  const authors = new Map<string, string>(); // chave minúscula: o CSV repete nomes com caixa diferente
  for (const line of lpc.split('\n').slice(1)) {
    for (const a of (csvFields(line)[2] ?? '').split(',')) if (a.trim() && !authors.has(a.trim().toLowerCase())) authors.set(a.trim().toLowerCase(), a.trim());
  }
  body.innerHTML = `<p><b>Chiqueiro RPG Idle</b> — feito para a comunidade do Poyarex.</p>
    ${cf ? `<h3>Porquinhos</h3><p><a href="https://kenmi-art.itch.io/" target="_blank" rel="noopener">Cute Fantasy RPG</a> — Kenmi. ${esc(cf.replace(/^.*?Licença/s, 'Licença'))}</p>` : ''}
    <h3>Cenários, monstros, efeitos e músicas</h3><p><a href="https://pixel-boy.itch.io/ninja-adventure-asset-pack" target="_blank" rel="noopener">Ninja Adventure</a> — Pixel-boy e AAA (CC0).</p>
    <h3>${cf ? 'Porquinhos alternativos (LPC)' : 'Porquinhos'}</h3><p><a href="https://liberatedpixelcup.github.io/Universal-LPC-Spritesheet-Character-Generator/" target="_blank" rel="noopener">Universal LPC Spritesheet Generator</a> (OGA-BY 3.0, CC-BY-SA 3.0, GPL). Artistas: ${[...authors.values()].sort((a, b) => a.localeCompare(b)).map(esc).join(', ')}.</p>`;
}

// ---------- loja ----------
export function shopPanel(npcHtml: string) {
  const body = panel('Lavagem & Cia.', '', 'Compre poções e equipamentos básicos; venda o saque que sobrar.');
  const draw = () => {
    const c = net.character;
    if (!c) return;
    const buy = SHOP.map((o) => {
      const d = ITEMS[o.itemId];
      return `<div class="item"><span class="n">${esc(d.name)}</span><span class="r">🪙 ${o.price}</span><span class="d">${esc(d.description)}</span>
        <span class="row">${[1, 5].map((q) => `<button class="btn green" data-buy="${o.itemId}" data-q="${q}" ${c.gold >= o.price * q ? '' : 'disabled'}>Comprar ${q > 1 ? `×${q}` : ''}</button>`).join(' ')}</span></div>`;
    }).join('');
    const sellable = c.inventory.filter((i) => !i.equipped);
    const sell = sellable.map((i) => {
      const d = ITEMS[i.itemId];
      return `<div class="item"><span class="n">${esc(d.name)}${i.qty > 1 ? ` ×${i.qty}` : ''}</span><span class="r rar" style="color:${RARITY[d.rarity].color}">${RARITY[d.rarity].name} · 🪙 ${d.value} cada</span>
        <span class="row"><button class="btn paper" data-sell="${i.id}" data-q="1">Vender 1</button>${i.qty > 1 ? ` <button class="btn paper" data-sell="${i.id}" data-q="${i.qty}">Vender todos (🪙 ${d.value * i.qty})</button>` : ''}</span></div>`;
    }).join('');
    body.innerHTML = `${npcHtml}<p class="shop-gold">Seu ouro: <b>🪙 ${c.gold}</b></p>
      <h3>Comprar</h3><div class="inv">${buy}</div>
      <h3>Vender</h3>${sell ? `<div class="inv">${sell}</div>` : '<p>Nada para vender. Itens equipados não aparecem aqui.</p>'}`;
  };
  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.buy) net.send({ type: 'shop.buy', itemId: b.dataset.buy, qty: Number(b.dataset.q) });
    if (b.dataset.sell) net.send({ type: 'shop.sell', invId: Number(b.dataset.sell), qty: Number(b.dataset.q) });
  });
  const onChar = () => { if (body.isConnected) draw(); else net.off('character', onChar); };
  net.on('character', onChar);
  draw();
}

// ---------- grupo ----------
/** Grupo de até 5: caçar na mesma região dá +15% de XP e ouro por companheiro; no Chefe da Live, +25%. */
/** Chat da guilda: guardado fora do painel para não perder mensagens com ele fechado. */
let gchat: { from: string; text: string; at: number }[] = [];
net.on('guild.history', (m: { list: typeof gchat }) => { gchat = m.list; });
net.on('guild.msg', (m: { from: string; text: string; at: number }) => { gchat.push(m); if (gchat.length > 30) gchat.shift(); });

export function communityPanel() {
  const body = panel('Guilda', '', 'Uma comunidade de até 20 porquinhos. Cada membro dá +1% de XP e ouro para todos, em qualquer região, sem precisar estar no mesmo grupo. Fundar custa 500 de ouro.');
  let list: { id: number; name: string; tag: string; open: boolean; members: number; max: number }[] = [];
  const chatHtml = () => gchat.map((m) => `<div class="gmsg"><b>${esc(m.from)}</b> ${esc(m.text)}</div>`).join('') || '<p class="hint">Ninguém falou ainda.</p>';
  const drawChat = () => { const box = body.querySelector('.gchat'); if (box) { box.innerHTML = chatHtml(); box.scrollTop = box.scrollHeight; } };
  const draw = () => {
    const c = net.character;
    if (!c) return;
    const g = c.guild;
    if (g) {
      const mine = g.leader;
      body.innerHTML = `<h3>[${esc(g.tag)}] ${esc(g.name)} <small>(${g.members.length}/20 · +${Math.round(g.bonus * 100)}% XP e ouro)</small></h3>
        ${mine ? `<label class="hint"><input type="checkbox" data-open="1" ${g.open ? 'checked' : ''}> Entrada livre (desmarcado: quem quiser entrar manda um pedido e você aceita)</label>` : `<p class="hint">${g.open ? 'Entrada livre.' : 'Entrada só com aprovação do líder.'}</p>`}
        ${mine && g.requests.length ? `<h3>Pedidos de entrada</h3><div class="inv">${g.requests.map((r) => `<div class="item"><span class="n">${esc(r.name)}</span><span class="d">nível ${r.level}</span>
          <span class="row"><button class="btn green sm" data-acc="${r.id}">Aceitar</button><button class="btn paper sm" data-rej="${r.id}">Recusar</button></span></div>`).join('')}</div>` : ''}
        <div class="inv">${g.members.map((m) => `<div class="item"><span class="n">${m.id === c.id ? '⭐ ' : ''}${esc(m.name)}</span>
          <span class="d">${esc(CLASS_BY_ID[m.classId].name)} · nível ${m.level}</span><span class="r">${m.online ? '🟢 online' : '⚫ fora'}</span>
          ${mine && m.id !== c.id ? `<button class="btn paper sm" data-kick="${m.id}" data-n="${esc(m.name)}">Expulsar</button>` : ''}</div>`).join('')}</div>
        <h3>Chat da guilda</h3><div class="gchat">${chatHtml()}</div>
        <form class="sellform" data-chat="1"><input maxlength="120" placeholder="Fale com a guilda" style="flex:1"><button class="btn green sm">Enviar</button></form>
        <button class="btn paper" data-leave="1">Sair da guilda</button>${mine ? '<p class="hint">Você é o líder. Se sair, a liderança passa para o membro de maior nível.</p>' : ''}`;
      const box = body.querySelector('.gchat'); if (box) box.scrollTop = box.scrollHeight;
      return;
    }
    body.innerHTML = `<h3>Fundar uma guilda</h3>
      <form class="sellform" data-new="1"><input data-k="name" maxlength="16" placeholder="Nome (3 a 16 letras)" required><input data-k="tag" maxlength="4" size="5" placeholder="Sigla" style="text-transform:uppercase" required>
        <button class="btn green sm" ${c.gold < 500 ? 'disabled' : ''}>Fundar · 🪙 500</button></form>
      <h3>Guildas</h3>${list.length ? `<div class="inv">${list.map((x) => `<div class="item"><span class="n">[${esc(x.tag)}] ${esc(x.name)}</span><span class="d">${x.members}/${x.max} membros · +${x.members}% · ${x.open ? 'entrada livre' : 'só com aprovação'}</span>
        <button class="btn green sm" data-join="${x.id}" ${x.members >= x.max ? 'disabled' : ''}>${x.open ? 'Entrar' : 'Pedir para entrar'}</button></div>`).join('')}</div>` : '<p class="hint">Ainda não há guildas. Funde a primeira!</p>'}`;
  };
  body.addEventListener('click', (e) => {
    const t = e.target as HTMLElement, b = t.closest('button');
    if (t instanceof HTMLInputElement && t.dataset.open) { net.send({ type: 'guild.set', open: t.checked }); return; }
    if (!b || b.disabled) return;
    if (b.dataset.join) net.send({ type: 'guild.join', id: Number(b.dataset.join) });
    if (b.dataset.acc) net.send({ type: 'guild.accept', id: Number(b.dataset.acc) });
    if (b.dataset.rej) net.send({ type: 'guild.reject', id: Number(b.dataset.rej) });
    if (b.dataset.kick && confirm(`Expulsar ${b.dataset.n}? Ele perde o bônus da guilda.`)) net.send({ type: 'guild.kick', id: Number(b.dataset.kick) });
    if (b.dataset.leave && confirm('Sair da guilda?')) net.send({ type: 'guild.leave' });
  });
  body.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement;
    if (f.dataset.chat) { const i = f.querySelector('input')!; if (i.value.trim()) net.send({ type: 'guild.chat', text: i.value }); i.value = ''; return; }
    net.send({ type: 'guild.create', name: (f.querySelector('[data-k=name]') as HTMLInputElement).value, tag: (f.querySelector('[data-k=tag]') as HTMLInputElement).value });
  });
  const onList = (m: { list: typeof list }) => { list = m.list; if (body.isConnected && !net.character?.guild) draw(); };
  const onMsg = () => { if (body.isConnected) drawChat(); };
  const onChar = () => {
    if (!body.isConnected) { net.off('character', onChar); net.off('guilds', onList); net.off('guild.msg', onMsg); net.off('guild.history', onMsg); return; }
    const typing = body.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'text';
    if (!typing) draw();
  };
  net.on('guilds', onList);
  net.on('guild.msg', onMsg);
  net.on('guild.history', onMsg);
  net.on('character', onChar);
  net.send({ type: 'guild.list' });
  draw();
}

export function partyPanel() {
  const body = panel('Grupo', '', 'Até 5 porquinhos. Caçando na mesma região, cada companheiro dá +15% de XP e ouro para todos. No Chefe da Live, quem luta em grupo ganha +25% na recompensa.');
  const draw = () => {
    const c = net.character;
    if (!c) return;
    const mine = new Set(c.party?.map((p) => p.id) ?? []);
    const members = c.party ? `<div class="inv">${c.party.map((p) => `<div class="item"><span class="n">${p.id === c.id ? '⭐ ' : ''}${esc(p.name)}</span>
        <span class="d">${esc(CLASS_BY_ID[p.classId].name)} · nível ${p.level}</span><span class="r">${p.region ? `⚔️ ${esc(REGION_BY_ID[p.region].name)}` : '🏠 na vila'}</span></div>`).join('')}</div>
        <button class="btn paper" data-leave="1">Sair do grupo</button>` : '<p class="hint">Você está sem grupo. Convide alguém da vila abaixo.</p>';
    const others = net.players.filter((p) => p.id !== c.id && !mine.has(p.id));
    const invite = others.length ? `<div class="inv">${others.map((p) => `<div class="item"><span class="n">${esc(p.name)}</span><span class="d">${esc(CLASS_BY_ID[p.classId].name)} · nível ${p.level}</span>
        <button class="btn green sm" data-inv="${p.id}" ${(c.party?.length ?? 0) >= 5 ? 'disabled' : ''}>Convidar</button></div>`).join('')}</div>` : '<p class="hint">Ninguém mais na vila agora.</p>';
    body.innerHTML = `<h3>Seu grupo ${c.party ? `<small>(${c.party.length}/5)</small>` : ''}</h3>${members}<h3>Na vila agora</h3>${invite}`;
  };
  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.inv) { net.send({ type: 'party.invite', id: Number(b.dataset.inv) }); b.disabled = true; }
    if (b.dataset.leave) net.send({ type: 'party.leave' });
  });
  const onChar = () => { if (body.isConnected) draw(); else { net.off('character', onChar); net.off('presence', onChar); } };
  net.on('character', onChar);
  net.on('presence', onChar);
  draw();
}

/** Convite de grupo: aviso com botões, some sozinho em 30 s. */
net.on('party.invited', (m: { from: string }) => {
  const box = mount(`<div class="invite" role="alertdialog" aria-label="Convite de grupo"><b>👥 ${esc(m.from)}</b> chamou você para o grupo.
    <span class="row"><button class="btn green sm" data-ok="1">Entrar</button><button class="btn paper sm">Agora não</button></span></div>`);
  box.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.ok) net.send({ type: 'party.accept' });
    box.remove();
  });
  setTimeout(() => box.remove(), 30_000);
});

// ---------- Chefe da Live ----------
/** Faixa no topo durante o chefe coletivo (vila e caçada). Toque abre o ranking e o histórico. */
export function mountRaid() {
  let bar: HTMLElement | null = null, cur: RaidView | null = null, skew = 0;
  const draw = () => {
    if (!cur) { bar?.remove(); bar = null; return; }
    if (!bar || !bar.isConnected) bar = mount('<button class="raidbar" aria-live="polite"></button>');
    const left = Math.max(0, Math.round((cur.endsAt - (Date.now() + skew)) / 1000));
    bar.innerHTML = `<b>👑 ${esc(cur.name)}</b> <span>${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · ${cur.participants} lutando${cur.myDmg ? ` · seu dano ${cur.myDmg}` : ''}</span>
      <i class="hp"><i style="width:${((100 * cur.hp) / cur.maxHp).toFixed(1)}%"></i></i><small>${cur.hp}/${cur.maxHp} · cace em qualquer região para acertar o chefe</small>`;
  };
  net.on('raid', (m: { raid: RaidView | null }) => { cur = m.raid; if (cur) skew = cur.serverNow - Date.now(); draw(); });
  setInterval(() => cur && draw(), 1000);
  root.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.raidbar')) raidPanel(() => cur); });
}

function raidPanel(get: () => RaidView | null) {
  const body = panel('Chefe da Live', '', 'Aparece durante a live (sozinho ou chamado pelo Poyarex). Tem vida compartilhada: todo dano das suas caçadas acerta ele. Se cair, todo mundo que lutou ganha XP e ouro; os 3 maiores danos ganham uma peça de equipamento.');
  let hist: RaidRecord[] = [];
  const draw = () => {
    const r = get();
    const top = r ? `<h3>Agora: ${esc(r.name)}</h3><ol class="rank">${r.top.map((p) => `<li>${esc(p.name)} <b>${p.dmg}</b></li>`).join('') || '<li>Ninguém acertou ainda.</li>'}</ol>` : '<p class="hint">Nenhum chefe agora.</p>';
    body.innerHTML = `${top}<h3>Últimas batalhas</h3>${hist.length ? `<div class="inv">${hist.map((h) => `<div class="item"><span class="n">${h.won ? '🏆' : '💨'} ${esc(MONSTERS[h.boss]?.name ?? h.boss)} Colossal</span>
      <span class="d">${esc(h.at)} UTC · ${h.won ? 'derrotado' : 'escapou'} · ${h.participants.length} participantes</span><span class="r">${h.participants.slice(0, 5).map((p) => `${esc(p.name)} (${p.dmg})`).join(', ')}</span></div>`).join('')}</div>` : '<p class="hint">Nenhuma batalha ainda.</p>'}`;
  };
  const onHist = (m: { list: RaidRecord[] }) => { if (!body.isConnected) return net.off('raid.history', onHist); hist = m.list; draw(); };
  net.on('raid.history', onHist);
  net.send({ type: 'raid.history' });
  draw();
}

// ---------- leilão ----------
/** Casa de Leilões: jogadores vendem entre si. Preço é pelo lote; 5% de taxa sai da venda. */
export function auctionPanel() {
  const body = panel('Casa de Leilões', '', 'Venda o que sua profissão faz e compre o que ela não faz. O preço é pelo lote inteiro; quem vende paga 5% de taxa. Até 10 anúncios por porquinho.');
  body.closest('.panel')?.classList.add('wide');
  let tab: 'buy' | 'sell' = 'buy', q = '', list: AuctionView[] = [];
  const pick = { inv: 0, qty: 1, price: 0 };
  const draw = () => {
    const c = net.character;
    if (!c) return;
    const tabs = `<div class="ptabs" role="tablist"><button role="tab" class="ptab" data-tab="buy" aria-selected="${tab === 'buy'}">🛒 Comprar</button><button role="tab" class="ptab" data-tab="sell" aria-selected="${tab === 'sell'}">📦 Vender <small>(${list.filter((a) => a.mine).length}/10)</small></button></div>
      <p class="shop-gold">Seu ouro: <b>🪙 ${c.gold}</b></p>`;
    const line = (a: AuctionView) => {
      const d = ITEMS[a.itemId], use = !cantUse(d, c.classId) && !!slotOf(d), p = d.prof as ProfId | undefined;
      return `<div class="item"><span class="n">${iconOf(d)} ${esc(d.name)}${a.plus ? ` +${a.plus}` : ''}${a.qty > 1 ? ` ×${a.qty}` : ''}</span>
        <span class="r rar" style="color:${RARITY[d.rarity].color}">${RARITY[d.rarity].name}${itemStats(d) ? ` · ${esc(itemStats(d))}` : ''}${p ? ` · componente de ${PROFESSIONS[p].name}` : ''}</span>
        <span class="d">${a.mine ? 'Seu anúncio' : `Vendido por <b>${esc(a.seller)}</b>`}${use ? ' · <span class="up">serve para você</span>' : ''}</span>
        <span class="row"><b>🪙 ${a.price}</b>${a.qty > 1 ? ` <small>(${Math.round(a.price / a.qty)} cada)</small>` : ''}
        ${a.mine ? `<button class="btn paper sm" data-cancel="${a.id}">Cancelar</button>` : `<button class="btn green sm" data-buy="${a.id}" ${c.gold >= a.price ? '' : 'disabled'}>Comprar</button>`}</span></div>`;
    };
    let html = tabs;
    if (tab === 'buy') {
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const shown = list.filter((a) => !a.mine && words.every((w) => ITEMS[a.itemId].name.toLowerCase().includes(w)));
      html += `<input class="search" type="search" placeholder="Procurar (ex.: couro, gema, anel)" aria-label="Procurar no Leilão" value="${esc(q)}">
        ${shown.length ? `<div class="inv">${shown.map(line).join('')}</div>` : `<p class="hint">${list.some((a) => !a.mine) ? 'Nada com esse nome.' : 'Ninguém anunciou nada ainda. Seja o primeiro!'}</p>`}`;
    } else {
      const bag = c.inventory.filter((i) => !i.equipped);
      const it = bag.find((i) => i.id === pick.inv) ?? bag[0];
      if (it && it.id !== pick.inv) { pick.inv = it.id; pick.qty = it.qty; pick.price = ITEMS[it.itemId].value * it.qty * 2; }
      const mine = list.filter((a) => a.mine);
      html += it ? `<div class="sellform"><label>Item <select data-f="inv">${bag.map((i) => `<option value="${i.id}" ${i.id === it.id ? 'selected' : ''}>${esc(ITEMS[i.itemId].name)}${i.qty > 1 ? ` (tem ${i.qty})` : ''}</option>`).join('')}</select></label>
          <label>Quantidade <input type="number" data-f="qty" min="1" max="${it.qty}" value="${pick.qty}"></label>
          <label>Preço do lote 🪙 <input type="number" data-f="price" min="1" value="${pick.price}"></label>
          <button class="btn green" data-sell="1" ${mine.length >= 10 ? 'disabled' : ''}>Anunciar</button>
          <small>Na loja ele vale ${ITEMS[it.itemId].value * pick.qty}. Você recebe ${pick.price - Math.floor(pick.price * 0.05)} se vender.</small></div>`
        : '<p class="hint">Mochila vazia. Itens equipados não aparecem aqui.</p>';
      html += `<h3>Seus anúncios</h3>${mine.length ? `<div class="inv">${mine.map(line).join('')}</div>` : '<p class="hint">Nenhum anúncio.</p>'}`;
    }
    body.innerHTML = html;
  };
  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.tab) { tab = b.dataset.tab as typeof tab; draw(); }
    if (b.dataset.buy) net.send({ type: 'auction.buy', id: Number(b.dataset.buy) });
    if (b.dataset.cancel) net.send({ type: 'auction.cancel', id: Number(b.dataset.cancel) });
    if (b.dataset.sell) net.send({ type: 'auction.sell', invId: pick.inv, qty: pick.qty, price: pick.price });
  });
  body.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.classList.contains('search')) { q = t.value; draw(); body.querySelector<HTMLInputElement>('.search')?.focus(); return; }
    const f = t.dataset.f;
    if (f === 'inv') { pick.inv = -1; const it = net.character?.inventory.find((i) => i.id === Number(t.value)); if (it) { pick.inv = it.id; pick.qty = it.qty; pick.price = ITEMS[it.itemId].value * it.qty * 2; } draw(); }
    if (f === 'qty') pick.qty = Math.max(1, Math.floor(Number(t.value) || 1));
    if (f === 'price') pick.price = Math.max(1, Math.floor(Number(t.value) || 1));
  });
  // não redesenha enquanto a pessoa digita (a caçada manda atualizações o tempo todo)
  const onChar = () => { if (!body.isConnected) { net.off('character', onChar); net.off('auctions', onList); } else if (!body.contains(document.activeElement) || !(document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLSelectElement)) draw(); };
  const onList = (m: { list: AuctionView[] }) => { list = m.list; onChar(); };
  net.on('character', onChar);
  net.on('auctions', onList);
  net.send({ type: 'auction.list' });
  draw();
}

// ---------- ferraria ----------
export function forgePanel(npcHtml: string) {
  const body = panel('Oficina de Profissões', '', `Cada porquinho aprende só ${PROF_LIMIT} profissões: escolha bem. Coleta dá materiais extras nas caçadas; as outras transformam materiais + ouro em itens.`);
  body.closest('.panel')?.classList.add('wide');
  let tab: ProfId = (Object.keys(net.character?.professions ?? {})[0] as ProfId) ?? 'ferraria';
  const draw = () => {
    const c = net.character;
    if (!c) return;
    const lv = (p: ProfId) => profLevel(c.professions[p]);
    const known = (p: ProfId) => p in c.professions, nKnown = Object.keys(c.professions).length;
    const tabs = PROF_IDS.map((p) => `<button role="tab" class="ptab${known(p) ? ' known' : ''}" data-tab="${p}" aria-selected="${p === tab}">${PROFESSIONS[p].icon} ${PROFESSIONS[p].name} <small>${known(p) ? `nv ${lv(p)}` : '—'}</small></button>`).join('');
    const xp = c.professions[tab] ?? 0, L = lv(tab), lo = profXpFor(L), hi = profXpFor(L + 1), P = PROFESSIONS[tab];
    const status = known(tab)
      ? `<b>${P.icon} ${P.name} nível ${L}</b>${L < PROF_MAX ? ` · ${xp - lo}/${hi - lo} XP para o nível ${L + 1}` : ' · nível máximo'} <button class="btn paper sm" data-drop="${tab}">Abandonar</button>`
      : `<b>${P.icon} ${P.name}</b> · você não sabe ${nKnown >= PROF_LIMIT ? `(já tem ${PROF_LIMIT}: abandone uma para aprender)` : ''} <button class="btn green sm" data-learn="${tab}" ${nKnown >= PROF_LIMIT ? 'disabled' : ''}>Aprender</button>`;
    const gatherInfo = P.gather ? `<p class="hint">Coleta: cada material de ${P.name.toLowerCase()} que cair tem ${Math.round(gatherChance(known(tab) ? L : 1) * 100)}% de chance de vir em dobro, e cada um dá ${GATHER_XP} XP. Sobe sozinho enquanto você caça.</p>` : '';
    const head = `<div class="ptabs" role="tablist">${tabs}</div><div class="phead">${status}<br><small>${P.description}</small>
      ${known(tab) && L < PROF_MAX ? `<div class="bar"><i style="width:${((xp - lo) / (hi - lo)) * 100}%"></i></div>` : ''}</div>${gatherInfo}`;
    const have = (id: string) => c.inventory.filter((i) => i.itemId === id && !i.equipped).reduce((n, i) => n + i.qty, 0);
    // itens de outras classes não aparecem; os da sua classe vêm primeiro
    const mine = (r: (typeof RECIPES)[number]) => (ITEMS[r.itemId].classes ? 0 : 1);
    const cards = RECIPES.filter((r) => profOf(ITEMS[r.itemId]) === tab && (!ITEMS[r.itemId].classes || ITEMS[r.itemId].classes!.includes(c.classId)))
      .sort((a, b) => mine(a) - mine(b) || PROF_REQ[ITEMS[a.itemId].rarity] - PROF_REQ[ITEMS[b.itemId].rarity]).map((r) => {
      const d = ITEMS[r.itemId], need = PROF_REQ[d.rarity], locked = !known(tab) || L < need;
      const ok = !locked && c.gold >= r.gold && Object.entries(r.mats).every(([id, n]) => have(id) >= n);
      const from = (id: string) => { const p = ITEMS[id].prof as ProfId | undefined; return p && p !== tab ? ` <small title="Feito por ${PROFESSIONS[p].name}: compre no Leilão">⚖️ ${PROFESSIONS[p].name}</small>` : ''; };
      const mats = Object.entries(r.mats).map(([id, n]) => `<li class="${have(id) >= n ? 'ok' : 'no'}">${esc(ITEMS[id].name)} ${have(id)}/${n}${from(id)}</li>`).join('');
      const bonus = itemStats(d);
      return `<div class="item${locked ? ' locked' : ''}"><span class="n">${esc(d.name)}</span><span class="r rar" style="color:${RARITY[d.rarity].color}">${RARITY[d.rarity].name}${bonus ? ` · ${bonus}` : ''}${d.heal ? ` · cura ${Math.round(d.heal * 100)}%` : ''}</span>
        <ul class="mats">${mats}<li class="${c.gold >= r.gold ? 'ok' : 'no'}">🪙 ${c.gold}/${r.gold}</li></ul>
        ${d.armor && !canWear(c.classId, d.armor) ? `<span class="d">Você não veste ${ARMOR_NAME[d.armor].toLowerCase()} (dá para vender)</span>` : ''}
        ${locked ? `<span class="no">🔒 ${PROFESSIONS[tab].name} nível ${need}</span>` : `<span class="d">+${PROF_XP[d.rarity]} XP de ${PROFESSIONS[tab].name}</span>`}
        <button class="btn green" data-forge="${r.itemId}" ${ok ? '' : 'disabled'}>Criar</button></div>`;
    }).join('');
    body.innerHTML = `${npcHtml}${head}<div class="inv">${cards}</div>`;
  };
  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (b?.dataset.forge && !b.disabled) net.send({ type: 'forge', itemId: b.dataset.forge });
    if (b?.dataset.tab) { tab = b.dataset.tab as ProfId; draw(); }
    if (b?.dataset.learn && !b.disabled) net.send({ type: 'prof.learn', prof: b.dataset.learn });
    if (b?.dataset.drop && confirm(`Abandonar ${PROFESSIONS[b.dataset.drop as ProfId].name}? Toda a prática se perde.`)) net.send({ type: 'prof.drop', prof: b.dataset.drop });
  });
  const onChar = () => { if (body.isConnected) draw(); else net.off('character', onChar); };
  net.on('character', onChar);
  draw();
}

// ---------- quadro de missões ----------
export function questPanel(npcHtml: string) {
  const body = panel('Quadro de Missões', '', 'Um contrato por vez. Os abates contam em qualquer região; a recompensa sai aqui no quadro.');
  const reward = (q: (typeof QUESTS)[number]) => `+${q.xp} XP · 🪙 ${q.gold}${Object.entries(q.items ?? {}).map(([id, n]) => ` · ${esc(ITEMS[id].name)} ×${n}`).join('')}`;
  const draw = () => {
    const c = net.character;
    if (!c) return;
    const cur = c.quest && QUEST_BY_ID[c.quest.id];
    const active = cur ? `<div class="item eq"><span class="n">📜 ${esc(cur.title)}</span>
        <span class="d">Derrote ${cur.count} × ${esc(MONSTERS[cur.monster].name)} — <b>${c.quest!.progress}/${cur.count}</b></span>
        <div class="bar"><i style="width:${(c.quest!.progress / cur.count) * 100}%"></i></div>
        <span class="r">Recompensa: ${reward(cur)}</span>
        <span class="row">${c.quest!.progress >= cur.count ? '<button class="btn green" data-q="claim">Receber recompensa</button>' : ''}<button class="btn paper" data-q="drop">Abandonar</button></span></div>` : '';
    const list = QUESTS.map((q) => {
      const locked = c.level < q.minLevel;
      return `<div class="item"><span class="n">${esc(q.title)}</span><span class="d">Derrote ${q.count} × ${esc(MONSTERS[q.monster].name)}</span>
        <span class="r">${reward(q)}</span>
        ${locked ? `<span class="tag">Nível ${q.minLevel}</span>` : `<button class="btn green" data-take="${q.id}" ${cur ? 'disabled' : ''}>Aceitar</button>`}</div>`;
    }).join('');
    body.innerHTML = `${npcHtml}${active ? `<h3>Contrato atual</h3>${active}` : ''}<h3>Contratos disponíveis</h3><div class="inv">${list}</div>`;
  };
  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.take) net.send({ type: 'quest.take', questId: b.dataset.take });
    if (b.dataset.q === 'claim') net.send({ type: 'quest.claim' });
    if (b.dataset.q === 'drop' && confirm('Abandonar o contrato? O progresso será perdido.')) net.send({ type: 'quest.drop' });
  });
  const onChar = () => { if (body.isConnected) draw(); else net.off('character', onChar); };
  net.on('character', onChar);
  draw();
}

// ---------- guilda dos ofícios ----------
// ---------- talentos e habilidades ----------
const fmtStat = (k: string, v: number) => `${v > 0 ? '+' : '−'}${Math.abs(v)}${k === 'crit' || k === 'regen' ? ' pontos de' : '%'} ${STAT_LABEL[k as keyof typeof STAT_LABEL]}`;
const fmtEffect = (n: TalentNode, rank: number) =>
  n.skill ? `${esc(n.skill.description)}${rank > 1 ? ` (+${Math.round((rank - 1) * SKILL_RANK_BONUS * 100)}% de poder)` : ''}`
    : n.bonus ? `${n.description ? `${esc(n.description)} ` : ''}${Object.entries(n.bonus).map(([k, v]) => `<span class="${v! < 0 ? 'down' : ''}">${fmtStat(k, v! * Math.max(1, rank))}</span>`).join(', ')}${rank || n.maxRank === 1 ? '' : ' por ponto'}`
    : `${fmtStat(n.stat!, n.per! * Math.max(1, rank))}${rank ? '' : ' por ponto'}`;

export function talentsPanel() {
  const body = panel('Talentos', '', `A partir do nível ${TALENT_START}, cada nível dá 1 ponto (51 no 60). Só dá para fechar UM ramo: no fundo de cada um você escolhe um de dois talentos e chega à maestria, que é forte mas custa algo.`);
  body.closest('.panel')?.classList.add('wide');
  const draw = () => {
    const c = net.character;
    if (!c) return;
    const t = c.talents;
    const cols = TALENTS[c.classId].map((b) => {
      const spent = b.nodes.reduce((a, n) => a + (t[n.id] ?? 0), 0);
      const nodes = b.nodes.map((n, i) => {
        const pre = n.group && b.nodes[i - 1]?.group !== n.group ? '<div class="tchoice">⚖️ Escolha UM destes dois</div>' : '';
        const r = t[n.id] ?? 0, need = TIER_REQ[n.tier], full = r >= n.maxRank;
        const rival = n.group ? b.nodes.find((o) => o.group === n.group && o.id !== n.id && (t[o.id] ?? 0) > 0) : undefined;
        const locked = spent < need || !!rival;
        const isSkill = !!n.skill, using = isSkill && c.skill === n.id;
        return `${pre}<div class="tnode${isSkill ? ' sk' : ''}${n.tier === 6 ? ' cap' : ''}${r ? ' on' : ''}${locked ? ' lock' : ''}">
          <div class="tn"><b>${isSkill ? '✨ ' : n.tier === 6 ? '👑 ' : n.group ? '⚖️ ' : ''}${esc(n.name)}</b><span>${r}/${n.maxRank}</span></div>
          <div class="td">${rival ? `🔒 você escolheu ${esc(rival.name)}` : spent < need ? `🔒 ${need} pontos neste ramo · ${fmtEffect(n, 0)}` : fmtEffect(n, r)}</div>
          <div class="ta">${!full && !locked ? `<button class="btn sm" data-learn="${n.id}" ${c.talentPoints ? '' : 'disabled'}>+1</button>` : ''}
          ${isSkill && r ? (using ? '<span class="chip boost">em uso</span>' : `<button class="btn sm paper" data-use="${n.id}">Usar</button>`) : ''}</div></div>`;
      }).join('');
      return `<section class="tbranch"><h3>${esc(b.name)} <small>${spent}</small></h3><p class="note">${esc(b.description)}</p>${nodes}</section>`;
    }).join('');
    const base = CLASS_BY_ID[c.classId].skill;
    body.innerHTML = `<div class="ttop"><span>Pontos livres: <b>${c.talentPoints}</b></span>
      <span>Habilidade ativa: <b>${esc(c.activeSkill.name)}</b>${c.skill ? ` · <button class="linkbtn" data-use="">voltar para ${esc(base.name)}</button>` : ''}</span></div>
      <p class="note">As habilidades que você aprende (e a da sua arma) <b>disparam juntas</b>, cada uma na sua recarga; a ativa é a que você usa à mão.</p>
      <div class="tree">${cols}</div>
      <p class="note" style="margin-top:10px">Errou a escolha? <button class="linkbtn" data-reset>Refazer talentos (${respecCost(c.level)} de ouro)</button></p>`;
  };
  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.learn) net.send({ type: 'talent.learn', nodeId: b.dataset.learn });
    if (b.dataset.use !== undefined) net.send({ type: 'skill.select', nodeId: b.dataset.use || null });
    if (b.dataset.reset !== undefined && confirm(`Refazer todos os talentos por ${respecCost(net.character!.level)} de ouro?`)) net.send({ type: 'talent.reset' });
  });
  const onChar = () => { if (body.isConnected) draw(); else net.off('character', onChar); };
  net.on('character', onChar);
  draw();
}

export function guildPanel(npcHtml: string) {
  const body = panel('Guilda dos Ofícios', '', 'Cada abate conta para o seu título. Títulos são honra: não dão poder.');
  const draw = (top: { name: string; level: number; kills: number }[] | null) => {
    const c = net.character;
    if (!c) return;
    const cur = titleFor(c.kills), next = TITLES.find((t) => t.kills > c.kills);
    const list = TITLES.map((t) => `<div class="item${t === cur ? ' eq' : ''}"><span class="n">${c.kills >= t.kills ? '🏅' : '🔒'} ${esc(t.name)}</span><span class="d">${t.kills} abates</span></div>`).join('');
    body.innerHTML = `${npcHtml}<h3>Seu título: ${esc(cur.name)}</h3>
      ${next ? `<p>${c.kills}/${next.kills} abates para <b>${esc(next.name)}</b></p><div class="bar"><i style="width:${(c.kills / next.kills) * 100}%"></i></div>` : '<p>Você chegou ao topo da Guilda!</p>'}
      <h3>Títulos</h3><div class="inv">${list}</div>
      <h3>🏆 Heróis do Mural, por abates</h3>${top ? `<ol>${top.map((p) => `<li><b>${esc(p.name)}</b> · ${esc(titleFor(p.kills).name)} · ${p.kills} abates</li>`).join('')}</ol>` : '<p>Carregando…</p>'}`;
  };
  let top: { name: string; level: number; kills: number }[] | null = null;
  void fetch('/api/overlay').then((r) => r.json()).then((s: { top: { name: string; level: number; kills: number }[] }) => { top = [...s.top].sort((a, b) => b.kills - a.kills); if (body.isConnected) draw(top); }).catch(() => {});
  const onChar = () => { if (body.isConnected) draw(top); else net.off('character', onChar); };
  net.on('character', onChar);
  draw(top);
}


// ---------- Jornada: contratos diários/semanais, bestiário, renascimento e loja de fichas ----------
const pctJ = (x: number) => `${Math.round(x * 1000) / 10}%`;
const until = (t: number) => { const m = Math.max(0, Math.round((t - Date.now()) / 60_000)); return m >= 1440 ? `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h` : `${Math.floor(m / 60)}h ${m % 60}min`; };
export function journeyPanel(start: 'con' | 'beast' | 'reb' | 'shop' = 'con') {
  const body = panel('Jornada do Porquinho', '', 'Contratos novos todo dia e toda semana, marcos do Bestiário e o Renascimento: progresso que dura semanas.');
  body.closest('.panel')?.classList.add('wide');
  let tab = start;
  const draw = () => {
    const c = net.character;
    if (!c || !body.isConnected) return;
    const j = c.journey;
    const T = (id: string, label: string) => `<button role="tab" class="ptab" data-tab="${id}" aria-selected="${tab === id}">${label}</button>`;
    let html = `<div class="ptabs" role="tablist">${T('con', '📜 Contratos')}${T('beast', '📖 Bestiário')}${T('reb', '✨ Renascer')}${T('shop', `🎟️ Fichas <small>(${j.tokens})</small>`)}</div>
      <div class="jbonus"><span>🎟️ <b>${j.tokens}</b> Fichas</span><span>✨ Renascimentos <b>${j.rebirths}/${REBIRTH_MAX}</b></span><span>📈 XP <b>+${pctJ(j.bonus.xp)}</b></span><span>🪙 Ouro <b>+${pctJ(j.bonus.gold)}</b></span><span>🛡️ Poder <b>+${pctJ(j.bonus.power)}</b></span>${j.elixirUntil > Date.now() ? `<span class="hot">🧪 Elixir: ${until(j.elixirUntil)}</span>` : ''}</div>`;
    const card = (k: Contract) => {
      const done = k.prog >= k.goal, w = Math.min(100, (k.prog / k.goal) * 100);
      return `<div class="contract${k.claimed ? ' claimed' : done ? ' ready' : ''}"><div class="ct">${esc(k.text)}</div>
        <div class="bar"><i style="width:${w}%"></i><span>${Math.min(k.prog, k.goal)} / ${k.goal}</span></div>
        <div class="cr">🪙 ${k.reward.gold} · ✦ ${k.reward.xp} XP · 🎟️ ${k.reward.tokens}
        ${k.claimed ? '<b class="ok">Recebido ✓</b>' : `<button class="btn green sm" data-claim="${k.id}" ${done ? '' : 'disabled'}>Receber</button>`}</div></div>`;
    };
    if (tab === 'con') html += `<h3>Do dia <small>· renova em ${until(j.nextDay)}</small></h3><div class="contracts">${j.daily.map(card).join('')}</div>
      <h3>Da semana <small>· renova em ${until(j.nextWeek)}</small></h3><div class="contracts">${j.weekly.map(card).join('')}</div>`;
    if (tab === 'beast') {
      const ids = Object.keys(MONSTERS).sort((a, b) => (j.beast[b] ?? 0) - (j.beast[a] ?? 0));
      html += `<p class="lead">Cada marco (${BEAST_TIERS.join(' · ')} abates) de cada monstro dá <b>+0,4% de XP e ouro para sempre</b>. Bônus atual: <b>+${pctJ(j.bonus.beast)}</b>.</p><div class="beasts">` + ids.map((id) => {
        const n = j.beast[id] ?? 0, t = beastTier(n), next = BEAST_TIERS[t];
        return `<div class="beast t${t}${n ? '' : ' unseen'}"><b>${n ? esc(MONSTERS[id].name) : '???'}</b>${MONSTERS[id].boss ? ' <small>👑 chefe</small>' : ''}
          <span>${t ? BEAST_TIER_NAME[t - 1] : 'Desconhecido'} · ${n} abates</span>
          <div class="pips">${BEAST_TIERS.map((_, i) => `<i class="${i < t ? 'on' : ''}"></i>`).join('')}</div>${next ? `<small>próximo marco: ${next}</small>` : '<small>completo!</small>'}</div>`;
      }).join('') + '</div>';
    }
    if (tab === 'reb') {
      const now = rebirthMul(j.rebirths), nx = rebirthMul(j.rebirths + 1), can = c.level >= REBIRTH_LEVEL && j.rebirths < REBIRTH_MAX;
      html += `<div class="rebirth"><div class="rb-orb">✨</div><div>
        <p>Chegou ao <b>nível ${REBIRTH_LEVEL}</b>? Renasça: volte ao nível 1 <b>com todos os seus itens</b>, ganhe <b>${REBIRTH_TOKENS} Fichas</b> e um bônus que nunca some.</p>
        <p>Agora: XP ×${now.xp.toFixed(2)} · Ouro ×${now.gold.toFixed(2)} · Poder ×${now.power.toFixed(2)}<br>Depois: XP ×${nx.xp.toFixed(2)} · Ouro ×${nx.gold.toFixed(2)} · Poder ×${nx.power.toFixed(2)}</p>
        <p><small>Os talentos voltam a zero (os pontos voltam com os níveis). Máximo de ${REBIRTH_MAX} renascimentos.</small></p>
        <button class="btn" data-reb ${can ? '' : 'disabled'}>${j.rebirths >= REBIRTH_MAX ? 'Renascimentos completos' : c.level >= REBIRTH_LEVEL ? `Renascer (${j.rebirths + 1}º)` : `Nível ${c.level}/${REBIRTH_LEVEL}`}</button></div></div>`;
    }
    if (tab === 'shop') html += `<p class="lead">Fichas vêm dos contratos (2 por diário, 8 por semanal) e de cada renascimento.</p><div class="contracts">` + TOKEN_SHOP.map((o) =>
      `<div class="contract"><div class="ct">${o.icon} <b>${esc(o.name)}</b></div><div class="cr">${esc(o.text)}<button class="btn green sm" data-buy="${o.id}" ${j.tokens >= o.cost ? '' : 'disabled'}>🎟️ ${o.cost}</button></div></div>`).join('') + '</div>';
    body.innerHTML = html;
  };
  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab as typeof tab; draw(); }
    if (b.dataset.claim) net.send({ type: 'journey.claim', id: b.dataset.claim });
    if (b.dataset.buy) net.send({ type: 'journey.buy', offer: b.dataset.buy });
    if ('reb' in b.dataset && confirm('Renascer volta você ao nível 1 (os itens ficam). Continuar?')) net.send({ type: 'journey.rebirth' });
  });
  const on = () => draw();
  net.on('character', on);
  const obs = new MutationObserver(() => { if (!body.isConnected) { net.off('character', on); obs.disconnect(); } });
  obs.observe(root, { childList: true });
  draw();
}
