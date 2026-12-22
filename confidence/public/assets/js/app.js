// The Confidence: alle interactie, zonder bibliotheken.
// WebGL-haarlokken in de hero die tijdens het scrollen van espresso naar ijsblond
// kleuren, diensten met +, voor/na-schuif, werk met filters, kerstagenda en aanvraag.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#cf-data')?.textContent || '{}');

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  // ── haarlokken (WebGL) ──────────────────────────────────────────────────
  const hero = $('[data-hero]'), canvas = $('[data-strands]'), toneBar = $('[data-tone-bar]');
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uT; uniform float uP; uniform vec2 uM;
float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
vec3 tone(float t){
  vec3 a = vec3(.16, .09, .055), b = vec3(.45, .29, .15), c = vec3(.80, .64, .40), d = vec3(.93, .86, .72);
  t = clamp(t, 0., 1.) * 3.;
  if (t < 1.) return mix(a, b, smoothstep(0., 1., t));
  if (t < 2.) return mix(b, c, smoothstep(0., 1., t - 1.));
  return mix(c, d, smoothstep(0., 1., t - 2.));
}
void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float t = uT * .07;
  vec2 p = uv * 1.2 + vec2(uM.x * .04, uM.y * .03);
  float wave = sin(p.y * 1.3 + t * 2. + uP * 3.) * .3 + sin(p.y * 2.7 - t * 1.4 + 1.7) * .1 + sin(p.y * .5 + p.x * .6 + t) * .24;
  float s = p.x + wave;
  float f = s * 110.;
  float id = floor(f), fr = fract(f) - .5, h = hash(id);
  float aa = fwidth(f) * .9;
  float w = .12 + .26 * h;
  float strand = 1. - smoothstep(w - aa, w + aa, abs(fr));
  strand *= .35 + .65 * (.5 + .5 * sin(p.y * (2. + h * 3.) + h * 6.283 + t * 3.));
  float body = pow(.5 + .5 * sin(s * 3.1 + t * 1.2 + sin(p.y * .8) * .8), 1.6);
  float sc = s * 1.5 - uM.x * .25 + sin(p.y * .9 - t * 1.5) * .18 + t * .4;
  float band = fract(sc) - .5;
  float sheen = exp(-band * band * 70.);
  // per lok een iets andere tint, zodat het op balayage lijkt
  float local = uP + (h - .5) * .18 + smoothstep(-.6, .9, -uv.y) * .15 * uP;
  vec3 c = tone(local);
  vec3 col = vec3(.015, .011, .009) + c * body * .55 + c * strand * (.25 + .75 * body) * .6;
  col += mix(c, vec3(1., .96, .9), .55) * sheen * (.25 + .75 * strand) * .55 * (.4 + .6 * body);
  float mid = smoothstep(.0, .62, length(uv * vec2(.85, 1.15)));
  col *= mix(.3, 1., mid);
  col *= 1. - dot(uv, uv) * .2;
  gl_FragColor = vec4(pow(col, vec3(.92)), 1.);
}`;
  let gl = null; const U = {};
  if (canvas) try {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) throw 0;
    gl.getExtension('OES_standard_derivatives');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#extension GL_OES_standard_derivatives : enable\n' + FRAG));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uT', 'uP', 'uM'].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
  } catch { gl = null; }
  let tmx = 0, tmy = 0, mx = 0, my = 0, tp = 0, heroOn = true, raf = 0;
  const t0 = performance.now();
  if (fine) addEventListener('pointermove', (e) => { tmx = e.clientX / innerWidth * 2 - 1; tmy = -(e.clientY / innerHeight * 2 - 1); });
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const p = calm ? 0.75 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight) * 1.15);
    tp = lerp(tp, p, 0.08); mx = lerp(mx, tmx, 0.05); my = lerp(my, tmy, 0.05);
    toneBar?.style.setProperty('--t', tp.toFixed(3));
    if (gl) {
      const dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1 : 1.25);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uT, calm ? 12 : (now - t0) / 1000); gl.uniform1f(U.uP, tp); gl.uniform2f(U.uM, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.classList.add('is-ready');
    }
    if (heroOn && !calm) kick();
  }
  if (hero) kick();

  // ── scroll, tilt ────────────────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), req = $('#afspraak');
  const onScroll = () => {
    const y = scrollY, H = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && req) { const r = req.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - H * 0.5 && !(r.top < H && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 8}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -8}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  // ── voor/na ─────────────────────────────────────────────────────────────
  $$('[data-ba]').forEach((f) => { const r = $('.ba__range', f); r.addEventListener('input', () => f.style.setProperty('--x', `${r.value}%`)); });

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

  // ── kerstagenda ─────────────────────────────────────────────────────────
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (v) => { const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const X = DATA.xmas || {};
  const firstX = Object.keys(X).sort()[0];
  const cal = $('[data-cal]'), slotsBox = $('[data-slots]');
  let view = firstX ? new Date(`${firstX}T12:00`) : new Date(today); view = new Date(view.getFullYear(), view.getMonth(), 1);
  let chosenDay = null, chosenSlot = null;
  const status = (k) => (new Date(`${k}T12:00`) < today ? 'past' : X[k] ? 'free' : 'off');
  const drawCal = () => {
    if (!cal) return;
    $('[data-cal-month]', cal).textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    const first = (view.getDay() + 6) % 7, n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let html = '<span></span>'.repeat(first);
    for (let i = 1; i <= n; i++) {
      const k = iso(new Date(view.getFullYear(), view.getMonth(), i)), s = status(k);
      html += `<button class="day" type="button" data-day="${k}" data-s="${s}" aria-pressed="${chosenDay === k}" aria-label="${nice(k)}, ${s === 'free' ? `${X[k].length} ${X[k].length === 1 ? 'plekje' : 'plekjes'} vrij` : 'vol of gesloten'}"${s === 'free' ? '' : ' disabled'}>${i}</button>`;
    }
    $('[data-cal-grid]', cal).innerHTML = html;
  };
  const drawSlots = () => {
    slotsBox.innerHTML = chosenDay ? `<h3>${nice(chosenDay)}</h3><div class="slots__list">${X[chosenDay].map((t) => `<button class="slot" type="button" data-t="${t}" aria-pressed="${chosenSlot === `${chosenDay} ${t}`}">${t}</button>`).join('')}</div>` : '<p class="slots__empty">Kies een dag om de vrije tijden te zien.</p>';
  };
  if (cal) {
    $('[data-cal-prev]', cal).onclick = () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawCal(); };
    $('[data-cal-next]', cal).onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawCal(); };
    $('[data-cal-grid]', cal).addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (!b || b.disabled) return; chosenDay = b.dataset.day; drawCal(); drawSlots(); });
    slotsBox.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; chosenSlot = `${chosenDay} ${b.dataset.t}`; drawSlots(); render(); say(`${nice(chosenDay)} om ${b.dataset.t} staat in je aanvraag`); });
    drawCal(); drawSlots();
  }

  // ── aanvraag ────────────────────────────────────────────────────────────
  const form = $('[data-form]'), toast = $('[data-toast]');
  function say(m) { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2600); }
  const slotText = () => (chosenSlot ? `${nice(chosenSlot.slice(0, 10))} om ${chosenSlot.slice(11)}` : '');
  const picked = () => (form ? new FormData(form).getAll('svc') : []);
  const msg = () => {
    const f = new FormData(form);
    return [
      'Hoi The Confidence! Ik wil graag een afspraak aanvragen.',
      `• Behandeling: ${picked().map((id) => DATA.svc[id]).join(', ') || '-'}`,
      `• Mijn haar nu: ${f.get('now')}`,
      `• Gewenste tint: ${f.get('tone')}`,
      `• Moment: ${slotText() || f.get('pref') || '(nog afstemmen)'}`,
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
      f.get('rules') ? 'Ik ken de regels.' : '',
      'Ik stuur een foto van mijn huidige haar en mijn inspiratie mee.',
    ].filter(Boolean).join('\n');
  };
  function render() {
    if (!form) return;
    const ids = picked();
    $$('[data-add]').forEach((b) => { const on = ids.includes(b.dataset.add); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'In je aanvraag' : 'Toevoegen'; });
    $('[data-ticket-list]').innerHTML = ids.map((id) => `<li>${DATA.svc[id]}</li>`).join('');
    $('[data-ticket-empty]').hidden = ids.length > 0;
    $('[data-ticket-when]').textContent = slotText() ? `🎄 ${slotText()}` : '';
    $('[data-when]', form).innerHTML = chosenSlot ? `<b>${slotText()}</b> · <a href="#kerst">wijzigen</a>` : 'Nog geen moment gekozen. <a href="#kerst">Kies in de agenda</a> of laat een voorkeur achter hieronder.';
    const now = form.elements.now.value, hints = [];
    if (now === 'Zwart of heel donker' && ids.some((i) => ['balayage', 'highlights', 'correctie'].includes(i))) hints.push('Van zwart of heel donker naar blond gaat soms in meerdere sessies. Stuur een foto mee, dan krijg je een eerlijk plan.');
    if (now === 'Geverfd' && ids.includes('correctie')) hints.push('Geef ook aan welke kleur er nu in zit en wanneer je hem voor het laatst hebt laten verven.');
    $('[data-hint]', form).textContent = hints.join(' ');
    $('[data-preview]', form).textContent = msg();
  }
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const box = $(`input[name=svc][value="${b.dataset.add}"]`, form); box.checked = !box.checked; render();
    if (box.checked) say(`${DATA.svc[b.dataset.add]} staat in je aanvraag`);
  }));
  if (!form) return;
  form.addEventListener('change', render);
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), el = form.elements, probs = [];
    const bad = (i, l) => { i.setAttribute('aria-invalid', 'true'); probs.push(l); };
    if (!picked().length) probs.push('een behandeling');
    if (!el.name.value.trim()) bad(el.name, 'je naam');
    if (el.phone.value.replace(/\D/g, '').length < 9) bad(el.phone, 'je telefoonnummer');
    if (!el.rules.checked) bad(el.rules, 'de regels');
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
