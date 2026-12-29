// Site-wide behaviour. Everything here is progressive enhancement: the pages are
// complete without JavaScript.
const doc = document.documentElement;
const lang = doc.lang === 'de' ? 'de' : 'en';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
};

// ---- motion preference: OS setting by default, site toggle overrides
const osReduce = matchMedia('(prefers-reduced-motion: reduce)');
function reduced() { const s = store.get('motion'); return s ? s === 'reduce' : osReduce.matches; }
function applyMotion() {
  doc.dataset.motion = reduced() ? 'reduce' : 'full';
  document.querySelectorAll('[data-motion-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(reduced())));
}
applyMotion();
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-motion-toggle]');
  if (!b) return;
  store.set('motion', reduced() ? 'full' : 'reduce');
  location.reload(); // simplest way to tear down or start the WebGL scenes cleanly
});

// ---- v1 links used ?lang=de on the home page
if (lang === 'en' && /[?&]lang=de/.test(location.search) && document.body.classList.contains('page-home')) location.replace('de/' + location.hash);

// ---- language links keep the current section
document.querySelectorAll('[data-lang-link]').forEach((a) => a.addEventListener('click', () => { if (location.hash) a.href = a.href.split('#')[0] + location.hash; }));

// ---- header shadow after scrolling
const hdr = document.querySelector('[data-hdr]');
if (hdr) {
  const s = document.createElement('div'); s.style.cssText = 'position:absolute;top:0;height:1px;width:1px'; document.body.prepend(s);
  new IntersectionObserver(([e]) => hdr.classList.toggle('is-scrolled', !e.isIntersecting)).observe(s);
}

// ---- reveal on scroll (opacity + short rise), skipped under reduced motion
const revealEls = document.querySelectorAll('[data-reveal]');
if (!reduced() && 'IntersectionObserver' in window) {
  doc.classList.add('js-reveal');
  const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach((el) => io.observe(el));
}

// ---- count-up numbers
const fmt = (n, d) => n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
document.querySelectorAll('[data-count-to]').forEach((el) => {
  if (reduced()) return;
  const to = parseFloat(el.dataset.countTo), d = parseInt(el.dataset.dec || '0', 10), final = el.textContent;
  if (!to) return;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return; io.disconnect();
    const t0 = performance.now(), dur = 1100;
    const step = (now) => { const k = Math.min(1, (now - t0) / dur), v = to * (1 - Math.pow(1 - k, 3)); el.textContent = k < 1 ? fmt(v, d) : final; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
  io.observe(el);
});

// ---- pointer-only niceties: card tilt and magnetic primary button
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (finePointer && !reduced()) {
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg'); card.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
      card.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%'); card.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });
  document.querySelectorAll('[data-magnetic]').forEach((b) => {
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.25).toFixed(1)}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
}

// ---- sky time-lapse on the Helios card: cycle frames while hovered/focused
document.querySelectorAll('[data-sky]').forEach((box) => {
  const img = box.querySelector('img'); if (!img || reduced()) return;
  const frames = box.dataset.sky.split(','), base = box.dataset.base; let i = 0, timer = 0;
  const go = () => { if (timer) return; frames.forEach((f) => { new Image().src = base + f + '.jpg'; }); timer = setInterval(() => { i = (i + 1) % frames.length; img.src = base + frames[i] + '.jpg'; }, 110); };
  const halt = () => { clearInterval(timer); timer = 0; };
  const card = box.closest('a') || box;
  card.addEventListener('pointerenter', go); card.addEventListener('pointerleave', halt);
  card.addEventListener('focus', go); card.addEventListener('blur', halt);
});

// ---- copy e-mail
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); const o = b.querySelector('[data-copy-label]'); const prev = o.textContent; o.textContent = lang === 'de' ? 'Kopiert ✓' : 'Copied ✓'; setTimeout(() => (o.textContent = prev), 1800); } catch (e) { location.href = 'mailto:' + b.dataset.copy; }
}));

// ---- WebGL scenes, loaded only when useful
function webglOK() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }
}
const saveData = navigator.connection && navigator.connection.saveData;
const can3D = !reduced() && !saveData && webglOK();
const whenIdle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300));

const stage = document.querySelector('[data-stage]');
if (stage && can3D) {
  const boot = () => whenIdle(() => import('./stage.js?v=20261230').then((m) => m.initStage(stage, { lang })).catch(() => {}));
  document.readyState === 'complete' ? boot() : addEventListener('load', boot, { once: true });
}
const story = document.querySelector('[data-story]');
if (story) {
  if (can3D) {
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); import('./story.js?v=20261230').then((m) => m.initStory(story)).catch(() => story.classList.add('is-static')); }, { rootMargin: '600px 0px' });
    io.observe(story);
  } else story.classList.add('is-static');
}

// ---- case-study interactives
if (document.querySelector('[data-case]')) import('./case.js?v=20261230').then((m) => m.initCase({ lang, reduced: reduced() }));
