// Bosque dos Lodos: troncos retorcidos, névoa esverdeada, cogumelos luminosos e poças de lodo.
import { ink, rgrad, rng, svg, vgrad } from './svg.ts';

const backdrop = () => {
  const [d, u] = vgrad([[0, '#1b2b2e'], [0.5, '#2f4f4a'], [1, '#547F75']]);
  const [gd, gu] = rgrad([[0, '#d9f2a8', 0.55], [1, '#d9f2a8', 0]]);
  const r = rng(77);
  let far = '';
  for (let i = 0; i < 14; i++) {
    const x = i * 95 + r() * 40, w = 30 + r() * 30;
    far += `<path d="M${x} 720 L${x + 4} 120 C${x + 8} 60 ${x + w - 8} 60 ${x + w - 4} 120 L${x + w} 720 Z" fill="#2c4442" opacity="0.8"/>`;
  }
  let mid = '';
  for (let i = 0; i < 7; i++) {
    const x = i * 190 + r() * 60, w = 50 + r() * 30;
    mid += `<path d="M${x} 720 C${x + 10} 500 ${x - 10} 300 ${x + 10} 0 L${x + w} 0 C${x + w - 10} 300 ${x + w + 14} 500 ${x + w + 4} 720 Z" fill="#3a5a4f" ${ink(3)}/>
      <path d="M${x + 14} 700 C${x + 20} 500 ${x + 6} 300 ${x + 20} 20" fill="none" stroke="#4f735f" stroke-width="6"/>`;
  }
  let canopy = '';
  for (let i = 0; i < 16; i++) canopy += `<circle cx="${i * 85 + r() * 30}" cy="${20 + r() * 50}" r="${60 + r() * 30}"/>`;
  return svg(1280, 720, `
    <rect width="1280" height="720" fill="${u}"/>
    <ellipse cx="640" cy="300" rx="520" ry="240" fill="${gu}"/>
    ${far}${mid}
    <g fill="#24403a" ${ink(3)}>${canopy}</g>
    <path d="M0 470 C200 450 400 480 640 465 C880 450 1080 480 1280 462 L1280 720 L0 720 Z" fill="#3f6b55" ${ink(3)}/>
    <path d="M0 520 C300 505 600 530 1280 512 L1280 720 L0 720 Z" fill="#466e52"/>`, d + gd);
};

const floor = () => {
  const r = rng(91);
  let bits = '';
  for (let i = 0; i < 40; i++) {
    const x = r() * 1280, y = 560 + r() * 150;
    bits += `<ellipse cx="${x}" cy="${y}" rx="${4 + r() * 10}" ry="${2 + r() * 4}" fill="#3a5f45"/>`;
  }
  const mush = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-4" y="-16" width="8" height="16" fill="#efe3c4" ${ink(2)}/><path d="M-16 -14 C-16 -30 16 -30 16 -14 Z" fill="${c}" ${ink(2)}/><circle cx="-5" cy="-22" r="2.5" fill="#fff"/></g>`;
  let m = '';
  for (let i = 0; i < 12; i++) m += mush(r() * 1280, 552 + r() * 30, 0.8 + r() * 0.8, ['#7fe0d0', '#c58bff', '#9fe36a'][i % 3]);
  return svg(1280, 720, `
    <path d="M0 540 C300 530 700 552 1280 536 L1280 720 L0 720 Z" fill="#4c6b3f" ${ink(3)}/>
    <path d="M0 600 C260 590 520 612 1280 596 L1280 720 L0 720 Z" fill="#567a45"/>
    ${bits}
    <ellipse cx="300" cy="650" rx="150" ry="22" fill="#5d4a6a" ${ink(3)}/><ellipse cx="270" cy="645" rx="70" ry="6" fill="#7d6a8c"/>
    <ellipse cx="1010" cy="672" rx="120" ry="18" fill="#5d4a6a" ${ink(3)}/><ellipse cx="990" cy="668" rx="50" ry="5" fill="#7d6a8c"/>
    ${m}`);
};

const vines = () => {
  const r = rng(5);
  let v = '';
  for (let i = 0; i < 9; i++) {
    const x = r() * 1280, len = 80 + r() * 160;
    v += `<path d="M${x} 0 C${x + 10} ${len * 0.4} ${x - 10} ${len * 0.7} ${x + 4} ${len}" fill="none" stroke="#24403a" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="${x + 4}" cy="${len}" rx="10" ry="6" fill="#4f8a5e" ${ink(2)}/>`;
  }
  let ferns = '';
  for (let i = 0; i < 10; i++) {
    const x = r() * 1280;
    ferns += `<path d="M${x} 720 C${x - 40} 660 ${x - 70} 650 ${x - 90} 640 C${x - 50} 670 ${x - 20} 690 ${x} 720 Z M${x} 720 C${x + 30} 650 ${x + 60} 640 ${x + 90} 636 C${x + 50} 664 ${x + 20} 690 ${x} 720 Z" fill="#1f3a30" ${ink(2.5)}/>`;
  }
  return svg(1280, 720, v + ferns);
};

export function forestTextures(): Record<string, string> {
  return { 'f-backdrop': backdrop(), 'f-floor': floor(), 'f-front': vines(), 'f-mist': svg(600, 120, `<ellipse cx="300" cy="60" rx="300" ry="50" fill="#d9f2e0" opacity="0.18"/>`) };
}
