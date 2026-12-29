// Static SVG of the same made-up part: the hero poster and the no-WebGL fallback.
import { PLATE, holeOutline, baseOutline } from '../assets/js/plate-spec.js';

const S = 100; // units -> px
const P = (pts) => 'M' + pts.map(([x, y]) => `${(x * S).toFixed(1)},${(-y * S).toFixed(1)}`).join('L') + 'Z';

export function posterSVG() {
  const holes = PLATE.holes.map((h, i) => {
    const pts = holeOutline(h, 36);
    const xs = pts.map((p) => p[0] * S), ys = pts.map((p) => -p[1] * S);
    const x0 = Math.min(...xs) - 6, y0 = Math.min(...ys) - 6, x1 = Math.max(...xs) + 6, y1 = Math.max(...ys) + 6;
    return { d: P(pts), box: `<rect class="pb" x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${(y1 - y0).toFixed(1)}"/><text class="pl" x="${x0.toFixed(1)}" y="${(y0 - 5).toFixed(1)}">#${String(i + 1).padStart(2, '0')}</text>` };
  });
  const w = PLATE.w * S, h = PLATE.h * S;
  return `<svg class="poster" viewBox="${-w / 2 - 40} ${-h / 2 - 40} ${w + 80} ${h + 80}" aria-hidden="true" focusable="false">
  <defs><pattern id="pg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#1f3a36" stroke-width=".6"/></pattern></defs>
  <rect x="${-w / 2 - 40}" y="${-h / 2 - 40}" width="${w + 80}" height="${h + 80}" fill="url(#pg)"/>
  <path class="pp" fill-rule="evenodd" d="${P(baseOutline())} ${holes.map((x) => x.d).join(' ')}"/>
  ${holes.map((x) => x.box).join('\n  ')}
</svg>`;
}
