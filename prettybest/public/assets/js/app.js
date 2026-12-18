// Pretty Best Beauty: alle interactie, zonder bibliotheken.
// WebGL-satijn in zilver en zwart (de doek waarop ze haar nagels fotografeert),
// prijslijst per categorie met +, werk met vergroting en de afspraak-aanvraag.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#pb-data')?.textContent || '{}');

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
  vec3 base = mix(vec3(.30, .30, .31), vec3(.62, .62, .64), smoothstep(-.2, 1.1, uv.x * .6 + uv.y * .5));
  vec3 col = base * (.35 + .75 * dif) + vec3(1.) * spec * .7 - rim * vec3(.12);
  col *= .55 + .45 * smoothstep(1.1, .1, length(uv - vec2(.6, .55)));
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
  const nav = $('[data-nav]'), dock = $('[data-dock]'), req = $('#afspraak');
  const onScroll = () => {
    const y = scrollY, H = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    nav?.style.setProperty('--navlogo', y < H * 0.5 ? 0 : 1);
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

  // ── prijslijst-tabs ─────────────────────────────────────────────────────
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
  const lb = $('[data-lightbox]'), shots = $$('[data-zoom]');
  let li = 0;
  const show = () => { const b = shots[li], im = $('[data-lb-img]', lb); im.src = b.dataset.zoom; im.alt = b.dataset.label; $('[data-lb-cap]', lb).textContent = `${li + 1} / ${shots.length}`; };
  const step = (d) => { li = (li + d + shots.length) % shots.length; show(); };
  shots.forEach((b, i) => b.addEventListener('click', () => { li = i; show(); lb.showModal(); }));
  if (lb) {
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── afspraak ────────────────────────────────────────────────────────────
  const form = $('[data-form]');
  if (!form) return;
  const chosen = new Set();
  const eur = (p) => `€${p.toFixed(2).replace('.', ',')}`;
  const price = (id) => (DATA[id].p == null ? 'op aanvraag' : `${DATA[id].extra ? '+' : ''}${eur(DATA[id].p)}`);
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const nice = (v) => { if (!v) return ''; const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const newFrom = form.dataset.newFrom;
  const toast = $('[data-toast]');
  const say = (m) => { toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2600); };
  const total = () => [...chosen].reduce((a, id) => a + (DATA[id].p || 0), 0);
  const isNew = () => form.elements.client.value === 'nieuw';
  const msg = () => {
    const f = new FormData(form), times = f.getAll('times'), days = f.getAll('days');
    return [
      'Hoi Pretty Best Beauty! Ik wil graag een afspraak aanvragen.',
      `• ${isNew() ? 'Ik ben een nieuwe klant' : 'Ik ben al klant'}`,
      `• Behandeling: ${[...chosen].map((id) => `${DATA[id].n} (${price(id)})`).join(', ') || '-'}`,
      chosen.size ? `• Totaal: ${eur(total())}${[...chosen].some((id) => DATA[id].p == null) ? ' + haar op aanvraag' : ''}` : '',
      `• Vanaf: ${nice(f.get('date')) || '-'}`,
      `• Voorkeur: ${days.join(', ') || 'elke dag'} · ${times.join(', ') || 'maakt niet uit'}`,
      f.get('note') ? `• Opmerking: ${f.get('note')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
      f.get('rules') ? 'Ik heb de huisregels gelezen.' : '',
    ].filter(Boolean).join('\n');
  };
  const render = () => {
    const ids = [...chosen];
    $$('[data-add]').forEach((b) => b.setAttribute('aria-pressed', chosen.has(b.dataset.add)));
    $('[data-ticket-list]').innerHTML = ids.map((id) => `<li><span>${DATA[id].n}<br><small>${DATA[id].cat}</small></span><b>${price(id)}</b></li>`).join('');
    $('[data-ticket-empty]').hidden = ids.length > 0;
    $('[data-ticket-sum]').textContent = eur(total());
    $('[data-picked]', form).innerHTML = ids.map((id) => `<span class="pchip">${DATA[id].n}<button type="button" data-rm="${id}" aria-label="Verwijder ${DATA[id].n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></span>`).join('');
    const minD = isNew() && newFrom > iso(today) ? newFrom : iso(today);
    form.elements.date.min = minD;
    const d = form.elements.date.value;
    const hints = [];
    if (isNew() && newFrom > iso(today) && (!d || d < newFrom)) hints.push(`Klantenstop: nieuwe klanten zijn welkom vanaf ${nice(newFrom)}. Kies een datum vanaf dan.`);
    if (ids.some((id) => DATA[id].extra) && !ids.some((id) => !DATA[id].extra)) hints.push('Een design of French is een extra. Voeg ook een behandeling toe.');
    $('[data-hint]', form).textContent = hints.join(' ');
    $('[data-preview]', form).textContent = msg();
  };
  const toggle = (id, on = !chosen.has(id)) => { if (on) chosen.add(id); else chosen.delete(id); render(); if (on) say(`${DATA[id].n} staat in je aanvraag`); };
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => toggle(b.dataset.add)));
  $('[data-quick]', form).addEventListener('change', (e) => { if (e.target.value) toggle(e.target.value, true); e.target.value = ''; });
  form.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) toggle(b.dataset.rm, false); });
  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'times') { const any = $('input[name=times][value="Maakt niet uit"]', form); if (t === any && any.checked) $$('input[name=times]', form).forEach((x) => { if (x !== any) x.checked = false; }); else if (t.checked) any.checked = false; }
    render();
  });
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), el = form.elements, probs = [];
    const bad = (i, l) => { i.setAttribute('aria-invalid', 'true'); probs.push(l); };
    if (![...chosen].some((id) => !DATA[id].extra)) probs.push('een behandeling');
    if (!el.date.value || el.date.value < el.date.min) bad(el.date, isNew() && newFrom > iso(today) ? `een datum vanaf ${nice(newFrom)}` : 'een datum');
    if (!el.name.value.trim()) bad(el.name, 'je naam');
    if (el.phone.value.replace(/\D/g, '').length < 9) bad(el.phone, 'je telefoonnummer');
    if (!el.rules.checked) bad(el.rules, 'de huisregels');
    if (probs.length) { err.textContent = `Nog nodig: ${probs.join(', ')}.`; return; }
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
