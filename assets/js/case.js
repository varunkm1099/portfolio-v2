// Interactive pieces of the case-study pages. Each block works (as static content)
// without this script; this only adds behaviour.
export function initCase({ lang, reduced }) {
  const nf = (v, d = 0) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });

  // ---- before/after compare slider
  document.querySelectorAll('[data-compare]').forEach((box) => {
    const input = box.querySelector('input');
    const set = (v) => box.style.setProperty('--pos', v + '%');
    input.addEventListener('input', () => set(input.value));
    box.classList.add('is-live');
    if (!reduced) { // a short hint sweep the first time it is seen
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return; io.disconnect();
        const t0 = performance.now();
        const step = (now) => { const k = Math.min(1, (now - t0) / 1400); const v = 50 + Math.sin(k * Math.PI * 2) * 18 * (1 - k); set(v); input.value = v; if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }, { threshold: 0.6 });
      io.observe(box);
    }
  });

  // ---- tabs (pipeline steppers), with arrow-key support
  document.querySelectorAll('[data-stepper]').forEach((st) => {
    const tabs = [...st.querySelectorAll('[role=tab]')], panels = [...st.querySelectorAll('[role=tabpanel]')];
    const select = (i, focus) => {
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; t.classList.toggle('done', j < i); });
      panels.forEach((p, j) => (p.hidden = i !== j));
      st.style.setProperty('--step', i / (tabs.length - 1));
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true); }
        if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
    select(0);
  });

  // ---- bars grow when visible
  document.querySelectorAll('[data-bars]').forEach((b) => {
    if (reduced) { b.classList.add('in'); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { b.classList.add('in'); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(b);
  });

  // ---- Helios: full-day scrubber (frames + irradiance)
  const day = document.querySelector('[data-day]');
  if (day) {
    fetch(day.dataset.json).then((r) => r.json()).then((d) => {
      const img = day.querySelector('img'), range = day.querySelector('[data-day-range]'), timeEl = day.querySelector('[data-day-time]');
      const ghiEl = day.querySelector('[data-day-ghi]'), cursor = day.querySelector('[data-day-cursor]'), play = day.querySelector('[data-day-play]');
      const frames = d.frames, ghi = d.ghi; // minutes since midnight (shifted), [minute, W/m²]
      const t0 = ghi[0][0], t1 = ghi[ghi.length - 1][0], maxG = Math.max(...ghi.map((g) => g[1])) * 1.1;
      const X = (m) => ((m - t0) / (t1 - t0)) * 600, Y = (g) => 255 - (g / maxG) * 245;
      const line = ghi.map(([m, g], i) => `${i ? 'L' : 'M'}${X(m).toFixed(1)},${Y(g).toFixed(1)}`).join('');
      day.querySelector('[data-day-line]').setAttribute('d', line);
      day.querySelector('[data-day-area]').setAttribute('d', `${line}L600,260L0,260Z`);
      const name = (m) => { const h = Math.floor(m / 60), mi = m % 60; /* file names are local HHMM */ return `${String(h).padStart(2, '0')}${String(mi).padStart(2, '0')}`; };
      range.max = frames.length - 1;
      frames.forEach((m) => { const i = new Image(); i.src = day.dataset.src + name(m) + '.jpg'; });
      const set = (i) => {
        const m = frames[i], n = name(m);
        img.src = day.dataset.src + n + '.jpg';
        timeEl.textContent = n.slice(0, 2) + ':' + n.slice(2);
        cursor.setAttribute('x1', X(m)); cursor.setAttribute('x2', X(m));
        let best = ghi[0]; for (const g of ghi) if (Math.abs(g[0] - m) < Math.abs(best[0] - m)) best = g;
        ghiEl.textContent = nf(best[1]);
      };
      range.addEventListener('input', () => set(+range.value));
      let timer = 0;
      const txt = { play: lang === 'de' ? 'Abspielen' : 'Play', pause: lang === 'de' ? 'Pause' : 'Pause' };
      play.addEventListener('click', () => {
        if (timer) { clearInterval(timer); timer = 0; play.textContent = txt.play; return; }
        play.textContent = txt.pause;
        timer = setInterval(() => { let v = +range.value + 1; if (v > +range.max) v = 0; range.value = v; set(v); }, 180);
      });
      set(+range.value);
    }).catch(() => {});
  }

  // ---- Helios: stereo triangulation
  const tri = document.querySelector('[data-tri]');
  if (tri) {
    const q = (s) => tri.querySelector(s);
    const hIn = q('[data-tri-h-in]'), xIn = q('[data-tri-x-in]'), bIn = q('[data-tri-b-in]');
    const deg = (r) => (r * 180) / Math.PI, rad = (d) => (d * Math.PI) / 180;
    const upd = () => {
      const H = +hIn.value, x = +xIn.value, B = +bIn.value;
      // world (m) -> svg: ground y=270, x from -1800..3200 m mapped to 0..600, height 0..4200 m -> 270..20
      const sx = (m) => ((m + 1100) / 3800) * 600, sy = (m) => 270 - (m / 4100) * 245;
      const c1 = 0, c2 = B;
      const th1 = Math.atan2(x - c1, H), th2 = Math.atan2(c2 - x, H);
      q('[data-tri-c1]').setAttribute('transform', `translate(${sx(c1)},270)`);
      q('[data-tri-c2]').setAttribute('transform', `translate(${sx(c2)},270)`);
      q('[data-tri-cloud]').setAttribute('transform', `translate(${sx(x)},${sy(H)})`);
      q('[data-tri-r1]').setAttribute('d', `M${sx(c1)},270L${sx(x)},${sy(H)}`);
      q('[data-tri-r2]').setAttribute('d', `M${sx(c2)},270L${sx(x)},${sy(H)}`);
      const hl = q('[data-tri-h]'); hl.setAttribute('x1', sx(x)); hl.setAttribute('x2', sx(x)); hl.setAttribute('y1', sy(H)); hl.setAttribute('y2', 270);
      // height from angles (signed tangents): H = B / (tan θ1 + tan θ2)
      const Hc = B / (Math.tan(th1) + Math.tan(th2));
      const He = B / (Math.tan(th1 + rad(0.5)) + Math.tan(th2));
      q('[data-tri-o-h]').textContent = nf(H) + ' m';
      q('[data-tri-o-x]').textContent = nf(x) + ' m';
      q('[data-tri-o-b]').textContent = nf(B / 1000, 2) + ' km';
      q('[data-tri-angles]').textContent = `${nf(deg(th1), 1)}° / ${nf(deg(th2), 1)}°`;
      const err = Math.abs(He - Hc);
      q('[data-tri-err]').textContent = `± ${nf(err)} m (${nf((err / Hc) * 100, 1)} %)`;
    };
    [hIn, xIn, bIn].forEach((i) => i.addEventListener('input', upd));
    upd();
  }

  // ---- WhatsApp: replay chat when visible
  const chat = document.querySelector('[data-chat]');
  if (chat && !reduced) {
    const msgs = [...chat.querySelectorAll('.phone__msgs p')];
    msgs.forEach((m) => m.classList.add('wait'));
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      msgs.forEach((m, i) => setTimeout(() => m.classList.remove('wait'), 350 + i * 900));
    }, { threshold: 0.4 });
    io.observe(chat);
  }
}
