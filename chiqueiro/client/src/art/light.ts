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
    // bichinhos e partículas de ambiente em pixel (borboleta, pássaro, fumaça, gota, cinza)
    'fx-butterfly': svg(10, 8, `<g shape-rendering="crispEdges"><rect x="1" y="1" width="3" height="3" fill="#fff"/><rect x="6" y="1" width="3" height="3" fill="#fff"/><rect x="2" y="4" width="2" height="2" fill="#fff"/><rect x="6" y="4" width="2" height="2" fill="#fff"/><rect x="4" y="2" width="2" height="5" fill="${P.ink}"/><rect x="0" y="0" width="1" height="1" fill="${P.ink}"/><rect x="9" y="0" width="1" height="1" fill="${P.ink}"/></g>`),
    'fx-bird': svg(14, 6, `<g shape-rendering="crispEdges" fill="${P.ink}"><rect x="0" y="0" width="2" height="1"/><rect x="2" y="1" width="2" height="1"/><rect x="4" y="2" width="2" height="1"/><rect x="6" y="3" width="2" height="2"/><rect x="8" y="2" width="2" height="1"/><rect x="10" y="1" width="2" height="1"/><rect x="12" y="0" width="2" height="1"/></g>`),
    'amb-smoke': svg(32, 32, `<circle cx="16" cy="16" r="15" fill="#e8e2ee" opacity="0.55"/><circle cx="12" cy="13" r="8" fill="#fff" opacity="0.35"/>`),
    'fx-drip': svg(4, 8, `<g shape-rendering="crispEdges"><rect x="1" y="0" width="2" height="2" fill="#bfe6ff"/><rect x="0" y="2" width="4" height="4" fill="#8fc8f0"/><rect x="1" y="2" width="1" height="2" fill="#fff"/></g>`),
    'fx-ash': svg(4, 4, `<rect width="4" height="4" fill="#fff" shape-rendering="crispEdges"/>`),
    'fx-ring': svg(80, 80, `<circle cx="40" cy="40" r="34" fill="none" stroke="#fff6cf" stroke-width="6"/><circle cx="40" cy="40" r="34" fill="none" stroke="${P.gold}" stroke-width="2"/>`),
  };
}
