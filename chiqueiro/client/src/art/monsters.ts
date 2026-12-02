// Monstros do Bosque dos Lodos e efeitos visuais. Olhos grandes e expressivos, contorno de tinta.
import { P, ink, rgrad, svg } from './svg.ts';

const pieEye = (cx: number, cy: number, rx: number, ry: number, angry = false) => `
  <ellipse cx="${cx}" cy="${cy}" rx="${rx + 3}" ry="${ry + 3}" fill="#fff" ${ink(2.5)}/>
  <ellipse cx="${cx + rx * 0.25}" cy="${cy + 1}" rx="${rx * 0.7}" ry="${ry * 0.8}" fill="${P.ink}"/>
  <circle cx="${cx + rx * 0.45}" cy="${cy - ry * 0.3}" r="${rx * 0.25}" fill="#fff"/>
  ${angry ? `<path d="M${cx - rx - 4} ${cy - ry - 6} L${cx + rx + 4} ${cy - ry + 2}" ${ink(4)}/>` : ''}`;

const lodinho = () => svg(100, 86, `
  <path d="M10 76 C2 60 8 36 26 22 C38 12 46 8 50 2 C54 10 60 12 72 20 C92 34 98 60 90 76 C70 86 30 86 10 76 Z" fill="#7cc46a" ${ink(3.5)}/>
  <path d="M16 70 C12 56 18 40 30 30" fill="none" stroke="#a9e08f" stroke-width="6" stroke-linecap="round"/>
  <path d="M14 76 C40 84 64 84 86 76 C84 70 70 72 60 74 C40 78 26 72 14 76 Z" fill="#4f9a4d"/>
  <ellipse cx="34" cy="24" rx="6" ry="4" fill="#fff" opacity="0.7"/>
  ${pieEye(42, 46, 7, 10)}${pieEye(66, 46, 7, 10)}
  <path d="M46 64 Q55 72 64 64" fill="#5a2b33" ${ink(2.5)}/>
  <path d="M82 70 C84 76 82 82 80 84" fill="none" stroke="#7cc46a" stroke-width="5" stroke-linecap="round"/>`);

const cogumelo = () => svg(110, 116, `
  <path d="M30 70 C28 90 30 102 36 108 L74 108 C80 102 82 90 80 70 Z" fill="#f3e2c0" ${ink(3.5)}/>
  <path d="M34 76 C34 92 36 100 40 104" fill="none" stroke="#d8c39b" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="38" cy="110" rx="12" ry="6" fill="${P.woodDark}" ${ink(3)}/><ellipse cx="72" cy="110" rx="12" ry="6" fill="${P.woodDark}" ${ink(3)}/>
  <path d="M4 66 C2 30 30 4 56 4 C84 4 108 30 106 66 C80 76 30 76 4 66 Z" fill="${P.red}" ${ink(3.5)}/>
  <path d="M12 58 C12 34 30 16 50 12" fill="none" stroke="#d9705c" stroke-width="7" stroke-linecap="round"/>
  <ellipse cx="34" cy="30" rx="9" ry="7" fill="${P.paper}" ${ink(2)}/><ellipse cx="72" cy="22" rx="11" ry="8" fill="${P.paper}" ${ink(2)}/>
  <ellipse cx="88" cy="48" rx="7" ry="6" fill="${P.paper}" ${ink(2)}/><ellipse cx="52" cy="50" rx="6" ry="5" fill="${P.paper}" ${ink(2)}/>
  ${pieEye(44, 84, 5, 7, true)}${pieEye(66, 84, 5, 7, true)}
  <path d="M46 100 Q56 94 66 100" fill="none" ${ink(3)}/>`);

const anciao = () => svg(200, 170, `
  <path d="M14 156 C0 120 12 70 50 44 C76 26 90 20 100 6 C110 20 124 26 150 44 C188 70 200 120 186 156 C140 172 60 172 14 156 Z" fill="#5e7d4f" ${ink(4.5)}/>
  <path d="M24 146 C16 118 26 86 52 64" fill="none" stroke="#86a96f" stroke-width="10" stroke-linecap="round"/>
  <path d="M18 156 C60 168 140 168 182 156 C176 146 150 150 130 152 C90 158 50 148 18 156 Z" fill="#3f5a3a"/>
  <g opacity="0.55"><path d="M120 120 C128 112 140 114 142 124 C144 134 132 138 124 134 Z" fill="${P.paper}" ${ink(2)}/><path d="M60 128 L76 112 M64 112 L74 130" stroke="${P.paper}" stroke-width="5" stroke-linecap="round"/></g>
  <path d="M60 46 C70 30 84 32 90 40 C96 26 112 28 116 40 C124 30 140 34 142 46 C120 40 82 40 60 46 Z" fill="${P.leaf}" ${ink(3)}/>
  <circle cx="82" cy="38" r="5" fill="${P.red}" ${ink(2)}/><circle cx="120" cy="36" r="4" fill="${P.gold}" ${ink(2)}/>
  ${pieEye(76, 82, 11, 15, true)}${pieEye(124, 82, 11, 15, true)}${pieEye(100, 58, 6, 8)}
  <path d="M68 116 C80 104 120 104 132 116 C120 128 80 128 68 116 Z" fill="#2b1a22" ${ink(3)}/>
  <path d="M78 112 L84 120 L90 111 L96 120 L102 110 L108 120 L114 111 L120 119" fill="#fff" ${ink(1.8)}/>`);

