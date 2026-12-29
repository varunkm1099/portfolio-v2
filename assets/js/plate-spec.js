// A made-up sheet-metal part (no company CAD). Shared by the 3D scenes and the
// build-time SVG poster so both always show the same geometry.
// Units: arbitrary; the base lies in the XY plane, centred on the origin.
export const PLATE = {
  w: 4.2, // base width  (x)
  h: 2.4, // base height (y)
  r: 0.22, // corner radius
  t: 0.05, // sheet thickness
  flange: 0.62, // height of the two bent flanges along the long edges
  // cutouts in the base: c = circle, s = slot (stadium), r = rounded rect, k = keyhole
  holes: [
    { k: 'c', x: -1.62, y: 0.68, r: 0.2 },
    { k: 'c', x: -1.62, y: -0.68, r: 0.2 },
    { k: 's', x: -0.72, y: 0.05, w: 0.95, h: 0.26, a: 90 },
    { k: 'r', x: 0.18, y: 0.62, w: 0.62, h: 0.42, rr: 0.08 },
    { k: 'c', x: 0.18, y: -0.55, r: 0.28 },
    { k: 'k', x: 1.02, y: 0.12, r: 0.17, l: 0.42, nw: 0.12 },
    { k: 's', x: 1.65, y: 0.7, w: 0.6, h: 0.22, a: 0 },
    { k: 'c', x: 1.7, y: -0.62, r: 0.14 },
    { k: 'c', x: 1.24, y: -0.78, r: 0.09 },
  ],
  // cutouts in the flanges: x along the flange, y up from the bend
  flangeHoles: [
    { side: 1, k: 's', x: -1.0, y: 0.32, w: 0.55, h: 0.18, a: 0 },
    { side: 1, k: 'c', x: 0.9, y: 0.32, r: 0.12 },
    { side: -1, k: 'c', x: -0.6, y: 0.32, r: 0.13 },
    { side: -1, k: 'r', x: 1.1, y: 0.32, w: 0.42, h: 0.22, rr: 0.05 },
  ],
};

// Outline of a cutout as a closed polyline [[x,y],...] in its own plane.
export function holeOutline(h, n = 40) {
  const pts = [];
  if (h.k === 'c') {
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; pts.push([h.x + Math.cos(t) * h.r, h.y + Math.sin(t) * h.r]); }
    return pts;
  }
  if (h.k === 's' || h.k === 'r') {
    const rad = h.k === 's' ? h.h / 2 : h.rr;
    const hw = h.w / 2 - rad, hh = h.h / 2 - rad;
    const corners = [[hw, hh, 0], [-hw, hh, 90], [-hw, -hh, 180], [hw, -hh, 270]];
    const per = Math.max(3, Math.round(n / 4));
    for (const [cx, cy, a0] of corners) {
      for (let i = 0; i <= per; i++) {
        const t = ((a0 + (i / per) * 90) * Math.PI) / 180;
        pts.push([cx + Math.cos(t) * rad, cy + Math.sin(t) * rad]);
      }
    }
    const a = ((h.a || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    return pts.map(([x, y]) => [h.x + x * ca - y * sa, h.y + x * sa + y * ca]);
  }
  if (h.k === 'k') {
    // circle on top, narrow neck below
    const half = Math.asin(h.nw / 2 / h.r);
    const start = -Math.PI / 2 + half, end = Math.PI * 1.5 - half;
    for (let i = 0; i <= n; i++) { const t = start + (i / n) * (end - start); pts.push([h.x + Math.cos(t) * h.r, h.y + Math.sin(t) * h.r]); }
    const yb = h.y - h.l, nw = h.nw / 2;
    pts.push([h.x - nw, yb + nw]);
    for (let i = 0; i <= 6; i++) { const t = Math.PI + (i / 6) * Math.PI; pts.push([h.x + Math.cos(t) * nw, yb + nw + Math.sin(t) * nw]); }
    pts.push([h.x + nw, h.y - Math.cos(half) * h.r]);
    return pts;
  }
  return pts;
}

// Rounded-rectangle outline of the base
export function baseOutline(n = 8) {
  const { w, h, r } = PLATE, hw = w / 2 - r, hh = h / 2 - r, pts = [];
  for (const [cx, cy, a0] of [[hw, hh, 0], [-hw, hh, 90], [-hw, -hh, 180], [hw, -hh, 270]]) {
    for (let i = 0; i <= n; i++) { const t = ((a0 + (i / n) * 90) * Math.PI) / 180; pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  }
  return pts;
}
