// Eleven Eleven by Hannah: alle interactie, zonder bibliotheken.
// 3D-klok die tijdens het scrollen naar 11:11 draait (make a wish), prijslijst met +,
// agenda met (demo-)vrije tijden en extra openingsdagen, en de afspraak-aanvraag.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#ee-data')?.textContent || '{}');
  const M = DATA.menu || {};

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  // ── klok: van 9:00 naar 11:11 ───────────────────────────────────────────
  const hero = $('[data-hero]'), clock = $('[data-clock]'), hh = $('[data-hh]'), mh = $('[data-mh]'), wish = $('[data-wish]'), timeEl = $('[data-time]');
  let mx = 0, my = 0, rx = 12, ry = -22, mins = 9 * 60, heroOn = true, raf = 0;
  const t0 = performance.now();
  const START = 9 * 60, END = 11 * 60 + 11;
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  const setClock = (m) => {
    hh.style.setProperty('--r', `${((m / 60) % 12) * 30}deg`);
    mh.style.setProperty('--r', `${(m % 60) * 6}deg`);
    const h = Math.floor(m / 60), mm = Math.floor(m % 60);
    if (timeEl) timeEl.textContent = `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  };
  function kick() { if (!raf && !calm) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const p = clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)), t = (now - t0) / 1000;
    const target = lerp(START, END, ss(0, 0.75, p)) + ss(0, 1.5, t) * 10 * (1 - ss(0, 0.2, p));
    mins = lerp(mins, Math.min(target, END), 0.12);
    setClock(mins);
    const w = ss(END - 1.5, END, mins);
    wish.style.setProperty('--w', w.toFixed(3));
    rx = lerp(rx, 12 + my * -12 - p * 6, 0.06); ry = lerp(ry, -22 + mx * 26 + p * 16 + Math.sin(t * 0.5) * 2, 0.06);
    clock.style.setProperty('--rx', `${rx.toFixed(2)}deg`); clock.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    if (heroOn) kick();
  }
  if (clock) { if (calm) { setClock(END); wish.style.setProperty('--w', 1); } else kick(); }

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
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 9}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -9}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  // ── prijs-tabs ──────────────────────────────────────────────────────────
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

  // ── agenda (demo-beschikbaarheid) ───────────────────────────────────────
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (v) => { const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const extra = DATA.extraDays || {}, work = DATA.workDays || [1, 2, 3, 4, 6];
  const TIMES = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30'];
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
  const slotsFor = (k) => {
    const d = new Date(`${k}T12:00`), x = !!extra[k];
    if (d < today || (!x && !work.includes(d.getDay()))) return null;
    return TIMES.map((t, i) => ({ t, free: x ? hash(k + t) % 5 > 0 : hash(k + t) % 3 === 0 && !(d.getDay() === 6 && i > 4) }));
  };
  const status = (k) => {
    const d = new Date(`${k}T12:00`);
    if (d < today) return 'past';
    if (extra[k]) return 'xmas';
    const s = slotsFor(k); if (!s) return 'off';
    const n = s.filter((x) => x.free).length;
    return n === 0 ? 'off' : n <= 2 ? 'few' : 'free';
  };
  const cal = $('[data-cal]'), slotsBox = $('[data-slots]');
  let view = new Date(today.getFullYear(), today.getMonth(), 1), chosenDay = null, chosenSlot = null;
  const drawCal = () => {
    if (!cal) return;
    $('[data-cal-month]', cal).textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    const first = (view.getDay() + 6) % 7, n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let html = '<span></span>'.repeat(first);
    for (let i = 1; i <= n; i++) {
      const k = iso(new Date(view.getFullYear(), view.getMonth(), i)), s = status(k), off = s === 'off' || s === 'past';
      const lbl = { free: 'plekjes vrij', few: 'bijna vol', xmas: 'extra openingsdag', off: 'gesloten of vol', past: 'voorbij' }[s];
      html += `<button class="day" type="button" data-day="${k}" data-s="${s}" aria-pressed="${chosenDay === k}" aria-label="${nice(k)}, ${lbl}"${off ? ' disabled' : ''}>${i}</button>`;
    }
    $('[data-cal-grid]', cal).innerHTML = html;
    $('[data-cal-prev]', cal).disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
  };
  const drawSlots = () => {
    if (!chosenDay) { slotsBox.innerHTML = '<p class="slots__empty">Kies een dag om de vrije tijden te zien.</p>'; return; }
    const s = slotsFor(chosenDay) || [];
    slotsBox.innerHTML = `<h3>${nice(chosenDay)}${extra[chosenDay] ? ' · extra openingsdag' : ''}</h3><div class="slots__list">${s.map((x) => `<button class="slot" type="button" data-t="${x.t}" aria-pressed="${chosenSlot === `${chosenDay} ${x.t}`}"${x.free ? '' : ' disabled'} aria-label="${x.t}${x.free ? ', vrij' : ', bezet'}">${x.t}</button>`).join('')}</div>`;
  };
  if (cal) {
    $('[data-cal-prev]', cal).onclick = () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawCal(); };
    $('[data-cal-next]', cal).onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawCal(); };
    $('[data-cal-grid]', cal).addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (!b || b.disabled) return; chosenDay = b.dataset.day; drawCal(); drawSlots(); });
    slotsBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]'); if (!b || b.disabled) return;
      chosenSlot = `${chosenDay} ${b.dataset.t}`; drawSlots(); render(); say(`${nice(chosenDay)} om ${b.dataset.t} staat in je aanvraag`);
    });
    drawCal(); drawSlots();
  }
  $('[data-xmas]')?.addEventListener('click', () => { const k = Object.keys(extra)[0]; if (!k) return; const d = new Date(`${k}T12:00`); view = new Date(d.getFullYear(), d.getMonth(), 1); chosenDay = k; drawCal(); drawSlots(); });

  // ── afspraak ────────────────────────────────────────────────────────────
  const form = $('[data-form]');
  const toast = $('[data-toast]');
  function say(m) { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2600); }
  const chosen = new Set();
  const eur = (p) => `€${Number.isInteger(p) ? `${p},-` : p.toFixed(2).replace('.', ',')}`;
  const price = (id) => `${M[id].extra ? '+' : M[id].from ? 'vanaf ' : ''}${eur(M[id].p)}`;
  const total = () => [...chosen].reduce((a, id) => a + M[id].p, 0);
  const slotText = () => (chosenSlot ? `${nice(chosenSlot.slice(0, 10))} om ${chosenSlot.slice(11)}` : '');
  const msg = () => {
    if (!form) return '';
    const f = new FormData(form);
    return [
      'Hoi Hannah! Ik wil graag een afspraak aanvragen bij Eleven Eleven.',
      `• Behandeling: ${[...chosen].map((id) => `${M[id].n} (${M[id].cat}, ${price(id)})`).join(', ') || '-'}`,
      chosen.size ? `• Totaal: ${eur(total())}` : '',
      `• Moment: ${slotText() || '(nog kiezen)'}${chosenSlot && extra[chosenSlot.slice(0, 10)] ? ' (extra openingsdag)' : ''}`,
      `• Nu op mijn nagels: ${f.get('current')}`,
      f.get('note') ? `• Opmerking: ${f.get('note')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
      f.get('rules') ? 'Ik ken de annuleringsvoorwaarden.' : '',
    ].filter(Boolean).join('\n');
  };
  function render() {
    if (!form) return;
    const ids = [...chosen];
    $$('[data-add]').forEach((b) => b.setAttribute('aria-pressed', chosen.has(b.dataset.add)));
    $('[data-ticket-list]').innerHTML = ids.map((id) => `<li><span>${M[id].n}<br><small>${M[id].cat}</small></span><b>${price(id)}</b></li>`).join('');
    $('[data-ticket-empty]').hidden = ids.length > 0;
    $('[data-ticket-sum]').textContent = eur(total());
    $('[data-ticket-when]').textContent = slotText() ? `📅 ${slotText()}` : '';
    $('[data-picked]', form).innerHTML = ids.map((id) => `<span class="pchip">${M[id].n}<button type="button" data-rm="${id}" aria-label="Verwijder ${M[id].n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></span>`).join('');
    $('[data-when]', form).innerHTML = chosenSlot ? `<b>${slotText()}</b> · <a href="#agenda">wijzigen</a>` : 'Nog geen moment gekozen. <a href="#agenda">Kies in de agenda</a>.';
    $('[data-slot-input]', form).value = chosenSlot || '';
    const hints = [];
    if (form.elements.current.value === 'Van een andere salon' && !chosen.has('h-verw') && !chosen.has('t-verw')) hints.push('Product van een andere salon wordt eerst verwijderd (€17,-). Voeg “Verwijderen product” toe, dan klopt de tijd.');
    if (ids.some((id) => M[id].extra) && !ids.some((id) => !M[id].extra)) hints.push('Nailart en verlenging zijn extra’s. Kies ook een behandeling.');
    $('[data-hint]', form).textContent = hints.join(' ');
    $('[data-preview]', form).textContent = msg();
  }
  const toggle = (id, on = !chosen.has(id)) => { if (on) chosen.add(id); else chosen.delete(id); render(); if (on) say(`${M[id].n} staat in je aanvraag`); };
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => toggle(b.dataset.add)));
  if (!form) return;
  $('[data-quick]', form).addEventListener('change', (e) => { if (e.target.value) toggle(e.target.value, true); e.target.value = ''; });
  form.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) toggle(b.dataset.rm, false); });
  form.addEventListener('change', render);
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), el = form.elements, probs = [];
    const bad = (i, l) => { i.setAttribute('aria-invalid', 'true'); probs.push(l); };
    if (![...chosen].some((id) => !M[id].extra)) probs.push('een behandeling');
    if (!chosenSlot) probs.push('een moment in de agenda');
    if (!el.name.value.trim()) bad(el.name, 'je naam');
    if (el.phone.value.replace(/\D/g, '').length < 9) bad(el.phone, 'je telefoonnummer');
    if (!el.rules.checked) bad(el.rules, 'de annuleringsvoorwaarden');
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
