// "From parts to meaning": the part's surface as points -> a loose cloud (pixels/data)
// -> a knowledge graph. Scroll position drives one uniform; captions are real DOM text.
import * as THREE from '../../vendor/three/three.module.min.js';
import { MeshSurfaceSampler } from '../../vendor/three/MeshSurfaceSampler.js';
import { buildPart } from './part3d.js';

// graph nodes (labels are DOM overlays)
const NODES = [
  { p: [-2.1, 0.9, 0.2], s: 0.34 }, { p: [-0.6, 1.5, -0.6], s: 0.28 }, { p: [1.3, 1.1, 0.4], s: 0.36 },
  { p: [2.3, -0.3, -0.3], s: 0.26 }, { p: [0.4, -0.2, 0.9], s: 0.42 }, { p: [-1.5, -0.8, -0.5], s: 0.28 },
  { p: [0.9, -1.4, -0.6], s: 0.24 },
];
const EDGES = [[0, 1], [1, 2], [2, 3], [2, 4], [4, 0], [4, 5], [5, 0], [4, 6], [6, 3], [1, 4]];

function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function initStory(section) {
  const canvas = section.querySelector('canvas');
  const steps = [...section.querySelectorAll('[data-step]')];
  const labelLayer = section.querySelector('[data-node-labels]');
  const labels = [...labelLayer.querySelectorAll('span')];
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true }); } catch (e) { return null; }
  const small = matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  const COUNT = small ? 7000 : 14000;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  camera.position.set(0, 1.2, 7.2);

  // A: sample the part surface
  const tmp = buildPart(new THREE.MeshBasicMaterial());
  tmp.group.rotation.set(0.55, -0.5, 0); tmp.group.position.y = -0.1; tmp.group.updateMatrixWorld(true);
  const geos = tmp.meshes.map((m) => { const g = m.geometry.clone().toNonIndexed(); g.applyMatrix4(m.matrixWorld); return g; });
  const samplers = geos.map((g) => new MeshSurfaceSampler(new THREE.Mesh(g)).build());
  const areas = geos.map((g) => g.attributes.position.count);
  const total = areas.reduce((a, b) => a + b, 0);
  const R = rand(7);
  const A = new Float32Array(COUNT * 3), B = new Float32Array(COUNT * 3), C = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT);
  const p = new THREE.Vector3();
  for (let i = 0; i < COUNT; i++) {
    // pick a sampler roughly by triangle count; base dominates
    let r = R() * total, k = 0; while (r > areas[k] && k < areas.length - 1) { r -= areas[k]; k++; }
    samplers[k].sample(p);
    A.set([p.x * 0.95, p.y * 0.95 + 0.15, p.z * 0.95], i * 3);
    // B: a loose, image-like plane of points (pixels), slightly curved
    // snapped to a pixel grid, gently curved like an image sheet
    const g = 0.11, u = Math.round((R() * 2 - 1) * 3.0 / g) * g, w = Math.round((R() * 2 - 1) * 1.8 / g) * g;
    B.set([u + (R() - 0.5) * 0.02, w + (R() - 0.5) * 0.02, Math.sin(u * 1.4) * 0.3], i * 3);
    // C: 62% in node clusters, rest along edges
    if (R() < 0.62) {
      const nd = NODES[Math.floor(R() * NODES.length)];
      const th = R() * Math.PI * 2, ph = Math.acos(2 * R() - 1), rr = nd.s * Math.cbrt(R());
      C.set([nd.p[0] + rr * Math.sin(ph) * Math.cos(th), nd.p[1] + rr * Math.sin(ph) * Math.sin(th), nd.p[2] + rr * Math.cos(ph)], i * 3);
    } else {
      const [a, b] = EDGES[Math.floor(R() * EDGES.length)], t = R();
      const pa = NODES[a].p, pb = NODES[b].p, j = 0.03;
      C.set([pa[0] + (pb[0] - pa[0]) * t + (R() - 0.5) * j, pa[1] + (pb[1] - pa[1]) * t + (R() - 0.5) * j, pa[2] + (pb[2] - pa[2]) * t + (R() - 0.5) * j], i * 3);
    }
    seed[i] = R();
  }
  geos.forEach((g) => g.dispose());

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(A, 3));
  geo.setAttribute('aB', new THREE.BufferAttribute(B, 3));
  geo.setAttribute('aC', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const U = { uP: { value: 0 }, uTime: { value: 0 }, uSize: { value: small ? 2.2 : 2.6 }, uDpr: { value: renderer.getPixelRatio() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    vertexShader: `
      attribute vec3 aB; attribute vec3 aC; attribute float aSeed;
      uniform float uP; uniform float uTime; uniform float uSize; uniform float uDpr;
      varying float vMix; varying float vSeed;
      void main(){
        // stagger each point's transition by its seed so the morph flows
        float s1 = smoothstep(0.0, 1.0, clamp(uP * 1.0 - aSeed * 0.35, 0.0, 0.65) / 0.65);
        float s2 = smoothstep(0.0, 1.0, clamp((uP - 1.0) - aSeed * 0.35, 0.0, 0.65) / 0.65);
        vec3 pos = mix(position, aB, s1);
        pos = mix(pos, aC, s2);
        float wob = sin(uTime * 0.0012 + aSeed * 40.0) * 0.025;
        pos += vec3(wob, wob * 0.6, 0.0) * (1.0 - abs(s1 - 0.5) * 2.0 + s2);
        vMix = uP; vSeed = aSeed;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uDpr * (6.0 / -mv.z) * (0.75 + aSeed * 0.5);
      }`,
    fragmentShader: `
      varying float vMix; varying float vSeed;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard;
        vec3 metal = vec3(0.30, 0.36, 0.38);
        vec3 teal = vec3(0.06, 0.46, 0.43);
        vec3 deep = vec3(0.05, 0.30, 0.29);
        vec3 col = mix(metal, teal, smoothstep(0.2, 1.0, vMix));
        col = mix(col, mix(deep, teal, vSeed), smoothstep(1.2, 2.0, vMix));
        gl_FragColor = vec4(col, (1.0 - d * 1.6) * 0.95);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);

  // graph edges as faint lines, faded in on the last step
  const lp = [];
  EDGES.forEach(([a, b]) => lp.push(...NODES[a].p, ...NODES[b].p));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x0f766e, transparent: true, opacity: 0 });
  points.add(new THREE.LineSegments(lg, lineMat));

  let W = 0, H = 0, target = 0, cur = 0, running = false, visible = false, raf = 0, last = 0, t = 0;
  function resize() {
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return;
    renderer.setSize(W, H, false); camera.aspect = W / H;
    camera.position.z = W / H < 1 ? 9 : 7.2; camera.updateProjectionMatrix(); draw();
  }
  new ResizeObserver(resize).observe(canvas);

  function progress() {
    const r = section.getBoundingClientRect();
    const range = r.height - innerHeight;
    const f = range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
    // hold each state a little: map 0..1 to 0..2 with plateaus
    const k = f * 3; // 0-1 part, 1-2 cloud, 2-3 graph
    return k < 0.6 ? 0 : k < 1.4 ? (k - 0.6) / 0.8 : k < 1.6 ? 1 : k < 2.4 ? 1 + (k - 1.6) / 0.8 : 2;
  }
  function setStep(pv) {
    const idx = pv < 0.5 ? 0 : pv < 1.5 ? 1 : 2;
    steps.forEach((s, i) => s.classList.toggle('on', i === idx));
  }
  const v = new THREE.Vector3();
  function draw() {
    U.uP.value = cur; U.uTime.value = t;
    points.rotation.y = Math.sin(t * 0.00018) * 0.25 + (cur > 1 ? (cur - 1) * 0.4 : 0);
    lineMat.opacity = Math.max(0, cur - 1.6) * 0.55;
    renderer.render(scene, camera);
    const show = cur > 1.85;
    labels.forEach((el, i) => {
      if (!show) { el.classList.remove('on'); return; }
      v.set(...NODES[i].p).applyMatrix4(points.matrixWorld).project(camera);
      el.style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * H).toFixed(1)}px)`;
      el.classList.add('on');
    });
  }
  function loop(now) {
    const dt = Math.min(64, now - last); last = now; t += dt;
    target = progress();
    cur += (target - cur) * Math.min(1, dt / 160);
    setStep(target);
    draw();
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running || !visible || document.hidden) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }, { rootMargin: '100px' }).observe(section);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  resize();
  section.classList.add('is-live');
  return { stop };
}
