// O aventureiro suíno, montado em partes para animação "rubber hose":
// pernas, corpo (túnica da classe), braços com luvas, cabeça (tingida pela cor de pele), rosto, olhos,
// orelhas e o equipamento de cabeça/arma de cada classe.
import { CLASSES, type ClassDef } from '../../../shared/classes.ts';
import { P, ink, shade, svg } from './svg.ts';

export const SKINS = ['#f6b3b5', '#ee9aa2', '#e3b08c', '#c48a66', '#9a6450', '#f3d2c8'];
export const SKIN_NAMES = ['Rosado', 'Rosa-choque', 'Caramelo', 'Malhado', 'Javali', 'Leitão'];
export const EYE_NAMES = ['Clássicos', 'Curiosos', 'Sonolentos'];

const HF = { w: 100, h: 110, cx: 50, cy: 70 }; // moldura comum de todas as camadas da cabeça
export const HEAD_FRAME = HF;

// ---------- camadas da cabeça (brancas/cinza: a cor de pele vem do tint) ----------
const head = () => svg(HF.w, HF.h, `
  <defs><clipPath id="hc"><ellipse cx="50" cy="70" rx="34" ry="31"/></clipPath></defs>
  <ellipse cx="50" cy="70" rx="34" ry="31" fill="#fff"/>
  <g clip-path="url(#hc)"><ellipse cx="40" cy="92" rx="40" ry="18" fill="#d9d9d9"/></g>
  <ellipse cx="50" cy="70" rx="34" ry="31" fill="none" ${ink(3)}/>
  <ellipse cx="78" cy="78" rx="13" ry="10.5" fill="#e4e4e4" ${ink(3)}/>
  <ellipse cx="74.5" cy="78" rx="2.3" ry="3.6" fill="#6b3c40"/>
  <ellipse cx="82" cy="78" rx="2.3" ry="3.6" fill="#6b3c40"/>`);

const ear = (front: boolean) => svg(HF.w, HF.h, front
  ? `<path d="M56 46 C58 30 66 18 76 14 C80 26 76 40 68 50 Z" fill="#fff" ${ink(3)}/><path d="M62 44 C64 34 69 26 74 22 C75 30 72 39 67 45 Z" fill="#cfcfcf"/>`
  : `<path d="M24 50 C18 36 16 24 20 14 C30 20 38 32 40 44 Z" fill="#e2e2e2" ${ink(3)}/><path d="M27 45 C24 36 23 28 24 22 C30 27 34 34 36 41 Z" fill="#c4c4c4"/>`);
export const EAR_PIVOT = { back: { x: 32 / HF.w, y: 47 / HF.h }, front: { x: 62 / HF.w, y: 48 / HF.h } };

const face = () => svg(HF.w, HF.h, `
  <ellipse cx="36" cy="52" rx="9" ry="5" fill="#fff" opacity="0.45" transform="rotate(-25 36 52)"/>
  <ellipse cx="60" cy="86" rx="7" ry="4.5" fill="#e8505a" opacity="0.35"/>
  <path d="M64 92 Q70 97 76 92" fill="none" ${ink(2.6)}/>`);

