// by macy: alle interactie, zonder bibliotheken.
// WebGL-zijde in de hero (golvende crème stof die op muis en scroll reageert),
// behandelingen met prijs en duur, werk met filters, reviews-stapel en de afspraakbon.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#bm-data')?.textContent || '{}');

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  // ── zijde (WebGL) ───────────────────────────────────────────────────────
  const hero = $('[data-hero]'), canvas = $('[data-silk]'), fcs = $$('.fc');
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uT; uniform vec2 uM; uniform float uP;
float h(vec2 p){
  float t = uT;
  float w = sin(p.x * 3.1 + sin(p.y * 1.2 + t * .25) * 1.6 + t * .22) * .55;
  w += sin(p.x * 6.7 - p.y * .9 + t * .33) * .18;
  w += sin(p.x * 1.6 + p.y * 2.1 - t * .14) * .38;
  vec2 d = p - uM; float m = exp(-dot(d, d) * 3.5);
  w += sin(length(d) * 14. - t * 2.2) * m * .12 + m * .25;
  return w * (1. + uP * .6);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  p.y += uP * .6;
  float e = .002, c = h(p);
  vec3 n = normalize(vec3(-(h(p + vec2(e, 0.)) - c) / e * .045, -(h(p + vec2(0., e)) - c) / e * .045, 1.));
  vec3 L = normalize(vec3(-.5, .6, .8)), V = vec3(0., 0., 1.), H = normalize(L + V);
  float dif = clamp(dot(n, L), 0., 1.), spec = pow(clamp(dot(n, H), 0., 1.), 28.), rim = pow(1. - n.z, 2.);
  vec3 base = mix(vec3(.957, .93, .885), vec3(.95, .87, .85), smoothstep(.2, 1., uv.x) * .55 + uP * .3);
  vec3 col = base * (.68 + .36 * dif) + vec3(1., .97, .93) * spec * .42 - rim * vec3(.08, .07, .06);
  col *= .96 + .04 * smoothstep(0., 1., uv.y);
  gl_FragColor = vec4(col, 1.);
}`;
  let gl = null; const U = {};
  if (canvas) try {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uT', 'uM', 'uP'].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
  } catch { gl = null; }
  const mouse = { x: 0.3, y: 0.1, tx: 0.3, ty: 0.1 };
  if (fine) addEventListener('pointermove', (e) => { mouse.tx = (e.clientX - innerWidth / 2) / innerHeight; mouse.ty = -(e.clientY - innerHeight / 2) / innerHeight; });
  let heroOn = true, raf = 0; const t0 = performance.now();
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const t = calm ? 4 : (now - t0) / 1000, p = calm ? 0 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
    mouse.x = lerp(mouse.x, mouse.tx, 0.05); mouse.y = lerp(mouse.y, mouse.ty, 0.05);
    if (gl) {
      const dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1 : 1.25);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uT, t); gl.uniform2f(U.uM, mouse.x, mouse.y); gl.uniform1f(U.uP, p);
      gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.classList.add('is-ready');
    }
    hero.style.setProperty('--copy', (1 - ss(0.15, 0.6, p)).toFixed(3));
    fcs.forEach((f, i) => {
      const d = Number(f.dataset.depth);
      f.style.setProperty('--fo', calm ? 1 : ss(0.4 + i * 0.15, 1.2 + i * 0.15, t).toFixed(3));
      f.style.setProperty('--fx', `${(mouse.x * -50 * d).toFixed(1)}px`);
      f.style.setProperty('--fy', `${(Math.sin(t * 0.7 + i * 1.3) * 10 - p * 260 * d + mouse.y * 30 * d).toFixed(1)}px`);
    });
    if (heroOn && !calm) kick();
  }
  if (hero) kick();

  // ── scroll ──────────────────────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), bk = $('#afspraak'), photos = $('[data-photos]'), ticket = $('[data-ticket]');
  const onScroll = () => {
    const y = scrollY, H = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    nav?.style.setProperty('--navlogo', y < H * 0.5 ? 0 : 1);
    if (dock && hero && bk) { const r = bk.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - H * 0.5 && !(r.top < H && r.bottom > 0)); }
    if (calm) return;
    if (photos) { const r = photos.getBoundingClientRect(), v = clamp((H - r.top) / (H + r.height)); $$('.ip', photos).forEach((ph, i) => ph.style.setProperty('--py', ((0.5 - v) * [60, 140, -100][i]).toFixed(1))); }
    if (ticket) { const r = ticket.getBoundingClientRect(); ticket.style.setProperty('--tx', `${(clamp((r.top - H * 0.15) / H) * 14).toFixed(1)}deg`); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 9}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -9}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  // ── behandelingen-tabs ──────────────────────────────────────────────────
  const tabs = $$('[data-tab]');
  const pick = (t, focus) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== t.dataset.tab; });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } });
  });

  // ── werk ────────────────────────────────────────────────────────────────
  const items = $$('[data-grid] li');
  $$('[data-f]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    items.forEach((li) => { li.hidden = b.dataset.f !== 'alle' && li.dataset.cat !== b.dataset.f; });
  }));
  const lb = $('[data-lightbox]');
  let list = [], li = 0;
  const show = () => { const b = list[li], im = $('[data-lb-img]', lb); im.src = b.dataset.zoom; im.alt = b.dataset.label; $('[data-lb-cap]', lb).textContent = `${b.dataset.label} · ${li + 1} / ${list.length}`; };
  const step = (d) => { li = (li + d + list.length) % list.length; show(); };
  $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => { list = items.filter((x) => !x.hidden).map((x) => $('[data-zoom]', x)); li = list.indexOf(b); show(); lb.showModal(); }));
  if (lb) {
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── reviews-stapel ──────────────────────────────────────────────────────
  const cards = $$('[data-rcard]'); let ri = 0;
  const lay = () => {
    const n = cards.length;
    cards.forEach((c, i) => {
      const k = (i - ri + n) % n;
      c.style.zIndex = n - k; c.style.opacity = k > 2 ? 0 : 1;
      c.style.transform = k ? `translateY(${k * 18}px) translateZ(${-k * 70}px) rotateX(${k * 4}deg) rotate(${k % 2 ? 2 : -2}deg)` : 'none';
      c.setAttribute('aria-hidden', k ? 'true' : 'false');
    });
    const i = $('[data-stack-i]'); if (i) i.textContent = ri + 1;
  };
  const go = (d) => { ri = (ri + d + cards.length) % cards.length; lay(); };
  if (cards.length) {
    $('[data-stack-prev]').onclick = () => go(-1); $('[data-stack-next]').onclick = () => go(1);
    $('[data-stack]').addEventListener('click', () => go(1));
    $('[data-stack]').addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    lay();
  }

  // ── afspraakbon ─────────────────────────────────────────────────────────
  const chosen = new Set();
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2400); };
  const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)}${['', '¼', '½', '¾'][Math.round((m % 60) / 15)]} uur` : `${m} min`);
  const render = () => {
    const ids = [...chosen];
    $$('[data-add]').forEach((b) => b.setAttribute('aria-pressed', chosen.has(b.dataset.add)));
    $('[data-ticket-list]').innerHTML = ids.map((id) => `<li><span>${DATA[id].n}<br><small>${dur(DATA[id].m)}</small></span><b>€${DATA[id].p}</b><button type="button" data-rm="${id}" aria-label="Verwijder ${DATA[id].n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></li>`).join('');
    $('[data-ticket-empty]').hidden = ids.length > 0;
    $('[data-ticket-sum]').textContent = `€${ids.reduce((a, id) => a + DATA[id].p, 0)}`;
    $('[data-ticket-dur]').textContent = dur(ids.reduce((a, id) => a + DATA[id].m, 0));
    const extraWithout = ids.some((id) => DATA[id].extra) && !chosen.has('biab');
    $('[data-ticket-hint]').textContent = extraWithout ? 'French en nailart zijn extra’s bij BIAB. Voeg BIAB toe aan je afspraak.' : '';
  };
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.add, on = !chosen.has(id);
    if (on) chosen.add(id); else chosen.delete(id);
    render();
    if (on) { say(`${DATA[id].n} staat in je afspraak`); ticket?.classList.remove('bump'); void ticket?.offsetWidth; ticket?.classList.add('bump'); }
  }));
  $('[data-ticket-list]')?.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) { chosen.delete(b.dataset.rm); render(); } });
  $('[data-book]')?.addEventListener('click', (e) => {
    if (!chosen.size) { e.preventDefault(); say('Kies eerst je behandeling'); $('.quick .qchip')?.focus(); return; }
    if ($('[data-ticket-hint]').textContent) { e.preventDefault(); say('Voeg eerst BIAB toe bij French of nailart'); }
  });
  if (ticket) render();
})();
