// Pretty Faces: all interaction, no libraries.
// Hero: a line-art eye in 3D (like her logo). While you scroll the lash set changes:
// classic → hybrid/whispy → volume → lashlift. Prices with calculators, actions, 3D coverflow, booking via Instagram DM.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#pf-data')?.textContent || '{}');
  const eur = (n) => `€${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}`;

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  let mx = 0, my = 0, smx = 0, smy = 0;
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

  // ── hero: 3D line-art eye ───────────────────────────────────────────────
  const hero = $('[data-hero]'), cv = $('[data-eye]'), ctx = cv?.getContext('2d');
  const STY = ['classic', 'hybrid', 'volume', 'lift'];
  const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const R = rng(5), N = 34;
  const pts = Array.from({ length: N }, (_, i) => ({ t: 0.04 + (i / (N - 1)) * 0.92 + (R() - 0.5) * 0.008, j: R(), j2: R(), j3: R() }));
  const R2 = rng(11);
  const brow = Array.from({ length: 170 }, () => ({ u: Math.pow(R2(), 0.85), v: R2() * 2 - 1, l: 0.05 + R2() * 0.05, a: (R2() - 0.5) * 0.4 }));
  let W = 0, H = 0, dpr = 1, heroOn = true, p = 0, manual = -1, shown = '', t0 = 0;
  const size = () => { if (!cv) return; dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  size(); addEventListener('resize', () => { size(); kick(); });
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  const chips = $$('[data-styles] li');

  function drawEye(now) {
    if (!ctx || !W) return;
    if (!t0) t0 = now;
    const wide = W > 900, grow = calm ? 1 : ss(0, 1600, now - t0);
    const cx = wide ? W * 0.72 : W * 0.5, cy = wide ? H * 0.52 : H * 0.64, S = wide ? Math.min(W * 0.2, H * 0.36) : Math.min(W * 0.4, H * 0.15);
    const k = manual >= 0 ? manual : p * 3, i = Math.min(3, Math.floor(k)), f = i >= 3 ? 0 : ss(0.55, 1, k - i);
    const cur = STY[f > 0.5 ? i + 1 : i];
    if (cur !== shown) { shown = cur; cv.dataset.style = cur; chips.forEach((c) => c.classList.toggle('on', c.dataset.style === cur)); }
    const ry = -0.35 + smx * 0.5 + (calm ? 0 : Math.sin(now * 0.0004) * 0.08), rx = 0.12 + smy * 0.25;
    const cyw = Math.cos(ry), syw = Math.sin(ry), cxp = Math.cos(rx), sxp = Math.sin(rx), D = 4;
    const P = (x, y, z) => { const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw; const y2 = y * cxp - z1 * sxp, z2 = y * sxp + z1 * cxp; const q = D / (D - z2); return [cx + x1 * S * q, cy + y2 * S * q, q]; };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // soft light
    const g = ctx.createRadialGradient(cx, cy - S * 0.2, 0, cx, cy - S * 0.2, S * 1.8); g.addColorStop(0, 'rgba(233,220,201,.13)'); g.addColorStop(1, 'rgba(233,220,201,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'round';
    // brow
    const bc = (u) => { const pk = 0.66; const y = u < pk ? -0.56 - 0.24 * Math.sin((u / pk) * Math.PI / 2) : -0.8 + 0.26 * (1 - Math.cos(((u - pk) / (1 - pk)) * Math.PI / 2)); return [lerp(-1, 1.08, u), y, 0.3 * Math.sin(Math.PI * u)]; };
    for (const h of brow) {
      if (h.u > grow * 1.05) continue;
      const [bx, by, bz] = bc(h.u), w = 0.085 * Math.pow(1 - h.u, 0.6) + 0.014;
      const [nx, ny] = bc(Math.min(1, h.u + 0.02)), ang = Math.atan2(ny - by, nx - bx);
      const dirA = h.u < 0.18 ? lerp(-1.35, ang - 0.25, h.u / 0.18) : ang - 0.2;
      const x0 = bx, y0 = by + h.v * w, a = dirA + h.a;
      const [px, py] = P(x0, y0, bz), [qx, qy, q] = P(x0 + Math.cos(a) * h.l, y0 + Math.sin(a) * h.l, bz);
      ctx.strokeStyle = `rgba(233,220,201,${0.35 + 0.35 * (1 - Math.abs(h.v))})`; ctx.lineWidth = 1.1 * q;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke();
    }
    // lid (closed eye)
    const lid = (t) => [lerp(-1, 1, t), 0.27 * Math.sin(Math.PI * t) - 0.06 * t, 0.5 * Math.sin(Math.PI * t)];
    ctx.strokeStyle = 'rgba(244,236,226,.95)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); for (let s = 0; s <= 40; s++) { const t = (s / 40) * grow, [a, b] = P(...lid(t)); s ? ctx.lineTo(a, b) : ctx.moveTo(a, b); } ctx.stroke();
    // lashes
    const lash = (style, alpha) => {
      if (alpha <= 0.01) return;
      for (const pt of pts) {
        if (pt.t > grow) continue;
        const [bx, by, bz] = lid(pt.t), m = Math.sin(Math.PI * pt.t);
                const base = (0.55 + 0.45 * Math.pow(m, 0.6)) * (0.82 + 0.3 * pt.t);
        const draw = (ang, L, curl, wdt, a) => {
          // 2D lash on the projected lid: along the lid normal, fanned out, sweeping to the outer corner; curl turns the tip back up
          const [x0, y0, q] = P(bx, by, bz), [ax, ay] = P(...lid(Math.max(0, pt.t - 0.01))), [cx2, cy2] = P(...lid(Math.min(1, pt.t + 0.01)));
          let tx = cx2 - ax, ty = cy2 - ay; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
          const nx = -ty, ny = tx, c = Math.cos(-ang), sn = Math.sin(-ang);
          const dx = nx * c - ny * sn, dy = nx * sn + ny * c, len = L * S * q;
          const x1 = x0 + dx * len * 0.7, y1 = y0 + dy * len * 0.7;
          const x2 = x0 + dx * len * (1 - curl * 0.45) + tx * len * (0.18 + curl * 0.5), y2 = y0 + dy * len * (1 - curl * 0.45) + ty * len * (0.18 + curl * 0.5);
          ctx.strokeStyle = `rgba(244,236,226,${a * alpha})`; ctx.lineWidth = wdt * q;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke();
        };
        const tilt = (pt.t - 0.5) * 0.9 + (pt.j3 - 0.5) * 0.06, v = 0.92 + pt.j2 * 0.16;
        if (style === 'classic') draw(tilt, 0.34 * base * v, 0.22, 1.6, 0.9);
        else if (style === 'hybrid') {
          draw(tilt, 0.32 * base * v, 0.22, 1.3, 0.8);
          draw(tilt - 0.1, 0.28 * base * v, 0.22, 0.7, 0.5); draw(tilt + 0.1, 0.29 * base * v, 0.22, 0.7, 0.5);
          if (pt.j < 0.3) draw(tilt + 0.02, 0.47 * base, 0.2, 2, 0.95);
        } else if (style === 'volume') {
          for (let f2 = -2; f2 <= 2; f2++) draw(tilt + f2 * 0.07, 0.36 * base * v * (1 - Math.abs(f2) * 0.05), 0.24, 0.75, 0.6);
        } else {
          const L = (0.2 + pt.j2 * 0.06) * base;
          draw(tilt * 0.8, L * 1.15, 0.6, 1.3, 0.85);
        }
      }
    };
    lash(STY[i], 1 - f); if (f > 0) lash(STY[i + 1], f);
  }
  $$('[data-goto-style]').forEach((b) => b.addEventListener('click', () => {
    const n = +b.dataset.gotoStyle;
    if (calm) { manual = n; kick(); return; }
    scrollTo({ top: (n / 3) * (hero.offsetHeight - innerHeight) * 0.98, behavior: 'smooth' });
  }));

  // ── one rAF loop ────────────────────────────────────────────────────────
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0;
    smx = lerp(smx, mx, 0.06); smy = lerp(smy, my, 0.06);
    if (cv && heroOn) { p = calm ? 0 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)); drawEye(now); }
    if (!calm && heroOn) kick();
  }
  kick();

  // ── nav, dock, tilt, magnetic, toast ────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), bk = $('#boeken');
  const onScroll = () => {
    const y = scrollY, Hh = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && bk) { const r = bk.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - Hh * 0.6 && !(r.top < Hh && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(1200px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 7}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -7}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 3200); };

  if (!DATA.ext) return;
  const today = new Date(); today.setHours(12, 0, 0, 0);
  // acties with an end date disappear by themselves
  $$('[data-until]').forEach((a) => { if (today > new Date(`${a.dataset.until}T23:59`)) a.remove(); });

  // ── price tabs + calculators ────────────────────────────────────────────
  const tabs = $$('[data-tab]');
  const setTab = (id, focus) => tabs.forEach((t) => { const on = t.dataset.tab === id; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $(`#pane-${t.dataset.tab}`).hidden = !on; if (on && focus) t.focus(); });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setTab(t.dataset.tab));
    t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); setTab(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true); } });
  });
  $$('[data-goto-tab]').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.gotoTab, true)));
  setTab('ext');

  // what a selection is, in words + price
  const sel = { cat: 'ext', ext: 'classic', when: 'set', lift: 'lashlift', brows: 'browstyling', combi: 'browstyling' };
  const what = (s = sel) => {
    if (s.cat === 'ext') {
      const E = DATA.ext[s.ext], fresh = s.when === 'set' || s.when === '4+';
      return { n: `${E.n}${fresh ? ', nieuwe set' : `, bijvullen na ${s.when} weken`}`, p: fresh ? E.set : E.fill[s.when] };
    }
    if (s.cat === 'lift') return { n: DATA.lift[s.lift].n, p: DATA.lift[s.lift].p };
    if (s.cat === 'brows') return { n: DATA.brows[s.brows].n, p: DATA.brows[s.brows].p };
    return { n: DATA.combi[s.combi].n, p: DATA.combi[s.combi].p };
  };
  const drawExt = () => {
    sel.ext = $('input[name=ext]:checked').value; sel.when = $('input[name=when]:checked').value;
    const W2 = what({ ...sel, cat: 'ext' });
    $('[data-ext-what]').textContent = W2.n; $('[data-ext-price]').textContent = eur(W2.p);
    $$('[data-row]').forEach((r) => r.classList.toggle('on', r.dataset.row === sel.ext));
    $('[data-ext-note]').classList.toggle('hl', sel.when === '4+');
  };
  const drawCombi = () => {
    sel.combi = $('input[name=combi]:checked').value;
    const C = DATA.combi[sel.combi];
    $('[data-combi-what]').textContent = C.n; $('[data-combi-price]').textContent = eur(C.p);
    $$('[data-combi-row]').forEach((r) => r.classList.toggle('on', r.dataset.combiRow === sel.combi));
  };
  $$('input[name=ext], input[name=when]').forEach((b) => b.addEventListener('change', drawExt));
  $$('input[name=combi]').forEach((b) => b.addEventListener('change', drawCombi));
  drawExt(); drawCombi();

  // ── 3D coverflow ────────────────────────────────────────────────────────
  const flow = $('[data-flow]');
  if (flow) {
    const all = $$('.card', flow);
    let list = all, at = 0;
    const draw = () => {
      const n = list.length;
      all.forEach((c) => { if (!list.includes(c)) { c.hidden = true; c.classList.remove('is-c'); } });
      list.forEach((c, i) => {
        let o = i - at; if (o > n / 2) o -= n; if (o < -n / 2) o += n;
        const a = Math.abs(o);
        c.hidden = a > 3; c.classList.toggle('is-c', o === 0);
        c.style.setProperty('--o', o); c.style.setProperty('--a', a); c.style.zIndex = 10 - a;
        $('button', c).tabIndex = o === 0 ? 0 : -1;
        $('button', c).setAttribute('aria-hidden', a > 1);
      });
      flow.dataset.at = list[at]?.dataset.i ?? '';
      $('[data-flow-n]').textContent = `${at + 1} / ${n}`;
    };
    const go = (d) => { at = (at + d + list.length) % list.length; draw(); };
    $('[data-flow-prev]').onclick = () => go(-1); $('[data-flow-next]').onclick = () => go(1);
    flow.addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c && !c.classList.contains('is-c')) { at = list.indexOf(c); draw(); } });
    flow.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
    let sx = null;
    flow.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    flow.addEventListener('pointerup', (e) => { if (sx != null && Math.abs(e.clientX - sx) > 40) go(e.clientX < sx ? 1 : -1); sx = null; });
    $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
      $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      list = b.dataset.filter === 'all' ? all : all.filter((c) => c.dataset.k === b.dataset.filter); at = 0; draw();
    }));
    draw();
  }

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

  // treatment options per category
  const radios = (name, items, cur) => items.map(([v, n, s]) => `<label><input type="radio" name="${name}" value="${v}"${v === cur ? ' checked' : ''}><span><b>${n}</b>${s ? `<small>${s}</small>` : ''}</span></label>`).join('');
  const drawOpts = () => {
    const box = $('[data-opts]');
    if (sel.cat === 'ext') box.innerHTML = `<div class="opts__g">${radios('bext', Object.values(DATA.ext).map((e) => [e.id, e.n, `set ${eur(e.set)}`]), sel.ext)}</div><div class="opts__g opts__g--when">${radios('bwhen', [['set', 'Nieuwe set'], ['2', 'Bijvullen 2 wk'], ['3', 'Bijvullen 3 wk'], ['4', 'Bijvullen 4 wk']], sel.when === '4+' ? 'set' : sel.when)}</div>`;
    if (sel.cat === 'lift') box.innerHTML = `<div class="opts__g">${radios('blift', Object.entries(DATA.lift).map(([id, x]) => [id, x.n, eur(x.p)]), sel.lift)}</div>`;
    if (sel.cat === 'brows') box.innerHTML = `<div class="opts__g">${radios('bbrows', Object.entries(DATA.brows).map(([id, x]) => [id, x.n, eur(x.p)]), sel.brows)}</div>`;
    if (sel.cat === 'combi') box.innerHTML = `<div class="opts__g">${radios('bcombi', Object.entries(DATA.combi).map(([id, x]) => [id, x.n, eur(x.p)]), sel.combi)}</div>`;
    if (sel.when === '4+') sel.when = 'set';
    $(`input[name=cat][value=${sel.cat}]`, form).checked = true;
  };
  const msg = () => {
    const f = new FormData(form), T = what();
    return ['Hoi Pretty Faces! Ik wil graag een afspraak maken.',
      `• Behandeling: ${T.n} (${eur(T.p)})`,
      f.get('duo') ? `• Beauty Date (2 personen deal) met ${f.get('name2') || '(naam)'}${f.get('treat2') ? `: ${f.get('treat2')}` : ''}` : '',
      `• Dag: ${f.get('date') ? `${nice(f.get('date'))}${f.get('time') ? ` om ${f.get('time')}` : ''}` : '(nog kiezen)'}`,
      f.get('allergy') ? `• Graag melden: ${f.get('allergyText') || 'allergie/gezondheid, licht ik toe'}` : '',
      f.get('notes') ? `• Opmerking: ${f.get('notes')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
    ].filter(Boolean).join('\n');
  };
  function render() {
    const f = new FormData(form), T = what();
    $('[data-duo-box]').hidden = !f.get('duo');
    $('[data-allergy-box]').hidden = !f.get('allergy');
    $('[data-t-what]').textContent = T.n + (f.get('duo') ? ' + Beauty Date' : '');
    $('[data-t-when]').textContent = f.get('date') ? `${nice(f.get('date'))}${f.get('time') ? ` · ${f.get('time')}` : ''}` : 'Nog geen dag';
    $('[data-t-sum]').textContent = eur(T.p);
    $('[data-preview]', form).textContent = msg();
  }
  form.addEventListener('change', (e) => {
    const n = e.target.name;
    if (n === 'cat') { sel.cat = e.target.value; drawOpts(); }
    if (n === 'bext') sel.ext = e.target.value; if (n === 'bwhen') sel.when = e.target.value;
    if (n === 'blift') sel.lift = e.target.value; if (n === 'bbrows') sel.brows = e.target.value; if (n === 'bcombi') sel.combi = e.target.value;
    render();
  });
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  const toBook = (m) => { drawOpts(); render(); say(m); bk.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };
  $$('[data-book]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.book;
    if (t === 'ext') { sel.cat = 'ext'; drawExt(); }
    else if (t === 'combi') { sel.cat = 'combi'; drawCombi(); }
    else if (DATA.lift[t]) { sel.cat = 'lift'; sel.lift = t; }
    else { sel.cat = 'brows'; sel.brows = t; }
    toBook(`${what().n} staat in je afspraak`);
  }));
  $$('[data-duo]').forEach((b) => b.addEventListener('click', () => { el.duo.checked = true; toBook('Beauty Date staat aan: vul ook de naam van je date in'); }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), probs = [], f = new FormData(form);
    if (!f.get('date')) probs.push('een dag');
    else if (!f.get('time')) probs.push('een tijd');
    if (!el.name.value.trim()) { el.name.setAttribute('aria-invalid', 'true'); probs.push('je naam'); }
    if (el.phone.value.replace(/\D/g, '').length < 10) { el.phone.setAttribute('aria-invalid', 'true'); probs.push('je telefoonnummer'); }
    if (f.get('duo') && !el.name2.value.trim()) { el.name2.setAttribute('aria-invalid', 'true'); probs.push('de naam van je date'); }
    if (!f.get('policy')) probs.push('akkoord met het salonbeleid');
    err.textContent = probs.length ? `Nog nodig: ${probs.join(', ')}.` : '';
    if (probs.length) return;
    const text = msg();
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    if (e.submitter?.dataset.via === 'copy') { say(copied ? 'Bericht gekopieerd. Plak het in de chat met @prettyfaces.nl.' : 'Kopiëren lukte niet. Selecteer je bericht hierboven.'); return; }
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? 'Afspraak gekopieerd. Plak hem in de Instagram-chat en verstuur.' : 'Instagram opent. Kopieer je bericht hierboven en plak het in de chat.');
  });
  drawCal(); drawOpts(); render();
})();