export function monsterTextures(): Record<string, string> {
  return { 'mon-lodinho': lodinho(), 'mon-cogumelo_bravo': cogumelo(), 'mon-lodo_anciao': anciao() };
}

export function fxTextures(): Record<string, string> {
  const [gd, gu] = rgrad([[0, '#fff', 1], [0.35, P.glow, 0.7], [1, P.glow, 0]]);
  const [fd, fu] = rgrad([[0, '#fff6c0', 1], [0.4, '#ffb040', 1], [1, '#e2502b', 0.9]]);
  const [hd, hu] = rgrad([[0, '#eaffd8', 1], [0.5, '#8fe36a', 0.6], [1, '#8fe36a', 0]]);
  const [vd, vu] = rgrad([[0, '#f2e7ff', 1], [0.5, '#a57fd6', 0.6], [1, '#77618E', 0]]);
  return {
    'fx-glow': svg(64, 64, `<circle cx="32" cy="32" r="32" fill="${gu}"/>`, gd),
    'fx-heal': svg(64, 64, `<circle cx="32" cy="32" r="32" fill="${hu}"/>`, hd),
    'fx-void': svg(64, 64, `<circle cx="32" cy="32" r="32" fill="${vu}"/>`, vd),
    'fx-spark': svg(24, 24, `<path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" fill="#fff6cf"/>`),
    'fx-star': svg(30, 30, `<path d="M15 2 l3.6 8 8.6 .8 -6.5 5.8 2 8.4 -7.7 -4.5 -7.7 4.5 2 -8.4 -6.5 -5.8 8.6 -.8Z" fill="${P.gold}" ${ink(2)}/>`),
    'fx-smoke': svg(48, 40, `<path d="M8 30 C0 30 0 18 9 17 C8 6 22 2 27 10 C32 2 46 6 42 18 C50 22 46 34 38 32 C34 38 14 38 8 30 Z" fill="#d9d2c6" ${ink(2.5)}/>`),
    'fx-leaf': svg(18, 12, `<ellipse cx="9" cy="6" rx="8" ry="4.5" fill="#8fc36a" ${ink(1.5)}/>`),
    'fx-coin': svg(20, 20, `<circle cx="10" cy="10" r="8" fill="${P.gold}" ${ink(2)}/><path d="M10 5 L10 15" stroke="#b98a3a" stroke-width="2"/>`),
    'fx-slash': svg(90, 90, `<path d="M10 80 C30 40 50 20 84 8 C60 30 40 54 18 84 Z" fill="#fff" ${ink(2.5)}/><path d="M18 74 C36 44 54 26 76 14" fill="none" stroke="${P.gold}" stroke-width="3"/>`),
    'fx-arrow': svg(60, 12, `<path d="M2 6 L48 6" stroke="${P.wood}" stroke-width="3.5" stroke-linecap="round"/><path d="M46 1 L58 6 L46 11 Z" fill="#dfe3ee" ${ink(1.8)}/><path d="M2 2 L10 6 L2 10 M8 2 L16 6 L8 10" fill="none" stroke="${P.red}" stroke-width="2.5"/>`),
    'fx-fireball': svg(56, 56, `<circle cx="28" cy="28" r="22" fill="${fu}" ${ink(2.5)}/><path d="M14 22 C18 14 26 12 32 14" fill="none" stroke="#fff6c0" stroke-width="4" stroke-linecap="round"/>`, fd),
    'fx-bolt': svg(40, 120, `<path d="M24 0 L6 56 L20 56 L10 120 L36 44 L22 44 L32 0 Z" fill="#fff6a8" ${ink(2.5)}/>`),
    'fx-root': svg(60, 70, `<path d="M8 70 C14 40 26 20 30 2 C36 20 48 40 52 70 Z" fill="${P.woodDark}" ${ink(2.5)}/><path d="M22 66 C26 44 30 30 30 14" fill="none" stroke="${P.wood}" stroke-width="4"/><ellipse cx="42" cy="34" rx="8" ry="4" transform="rotate(-30 42 34)" fill="#8fc36a" ${ink(1.5)}/>`),
    'fx-plus': svg(28, 28, `<path d="M10 2 H18 V10 H26 V18 H18 V26 H10 V18 H2 V10 H10 Z" fill="#8fe36a" ${ink(2)}/>`),
    'fx-firefly': svg(16, 16, `<circle cx="8" cy="8" r="8" fill="#ffef9a" opacity="0.35"/><circle cx="8" cy="8" r="3" fill="#fffbe0"/>`),
    'fx-drop': svg(12, 16, `<path d="M6 0 C9 6 12 9 12 11 A6 6 0 0 1 0 11 C0 9 3 6 6 0 Z" fill="#8fd3ff" ${ink(1.5)}/>`),
    'fx-ring': svg(80, 80, `<circle cx="40" cy="40" r="34" fill="none" stroke="#fff6cf" stroke-width="6"/><circle cx="40" cy="40" r="34" fill="none" stroke="${P.gold}" stroke-width="2"/>`),
  };
}
