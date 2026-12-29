// Builds the procedural sheet-metal part (three.js) from plate-spec.js.
import * as THREE from '../../vendor/three/three.module.min.js';
import { PLATE, holeOutline, baseOutline } from './plate-spec.js';

const toShape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const toPath = (pts) => { const p = new THREE.Path(); [...pts].reverse().forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };

// Returns { group, meshes, holes:[{ pts: Vector3[], centre: Vector3, normal: Vector3, id }] }
// Coordinates: base on the XZ plane (y up), flanges bent up along the long edges.
export function buildPart(material) {
  const { w, h, r, t, flange } = PLATE;
  const group = new THREE.Group();
  const meshes = [];
  const holes = [];

  // base
  const base = toShape(baseOutline());
  PLATE.holes.forEach((hd) => base.holes.push(toPath(holeOutline(hd))));
  const baseGeo = new THREE.ExtrudeGeometry(base, { depth: t, bevelEnabled: false, curveSegments: 24 });
  const baseMesh = new THREE.Mesh(baseGeo, material);
  baseMesh.rotation.x = -Math.PI / 2; // local (x,y,z) -> world (x, z, -y)
  group.add(baseMesh); meshes.push(baseMesh);
  PLATE.holes.forEach((hd, i) => {
    const pts = holeOutline(hd, 32).map(([x, y]) => new THREE.Vector3(x, t, -y));
    holes.push({ id: i + 1, pts, centre: new THREE.Vector3(hd.x, t, -hd.y), normal: new THREE.Vector3(0, 1, 0) });
  });

  // flanges (side +1 at world z = -h/2, side -1 at z = +h/2)
  const fw = w / 2 - r;
  for (const side of [1, -1]) {
    const shp = toShape([[-fw, 0], [fw, 0], [fw, flange - 0.08], [fw - 0.08, flange], [-fw + 0.08, flange], [-fw, flange - 0.08]]);
    PLATE.flangeHoles.filter((f) => f.side === side).forEach((hd) => shp.holes.push(toPath(holeOutline(hd))));
    const geo = new THREE.ExtrudeGeometry(shp, { depth: t, bevelEnabled: false, curveSegments: 20 });
    const m = new THREE.Mesh(geo, material);
    const z = side === 1 ? -h / 2 : h / 2 - t;
    m.position.set(0, 0, z);
    group.add(m); meshes.push(m);
    PLATE.flangeHoles.filter((f) => f.side === side).forEach((hd) => {
      const zz = z + t / 2;
      const pts = holeOutline(hd, 28).map(([x, y]) => new THREE.Vector3(x, y, zz));
      holes.push({ id: holes.length + 1, pts, centre: new THREE.Vector3(hd.x, hd.y, zz), normal: new THREE.Vector3(0, 0, side === 1 ? 1 : -1) });
    });
  }
  return { group, meshes, holes };
}

// Merged list of every triangle of the part, for point sampling.
export function partGeometries(meshes) {
  return meshes.map((m) => { m.updateMatrixWorld(true); const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); return g; });
}
