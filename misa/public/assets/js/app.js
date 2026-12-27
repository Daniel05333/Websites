// MISA Decorations: alle interactie, zonder bibliotheken.
// WebGL-parelballonnen in de hero (zweven, volgen de muis, stijgen op bij scrollen),
// werk per gelegenheid, verhuurartikelen en de aanvraag.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#mn-data')?.textContent || '{}');

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  // ── parelballonnen (WebGL) ──────────────────────────────────────────────
  const hero = $('[data-hero]'), canvas = $('[data-balloons]');
  const N = 9;
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uT; uniform vec2 uM; uniform float uP; uniform vec2 uShift; uniform float uZoom;
uniform vec4 uB[${N}]; uniform vec3 uC[${N}];
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec2 map(vec3 p){
  float d = 1e3, id = -1.;
  for (int i = 0; i < ${N}; i++) {
    vec4 b = uB[i]; vec3 q = p - b.xyz; q.y *= .92;
    float s = length(q) - b.w;
    if (s < d) { d = s; id = float(i); }
  }
  return vec2(d, id);
}
vec3 nrm(vec3 p){ vec2 e = vec2(.002, -.002); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
void main(){
  vec2 uv = ((gl_FragCoord.xy - .5 * uRes) / uRes.y - uShift) * uZoom;
  vec3 ro = vec3(uM.x * .6, uM.y * .4, 6.), rd = normalize(vec3(uv, -2.2) - vec3(uM.x * .1, uM.y * .07, 0.));
  float t = 2.; vec2 m = vec2(0.); bool hit = false;
  for (int i = 0; i < 80; i++) { m = map(ro + rd * t); if (m.x < .001) { hit = true; break; } t += m.x; if (t > 12.) break; }
  if (!hit) { gl_FragColor = vec4(0.); return; }
  vec3 p = ro + rd * t, n = nrm(p), v = -rd, L = normalize(vec3(-.5, .7, .6));
  vec3 base = vec3(0.);
  for (int i = 0; i < ${N}; i++) if (float(i) == m.y) base = uC[i];
  float dif = clamp(dot(n, L) * .5 + .5, 0., 1.);
  float spec = pow(clamp(dot(reflect(-L, n), v), 0., 1.), 40.);
  float fre = pow(1. - clamp(dot(n, v), 0., 1.), 3.);
  vec3 col = base * (.55 + .5 * dif) + vec3(1.) * spec * .55 + vec3(1., .98, .95) * fre * .18;
  vec3 g = floor(n * 26.); float h = hash(g + m.y * 7.);
  vec3 c = normalize((g + .5) / 26.); float pd = length(n - c);
  float pearl = smoothstep(.016, .009, pd) * step(.86, h);
  col = mix(col, vec3(1., .99, .96) * (.8 + .4 * dif) + vec3(spec * .4), pearl);
  gl_FragColor = vec4(col, 1.);
}`;
  let gl = null; const U = {};
  if (canvas) try {
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) throw 0;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uT', 'uM', 'uP', 'uShift', 'uZoom', 'uB', 'uC'].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
  } catch { gl = null; document.documentElement.classList.add('no-webgl'); }
  // cluster zoals in haar story: wit, crème en parelmoer, groot en klein
  const BALL = [[0, 0, 0, 1.05], [-.95, .75, -.4, .78], [.9, .85, -.6, .7], [-.55, -.95, .2, .66], [.85, -.6, .35, .62], [.05, 1.45, -.9, .55], [-1.45, -.15, -.9, .5], [1.5, .1, -1.1, .48], [.25, -1.55, -.5, .45]];
  const COL = [[.97, .96, .94], [.91, .87, .8], [.97, .96, .94], [.86, .82, .76], [.93, .91, .88], [.91, .87, .8], [.97, .96, .94], [.88, .84, .77], [.95, .93, .9]];
  let mx = 0, my = 0, smx = 0, smy = 0, heroOn = true, raf = 0;
  const t0 = performance.now();
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = -(e.clientY / innerHeight - 0.5); });
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const t = calm ? 2 : (now - t0) / 1000, p = calm ? 0 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
    smx = lerp(smx, mx, 0.05); smy = lerp(smy, my, 0.05);
    if (gl) {
      const dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.5);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      const desk = innerWidth >= 900, intro = 1 - (1 - clamp(t / 1.8)) ** 3;
      const b = [];
      BALL.forEach(([x, y, z, r], i) => {
        const rise = p * (2.6 + i * 0.35), bob = Math.sin(t * 0.9 + i * 1.7) * 0.08;
        const spread = 1 + p * 0.35;
        b.push(x * spread, y * spread + bob + rise - (1 - intro) * 3, z, r * (0.4 + 0.6 * intro));
      });
      gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uT, t); gl.uniform2f(U.uM, smx, smy); gl.uniform1f(U.uP, p);
      gl.uniform2f(U.uShift, desk ? (w * 0.72 - w / 2) / h : 0, desk ? -0.02 : (h / 2 - h * 0.3) / h);
      gl.uniform1f(U.uZoom, desk ? 2.15 : Math.max(2.6, (h / w) * 1.35));
      gl.uniform4fv(U.uB, b); gl.uniform3fv(U.uC, COL.flat());
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.classList.add('is-ready');
    }
    if (heroOn && !calm) kick();
  }
  if (hero) kick();

  // ── scroll ──────────────────────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), req = $('#aanvraag');
  const onScroll = () => {
    const y = scrollY, H = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && req) { const r = req.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - H * 0.5 && !(r.top < H && r.bottom > 0)); }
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

  // ── decoraties ──────────────────────────────────────────────────────────
  const tabs = $$('[data-tab]');
  const pick = (t, focus) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    $$('[data-panel]').forEach((p) => { const on = p.dataset.panel === t.dataset.tab; p.hidden = !on; p.classList.remove('is-in'); if (on && !calm) { void p.offsetWidth; p.classList.add('is-in'); } });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } });
  });
  const lb = $('[data-lightbox]');
  let list = [], li = 0;
  const show = () => { const b = list[li], im = $('[data-lb-img]', lb); im.src = b.dataset.zoom; im.alt = b.dataset.label; $('[data-lb-cap]', lb).textContent = `${b.dataset.label} · ${li + 1} / ${list.length}`; };
  const step = (d) => { li = (li + d + list.length) % list.length; show(); };
  $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => { list = $$('[data-zoom]', b.closest('[data-panel]')); li = list.indexOf(b); show(); lb.showModal(); }));
  if (lb) {
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── offerte ─────────────────────────────────────────────────────────────
  const form = $('[data-form]');
  if (!form) return;
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const nice = (v) => { if (!v) return ''; const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  form.elements.date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const toast = $('[data-toast]');
  const say = (m) => { toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 3000); };
  const msg = () => {
    const f = new FormData(form), items = f.getAll('items').map((i) => DATA.items[i]);
    return [
      'Hoi MISA Decorations! Ik wil graag een aanvraag doen:',
      `• Gelegenheid: ${DATA.occ[f.get('occ')]}`,
      `• Datum: ${nice(f.get('date')) || '(nog kiezen)'}`,
      `• Wat ik wil: ${f.get('what')}`,
      items.length ? `• Verhuur: ${items.join(', ')}` : '',
      `• Thema en kleuren: ${f.get('theme') || '-'}`,
      `• Locatie: ${f.get('place') || '-'}`,
      f.get('guests') ? `• Aantal gasten: ${f.get('guests')}` : '',
      f.get('text') ? `• Tekst op de boog: ${f.get('text')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
      'Is deze datum nog vrij?',
    ].filter(Boolean).join('\n');
  };
  const render = () => {
    const f = new FormData(form), items = f.getAll('items');
    $$('[data-add]').forEach((b) => b.setAttribute('aria-pressed', items.includes(b.dataset.add)));
    const rows = [['Gelegenheid', DATA.occ[f.get('occ')]], ['Datum', nice(f.get('date')) || '–'], ['Thema', f.get('theme') || '–'], ['Verhuur', items.length ? items.map((i) => DATA.items[i]).join(', ') : '–']];
    $('[data-sum]').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${String(b).replace(/</g, '&lt;')}</dd></div>`).join('');
    $('[data-preview]', form).textContent = msg();
  };
  const flash = () => { form.classList.remove('flash'); void form.offsetWidth; form.classList.add('flash'); };
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const box = $(`input[name=items][value="${b.dataset.add}"]`, form); box.checked = !box.checked; if (box.checked && $('input[name=what]:checked', form).value === 'Complete decoratie') $('input[name=what][value=Allebei]', form).checked = true; render();
    if (box.checked) say(`${DATA.items[b.dataset.add]} staat in je aanvraag`);
  }));
  $$('[data-occ]').forEach((a) => a.addEventListener('click', () => { $(`input[name=occ][value="${a.dataset.occ}"]`, form).checked = true; render(); flash(); }));
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('change', render);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), el = form.elements, probs = [];
    const need = (input, label, ok = (v) => v.trim()) => { if (!ok(input.value)) { input.setAttribute('aria-invalid', 'true'); probs.push(label); } };
    need(el.date, 'datum', (v) => v && new Date(`${v}T12:00`) >= today);
    need(el.theme, 'thema');
    need(el.place, 'locatie');
    need(el.name, 'naam');
    need(el.phone, 'telefoon', (v) => v.replace(/\D/g, '').length >= 9);
    if (probs.length) { err.textContent = `Vul nog in: ${probs.join(', ')}.`; return; }
    err.textContent = '';
    const text = msg();
    if (form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say('WhatsApp opent met je aanvraag'); return; }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? 'Aanvraag gekopieerd. Plak hem in het Instagram-bericht en verstuur.' : 'Instagram opent. Kopieer je aanvraag hierboven en plak hem in het bericht.');
  });
  render();
})();
