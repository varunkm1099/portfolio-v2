// Hero "inspection cell": a made-up part is scanned and every visible cutout gets a
// bounding box computed from geometry alone (camera projection), never drawn by hand.
import * as THREE from '../../vendor/three/three.module.min.js';
import { RoomEnvironment } from '../../vendor/three/RoomEnvironment.js';
import { buildPart } from './part3d.js';

const CAMS = [
  { name: 1, pos: [0.8, 5.4, 4.4] },
  { name: 2, pos: [-5.1, 3.2, 3.7] },
  { name: 3, pos: [5.3, 2.7, 3.0] },
  { name: 4, pos: [2.1, 3.4, -5.3] },
];
const TARGET = new THREE.Vector3(-0.25, 0.18, 0.05);
const ease = (x) => 1 - Math.pow(1 - x, 3);

export function initStage(root, { lang = 'en' } = {}) {
  const canvas = root.querySelector('canvas');
  const boxLayer = root.querySelector('[data-boxes]');
  const countEl = root.querySelector('[data-count]');
  const camEl = root.querySelector('[data-cam]');
  const pauseBtn = root.querySelector('[data-pause]');
  const rescanBtn = root.querySelector('[data-rescan]');
  const camBtns = [...root.querySelectorAll('[data-cam-btn]')];

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  const small = matchMedia('(max-width: 760px)').matches;
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(...CAMS[0].pos);
  camera.lookAt(TARGET);

  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(3, 6, 4); scene.add(key);

  // scan uniforms shared by the part material
  const U = { uScan: { value: -4 }, uGlow: { value: 1 } };
  const mat = new THREE.MeshStandardMaterial({ color: 0xc8d0d2, metalness: 0.82, roughness: 0.3, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uScan = U.uScan; sh.uniforms.uGlow = U.uGlow;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nuniform float uScan;\nuniform float uGlow;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat sd = vWPos.x - uScan;\nif (sd > 0.0) discard;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb += uGlow * smoothstep(-0.35, 0.0, sd) * vec3(0.05, 0.75, 0.62);');
  };

  const part = buildPart(mat);
  scene.add(part.group);

  // wireframe edges visible before the scan reaches them
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.55 });
  part.meshes.forEach((m) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), edgeMat); m.add(e); });

  // scan plane
  const scanPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.6), new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  scanPlane.rotation.y = Math.PI / 2; scanPlane.position.y = 0.4; scene.add(scanPlane);
  const laser = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.6, 3.4), new THREE.MeshBasicMaterial({ color: 0x5eead4 }));
  laser.position.y = 0.4; scene.add(laser);

  // inspection table grid
  const grid = new THREE.GridHelper(9, 36, 0x1f4d47, 0x16302d); grid.position.y = -0.02; scene.add(grid);

  // DOM boxes
  const boxes = part.holes.map((h) => {
    const el = document.createElement('div');
    el.className = 'bbox';
    el.innerHTML = `<span>#${String(h.id).padStart(2, '0')}</span>`;
    boxLayer.appendChild(el);
    return { h, el, on: false };
  });

  // state
  let W = 0, H = 0, running = false, visible = true, paused = false, raf = 0;
  let scanT = 0; const SCAN_DUR = 2600;
  let camFrom = null, camTo = new THREE.Vector3(...CAMS[0].pos), camT = 1, camIdx = 0;
  let rotY = -0.25, rotTarget = -0.25, dragging = false, lastX = 0, idle = 0;
  let last = performance.now(), slow = 0, frames = 0;

  function resize() {
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
    if (!W || !H) return;
    renderer.setSize(W, H, false); camera.aspect = W / H;
    camera.fov = W / H < 1 ? 46 : 32; camera.updateProjectionMatrix();
    if (!running) render(0);
  }
  new ResizeObserver(resize).observe(canvas);

  const v = new THREE.Vector3(), n = new THREE.Vector3(), toCam = new THREE.Vector3();
  function updateBoxes() {
    let count = 0;
    part.group.updateMatrixWorld();
    const nm = new THREE.Matrix3().getNormalMatrix(part.group.matrixWorld);
    for (const b of boxes) {
      const c = v.copy(b.h.centre).applyMatrix4(part.group.matrixWorld);
      const scanned = c.x < U.uScan.value - 0.05;
      n.copy(b.h.normal).applyMatrix3(nm).normalize();
      toCam.copy(camera.position).sub(c).normalize();
      const facing = Math.abs(n.dot(toCam)) > 0.3;
      if (!scanned || !facing) { if (b.on) { b.el.classList.remove('on'); b.on = false; } continue; }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of b.h.pts) {
        v.copy(p).applyMatrix4(part.group.matrixWorld).project(camera);
        const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
        x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
      }
      const pad = 3;
      b.el.style.transform = `translate(${(x0 - pad).toFixed(1)}px, ${(y0 - pad).toFixed(1)}px)`;
      b.el.style.width = (x1 - x0 + pad * 2).toFixed(1) + 'px';
      b.el.style.height = (y1 - y0 + pad * 2).toFixed(1) + 'px';
      if (!b.on) { b.el.classList.add('on'); b.on = true; }
      count++;
    }
    if (countEl) countEl.textContent = count;
  }

  function render(dt) {
    // scan progress
    if (scanT < 1) {
      scanT = Math.min(1, scanT + dt / SCAN_DUR);
      const x = -2.6 + ease(scanT) * 5.4;
      U.uScan.value = x; scanPlane.position.x = x; laser.position.x = x;
      scanPlane.visible = laser.visible = scanT < 1;
      U.uGlow.value = 1;
      edgeMat.opacity = 0.55;
    } else {
      U.uScan.value = 10; U.uGlow.value = Math.max(0, U.uGlow.value - dt / 900);
      edgeMat.opacity = Math.max(0.1, edgeMat.opacity - dt / 1400);
    }
    // camera move
    if (camT < 1) {
      camT = Math.min(1, camT + dt / 1300);
      camera.position.lerpVectors(camFrom, camTo, ease(camT));
    }
    // idle sway + drag
    idle += dt;
    if (!dragging) rotTarget += Math.sin(idle / 2600) * 0.00025 * dt;
    rotY += (rotTarget - rotY) * Math.min(1, dt / 140);
    part.group.rotation.y = rotY;
    camera.lookAt(TARGET);
    renderer.render(scene, camera);
    updateBoxes();
  }

  function loop(now) {
    const dt = Math.min(64, now - last); last = now;
    render(dt);
    // adaptive quality: drop pixel ratio once if frames are slow
    if (frames < 90) { frames++; if (dt > 34) slow++; if (frames === 90 && slow > 45 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); resize(); } }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running || paused || !visible || document.hidden) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(root);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  // controls
  const txt = {
    pause: lang === 'de' ? 'Animation anhalten' : 'Pause animation',
    play: lang === 'de' ? 'Animation fortsetzen' : 'Resume animation',
  };
  pauseBtn?.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.setAttribute('aria-pressed', String(paused));
    pauseBtn.setAttribute('aria-label', paused ? txt.play : txt.pause);
    pauseBtn.dataset.state = paused ? 'paused' : 'playing';
    paused ? stop() : start();
  });
  rescanBtn?.addEventListener('click', () => { scanT = 0; U.uScan.value = -4; boxes.forEach((b) => { b.el.classList.remove('on'); b.on = false; }); if (paused) pauseBtn.click(); start(); });
  function setCam(i) {
    camIdx = i; camFrom = camera.position.clone(); camTo = new THREE.Vector3(...CAMS[i].pos); camT = 0;
    camBtns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    if (camEl) camEl.textContent = CAMS[i].name;
    if (paused) pauseBtn.click();
    start();
  }
  camBtns.forEach((b, i) => b.addEventListener('click', () => setCam(i)));

  // drag to rotate (clamped), pointer + touch; vertical page scroll still works on touch
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); root.classList.add('is-drag'); });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    rotTarget = Math.max(-1.6, Math.min(1.6, rotTarget + (e.clientX - lastX) * 0.008)); lastX = e.clientX;
    if (!running) start();
  });
  const end = () => { dragging = false; root.classList.remove('is-drag'); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  root.addEventListener('keydown', (e) => {
    if (e.target !== canvas) return;
    if (e.key === 'ArrowLeft') { rotTarget = Math.max(-1.6, rotTarget - 0.25); start(); e.preventDefault(); }
    if (e.key === 'ArrowRight') { rotTarget = Math.min(1.6, rotTarget + 0.25); start(); e.preventDefault(); }
  });

  resize();
  root.classList.add('is-live');
  start();
  return { stop, start };
}
