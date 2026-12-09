// Mooibloem Events: alle interactie, zonder bibliotheken.
// 3D-pioenroos die tijdens het scrollen openbloeit (van lijnwerk naar dieprood en goud),
// stylings met filter, extra's, 3D-galerij, datumkalender en de aanvraag.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#mb-data')?.textContent || '{}');

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  let mx = 0, my = 0;
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  const t0 = performance.now();

  // ── 3D-pioenroos ────────────────────────────────────────────────────────
  const hero = $('[data-hero]'), cv = $('[data-bloom]');
  // ringen: [aantal, lengte, breedte, hoek dicht, hoek open, straal]
  const RINGS = [[5, 0.34, 0.26, 1.5, 1.25, 0.02], [6, 0.48, 0.3, 1.42, 1.05, 0.05], [7, 0.62, 0.32, 1.32, 0.85, 0.08], [8, 0.78, 0.34, 1.18, 0.62, 0.11], [9, 0.9, 0.36, 1.02, 0.5, 0.14], [10, 1.02, 0.38, 0.86, 0.32, 0.17]];
  const PETALS = [];
  RINGS.forEach(([n, L, W, c, o, r0], k) => { for (let i = 0; i < n; i++) { const j = Math.sin((k * 31 + i * 7) * 12.9898) * 43758.5453; PETALS.push({ k, th: (i / n) * Math.PI * 2 + k * 0.53, L, W, c, o, r0, j: j - Math.floor(j) }); } });
  const DUST = Array.from({ length: 40 }, (_, i) => { const r = (n) => { const v = Math.sin((i * 13 + n) * 78.233) * 43758.5453; return v - Math.floor(v); }; return { a: r(1) * Math.PI * 2, r: 0.6 + r(2) * 1.2, y: r(3), s: 0.4 + r(4) * 1.2, sp: 0.2 + r(5) * 0.5 }; });
  let heroOn = true, smx = 0, smy = 0, bloom = 0, color = 0;
  const drawBloom = (now) => {
    const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const t = (now - t0) / 1000, p = calm ? 1 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
    smx = lerp(smx, mx, 0.05); smy = lerp(smy, my, 0.05);
    bloom = lerp(bloom, calm ? 0.85 : ss(0, 1.8, t) * 0.25 + ss(0.02, 0.75, p) * 0.75, 0.08);
    color = lerp(color, calm ? 1 : ss(0.05, 0.6, p), 0.08);
    const desk = W >= 900;
    const cx = desk ? W * 0.7 : W * 0.5, cy = desk ? H * 0.52 : H * 0.25;
    const R = desk ? Math.min(W * 0.17, H * 0.32) : Math.min(W * 0.33, H * 0.16);
    const yaw = (calm ? 0.3 : t * 0.12) + smx * 0.6, pitch = 0.95 - bloom * 0.18 + smy * 0.25;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), F = 4;
    const proj = (x, y, z) => { const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw; const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; const k = F / (F - z2); return [cx + x1 * R * k, cy - y1 * R * k, z2]; };
    // gouden stofjes
    for (const d of DUST) {
      const yy = ((d.y + t * d.sp * 0.05) % 1) * 1.6 - 0.4, a = d.a + t * 0.05;
      const [x, y] = proj(Math.cos(a) * d.r, yy, Math.sin(a) * d.r);
      ctx.fillStyle = `rgba(176,138,74,${0.15 + 0.45 * color})`; ctx.beginPath(); ctx.arc(x, y, d.s * (R / 220), 0, Math.PI * 2); ctx.fill();
    }
    // schaduw
    const g = ctx.createRadialGradient(cx, cy + R * 0.25, 0, cx, cy + R * 0.25, R * 1.4);
    g.addColorStop(0, `rgba(90,20,30,${0.1 + 0.12 * color})`); g.addColorStop(1, 'rgba(90,20,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.25, R * 1.4, R * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    const LIGHT = [-0.4, 0.8, 0.45];
    const list = PETALS.map((P) => {
      const ring = P.k / (RINGS.length - 1);
      const open = clamp(bloom * 1.25 - (1 - ring) * 0.25);
      const phi = lerp(P.c, P.o, open) + (P.j - 0.5) * 0.08;
      const th = P.th + (P.j - 0.5) * 0.12;
      const rx = Math.cos(th), rz = Math.sin(th), tx = -rz, tz = rx;
      const ax = rx * Math.cos(phi), ay = Math.sin(phi), az = rz * Math.cos(phi);
      const nx = -rx * Math.sin(phi), ny = Math.cos(phi), nz = -rz * Math.sin(phi);
      const L = P.L * (0.8 + 0.2 * open + P.j * 0.08), Wd = P.W * (0.85 + 0.25 * open);
      const cup = 0.22 - 0.1 * open, curl = 0.05 + 0.18 * open * ring;
      const at = (u, v) => {
        const w = Wd * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * v) * 0.62 + 0.25), 1.2) * (v < 0.15 ? 0.5 + v * 3.3 : 1);
        const ru = v > 0.85 ? 0.018 * Math.sin(u * 5 + P.j * 6) - 0.05 * u * u : 0;
        const s = v * L + ru, off = cup * u * u * w - curl * v * v * v;
        const bx = rx * P.r0, bz = rz * P.r0;
        return proj(bx + ax * s + tx * u * w + nx * off, ay * s + ny * off - 0.05, bz + az * s + tz * u * w + nz * off);
      };
      const pts = [];
      for (let i = 0; i <= 10; i++) pts.push(at(-1, i / 10));
      for (let i = 1; i < 16; i++) pts.push(at(-1 + (2 * i) / 16, 1));
      for (let i = 10; i >= 0; i--) pts.push(at(1, i / 10));
      const c0 = at(0, 0.5), base = at(0, 0), tip = at(0, 1);
      const sh = clamp(0.5 + 0.5 * (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) * (P.k % 2 ? 1 : 0.9));
      const veins = [-0.45, 0, 0.45].map((u) => [0.12, 0.45, 0.8].map((v) => at(u * v, v)));
      return { pts, z: c0[2], base, tip, sh, veins, ring };
    }).sort((a, b) => a.z - b.z);
    for (const P of list) {
      ctx.beginPath(); P.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      const gr = ctx.createLinearGradient(P.base[0], P.base[1], P.tip[0], P.tip[1]);
      const l = 0.55 + 0.45 * P.sh;
      // lijnwerk (crème) → dieprood
      const mix = (a, b) => a.map((v, i) => Math.round(lerp(v, b[i], color)));
      const c1 = mix([245, 240, 232], [Math.round(70 * l), Math.round(8 * l), Math.round(18 * l)]);
      const c2 = mix([250, 246, 240], [Math.round(170 * l + 20), Math.round(24 * l), Math.round(40 * l)]);
      gr.addColorStop(0, `rgb(${c1})`); gr.addColorStop(1, `rgb(${c2})`);
      ctx.fillStyle = gr; ctx.fill();
      ctx.lineWidth = Math.max(0.6, R / 260);
      ctx.strokeStyle = `rgba(${Math.round(lerp(40, 196, color))},${Math.round(lerp(36, 156, color))},${Math.round(lerp(32, 88, color))},${lerp(0.75, 0.55, color)})`;
      ctx.stroke();
      ctx.lineWidth = Math.max(0.4, R / 420); ctx.strokeStyle = `rgba(${Math.round(lerp(40, 20, color))},${Math.round(lerp(36, 0, color))},${Math.round(lerp(32, 6, color))},${lerp(0.35, 0.18, color)})`;
      for (const v of P.veins) { ctx.beginPath(); v.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
    }
    // gouden hart
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + t * 0.2, r = 0.03 + (i % 4) * 0.012;
      const [x, y] = proj(Math.cos(a) * r, 0.12 + bloom * 0.05, Math.sin(a) * r);
      ctx.fillStyle = `rgba(${Math.round(lerp(60, 200, color))},${Math.round(lerp(50, 160, color))},${Math.round(lerp(40, 80, color))},${0.4 + 0.5 * bloom})`;
      ctx.beginPath(); ctx.arc(x, y, (R / 160) * (1 + (i % 3) * 0.4), 0, Math.PI * 2); ctx.fill();
    }
    cv.dataset.bloom = bloom.toFixed(2);
  };
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);

  // ── 3D-galerij: horizontaal door de zaal ────────────────────────────────
  const gal = $('[data-gal]'), track = $('[data-track]');
  let galOn = false, gx = 0;
  const tracked = gal && track && !calm && innerWidth > 0;
  if (tracked) gal.classList.add('is-3d');
  if (gal) new IntersectionObserver(([e]) => { galOn = e.isIntersecting; if (galOn) kick(); }).observe(gal);
  const cards = track ? [...track.children] : [];
  const drawGal = () => {
    const r = gal.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const max = Math.max(0, track.scrollWidth - innerWidth + 32);
    gx = lerp(gx, -p * max, 0.14);
    track.style.transform = `translate3d(${gx.toFixed(1)}px,0,0)`;
    const mid = innerWidth / 2;
    for (const c of cards) {
      const b = c.offsetLeft + gx + c.offsetWidth / 2, d = clamp((b - mid) / innerWidth, -1.2, 1.2);
      c.style.transform = `rotateY(${(-d * 32).toFixed(1)}deg) translateZ(${(-Math.abs(d) * 160).toFixed(0)}px)`;
      c.style.opacity = (1 - Math.max(0, Math.abs(d) - 0.7) * 1.2).toFixed(2);
    }
    gal.dataset.x = Math.round(gx);
  };

  // ── één animatielus ─────────────────────────────────────────────────────
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0;
    if (cv && heroOn) drawBloom(now);
    if (tracked && galOn) drawGal();
    if (!calm && (heroOn || galOn)) kick();
  }
  kick();
  addEventListener('resize', kick);
  if (calm) addEventListener('scroll', kick, { passive: true });

  // ── nav, dock, tilt ─────────────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), req = $('#datum');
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

  // ── stylings: filter ────────────────────────────────────────────────────
  const setups = $$('[data-setups] > li');
  const filter = (k) => {
    $$('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.f === k));
    setups.forEach((li) => { li.hidden = k !== 'alle' && !li.dataset.occ.split(' ').includes(k); });
  };
  $$('[data-f]').forEach((b) => b.addEventListener('click', () => filter(b.dataset.f)));
  $$('[data-jump]').forEach((a) => a.addEventListener('click', () => filter(a.dataset.jump)));

  // ── lightbox ────────────────────────────────────────────────────────────
  const lb = $('[data-lightbox]'), shots = $$('[data-zoom]');
  let li = 0;
  const show = () => { const b = shots[li], im = $('[data-lb-img]', lb); im.src = b.dataset.zoom; im.alt = b.dataset.label; $('[data-lb-cap]', lb).textContent = `${b.dataset.label} · ${li + 1} / ${shots.length}`; };
  const step = (d) => { li = (li + d + shots.length) % shots.length; show(); };
  shots.forEach((b, i) => b.addEventListener('click', () => { li = i; show(); lb.showModal(); }));
  if (lb) {
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── aanvraag ────────────────────────────────────────────────────────────
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2800); };
  const form = $('[data-form="aanvraag"]');
  if (!form) return;
  const el = form.elements;
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (v) => { const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const busy = new Set(DATA.busy || []);
  const today = new Date(); today.setHours(12, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1, 12);
  const grid = $('[data-cal-grid]'), status = $('[data-cal-status]');

  const drawCal = () => {
    $('[data-cal-title]').textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    $('[data-cal-prev]').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1, 12);
    const first = (view.getDay() + 6) % 7, days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let h = '';
    for (let i = 0; i < first; i++) h += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const dt = new Date(view.getFullYear(), view.getMonth(), d, 12), v = iso(dt), past = dt < today, b = busy.has(v);
      const label = `${nice(v)}${past ? ', voorbij' : b ? ', al geboekt' : ', vrij'}`;
      h += `<button type="button" class="day${b ? ' is-busy' : ''}${v === el.date.value ? ' is-pick' : ''}" data-day="${v}"${past ? ' disabled' : ''} aria-label="${label}" aria-pressed="${v === el.date.value}">${d}</button>`;
    }
    grid.innerHTML = h;
  };
  const pickDate = (v) => {
    if (busy.has(v)) {
      status.className = 'cal__status is-busy';
      status.textContent = `${nice(v)} is helaas al geboekt. Kies een andere datum of vraag naar de mogelijkheden.`;
      return;
    }
    el.date.value = v;
    status.className = 'cal__status is-free';
    status.textContent = `${nice(v)} is nog vrij. Vul hiernaast je wensen in.`;
    $('[data-picked-date]').textContent = nice(v);
    $('[data-picked-date]').classList.add('is-set');
    drawCal(); render();
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (b) pickDate(b.dataset.day); });
  $('[data-cal-prev]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1, 12); drawCal(); });
  $('[data-cal-next]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1, 12); drawCal(); });

  const msg = () => {
    const f = new FormData(form), ex = f.getAll('extra').map((x) => DATA.extras[x]);
    return ['Hoi Mooibloem! Ik wil graag een styling aanvragen.',
      `• Datum: ${f.get('date') ? nice(f.get('date')) : '(nog kiezen)'}`,
      `• Gelegenheid: ${DATA.occ[f.get('occ')]}`,
      `• Styling: ${f.get('setup') ? DATA.setups[f.get('setup')] : 'nog geen idee, graag advies'}`,
      ex.length ? `• Extra’s: ${ex.join(', ')}` : '',
      f.get('place') ? `• Plaats/zaal: ${f.get('place')}` : '',
      f.get('guests') ? `• Gasten: ongeveer ${f.get('guests')}` : '',
      f.get('wish') ? `• Wensen: ${f.get('wish')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
    ].filter(Boolean).join('\n');
  };
  const render = () => {
    const f = new FormData(form);
    $$('[data-pick]').forEach((b) => { const on = b.dataset.pick === f.get('setup'); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Gekozen' : 'Kies deze styling'; });
    const ex = f.getAll('extra');
    $$('[data-extra]').forEach((b) => b.setAttribute('aria-pressed', ex.includes(b.dataset.extra)));
    $('[data-preview]', form).textContent = msg();
  };
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    el.setup.value = b.dataset.pick; render(); say(`${DATA.setups[b.dataset.pick]} staat in je aanvraag`);
  }));
  $$('[data-extra]').forEach((b) => b.addEventListener('click', () => {
    const box = $(`input[name=extra][value="${b.dataset.extra}"]`, form); box.checked = !box.checked; render();
    if (box.checked) say(`${DATA.extras[b.dataset.extra]} toegevoegd`);
  }));
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('change', render);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), probs = [];
    if (!el.date.value) probs.push('een vrije datum');
    if (!el.name.value.trim()) { el.name.setAttribute('aria-invalid', 'true'); probs.push('je naam'); }
    if (el.phone.value.replace(/\D/g, '').length < 9) { el.phone.setAttribute('aria-invalid', 'true'); probs.push('je telefoonnummer'); }
    err.textContent = probs.length ? `Nog nodig: ${probs.join(', ')}.` : '';
    if (probs.length) return;
    const text = msg();
    if (form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say('WhatsApp opent met je aanvraag'); return; }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? 'Aanvraag gekopieerd. Plak hem in het Instagram-bericht en verstuur.' : 'Instagram opent. Kopieer je tekst hierboven en plak hem in het bericht.');
  });
  drawCal(); render();
})();
