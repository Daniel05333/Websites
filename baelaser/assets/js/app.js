// BaeLaser: all interaction, no libraries.
// Hero: a 3D skin plane with hairs. While you scroll, a diode laser glides over it six times
// (six treatments) and the hairs get fewer each time, following Babet's own "na 2/3/4/5" post.
// Price tabs + Mix & Match figure + 5+1 deal, diode cross-section, illustrative voor/na slider, booking.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#bl-data')?.textContent || '{}');
  const eur = (n) => `€${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}`;
  // share of hairs gone after k treatments (illustration of her timeline, not a measurement)
  const REM = [0, 0.2, 0.4, 0.6, 0.76, 0.88, 0.96];

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  let mx = 0, my = 0, smx = 0, smy = 0;
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

  // seeded hairs, shared by hero and voor/na
  const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const makeHairs = (n, seed) => { const r = rng(seed); return Array.from({ length: n }, () => ({ x: r() * 2 - 1, z: r() * 2 - 1, th: r(), lean: (r() - 0.5) * 0.9, len: 0.05 + r() * 0.05, curl: (r() - 0.5) * 0.6, sh: r() })); };

  // ── hero: skin plane + diode laser (2D canvas, projected 3D) ────────────
  const hero = $('[data-hero]'), cv = $('[data-laser]');
  const ctx = cv?.getContext('2d');
  const hairs = makeHairs(340, 7).filter((h) => Math.abs(h.x) ** 4 + Math.abs(h.z) ** 4 < 0.82);
  let W = 0, H = 0, dpr = 1, heroOn = true, p = 0, shown = -1;
  const sizeHero = () => { if (!cv) return; dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  sizeHero(); addEventListener('resize', () => { sizeHero(); kick(); });
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  const sBox = { n: $('[data-session-n]'), t: $('[data-session-t]'), bar: $('[data-session-bar]') };

  function drawLaser(now) {
    if (!ctx || !W) return;
    const wide = W > 900;
    const cx = wide ? W * 0.7 : W * 0.5, cy = wide ? H * 0.56 : H * 0.64;
    const S = wide ? Math.min(W * 0.21, H * 0.36) : Math.min(W * 0.46, H * 0.2);
    const tilt = 1.02 + smy * 0.12, yaw = -0.32 + smx * 0.3;
    const ca = Math.cos(tilt), sa = Math.sin(tilt), cyw = Math.cos(yaw), syw = Math.sin(yaw), D = 4.2;
    const P = (x, y, z) => { const x1 = x * cyw - z * syw, z1 = x * syw + z * cyw; const y2 = y * ca - z1 * sa, z2 = y * sa + z1 * ca; const f = D / (D + z2); return [cx + x1 * S * f, cy - y2 * S * f, f]; };
    // progress → session
    const s = p * 6, k = Math.min(5, Math.floor(s)), f = calm ? 1 : s - k; // k = treatments already done (0..5), f = progress of current sweep
    const done = calm || p >= 0.999 ? 6 : k, sweep = lerp(-1.25, 1.25, f);
    const sess = Math.min(6, k + 1);
    if (sess !== shown) {
      shown = sess; cv.dataset.session = sess;
      if (sBox.n) { sBox.n.textContent = sess; sBox.t.textContent = DATA.steps?.[sess - 1] || ''; }
    }
    if (sBox.bar) sBox.bar.style.transform = `scaleX(${calm ? 1 : clamp(p)})`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);

    // soft shadow + skin plane (superellipse)
    const N = 72, edge = [];
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); edge.push([Math.sign(c) * Math.abs(c) ** 0.5 * 1.02, Math.sign(sn) * Math.abs(sn) ** 0.5 * 1.02]); }
    ctx.save(); ctx.beginPath(); edge.forEach(([x, z], i) => { const [a, b] = P(x, -0.12, z); i ? ctx.lineTo(a, b + 18) : ctx.moveTo(a, b + 18); }); ctx.closePath();
    ctx.fillStyle = 'rgba(27,35,80,.10)'; ctx.filter = 'blur(18px)'; ctx.fill(); ctx.restore();
    ctx.beginPath(); edge.forEach(([x, z], i) => { const [a, b] = P(x, 0, z); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.closePath();
    const [gx0, gy0] = P(0, 0, -1), [gx1, gy1] = P(0, 0, 1);
    const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1); g.addColorStop(0, '#f6e3d6'); g.addColorStop(0.6, '#efd2c0'); g.addColorStop(1, '#e6c1ad');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(27,35,80,.12)'; ctx.lineWidth = 1; ctx.stroke();
    // treated band (where the laser already went this session)
    if (!calm && f > 0 && done < 6) {
      ctx.save(); ctx.clip();
      ctx.beginPath(); [[-1.3, -1.1], [sweep, -1.1], [sweep, 1.1], [-1.3, 1.1]].forEach(([x, z], i) => { const [a, b] = P(x, 0, z); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
      // icy scan line
      ctx.beginPath(); [[sweep - 0.06, -1.1], [sweep + 0.02, -1.1], [sweep + 0.02, 1.1], [sweep - 0.06, 1.1]].forEach(([x, z], i) => { const [a, b] = P(x, 0, z); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.closePath();
      ctx.fillStyle = 'rgba(140,200,255,.32)'; ctx.fill();
      ctx.restore();
    }
    // hairs, back to front
    let left = 0;
    ctx.lineCap = 'round';
    for (const h of hairs) {
      let a = 1;
      if (h.th < REM[done]) a = 0;
      else if (done < 6 && h.th < REM[done + 1] && !calm) { const d = sweep - h.x; if (d > 0) a = clamp(1 - d / 0.22); }
      if (a <= 0.01) continue;
      if (a > 0.5) left++;
      const [bx, by, bf] = P(h.x, 0, h.z), L = h.len * (0.4 + 0.6 * a);
      const [tx, ty] = P(h.x + h.lean * L, L * 1.6, h.z + h.curl * L * 0.4), [mx2, my2] = P(h.x + h.lean * L * 0.3 + h.curl * 0.02, L * 0.9, h.z);
      ctx.strokeStyle = `rgba(${58 + h.sh * 30},${38 + h.sh * 18},${30 + h.sh * 10},${0.85 * a})`; ctx.lineWidth = Math.max(0.8, 1.6 * bf);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(mx2, my2, tx, ty); ctx.stroke();
      if (a < 1 && a > 0.55) { ctx.fillStyle = `rgba(190,230,255,${(a - 0.55) * 1.6})`; ctx.beginPath(); ctx.arc(bx, by, 3.2 * bf, 0, 7); ctx.fill(); }
    }
    cv.dataset.hairs = left;
    // the device: white handpiece with a dark sapphire head, gliding over the skin
    if (done < 6 || calm) {
      const zc = calm ? 0.1 : Math.sin(f * Math.PI * 5 + now * 0.0006) * 0.55, hx = calm ? 0.55 : sweep;
      const [fx, fy, ff] = P(hx, 0, zc), [hx2, hy2, hf] = P(hx, 0.26, zc);
      // beam footprint
      const r = 26 * ff;
      const bg = ctx.createRadialGradient(fx, fy, 0, fx, fy, r * 2.2); bg.addColorStop(0, 'rgba(210,240,255,.9)'); bg.addColorStop(0.35, 'rgba(120,190,255,.45)'); bg.addColorStop(1, 'rgba(120,190,255,0)');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(fx, fy, r * 2.2, r * 1.1, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(170,220,255,.35)'; ctx.beginPath(); ctx.moveTo(hx2 - 14 * hf, hy2 + 8); ctx.lineTo(hx2 + 14 * hf, hy2 + 8); ctx.lineTo(fx + r, fy); ctx.lineTo(fx - r, fy); ctx.closePath(); ctx.fill();
      const u = S / 220 * hf;
      ctx.save(); ctx.translate(hx2, hy2); ctx.rotate(-0.42 + smx * 0.1); ctx.scale(u, u);
      ctx.shadowColor = 'rgba(27,35,80,.28)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
      // handle
      ctx.fillStyle = '#fbfbfd'; ctx.beginPath(); ctx.roundRect(-16, -170, 32, 150, 16); ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(27,35,80,.18)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#e9ebf3'; ctx.beginPath(); ctx.roundRect(-16, -170, 10, 150, [16, 0, 0, 16]); ctx.fill();
      // head
      ctx.fillStyle = '#fbfbfd'; ctx.beginPath(); ctx.roundRect(-38, -34, 76, 40, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2350'; ctx.beginPath(); ctx.roundRect(-30, 2, 60, 14, 4); ctx.fill();
      const ice = ctx.createLinearGradient(-28, 0, 28, 0); ice.addColorStop(0, '#7fb7ff'); ice.addColorStop(0.5, '#e3f4ff'); ice.addColorStop(1, '#7fb7ff');
      ctx.fillStyle = ice; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now * 0.008); ctx.fillRect(-26, 12, 52, 4); ctx.globalAlpha = 1;
      // display
      ctx.fillStyle = '#1b2350'; ctx.beginPath(); ctx.roundRect(-11, -140, 22, 34, 5); ctx.fill();
      ctx.fillStyle = '#bfe3ff'; ctx.font = '600 15px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(Math.min(6, sess)), 0, -117);
      ctx.fillStyle = '#c8a96a'; ctx.fillRect(-9, -60, 18, 2);
      ctx.restore();
    }
  }

  // ── voor/na (illustration) ──────────────────────────────────────────────
  const ba = $('[data-ba]'), bcv = $('[data-ba-cv]'), bctx = bcv?.getContext('2d');
  const baHairs = makeHairs(420, 21);
  let baN = 3;
  const drawBA = () => {
    if (!bctx) return;
    const w = bcv.clientWidth, h = bcv.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (bcv.width !== Math.round(w * d)) { bcv.width = w * d; bcv.height = h * d; }
    bctx.setTransform(d, 0, 0, d, 0, 0);
    const split = (parseFloat(ba.style.getPropertyValue('--x')) || 50) / 100 * w;
    const g = bctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f5dfd1'); g.addColorStop(1, '#e8c5b1');
    bctx.fillStyle = g; bctx.fillRect(0, 0, w, h);
    // pores + soft light
    const lg = bctx.createRadialGradient(w * 0.3, h * 0.25, 0, w * 0.3, h * 0.25, w * 0.8); lg.addColorStop(0, 'rgba(255,255,255,.35)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    bctx.fillStyle = lg; bctx.fillRect(0, 0, w, h);
    bctx.lineCap = 'round';
    for (const hr of baHairs) {
      const x = (hr.x + 1) / 2 * w, y = (hr.z + 1) / 2 * h, after = x > split;
      bctx.fillStyle = 'rgba(150,100,80,.18)'; bctx.beginPath(); bctx.arc(x, y, 1.3, 0, 7); bctx.fill();
      if (after && hr.th < REM[baN]) continue;
      const L = 9 + hr.len * 120;
      bctx.strokeStyle = `rgba(${60 + hr.sh * 30},${40 + hr.sh * 16},${32},.85)`; bctx.lineWidth = 1.2;
      bctx.beginPath(); bctx.moveTo(x, y); bctx.quadraticCurveTo(x + hr.lean * L * 0.5 + hr.curl * 6, y - L * 0.5, x + hr.lean * L, y - L * 0.9); bctx.stroke();
    }
    bcv.dataset.after = baN;
  };
  if (ba) {
    const rng2 = $('[data-ba-range]');
    rng2.addEventListener('input', () => { ba.style.setProperty('--x', `${rng2.value}%`); drawBA(); });
    $$('[data-tl-n]').forEach((b) => b.addEventListener('click', () => {
      baN = +b.dataset.tlN; $$('[data-tl-n]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      $('[data-ba-r]').textContent = baN === 1 ? 'Na 1 behandeling' : `Na ${baN} behandelingen`; drawBA();
    }));
    new ResizeObserver(drawBA).observe(bcv);
  }

  // ── diode cross-section steps ───────────────────────────────────────────
  const xs = $('[data-xs]');
  if (xs) {
    let xi = 0, auto = !calm, xsOn = false;
    const setXs = (i) => { xi = i; xs.dataset.step = i; $$('[data-xs-step]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.xsStep === i)); };
    setXs(0);
    $$('[data-xs-step]').forEach((b) => b.addEventListener('click', () => { auto = false; setXs(+b.dataset.xsStep); }));
    new IntersectionObserver(([e]) => { xsOn = e.isIntersecting; }).observe(xs);
    setInterval(() => { if (auto && xsOn && !document.hidden) setXs((xi + 1) % 3); }, 3200);
  }

  // ── one rAF loop ────────────────────────────────────────────────────────
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0;
    smx = lerp(smx, mx, 0.06); smy = lerp(smy, my, 0.06);
    if (cv && heroOn) { p = calm ? 1 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)); drawLaser(calm ? 0 : now); }
    if (!calm && heroOn) kick();
  }
  kick();

  // ── nav, dock, magnetic, toast ──────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), bk = $('#boeken');
  const onScroll = () => {
    const y = scrollY, Hh = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && bk) { const r = bk.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - Hh * 0.6 && !(r.top < Hh && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) $$('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  });
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 3000); };

  if (!DATA.mix) return;
  // ── price tabs ──────────────────────────────────────────────────────────
  const tabs = $$('[data-tab]');
  const setTab = (id, focus) => tabs.forEach((t) => { const on = t.dataset.tab === id; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $(`#pane-${t.dataset.tab}`).hidden = !on; if (on && focus) t.focus(); });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setTab(t.dataset.tab));
    t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); setTab(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true); } });
  });
  setTab('full');

  // mix & match
  const zoneBoxes = $$('input[name=zone]');
  const zones = () => zoneBoxes.filter((b) => b.checked).map((b) => b.value);
  const mixPrice = () => DATA.mix[zones().length] || 0;
  const drawMix = () => {
    const z = zones(), n = z.length, pr = mixPrice();
    zoneBoxes.forEach((b) => { b.disabled = !b.checked && n >= 6; });
    $$('[data-fig] [data-z]').forEach((s) => s.classList.toggle('on', z.includes(s.dataset.z)));
    $$('[data-tier]').forEach((li) => li.classList.toggle('on', +li.dataset.tier === n));
    $('[data-mix-n]').textContent = `${n} ${n === 1 ? 'zone' : 'zones'}`;
    $('[data-mix-p]').textContent = n < 3 ? `Kies nog ${3 - n} ${3 - n === 1 ? 'zone' : 'zones'} (min. 3)` : `${eur(pr)} per behandeling`;
    $('[data-mix-hint]').textContent = n < 3 ? '' : n >= 6 ? `Maximaal 6 zones. Alles laseren? Full body: 6 behandelingen voor ${eur(DATA.full.price)}.` : `Voeg nog een zone toe voor ${eur(DATA.mix[n + 1] - pr)} extra per behandeling.`;
    render();
  };
  zoneBoxes.forEach((b) => b.addEventListener('change', drawMix));

  // gezicht 5+1
  const faceSel = () => $('input[name=face]:checked')?.value || 'bovenlip';
  const drawFace = () => {
    const F = DATA.face[faceSel()];
    $('[data-deal-was]').textContent = `6 × ${eur(F.p)} = ${eur(F.p * 6)}`;
    $('[data-deal-now]').textContent = `Jij betaalt ${eur(F.p * 5)}`;
    render();
  };
  $$('input[name=face]').forEach((b) => b.addEventListener('change', drawFace));

  // oksels actie: geldig t/m 31-12
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const okselsOn = today <= new Date(`${DATA.oksels.until}T23:59`);
  if (!okselsOn) { $('[data-oksels]').innerHTML = `<b>${eur(DATA.oksels.was)}</b> <span>per behandeling</span>`; $('[data-oksels-note]').textContent = 'De okselactie is afgelopen. Vraag Babet naar de actuele acties.'; }

  // ── booking ─────────────────────────────────────────────────────────────
  const form = $('[data-form="boek"]');
  if (!form) return;
  const el = form.elements;
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (v) => { const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const full = new Set(DATA.fullDays), closed = new Set(DATA.closed);
  let view = new Date(today.getFullYear(), today.getMonth(), 1, 12);
  const grid = $('[data-cal-grid]'), status = $('[data-cal-status]');
  // VOORBEELD: een paar tijden per dag zijn bezet, elke keer dezelfde
  const taken = (v) => { let h = 7; for (const ch of v) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return DATA.slots.filter((_, i) => ((h >> (i * 3)) & 7) < 3); };
  const state = (dt) => { const v = iso(dt); if (dt < today) return 'past'; if (closed.has(dt.getDay())) return 'closed'; if (full.has(v) || taken(v).length >= DATA.slots.length) return 'full'; return 'free'; };
  const drawCal = () => {
    $('[data-cal-title]').textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    $('[data-cal-prev]').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1, 12);
    const first = (new Date(view.getFullYear(), view.getMonth(), 1).getDay() + 6) % 7;
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let h = '';
    for (let i = 0; i < first; i++) h += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const dt = new Date(view.getFullYear(), view.getMonth(), d, 12), v = iso(dt), s = state(dt);
      h += `<button type="button" class="day is-${s}${v === el.date.value ? ' is-pick' : ''}" data-day="${v}"${s === 'past' || s === 'closed' ? ' disabled' : ''} aria-label="${nice(v)}, ${{ past: 'voorbij', closed: 'gesloten', full: 'volgeboekt', free: 'tijden vrij' }[s]}" aria-pressed="${v === el.date.value}">${d}</button>`;
    }
    grid.innerHTML = h;
  };
  const drawSlots = () => {
    const v = el.date.value, box = $('[data-slots]');
    if (!v) { box.innerHTML = '<p class="fine">Kies eerst een dag.</p>'; return; }
    const tk = taken(v);
    box.innerHTML = DATA.slots.map((s) => `<label><input type="radio" name="time" value="${s}"${tk.includes(s) ? ' disabled' : ''}><span>${s}${tk.includes(s) ? '<small>bezet</small>' : ''}</span></label>`).join('');
  };
  const pickDate = (v) => {
    if (state(new Date(`${v}T12:00`)) === 'full') { status.className = 'cal__status is-full'; status.textContent = `${nice(v)} is helaas volgeboekt. Kies een andere dag.`; return; }
    el.date.value = v;
    status.className = 'cal__status is-free';
    status.textContent = `${nice(v)}: er zijn nog tijden vrij. Kies je tijd.`;
    $('[data-picked]').textContent = nice(v); $('[data-picked]').classList.add('is-set');
    drawCal(); drawSlots(); render();
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (b) pickDate(b.dataset.day); });
  $('[data-cal-prev]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1, 12); drawCal(); });
  $('[data-cal-next]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1, 12); drawCal(); });

  const names = (z) => z.map((x) => DATA.zones[x]).join(', ');
  // what the chosen treatment is, in words + price
  const what = (t) => {
    const z = zones(), F = DATA.face[faceSel()];
    if (t === 'intake') return { n: 'Gratis intake + proefbehandeling', d: 'Kennismaken', sum: 'Gratis' };
    if (t === 'full') return { n: 'Full body (6 behandelingen)', d: 'Excl. gezicht', sum: eur(DATA.full.price) };
    if (t === 'mix') return { n: `Mix & Match${z.length ? `, ${z.length} zones` : ''}`, d: z.length ? names(z) : 'Zones nog kiezen', sum: z.length >= 3 ? `${eur(mixPrice())} p.b.` : 'min. 3 zones' };
    if (t === 'face') return { n: `Gezicht: ${F.n.toLowerCase()}`, d: `${eur(F.p)} per behandeling`, sum: `${eur(F.p)} p.b.` };
    return { n: 'Oksels', d: okselsOn ? `${eur(DATA.oksels.now)} p.b. bij 6 behandelingen` : `${eur(DATA.oksels.was)} per behandeling`, sum: eur(okselsOn ? DATA.oksels.now : DATA.oksels.was) + ' p.b.' };
  };
  const msg = () => {
    const f = new FormData(form), T = what(f.get('treat'));
    return ['Hoi BaeLaser! Ik wil graag een afspraak maken.',
      `• Behandeling: ${T.n}`,
      f.get('treat') === 'mix' && zones().length ? `• Zones: ${names(zones())} (${zones().length >= 3 ? `${eur(mixPrice())} per behandeling` : 'nog minimaal 3 kiezen'})` : '',
      f.get('treat') === 'face' ? `• Zone: ${DATA.face[faceSel()].n} (graag met de 5+1 gratis pakketdeal)` : '',
      `• Dag: ${f.get('date') ? `${nice(f.get('date'))}${f.get('time') ? ` om ${f.get('time')}` : ''}` : '(nog kiezen)'}`,
      f.get('tan') ? '• Let op: mijn huid is de afgelopen 4–6 weken gebruind' : '',
      f.get('meld') ? '• Ik heb iets te melden over gezondheid/medicijnen/huid/zwangerschap' : '',
      f.get('notes') ? `• Opmerking: ${f.get('notes')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
    ].filter(Boolean).join('\n');
  };
  function render() {
    const f = new FormData(form), t = f.get('treat'), T = what(t);
    $('[data-t-what]').textContent = T.n;
    $('[data-t-when]').textContent = f.get('date') ? `${nice(f.get('date'))}${f.get('time') ? ` · ${f.get('time')}` : ''}` : 'Nog geen dag';
    $('[data-t-sum]').textContent = T.sum;
    const note = $('[data-pick-note]');
    note.innerHTML = t === 'mix' ? (zones().length ? `Jouw zones: <b>${names(zones())}</b>` : 'Kies je zones bij <a href="#prijzen" data-goto="mix">Prijzen → Mix &amp; Match</a>.')
      : t === 'face' ? `Zone: <b>${DATA.face[faceSel()].n}</b> · <a href="#prijzen" data-goto="face">wijzigen</a>` : T.d;
    const w = [];
    if (f.get('tan')) w.push('Let op: met een gebruinde huid kan de behandeling niet doorgaan. Kies een dag minstens 4–6 weken na zon, zonnebank of spray tan, of overleg eerst met Babet.');
    if (f.get('meld')) w.push('Fijn dat je het meldt. Zet het kort in je opmerking: Babet bekijkt samen met jou of laseren veilig kan.');
    const warn = $('[data-warn]'); warn.textContent = w.join(' '); warn.classList.toggle('show', !!w.length);
    $('[data-preview]', form).textContent = msg();
  }
  form.addEventListener('click', (e) => { const a = e.target.closest('[data-goto]'); if (a) setTab(a.dataset.goto); });
  $$('[data-book]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.book, r = $(`input[name=treat][value="${t}"]`, form); if (r) r.checked = true; render();
    say(`${what(t).n} staat in je afspraak`);
    bk.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  }));
  form.addEventListener('change', render);
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), probs = [], f = new FormData(form);
    if (f.get('treat') === 'mix' && zones().length < 3) probs.push('minimaal 3 zones bij Mix & Match');
    if (!f.get('date')) probs.push('een dag');
    else if (!f.get('time')) probs.push('een tijd');
    if (!el.name.value.trim()) { el.name.setAttribute('aria-invalid', 'true'); probs.push('je naam'); }
    if (el.phone.value.replace(/\D/g, '').length < 10) { el.phone.setAttribute('aria-invalid', 'true'); probs.push('je telefoonnummer'); }
    err.textContent = probs.length ? `Nog nodig: ${probs.join(', ')}.` : '';
    if (probs.length) return;
    const text = msg();
    if (e.submitter?.dataset.via !== 'ig' && form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say('WhatsApp opent met je afspraak'); return; }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? 'Afspraak gekopieerd. Plak hem in de Instagram-chat en verstuur.' : 'Instagram opent. Kopieer je bericht hierboven en plak het in de chat.');
  });
  drawCal(); drawMix(); drawFace(); drawBA(); render();
})();
