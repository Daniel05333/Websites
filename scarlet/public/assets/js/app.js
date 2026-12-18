// Socials by Scarlet: all interaction, no libraries.
// 3D iPhone on a gimbal that rolls while you scroll, a 3D reel deck,
// availability calendar with Christmas Mini Reel slots, and the booking request.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#sc-data')?.textContent || '{}');

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  let mx = 0, my = 0;
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  const t0 = performance.now();

  // ── hero: 3D iPhone on a gimbal ─────────────────────────────────────────
  const hero = $('[data-hero]'), rig = $('[data-rig]'), phone = $('[data-phone]');
  const screens = $$('[data-screen]'), tc = $('[data-tc]'), bar = $('[data-bar]');
  let heroOn = true, ry = 0, rx = 0, cur = 0;
  const drawRig = (now) => {
    const t = Math.max(0, now - t0) / 1000, p = calm ? 0 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
    // scroll: front → full turn showing the burgundy back → front again, then tilt down to "film"
    const turn = ss(0.05, 0.75, p) * 360;
    ry = lerp(ry, -18 + turn + mx * 22 + (calm ? 0 : Math.sin(t * 0.6) * 4), 0.1);
    rx = lerp(rx, 3 - my * 10 + ss(0.75, 1, p) * 4, 0.1);
    phone.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    rig.style.setProperty('--arm', `${(Math.sin(ry * Math.PI / 180) * 6).toFixed(1)}deg`);
    // screen: new shot every 2.4 s, or each quarter of the scroll
    const idx = calm ? 0 : (Math.floor(t / 2.4) + Math.floor(p * 4)) % screens.length;
    if (idx !== cur) { screens[cur].classList.remove('on'); screens[idx].classList.add('on'); cur = idx; }
    const sec = calm ? 0 : t;
    tc.textContent = `00:${String(Math.floor(sec / 60) % 60).padStart(2, '0')}:${String(Math.floor(sec) % 60).padStart(2, '0')}`;
    bar.style.transform = `scaleX(${calm ? 0.3 : ((t % 2.4) / 2.4).toFixed(3)})`;
    rig.dataset.turn = Math.round(turn);
  };
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);

  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) { raf = 0; if (phone && heroOn) drawRig(now); if (!calm && heroOn) kick(); }
  kick();
  if (calm) addEventListener('scroll', kick, { passive: true });

  // ── nav, dock, tilt ─────────────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), bk = $('#book');
  const onScroll = () => {
    const y = scrollY, H = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && bk) { const r = bk.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - H * 0.5 && !(r.top < H && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 7}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -7}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  // ── reels: 3D deck ──────────────────────────────────────────────────────
  const deck = $('[data-deck]'), all = $$('[data-cards] > li');
  let list = all, at = 0;
  const layout = () => {
    const w = innerWidth < 700 ? 0.62 : 0.5;
    all.forEach((li) => { if (!list.includes(li)) { li.hidden = true; } });
    list.forEach((li, i) => {
      li.hidden = false;
      const o = i - at, a = Math.abs(o);
      li.style.transform = `translateX(${(o * w * 100).toFixed(1)}%) translateZ(${(-a * 140).toFixed(0)}px) rotateY(${(-o * 24).toFixed(1)}deg) scale(${a ? 0.92 : 1})`;
      li.style.zIndex = 50 - a;
      li.style.opacity = a > 3 ? 0 : 1 - a * 0.12;
      li.classList.toggle('is-on', !o);
      li.inert = a > 3;
      const btn = $('button', li); btn.tabIndex = o ? -1 : 0;
    });
    $('[data-count]').textContent = `${at + 1} / ${list.length} · ${$('button', list[at]).dataset.label}`;
  };
  const go = (d) => { at = clamp(at + d, 0, list.length - 1); layout(); };
  if (deck) {
    $('[data-prev]', deck).addEventListener('click', () => go(-1));
    $('[data-next]', deck).addEventListener('click', () => go(1));
    deck.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
    let sx = null;
    deck.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    deck.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) { go(dx < 0 ? 1 : -1); deck.dataset.swiped = '1'; } });
    $$('[data-f]').forEach((b) => b.addEventListener('click', () => {
      $$('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      list = all.filter((li) => b.dataset.f === 'all' || li.dataset.cat === b.dataset.f); at = 0; layout();
    }));
    addEventListener('resize', layout);
    layout();
  }
  const lb = $('[data-lightbox]');
  const show = () => { const b = $('button', list[at]), im = $('[data-lb-img]', lb); im.src = b.dataset.zoom; im.alt = b.dataset.label; $('[data-lb-cap]', lb).textContent = `${b.dataset.label} · ${at + 1} / ${list.length}`; };
  all.forEach((li) => $('button', li).addEventListener('click', (e) => {
    if (deck.dataset.swiped) { delete deck.dataset.swiped; return; }
    const i = list.indexOf(li);
    if (i !== at) { at = i; layout(); return; }
    show(); lb.showModal(); e.preventDefault();
  }));
  if (lb) {
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => { go(-1); show(); };
    $('[data-lb-next]', lb).onclick = () => { go(1); show(); };
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { go(-1); show(); } if (e.key === 'ArrowRight') { go(1); show(); } });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── booking ─────────────────────────────────────────────────────────────
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2800); };
  const form = $('[data-form="book"]');
  if (!form) return;
  const el = form.elements, X = DATA.xmas;
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (v) => { const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const ampm = (s) => { const [h, m] = s.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`; };
  const busy = new Set(DATA.busy || []), xdays = new Set(X.days);
  const today = new Date(); today.setHours(12, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1, 12);
  const grid = $('[data-cal-grid]'), status = $('[data-cal-status]');
  const isX = () => el.pkg.value === 'xmas';

  const drawCal = () => {
    $('[data-cal-title]').textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    $('[data-cal-prev]').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1, 12);
    const first = (view.getDay() + 6) % 7, days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let h = '';
    for (let i = 0; i < first; i++) h += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const dt = new Date(view.getFullYear(), view.getMonth(), d, 12), v = iso(dt), past = dt < today;
      const off = past || (isX() && !xdays.has(v));
      const label = `${nice(v)}${past ? ', past' : busy.has(v) ? ', booked' : xdays.has(v) ? ', Christmas Mini Reel Sessions' : ', free'}`;
      h += `<button type="button" class="day${busy.has(v) ? ' is-busy' : ''}${xdays.has(v) ? ' is-x' : ''}${v === el.date.value ? ' is-pick' : ''}" data-day="${v}"${off ? ' disabled' : ''} aria-label="${label}" aria-pressed="${v === el.date.value}">${d}</button>`;
    }
    grid.innerHTML = h;
  };
  const pickDate = (v) => {
    if (busy.has(v)) { status.className = 'cal__status is-busy'; status.textContent = `${nice(v)} is already booked. Try another date, or ask Scarlet about her team.`; return; }
    if (xdays.has(v) && !isX()) { el.pkg.value = 'xmas'; say('Christmas Mini Reel Sessions selected'); }
    el.date.value = v;
    status.className = 'cal__status is-free';
    status.textContent = isX() ? `${nice(v)}: Christmas Mini Reel Sessions in ${X.place}. Pick a time slot.` : `${nice(v)} is still free. Add your details.`;
    $('[data-picked-date]').textContent = nice(v); $('[data-picked-date]').classList.add('is-set');
    el.slot && (el.slot.value = '');
    drawCal(); render();
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (b) pickDate(b.dataset.day); });
  $('[data-cal-prev]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1, 12); drawCal(); });
  $('[data-cal-next]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1, 12); drawCal(); });

  const slotsEl = $('[data-slots]');
  let slotsFor = null;
  const drawSlots = () => {
    const d = el.date.value;
    if (slotsFor === d) return; slotsFor = d;
    if (!xdays.has(d)) { slotsEl.innerHTML = '<p class="fine">Pick 16 or 17 December in the calendar.</p>'; return; }
    const taken = X.taken[d] || [];
    let h = '';
    for (let m = X.from; m < X.to; m += X.step) {
      const s = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, off = taken.includes(s);
      h += `<label><input type="radio" name="slot" value="${s}"${off ? ' disabled' : ''}><span>${ampm(s)}${off ? '<small>taken</small>' : ''}</span></label>`;
    }
    slotsEl.innerHTML = h;
  };
  const msg = () => {
    const f = new FormData(form), P = DATA.pk[f.get('pkg')];
    const when = !f.get('date') ? '(to be chosen)' : isX() ? `${nice(f.get('date'))}${f.get('slot') ? ` at ${ampm(f.get('slot'))}` : ''}, ${X.place}` : `${nice(f.get('date'))}${f.get('start') ? `, from ${ampm(f.get('start'))}` : ''}, ${f.get('hours')}${/\d/.test(f.get('hours')) ? ' hours' : ''} of coverage`;
    return ['Hi Scarlet! I would love to book you.',
      `• Package: ${P.n}${P.p ? ` ($${P.p})` : ''}`,
      `• Date: ${when}`,
      !isX() && f.get('venue') ? `• Venue: ${f.get('venue')}` : '',
      f.get('notes') ? `• Notes: ${f.get('notes')}` : '',
      `Name: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
    ].filter(Boolean).join('\n');
  };
  const render = () => {
    const f = new FormData(form), P = DATA.pk[f.get('pkg')], x = isX();
    $('[data-xmas]', form).hidden = !x;
    $$('[data-event]', form).forEach((n) => { n.hidden = x; });
    if (x) drawSlots();
    $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === f.get('pkg')));
    $('[data-s-pkg]').textContent = P.n;
    $('[data-s-price]').textContent = P.p ? `$${P.p}` : 'Quote to follow';
    $('[data-s-when]').textContent = f.get('date') ? `${nice(f.get('date'))}${x && f.get('slot') ? ` · ${ampm(f.get('slot'))}` : ''}` : 'No date yet';
    $('[data-preview]', form).textContent = msg();
  };
  const setPkg = (id) => {
    el.pkg.value = id;
    if (id === 'xmas') { view = new Date(`${X.days[0].slice(0, 7)}-01T12:00`); if (!xdays.has(el.date.value)) { el.date.value = ''; $('[data-picked-date]').textContent = 'Pick 16 or 17 December in the calendar.'; $('[data-picked-date]').classList.remove('is-set'); } }
    drawCal(); render();
  };
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    setPkg(b.dataset.pick); say(`${DATA.pk[b.dataset.pick].n} added to your booking`);
    bk.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  }));
  form.addEventListener('change', (e) => { if (e.target.name === 'pkg') setPkg(e.target.value); else render(); });
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), probs = [], f = new FormData(form);
    if (!f.get('date')) probs.push('a date');
    if (isX() && f.get('date') && !f.get('slot')) probs.push('a time slot');
    if (!el.name.value.trim()) { el.name.setAttribute('aria-invalid', 'true'); probs.push('your name'); }
    if (el.phone.value.replace(/\D/g, '').length < 8) { el.phone.setAttribute('aria-invalid', 'true'); probs.push('your phone number'); }
    err.textContent = probs.length ? `Still needed: ${probs.join(', ')}.` : '';
    if (probs.length) return;
    const text = msg();
    if (form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say('WhatsApp opens with your request'); return; }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? 'Request copied. Paste it in the Instagram chat and send.' : 'Instagram opens. Copy your message above and paste it in the chat.');
  });
  drawCal(); render();
})();
