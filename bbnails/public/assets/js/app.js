// bbnails.nl: all interaction, no libraries.
// Hero: ten 3D nail tips float in a ring and drop into a press-on set while you scroll.
// Price list → booking, press-on configurator, filtered work wall, and the nail date booking.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#bb-data')?.textContent || '{}');

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  let mx = 0, my = 0;
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

  // ── hero: 3D nail tips ─────────────────────────────────────────────────
  const hero = $('[data-hero]'), cv = $('[data-tips]'), setLbl = $('[data-set-lbl]');
  const ctx = cv?.getContext('2d');
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const PAL = [['#fbe9e4', 0], ['#f7c6c0', 0], ['#eec3ab', 0], ['#f8d8d0', 1], ['#f6d4cc', 2], ['#9b2536', 0], ['#fcf1ec', 1], ['#f2b9b3', 0], ['#e6b69c', 0], ['#f6d0c8', 1]].map(([c, tip]) => ({ c: hex(c), tip }));
  const SET = hex('#f8d2cb'); // the set: soft pink with a white french tip
  const SIZE = [0.78, 0.92, 1, 0.94, 0.72];
  const rot = (v, rx, ry, rz) => {
    let [x, y, z] = v;
    [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
    [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
    [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
    return [x, y, z];
  };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let W = 0, H = 0, dpr = 1, heroOn = true, p = 0;
  const size = () => { if (!cv) return; dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  const nailPath = (c) => {
    c.beginPath();
    c.moveTo(-1, 0.62); c.bezierCurveTo(-1, 1.06, 1, 1.06, 1, 0.62);
    c.lineTo(1, -0.7); c.bezierCurveTo(1, -1.08, -1, -1.08, -1, -0.7); c.closePath();
  };
  const drawTips = (now) => {
    const t = now / 1000, mob = W < 900, s = Math.min(W, mob ? H * 0.9 : H);
    const cx = mob ? W * 0.5 : W * 0.7, cy = mob ? H * 0.27 : H * 0.5;
    const f = s * 1.6, R = s * (mob ? 0.34 : 0.34);
    const nailW = s * (mob ? 0.05 : 0.044), nailH = s * (mob ? 0.09 : 0.08);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // the card the set lands on
    const ca = ss(0.25, 0.55, p), cw = s * (mob ? 0.9 : 0.72), ch = s * (mob ? 0.62 : 0.5);
    if (ca > 0.01) {
      ctx.save(); ctx.globalAlpha = ca; ctx.translate(cx, cy + (1 - ca) * 30);
      ctx.shadowColor = 'rgba(90,60,40,.22)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 24;
      ctx.fillStyle = '#fbf6f0'; ctx.beginPath(); ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 22); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(184,145,90,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(-cw / 2 + 10, -ch / 2 + 10, cw - 20, ch - 20, 16); ctx.stroke();
      ctx.restore();
    }
    const list = PAL.map((n, i) => {
      const q = calm ? 1 : ss(0.12 + i * 0.025, 0.5 + i * 0.025, p);
      const a = (i / PAL.length) * Math.PI * 2 + t * 0.35;
      // ring pose
      const rp = [Math.sin(a) * R, Math.sin(t * 1.3 + i) * s * 0.02 + Math.cos(a) * R * 0.18, Math.cos(a) * R];
      const rr = [0.18 + Math.sin(t + i) * 0.12, Math.sin(a) * 0.55, Math.PI + Math.sin(i * 2.1 + t * 0.4) * 0.7];
      // set pose: two rows of five, tips up
      const col = i % 5, row = Math.floor(i / 5), sc = SIZE[col];
      const sp = [(col - 2) * cw * 0.18, (row - 0.5) * ch * 0.46 + (1 - sc) * nailH, 0];
      const sr = [my * 0.3, mx * 0.5, Math.PI];
      const pos = sp.map((v, k) => lerp(rp[k], v, q));
      const ang = sr.map((v, k) => lerp(k === 1 ? rr[k] : rr[k], v, q));
      ang[1] += mx * 0.4 * (1 - q);
      const k = lerp(1, sc, q);
      const col3 = n.c.map((v, j) => Math.round(lerp(v, SET[j], q)));
      return { pos, ang, k, col: col3, tip: lerp(n.tip ? 1 : 0, 1, q), red: n.tip === 2 ? 1 - q : 0 };
    }).sort((a, b) => b.pos[2] - a.pos[2]);
    for (const n of list) {
      const P = (v) => { const z = v[2] + f; return [cx + (v[0] * f) / z, cy + (v[1] * f) / z]; };
      const u = rot([nailW * n.k, 0, 0], ...n.ang), v = rot([0, nailH * n.k, 0], ...n.ang);
      const c0 = P(n.pos), cu = P(n.pos.map((x, j) => x + u[j])), cvv = P(n.pos.map((x, j) => x + v[j]));
      const nz = u[0] * v[1] - u[1] * v[0]; // facing
      const N = rot([0, 0, -1], ...n.ang), lit = clamp(0.86 + 0.2 * (N[0] * -0.4 + N[1] * -0.5 + Math.abs(N[2]) * 0.75), 0.7, 1.04);
      ctx.setTransform(dpr * (cu[0] - c0[0]), dpr * (cu[1] - c0[1]), dpr * (cvv[0] - c0[0]), dpr * (cvv[1] - c0[1]), dpr * c0[0], dpr * c0[1]);
      if (Math.abs(nz) < 1e-6) continue;
      const [r, g, b] = n.col;
      const shade = (m) => `rgb(${Math.round(r * m)},${Math.round(g * m)},${Math.round(b * m)})`;
      nailPath(ctx);
      const gr = ctx.createLinearGradient(-1, 0, 1, 0);
      gr.addColorStop(0, shade(lit * 0.82)); gr.addColorStop(0.45, shade(Math.min(1.08, lit * 1.05))); gr.addColorStop(1, shade(lit * 0.78));
      ctx.fillStyle = gr; ctx.fill();
      ctx.save(); ctx.clip();
      if (n.tip > 0.02) { // french tip with a smile line
        ctx.globalAlpha = n.tip;
        ctx.fillStyle = n.red > 0.5 ? '#c6283a' : `rgb(${Math.round(250 * lit)},${Math.round(246 * lit)},${Math.round(243 * lit)})`;
        ctx.beginPath(); ctx.moveTo(-1.1, 0.42); ctx.quadraticCurveTo(0, 0.78, 1.1, 0.42); ctx.lineTo(1.1, 1.2); ctx.lineTo(-1.1, 1.2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      // cuticle shadow and gloss streak
      const cg = ctx.createLinearGradient(0, -1, 0, -0.4); cg.addColorStop(0, 'rgba(120,70,60,.22)'); cg.addColorStop(1, 'rgba(120,70,60,0)');
      ctx.fillStyle = cg; ctx.fillRect(-1.2, -1.2, 2.4, 0.9);
      const gx = clamp(-0.35 + N[0] * 0.8, -0.6, 0.6);
      ctx.globalAlpha = 0.55 * lit; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(gx, -0.1, 0.13, 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.lineWidth = 0.035; ctx.strokeStyle = 'rgba(120,80,60,.18)'; nailPath(ctx); ctx.stroke();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sq = ss(0.55, 0.75, p);
    if (setLbl) { setLbl.style.opacity = sq.toFixed(2); setLbl.style.left = `${cx}px`; setLbl.style.top = `${cy + ch / 2 + 18}px`; }
    cv.dataset.set = ss(0.12, 0.75, p).toFixed(2);
  };
  if (cv) { size(); addEventListener('resize', () => { size(); kick(); }); }
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0;
    if (cv && heroOn) { p = calm ? 0.3 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)); drawTips(calm ? 0 : now); }
    if (!calm && heroOn) kick();
  }
  kick();
  if (calm) addEventListener('scroll', kick, { passive: true });

  // ── nav, dock, tilt ─────────────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), bk = $('#boek');
  const onScroll = () => {
    const y = scrollY, Hh = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && bk) { const r = bk.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - Hh * 0.5 && !(r.top < Hh && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(1000px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 6}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -6}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2800); };

  // ── work wall: filters + lightbox ───────────────────────────────────────
  const wall = $('[data-wall]'), lb = $('[data-lightbox]');
  let shown = $$('li', wall || document.createElement('ul')), at = 0;
  $$('[data-f]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    shown = [];
    $$('li', wall).forEach((li) => { const on = b.dataset.f === 'alle' || li.dataset.cat === b.dataset.f; li.hidden = !on; if (on) { shown.push(li); li.classList.add('in'); } });
  }));
  const show = () => { const btn = $('button', shown[at]), im = $('[data-lb-img]', lb); im.src = btn.dataset.zoom; im.alt = btn.dataset.label; $('[data-lb-cap]', lb).textContent = `${btn.dataset.label} · ${at + 1} / ${shown.length}`; };
  const step = (d) => { at = (at + d + shown.length) % shown.length; show(); };
  if (wall && lb) {
    $$('li', wall).forEach((li) => $('button', li).addEventListener('click', () => { at = shown.indexOf(li); show(); lb.showModal(); }));
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── press-on configurator ───────────────────────────────────────────────
  const cfg = $('[data-cfg]'), kit = $('[data-kit-svg]');
  const cfgVal = () => { const g = (n) => $(`input[name=${n}]:checked`, cfg)?.value; return { shape: g('shape'), color: g('color'), length: g('length'), mani: $('input[name=mani]', cfg).checked }; };
  const cfgText = () => { const c = cfgVal(); return `${DATA.shapes[c.shape]} · ${DATA.colors[c.color].l} · ${c.length === 'kort' ? 'Kort' : 'Medium'}`; };
  const drawKit = () => {
    if (!cfg) return;
    const c = cfgVal(), col = DATA.colors[c.color], long = c.length === 'medium' ? 1.22 : 1;
    $$('g', kit).forEach((g) => {
      $$('path', g).forEach((pth) => { if (!pth.classList.contains('kit__gloss')) pth.setAttribute('d', DATA.paths[c.shape]); pth.setAttribute('transform', `translate(0 ${(78 * (1 - long)).toFixed(1)}) scale(1 ${long})`); });
      $('.kit__base', g).style.fill = c.color === 'french' || c.color === 'red' ? '#f4d6cf' : col.c;
      const tip = $('.kit__tip', g); tip.style.display = c.color === 'french' || c.color === 'red' ? '' : 'none'; tip.style.fill = c.color === 'red' ? '#c6283a' : '#fbf8f5';
    });
    kit.dataset.shape = c.shape; kit.dataset.color = c.color;
    $('[data-kit-lbl]').textContent = cfgText();
  };
  cfg?.addEventListener('change', drawKit); drawKit();

  // ── booking ─────────────────────────────────────────────────────────────
  const form = $('[data-form="boek"]');
  if (!form) return;
  const el = form.elements;
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (v) => { const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const full = new Set(DATA.full), closed = new Set(DATA.closed);
  const today = new Date(); today.setHours(12, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1, 12);
  const grid = $('[data-cal-grid]'), status = $('[data-cal-status]');
  // EXAMPLE: a few times per day are taken, the same every visit
  const taken = (v) => { let h = 0; for (const ch of v) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return DATA.slots.filter((_, i) => ((h >> (i * 3)) & 7) < 3); };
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
      const label = `${nice(v)}, ${{ past: 'voorbij', closed: 'gesloten', full: 'volgeboekt', free: 'vrij' }[s]}`;
      h += `<button type="button" class="day is-${s}${v === el.date.value ? ' is-pick' : ''}" data-day="${v}"${s === 'past' || s === 'closed' ? ' disabled' : ''} aria-label="${label}" aria-pressed="${v === el.date.value}">${d}</button>`;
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
    const dt = new Date(`${v}T12:00`);
    if (state(dt) === 'full') { status.className = 'cal__status is-full'; status.textContent = `${nice(v)} is helaas volgeboekt. Kies een andere dag.`; return; }
    el.date.value = v;
    status.className = 'cal__status is-free';
    status.textContent = `${nice(v)}: er zijn nog tijden vrij. Kies je tijd.`;
    $('[data-picked]').textContent = nice(v); $('[data-picked]').classList.add('is-set');
    drawCal(); drawSlots(); render();
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (b) pickDate(b.dataset.day); });
  $('[data-cal-prev]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1, 12); drawCal(); });
  $('[data-cal-next]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1, 12); drawCal(); });

  const art = () => +el.art.value;
  $$('[data-art]').forEach((b) => b.addEventListener('click', () => { el.art.value = clamp(art() + +b.dataset.art, 0, 10); $('[data-art-n]').textContent = el.art.value; render(); }));
  let pressCfg = '';
  const calc = () => {
    const f = new FormData(form), T = DATA.t[f.get('treat')], R = DATA.rem[f.get('removal')];
    const extra = (R?.p || 0) + art();
    return { T, R, extra, sum: T.p == null ? null : T.p + extra };
  };
  const msg = () => {
    const f = new FormData(form), { T, R, sum, extra } = calc();
    return ['Hoi! Ik wil graag een nail date boeken.',
      `• Behandeling: ${T.n}${T.p ? ` (€${T.p})` : ''}`,
      f.get('treat') === 'press' && pressCfg ? `• Press-ons: ${pressCfg}` : '',
      R ? `• ${R.n} (€${R.p})` : '',
      art() ? `• Nail art: ${art()} ${art() === 1 ? 'nagel' : 'nagels'} (€${art()})` : '',
      `• Datum: ${f.get('date') ? `${nice(f.get('date'))}${f.get('time') ? ` om ${f.get('time')}` : ''}` : '(nog kiezen)'}`,
      sum != null ? `• Totaal: €${sum}` : `• Prijs press-ons op aanvraag${extra ? ` (+ €${extra} extra's)` : ''}`,
      f.get('notes') ? `• Wensen: ${f.get('notes')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
    ].filter(Boolean).join('\n');
  };
  const render = () => {
    const f = new FormData(form), { T, R, sum, extra } = calc();
    $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === f.get('treat')));
    const hint = $('[data-press-cfg]'); hint.hidden = f.get('treat') !== 'press';
    hint.textContent = pressCfg ? `Jouw press-on set: ${pressCfg}. Tijdens de pasafspraak bepalen we samen de maat.` : 'Stel je set samen bij Press-ons hierboven, of bespreek het tijdens de pasafspraak.';
    $('[data-t-what]').textContent = [T.n, R && R.n, art() && `nail art ×${art()}`].filter(Boolean).join(' + ');
    $('[data-t-when]').textContent = f.get('date') ? `${nice(f.get('date'))}${f.get('time') ? ` · ${f.get('time')}` : ''}` : 'Nog geen datum';
    $('[data-t-sum]').textContent = sum != null ? `€${sum}` : extra ? `op aanvraag + €${extra}` : 'op aanvraag';
    $('[data-preview]', form).textContent = msg();
  };
  const setTreat = (id) => { const r = $(`input[name=treat][value="${id}"]`, form); if (r) r.checked = true; render(); };
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    setTreat(b.dataset.pick); say(`${DATA.t[b.dataset.pick].n} staat in je boeking`);
    bk.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  }));
  $('[data-order]')?.addEventListener('click', () => {
    pressCfg = `${cfgText()}${cfgVal().mani ? ' · met manicure vooraf' : ''}`;
    setTreat('press'); say('Press-on pasafspraak staat in je boeking');
    bk.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  });
  form.addEventListener('change', render);
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), probs = [], f = new FormData(form);
    if (!f.get('date')) probs.push('een datum');
    else if (!f.get('time')) probs.push('een tijd');
    if (!el.name.value.trim()) { el.name.setAttribute('aria-invalid', 'true'); probs.push('je naam'); }
    if (el.phone.value.replace(/\D/g, '').length < 10) { el.phone.setAttribute('aria-invalid', 'true'); probs.push('je telefoonnummer'); }
    err.textContent = probs.length ? `Nog nodig: ${probs.join(', ')}.` : '';
    if (probs.length) return;
    const text = msg();
    if (form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say('WhatsApp opent met je boeking'); return; }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? 'Boeking gekopieerd. Plak hem in de Instagram-chat en verstuur.' : 'Instagram opent. Kopieer je bericht hierboven en plak het in de chat.');
  });
  drawCal(); render();
})();
