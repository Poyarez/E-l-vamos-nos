// Luzes suaves (brilho de lampião, magia, vaga-lumes). Ficam vetoriais de propósito: como nos RPGs
// modernos em pixel art, a iluminação é suave por cima dos pixels nítidos.
import { P, rgrad, svg } from './svg.ts';

export function lightTextures(): Record<string, string> {
  const [gd, gu] = rgrad([[0, '#fff', 1], [0.35, P.glow, 0.7], [1, P.glow, 0]]);
  const [hd, hu] = rgrad([[0, '#eaffd8', 1], [0.5, '#8fe36a', 0.6], [1, '#8fe36a', 0]]);
  const [vd, vu] = rgrad([[0, '#f2e7ff', 1], [0.5, '#a57fd6', 0.6], [1, '#77618E', 0]]);
  return {
    'fx-glow': svg(64, 64, `<circle cx="32" cy="32" r="32" fill="${gu}"/>`, gd),
    'fx-heal': svg(64, 64, `<circle cx="32" cy="32" r="32" fill="${hu}"/>`, hd),
    'fx-void': svg(64, 64, `<circle cx="32" cy="32" r="32" fill="${vu}"/>`, vd),
    'fx-firefly': svg(16, 16, `<circle cx="8" cy="8" r="8" fill="#ffef9a" opacity="0.35"/><circle cx="8" cy="8" r="3" fill="#fffbe0"/>`),
    'fx-ring': svg(80, 80, `<circle cx="40" cy="40" r="34" fill="none" stroke="#fff6cf" stroke-width="6"/><circle cx="40" cy="40" r="34" fill="none" stroke="${P.gold}" stroke-width="2"/>`),
  };
}