export const EYE_LINE = 68 / HF.h;
const eyes = (style: number) => {
  const pie = (cx: number, cy: number) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="4.6" ry="7.4" fill="${P.ink}"/><path d="M${cx} ${cy - 1} L${cx + 1} ${cy - 7} A4.6 7.4 0 0 1 ${cx + 4.4} ${cy - 3} Z" fill="#fff"/>`;
  const round = (cx: number, cy: number) =>
    `<circle cx="${cx}" cy="${cy}" r="6.5" fill="#fff" ${ink(2)}/><circle cx="${cx + 1.6}" cy="${cy}" r="3.4" fill="${P.ink}"/><circle cx="${cx + 2.6}" cy="${cy - 1.4}" r="1.1" fill="#fff"/>`;
  const sleepy = (cx: number, cy: number) =>
    `<ellipse cx="${cx}" cy="${cy + 1}" rx="5" ry="5.5" fill="${P.ink}"/><circle cx="${cx + 1.6}" cy="${cy + 2}" r="1.3" fill="#fff"/><path d="M${cx - 7} ${cy - 1} Q${cx} ${cy - 3} ${cx + 7} ${cy - 1}" fill="none" ${ink(2.6)}/>`;
  const f = [pie, round, sleepy][style] ?? pie;
  return svg(HF.w, HF.h, f(55, 68) + f(70, 67));
};

// ---------- equipamento de cabeça ----------
const gear: Record<string, () => string> = {
  elmo_chifres: () => `
    <path d="M24 34 C16 26 12 14 18 4 C20 14 26 22 32 26 Z" fill="${P.paper}" ${ink(3)}/>
    <path d="M76 34 C84 26 88 14 82 4 C80 14 74 22 68 26 Z" fill="${P.paper}" ${ink(3)}/>
    <path d="M14 60 C14 30 30 20 50 20 C70 20 86 30 86 60 Z" fill="#8f8aa0" ${ink(3)}/>
    <path d="M20 54 C22 34 34 26 50 26" fill="none" stroke="#c9c4d6" stroke-width="4" stroke-linecap="round"/>
    <rect x="11" y="54" width="78" height="10" rx="4" fill="${P.gold}" ${ink(3)}/>
    <circle cx="24" cy="59" r="2" fill="${P.ink}"/><circle cx="50" cy="59" r="2" fill="${P.ink}"/><circle cx="76" cy="59" r="2" fill="${P.ink}"/>`,
  elmo_alado: () => `
    <path d="M18 46 C4 40 0 24 4 12 C10 22 16 26 24 30 C14 24 12 16 14 8 C22 18 28 24 30 34 Z" fill="#fff" ${ink(3)}/>
    <path d="M82 46 C96 40 100 24 96 12 C90 22 84 26 76 30 C86 24 88 16 86 8 C78 18 72 24 70 34 Z" fill="#fff" ${ink(3)}/>
    <path d="M16 60 C16 32 30 22 50 22 C70 22 84 32 84 60 Z" fill="${P.gold}" ${ink(3)}/>
    <path d="M24 54 C26 36 36 28 50 28" fill="none" stroke="#fff3c9" stroke-width="4" stroke-linecap="round"/>
    <path d="M50 22 L50 60" stroke="#b98a3a" stroke-width="5"/>
    <rect x="13" y="55" width="74" height="8" rx="4" fill="#f6dc9c" ${ink(3)}/>`,
  chapeu_pena: () => `
    <path d="M58 34 C70 10 92 2 98 4 C90 14 78 26 64 40 Z" fill="${P.red}" ${ink(2.5)}/>
    <path d="M64 36 L94 6" stroke="${P.ink}" stroke-width="1.6"/>
    <path d="M10 56 C22 40 30 22 52 22 C72 22 82 40 92 52 C70 56 34 60 10 56 Z" fill="#547F75" ${ink(3)}/>
    <path d="M14 56 C36 60 70 58 92 52 L94 58 C70 64 34 66 12 62 Z" fill="#3d5f57" ${ink(3)}/>
    <path d="M26 48 C32 34 40 28 50 28" fill="none" stroke="#7fa79c" stroke-width="4" stroke-linecap="round"/>`,
  capuz_mascara: () => `
    <path d="M12 74 C8 40 26 18 52 18 C76 18 92 36 90 60 C82 50 70 44 52 44 C34 44 22 54 18 76 Z" fill="#3a3347" ${ink(3)}/>
    <path d="M52 18 C40 8 30 6 22 8 C28 12 32 18 34 24" fill="#3a3347" ${ink(3)}/>
    <path d="M24 60 C30 50 40 46 52 46" fill="none" stroke="#5a5270" stroke-width="4" stroke-linecap="round"/>
    <path d="M30 58 C46 54 74 54 92 58 L92 68 C74 64 46 64 30 68 Z" fill="${P.red}" ${ink(2.5)}/>`,
  aureola_capuz: () => `
    <ellipse cx="50" cy="12" rx="22" ry="6" fill="none" stroke="${P.gold}" stroke-width="5"/>
    <ellipse cx="50" cy="12" rx="22" ry="6" fill="none" stroke="#fff6cf" stroke-width="2"/>
    <path d="M12 78 C8 42 26 24 52 24 C76 24 92 40 90 62 C82 52 70 48 52 48 C34 48 22 58 18 80 Z" fill="#f7f0dc" ${ink(3)}/>
    <path d="M50 24 L50 46" stroke="${P.gold}" stroke-width="4"/><path d="M42 34 L58 34" stroke="${P.gold}" stroke-width="4"/>`,
  mascara_osso: () => `
    <path d="M18 56 C14 34 30 16 50 16 C70 16 86 34 82 56 C72 50 62 48 50 48 C38 48 28 50 18 56 Z" fill="#efe3c4" ${ink(3)}/>
    <path d="M30 22 C24 10 24 2 30 0 C32 8 36 14 40 18 Z" fill="#efe3c4" ${ink(2.5)}/>
    <path d="M70 22 C76 10 76 2 70 0 C68 8 64 14 60 18 Z" fill="#efe3c4" ${ink(2.5)}/>
    <ellipse cx="38" cy="36" rx="6" ry="5" fill="${P.ink}"/><ellipse cx="62" cy="36" rx="6" ry="5" fill="${P.ink}"/>
    <path d="M44 46 L50 40 L56 46" fill="none" ${ink(2.5)}/>
    <path d="M16 58 Q16 76 20 84" fill="none" stroke="#6fb2c9" stroke-width="3"/>
    <circle cx="16" cy="66" r="3.5" fill="${P.red}" ${ink(1.5)}/><circle cx="18" cy="76" r="3.5" fill="${P.gold}" ${ink(1.5)}/>`,
  chapeu_pontudo: () => `
    <path d="M28 54 C36 40 40 20 48 8 C54 0 66 -2 78 6 C68 6 62 12 62 22 C64 34 68 44 74 54 Z" fill="#283653" ${ink(3)}/>
    <path d="M6 58 C24 48 76 46 96 56 C80 64 22 66 6 58 Z" fill="#1f2a44" ${ink(3)}/>
    <path d="M30 52 C40 50 62 50 72 52 L70 46 C60 44 42 44 32 46 Z" fill="${P.gold}" ${ink(2)}/>
    <path d="M50 30 l2 5 5 0 -4 3 2 5 -5 -3 -5 3 2 -5 -4 -3 5 0 Z" fill="${P.gold}"/>
    <circle cx="60" cy="18" r="2" fill="#fff"/><circle cx="42" cy="40" r="1.6" fill="#fff"/>`,
  capuz_chifres: () => `
    <path d="M26 30 C18 22 16 10 24 4 C24 14 30 18 36 22 Z" fill="#2b2233" ${ink(2.5)}/>
    <path d="M74 30 C82 22 84 10 76 4 C76 14 70 18 64 22 Z" fill="#2b2233" ${ink(2.5)}/>
    <path d="M12 78 C8 42 26 22 52 22 C76 22 92 38 90 62 C82 52 70 46 52 46 C34 46 22 56 18 80 Z" fill="#77618E" ${ink(3)}/>
    <path d="M24 60 C30 48 40 42 52 42" fill="none" stroke="#9c86b5" stroke-width="4" stroke-linecap="round"/>
    <path d="M44 32 L50 26 L56 32 L50 38 Z" fill="#7fd36b" ${ink(1.5)}/>`,
  coroa_galhos: () => `
    <path d="M22 48 C16 34 12 22 16 10 M18 30 C10 26 6 20 6 14 M60 44 C66 30 72 20 80 12 M70 26 C78 26 84 20 88 14" fill="none" stroke="${P.woodDark}" stroke-width="6" stroke-linecap="round"/>
    <path d="M22 48 C16 34 12 22 16 10 M18 30 C10 26 6 20 6 14 M60 44 C66 30 72 20 80 12 M70 26 C78 26 84 20 88 14" fill="none" stroke="${P.wood}" stroke-width="3" stroke-linecap="round"/>
    <path d="M14 56 C30 48 70 46 88 54" fill="none" stroke="${P.leafDark}" stroke-width="9" stroke-linecap="round"/>
    <path d="M14 56 C30 48 70 46 88 54" fill="none" stroke="${P.leaf}" stroke-width="5" stroke-linecap="round"/>
    ${[[20, 52], [36, 48], [54, 47], [72, 49], [86, 54]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y - 3}" rx="7" ry="4" transform="rotate(${i * 30 - 50} ${x} ${y - 3})" fill="#8fc36a" ${ink(1.8)}/>`).join('')}
    <circle cx="44" cy="44" r="3" fill="${P.red}" ${ink(1.5)}/>`,
  faixa: () => `
    <path d="M18 50 C20 40 26 38 30 40 C24 46 26 52 20 58 Z" fill="${P.red}" ${ink(2.5)}/>
    <path d="M16 46 C10 50 4 60 2 70 C10 64 14 60 20 56 Z" fill="${P.red}" ${ink(2.5)}/>
    <path d="M18 54 C34 44 66 42 84 48 L84 58 C66 52 34 54 18 64 Z" fill="${P.red}" ${ink(3)}/>
    <circle cx="52" cy="51" r="5" fill="${P.gold}" ${ink(2)}/>`,
};

// ---------- corpo, braços, pernas ----------
const emblem: Record<string, string> = {
  guerreiro: `<path d="M35 22 L45 22 L45 32 C45 38 40 41 40 41 C40 41 35 38 35 32 Z" fill="#8f8aa0" stroke="${P.ink}" stroke-width="2"/>`,
  paladino: `<circle cx="40" cy="28" r="7" fill="${P.gold}" stroke="${P.ink}" stroke-width="2"/><path d="M40 17 L40 39 M29 28 L51 28" stroke="${P.gold}" stroke-width="2"/>`,
  cacador: `<path d="M18 6 L58 46" stroke="${P.woodDark}" stroke-width="5"/>`,
  ladino: `<rect x="20" y="36" width="8" height="8" rx="2" fill="${P.wood}" stroke="${P.ink}" stroke-width="1.6"/><rect x="50" y="36" width="8" height="8" rx="2" fill="${P.wood}" stroke="${P.ink}" stroke-width="1.6"/>`,
  sacerdote: `<path d="M40 8 L40 46" stroke="${P.gold}" stroke-width="6"/><path d="M33 20 L47 20" stroke="${P.gold}" stroke-width="4"/>`,
  xama: `<path d="M22 12 Q40 32 58 12" fill="none" stroke="${P.ink}" stroke-width="1.5"/>${[26, 33, 40, 47, 54].map((x, i) => `<circle cx="${x}" cy="${16 + (i === 2 ? 8 : i % 2 ? 6 : 2)}" r="3" fill="${[P.red, P.gold, '#6fb2c9'][i % 3]}" stroke="${P.ink}" stroke-width="1.3"/>`).join('')}`,
  mago: `<path d="M30 24 l2 4 4 0 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 0Z M50 32 l1.5 3 3 0 -2 2 1 3 -3.5 -2 -3 2 1 -3 -2 -2 3 0Z" fill="${P.gold}"/>`,
  bruxo: `<path d="M40 16 C46 22 46 30 40 36 C34 30 34 22 40 16Z" fill="#7fd36b" stroke="${P.ink}" stroke-width="1.8"/><circle cx="40" cy="28" r="2.5" fill="${P.ink}"/>`,
  druida: `<path d="M40 14 C50 20 50 32 40 40 C30 32 30 20 40 14Z" fill="#8fc36a" stroke="${P.ink}" stroke-width="2"/><path d="M40 16 L40 40" stroke="${P.leafDark}" stroke-width="1.5"/>`,
  monge: `<path d="M24 6 L40 30 L56 6" fill="none" stroke="${P.paper}" stroke-width="5"/><path d="M24 6 L40 30 L56 6" fill="none" stroke="${P.ink}" stroke-width="1.5"/>`,
};

const body = (c: ClassDef) => svg(80, 66, `
  <defs><clipPath id="bc"><path d="M20 6 C30 2 50 2 60 6 C70 20 76 40 74 56 C60 64 20 64 6 56 C4 40 10 20 20 6 Z"/></clipPath></defs>
  <path d="M20 6 C30 2 50 2 60 6 C70 20 76 40 74 56 C60 64 20 64 6 56 C4 40 10 20 20 6 Z" fill="${c.colors.tunic}"/>
  <g clip-path="url(#bc)">
    <path d="M0 10 C10 30 12 50 22 70 L0 70 Z" fill="${shade(c.colors.tunic, -0.22)}"/>
    <path d="M50 4 C60 14 64 24 64 34" fill="none" stroke="${shade(c.colors.tunic, 0.35)}" stroke-width="4" stroke-linecap="round"/>
    ${emblem[c.id] ?? ''}
    <rect x="0" y="40" width="80" height="8" fill="${P.woodDark}"/>
    <rect x="34" y="39" width="12" height="10" rx="2" fill="${c.colors.trim}" stroke="${P.ink}" stroke-width="2"/>
    <path d="M0 54 C20 60 60 60 80 54 L80 70 L0 70 Z" fill="${c.colors.trim}"/>
  </g>
  <path d="M20 6 C30 2 50 2 60 6 C70 20 76 40 74 56 C60 64 20 64 6 56 C4 40 10 20 20 6 Z" fill="none" ${ink(3)}/>
  <path d="M26 5 C34 10 46 10 54 5" fill="none" stroke="${c.colors.trim}" stroke-width="4"/>
  <path d="M26 5 C34 10 46 10 54 5" fill="none" ${ink(1.5)}/>`);

const sleeve = (c: ClassDef) => svg(20, 34, `
  <path d="M3 4 C3 1 17 1 17 4 L15 30 C15 33 5 33 5 30 Z" fill="${c.colors.tunic}" ${ink(2.6)}/>
  <path d="M5 6 L6 28" stroke="${shade(c.colors.tunic, -0.22)}" stroke-width="3" stroke-linecap="round"/>
  <path d="M4.5 26 L15.5 26" stroke="${c.colors.trim}" stroke-width="3"/>`);

const glove = () => svg(26, 24, `
  <path d="M5 6 C5 2 13 0 19 3 C25 6 25 16 21 20 C17 23 8 23 5 18 Z" fill="#fff" ${ink(2.6)}/>
  <path d="M10 8 L12 15 M14 7 L16 14" stroke="${P.ink}" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M3 9 C1 13 3 17 7 17" fill="#fff" ${ink(2.2)}/>`);

const wraps = () => svg(26, 24, `<path d="M6 9 L22 6 M6 14 L23 12 M7 19 L21 18" stroke="${P.paper}" stroke-width="3" stroke-linecap="round"/><path d="M6 9 L22 6 M6 14 L23 12 M7 19 L21 18" stroke="${P.ink}" stroke-width="1" stroke-linecap="round" opacity="0.6"/>`);

const leg = (c: ClassDef) => svg(26, 36, `
  <path d="M7 0 L19 0 L18 20 L8 20 Z" fill="${shade(c.colors.accent, -0.1)}" ${ink(2.6)}/>
  <path d="M4 22 C4 17 18 16 19 19 C24 19 26 24 25 29 C25 33 21 34 16 34 L6 34 C3 34 3 30 4 22 Z" fill="${P.woodDark}" ${ink(2.6)}/>
  <path d="M8 21 C12 20 16 20 18 21" stroke="#7a5236" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M4 31 L25 31" stroke="${P.ink}" stroke-width="2"/>`);

// ---------- armas (empunhadura no ponto de origem indicado) ----------
export const WEAPON_ORIGIN: Record<string, [number, number]> = {
  espada: [0.5, 0.82], martelo: [0.5, 0.86], arco: [0.32, 0.5], adagas: [0.5, 0.8], cetro: [0.5, 0.82],
  totem: [0.5, 0.8], varinha: [0.5, 0.8], grimorio: [0.3, 0.55], cajado_folhas: [0.5, 0.8], punhos: [0.5, 0.5],
};
const weapons: Record<string, () => string> = {
  espada: () => svg(30, 90, `
    <path d="M15 2 L22 14 L21 64 L9 64 L8 14 Z" fill="#dfe3ee" ${ink(2.6)}/><path d="M15 8 L15 60" stroke="#aab0c4" stroke-width="2.5"/>
    <rect x="2" y="62" width="26" height="7" rx="3" fill="${P.gold}" ${ink(2.6)}/>
    <rect x="11" y="69" width="8" height="14" rx="2" fill="${P.woodDark}" ${ink(2.4)}/><circle cx="15" cy="86" r="4" fill="${P.gold}" ${ink(2.2)}/>`),
  martelo: () => svg(44, 90, `
    <rect x="18" y="20" width="8" height="66" rx="3" fill="${P.wood}" ${ink(2.6)}/>
    <rect x="3" y="4" width="38" height="24" rx="5" fill="${P.gold}" ${ink(3)}/><path d="M8 10 L36 10" stroke="#fff3c9" stroke-width="3" stroke-linecap="round"/>
    <circle cx="22" cy="16" r="5" fill="#fff6cf" ${ink(2)}/>`),
  arco: () => svg(46, 90, `
    <path d="M14 4 C40 20 40 70 14 86" fill="none" stroke="${P.woodDark}" stroke-width="7" stroke-linecap="round"/>
    <path d="M14 4 C40 20 40 70 14 86" fill="none" stroke="${P.wood}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M14 4 L14 86" stroke="${P.paper}" stroke-width="1.6"/><rect x="28" y="38" width="8" height="14" rx="2" fill="${P.red}" ${ink(1.8)}/>`),
  adagas: () => svg(22, 56, `
    <path d="M11 2 L17 12 L16 36 L6 36 L5 12 Z" fill="#dfe3ee" ${ink(2.4)}/><path d="M11 6 L11 33" stroke="#aab0c4" stroke-width="2"/>
    <rect x="1" y="35" width="20" height="5" rx="2" fill="${P.red}" ${ink(2.2)}/><rect x="8" y="40" width="6" height="12" rx="2" fill="${P.ink}"/>`),
  cetro: () => svg(36, 96, `
    <rect x="15" y="26" width="6" height="66" rx="3" fill="#f3ead2" ${ink(2.4)}/>
    <circle cx="18" cy="16" r="12" fill="none" stroke="${P.gold}" stroke-width="5"/><circle cx="18" cy="16" r="12" fill="none" ${ink(1.5)}/>
    <circle cx="18" cy="16" r="6" fill="#fff6cf" ${ink(2)}/>`),
  totem: () => svg(40, 96, `
    <rect x="16" y="30" width="8" height="62" rx="3" fill="${P.wood}" ${ink(2.4)}/>
    <rect x="8" y="4" width="24" height="30" rx="6" fill="#2f5f7a" ${ink(2.6)}/>
    <circle cx="15" cy="15" r="3" fill="${P.gold}"/><circle cx="25" cy="15" r="3" fill="${P.gold}"/><path d="M14 25 L26 25" stroke="${P.ink}" stroke-width="2.5"/>
    <path d="M8 10 C0 8 -2 2 2 0 C4 4 6 6 10 6 Z M32 10 C40 8 42 2 38 0 C36 4 34 6 30 6 Z" fill="${P.red}" ${ink(1.6)}/>`),
  varinha: () => svg(34, 96, `
    <path d="M14 30 C16 50 14 70 17 92 L21 92 C20 70 22 50 20 30 Z" fill="${P.woodDark}" ${ink(2.4)}/>
    <path d="M10 30 C6 22 8 10 17 6 C26 10 28 22 24 30 Z" fill="none" stroke="${P.wood}" stroke-width="3"/>
    <circle cx="17" cy="18" r="9" fill="#7fa6ff" ${ink(2.4)}/><circle cx="14" cy="15" r="3" fill="#fff"/>`),
  grimorio: () => svg(46, 40, `
    <path d="M4 8 L22 12 L22 38 L4 34 Z" fill="#3d2f52" ${ink(2.5)}/><path d="M42 8 L24 12 L24 38 L42 34 Z" fill="#3d2f52" ${ink(2.5)}/>
    <path d="M7 11 L21 14 L21 34 L7 31 Z M39 11 L25 14 L25 34 L39 31 Z" fill="#efe3c4"/>
    <path d="M10 18 L18 20 M10 23 L18 25 M28 20 L36 18 M28 25 L36 23" stroke="${P.violet}" stroke-width="1.5"/>
    <path d="M23 12 C18 4 26 2 23 -4 C30 2 30 8 23 12Z" fill="#7fd36b" ${ink(1.6)}/>`),
  cajado_folhas: () => svg(40, 96, `
    <path d="M18 92 C16 70 22 50 18 30 C16 20 22 10 28 6" fill="none" stroke="${P.woodDark}" stroke-width="8" stroke-linecap="round"/>
    <path d="M18 92 C16 70 22 50 18 30 C16 20 22 10 28 6" fill="none" stroke="${P.wood}" stroke-width="4" stroke-linecap="round"/>
    ${[[28, 6, 20], [14, 18, -40], [30, 22, 50], [10, 32, -70]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="4.5" transform="rotate(${r} ${x} ${y})" fill="#8fc36a" ${ink(1.8)}/>`).join('')}
    <circle cx="24" cy="14" r="4" fill="#ffe08a" ${ink(1.6)}/>`),
  punhos: () => svg(4, 4, ''),
};

// ---------- moradores da vila (NPCs): roupas próprias, não confundem com classes de jogador ----------
export interface NpcKit { id: string; colors: ClassDef['colors']; head: string | null; weapon: string | null }
export const NPC_KITS: NpcKit[] = [
  { id: 'npc_guarda', colors: { tunic: '#283653', trim: '#E9B95E', accent: '#1f2a44' }, head: 'npc_boina', weapon: 'espada' },
  { id: 'npc_ferreira', colors: { tunic: '#7a4a2a', trim: '#3a3347', accent: '#3a3347' }, head: 'npc_bandana', weapon: 'martelo' },
  { id: 'npc_mercador', colors: { tunic: '#547F75', trim: '#F4E5BD', accent: '#2f4a44' }, head: 'npc_boina', weapon: null },
  { id: 'npc_anciao', colors: { tunic: '#77618E', trim: '#F4E5BD', accent: '#3d2f52' }, head: 'npc_capuz', weapon: null },
  { id: 'npc_mineiro', colors: { tunic: '#8f8aa0', trim: '#E9B95E', accent: '#4a4458' }, head: 'npc_bandana', weapon: null },
  { id: 'npc_bardo', colors: { tunic: '#B94F3D', trim: '#E9B95E', accent: '#7a2f24' }, head: 'chapeu_pena', weapon: null },
];
const npcGear: Record<string, () => string> = {
  npc_boina: () => `<path d="M14 58 C10 40 30 28 54 30 C76 32 90 44 86 58 C70 52 34 52 14 58 Z" fill="#B94F3D" ${ink(3)}/><circle cx="52" cy="30" r="5" fill="${P.gold}" ${ink(2)}/><path d="M22 52 C30 42 42 38 54 38" fill="none" stroke="#d9705c" stroke-width="4" stroke-linecap="round"/>`,
  npc_bandana: () => `<path d="M16 60 C14 36 34 26 52 26 C72 26 88 38 86 58 C70 52 34 52 16 60 Z" fill="#6fb2c9" ${ink(3)}/>${[[34, 40], [56, 36], [72, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}<path d="M18 56 C8 60 4 68 6 74 C12 70 16 66 22 62 Z" fill="#6fb2c9" ${ink(2.5)}/>`,
  npc_capuz: () => `<path d="M12 80 C8 44 26 24 52 24 C76 24 92 40 90 62 C82 52 70 48 52 48 C34 48 22 58 18 82 Z" fill="#8a5a33" ${ink(3)}/><path d="M24 62 C30 50 40 46 52 46" fill="none" stroke="#a87448" stroke-width="4" stroke-linecap="round"/>`,
};

/** Mapa chave→SVG de todas as partes do porco. */
export function pigTextures(): Record<string, string> {
  const t: Record<string, string> = {
    'pig-head': head(), 'pig-ear-back': ear(false), 'pig-ear-front': ear(true), 'pig-face': face(),
    'pig-glove': glove(), 'pig-wraps': wraps(),
  };
  [0, 1, 2].forEach((i) => (t[`pig-eyes-${i}`] = eyes(i)));
  for (const c of CLASSES) {
    t[`pig-body-${c.id}`] = body(c);
    t[`pig-sleeve-${c.id}`] = sleeve(c);
    t[`pig-leg-${c.id}`] = leg(c);
    t[`gear-${c.gear.head}`] = svg(HF.w, HF.h, `<g transform="translate(0 -4)">${gear[c.gear.head]()}</g>`);
    t[`weapon-${c.gear.weapon}`] = weapons[c.gear.weapon]();
  }
  for (const k of NPC_KITS) {
    const pseudo = { id: k.id, colors: k.colors } as ClassDef;
    t[`pig-body-${k.id}`] = body(pseudo);
    t[`pig-sleeve-${k.id}`] = sleeve(pseudo);
    t[`pig-leg-${k.id}`] = leg(pseudo);
  }
  for (const [id, f] of Object.entries(npcGear)) t[`gear-${id}`] = svg(HF.w, HF.h, f());
  return t;
}
