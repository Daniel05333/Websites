// BIAB BOSS: 3D-nagels, prijslijst & kleuren, cursus-aanmelding, voorwaarden-pagina en eigen afsprakensysteem. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const DATA = JSON.parse($('#bb-data')?.textContent || '{}');

  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3200); };

  // nav + dock
  const nav = $('[data-nav]'), dock = $('[data-dock]'), bk = $('#afspraak');
  const onScroll = () => {
    nav?.classList.toggle('is-scrolled', scrollY > 30);
    if (dock && bk) { const r = bk.getBoundingClientRect(); dock.classList.toggle('is-on', scrollY > innerHeight * 0.8 && !(r.top < innerHeight && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // reveal
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  // tilt (alleen fijne pointer)
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `rotateX(${-y * 8}deg) rotateY(${x * 10}deg) translateZ(8px)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  // ---------- views: home / voorwaarden ----------
  const home = $('[data-view="home"]'), vw = $('[data-view="voorwaarden"]');
  const route = (first) => {
    if (!home || !vw) return;
    const on = location.hash === '#voorwaarden' || location.hash.startsWith('#vw-');
    const was = vw.classList.contains('is-on');
    vw.classList.toggle('is-on', on); home.classList.toggle('is-off', on); document.body.classList.toggle('on-vw', on);
    document.title = on ? 'Voorwaarden · BIAB BOSS nail studio' : 'BIAB BOSS nail studio · BIAB & Russian manicure in Enschede';
    if (on && !was && location.hash === '#voorwaarden') { scrollTo(0, 0); if (!first) vw.focus({ preventScroll: true }); }
    if (on && location.hash.startsWith('#vw-')) requestAnimationFrame(() => $(location.hash)?.scrollIntoView());
    if (!on && was) { const t = location.hash && $(location.hash); if (t) requestAnimationFrame(() => t.scrollIntoView()); else scrollTo(0, 0); }
    onScroll();
  };
  addEventListener('hashchange', () => route(false)); route(true);
  $('[data-print]')?.addEventListener('click', () => print());

  // ---------- looks op de 3D-handen ----------
  const lookName = (l) => {
    if (!DATA.colors) return '';
    const c = l.color === 'salon' ? 'Kleur kies ik in de salon' : DATA.colors[l.color].n;
    return [c, DATA.shapes[l.shape].toLowerCase(), l.french !== 'none' ? DATA.french[l.french].n.toLowerCase() : ''].filter(Boolean).join(' · ');
  };
  const applyLook = (el, l) => {
    if (!el || !DATA.colors) return;
    const c = DATA.colors[l.color === 'salon' ? 'milky' : l.color];
    el.style.setProperty('--c', c.c);
    if (l.french !== 'none') el.style.setProperty('--tip', DATA.french[l.french].c);
    el.classList.toggle('is-french', l.french !== 'none');
    el.classList.toggle('is-glitter', l.color === 'glitter');
    el.dataset.shape = l.shape;
  };

  // hero: hand draait mee met de muis en wisselt van look
  const hero = $('[data-hero]'), heroHand = $('[data-hand="hero"]'), heroLook = $('[data-hero-look]');
  const HERO_LOOKS = [{ color: 'milky', shape: 'almond', french: 'none' }, { color: 'nude', shape: 'square', french: 'white' }, { color: 'baby', shape: 'almond', french: 'none' }, { color: 'red', shape: 'round', french: 'none' }, { color: 'sheer', shape: 'almond', french: 'white' }, { color: 'glitter', shape: 'square', french: 'none' }, { color: 'lilac', shape: 'almond', french: 'none' }];
  if (hero && heroHand && DATA.colors) {
    let hi = 0;
    const cycle = () => { hi = (hi + 1) % HERO_LOOKS.length; applyLook(heroHand, HERO_LOOKS[hi]); heroLook.textContent = lookName(HERO_LOOKS[hi]); };
    if (!reduce) setInterval(() => { if (!document.hidden && visible) cycle(); }, 2800);
    let px = 0, py = 0, cx = 0, cy = 0, visible = true;
    const t0 = performance.now();
    const floats = $$('[data-depth]', hero);
    if (fine) hero.addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
    const frame = (t) => {
      if (visible) {
        const idle = reduce ? 0 : Math.sin((t - t0) / 2200) * 0.35;
        const sp = Math.min(scrollY / innerHeight, 1);
        cx += (px - cx) * 0.06; cy += (py - cy) * 0.06;
        heroHand.style.setProperty('--ry', `${-12 + (cx + idle) * 34}deg`);
        heroHand.style.setProperty('--rx', `${14 - cy * 18 + sp * 14}deg`);
        heroHand.style.setProperty('--sheen', `${30 + (cx + idle) * 70}%`);
        floats.forEach((f) => { const d = +f.dataset.depth; f.style.setProperty('--x', `${cx * d * -0.5}px`); f.style.setProperty('--y', `${cy * d * -0.4 - sp * d * 0.9}px`); });
      }
      if (!reduce) requestAnimationFrame(frame);
    };
    if (reduce) frame(0); else requestAnimationFrame(frame);
  }
  // kleine handen: zachte draai op hover
  $$('.hand--studio, .hand--book').forEach((h) => {
    const box = h.parentElement;
    if (!fine || reduce) return;
    box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; h.style.setProperty('--ry', `${-14 + x * 40}deg`); h.style.setProperty('--rx', `${14 - y * 20}deg`); h.style.setProperty('--sheen', `${30 + x * 90}%`); });
    box.addEventListener('pointerleave', () => { ['--ry', '--rx', '--sheen'].forEach((p) => h.style.removeProperty(p)); });
  });

  // kleurenstudio
  const studio = $('[data-studio]'), sHand = $('[data-hand="studio"]'), sName = $('[data-studio-name]');
  const sLook = () => ({ color: $('input[name="s-color"]:checked').value, shape: $('input[name="s-shape"]:checked').value, french: $('input[name="s-french"]:checked').value });
  studio?.addEventListener('change', () => { const l = sLook(); applyLook(sHand, l); sName.textContent = lookName(l); });

  // tabs (werk)
  const btns = $$('[data-wtab]');
  const setTab = (b, focus) => {
    btns.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    const v = b.dataset.wtab;
    $$('.wks__i').forEach((el) => { el.classList.toggle('is-out', v !== 'all' && el.dataset.cat !== v); el.classList.add('in'); });
    $('[data-wks]')?.classList.toggle('is-filtered', v !== 'all');
    if (focus) b.focus();
  };
  btns.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0;
    b.addEventListener('click', () => setTab(b));
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setTab(btns[(i + d + btns.length) % btns.length], true); } });
  });

  // voor & na: omdraaien
  $$('[data-flip]').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on);
  }));

  if (!DATA.t) return;
  const T = DATA.t;
  const total = (id, rem) => { const t = T[id]; if (!t) return null; const extra = t.set ? DATA.rem[rem]?.p || 0 : 0; return t.p == null ? null : t.p + extra; };
  const totalTxt = (id, rem) => { const v = total(id, rem); if (v != null) return `€${v}`; const t = T[id]; return t && t.set && DATA.rem[rem]?.p ? `prijs volgt + €${DATA.rem[rem].p} verwijderen` : 'prijs volgt'; };

  // prijscalculator
  const calc = $('[data-calc]'), calcOut = $('[data-calc-out]');
  const calcUpdate = () => { calcOut.textContent = totalTxt(calc.querySelector('[name="calc-t"]').value, calc.querySelector('[name="calc-r"]').value); };
  calc?.addEventListener('change', calcUpdate); if (calc) calcUpdate();

  // cursus-aanmelding + certificaat
  const cf = $('[data-course]'), cDone = $('[data-course-done]'), cErr = $('[data-course-error]'), certName = $('[data-cert-name]');
  cf?.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); if (e.target.name === 'name' && certName) certName.textContent = e.target.value.trim() || 'Jouw naam'; });
  cf?.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = (f, c) => { cf[f].setAttribute('aria-invalid', c); return c; };
    const m = !cf.month.value ? 'Kies je voorkeursmaand.' : bad('name', !cf.name.value.trim()) ? 'Vul je naam in.' : bad('phone', cf.phone.value.replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.' : bad('email', !cf.email.value.trim() || !cf.email.checkValidity()) ? 'Vul een geldig e-mailadres in.' : '';
    if (m) { cErr.textContent = m; return; }
    cErr.textContent = '';
    const a = { ref: `BBC-${Date.now().toString(36).slice(-4).toUpperCase()}`, name: cf.name.value.trim(), phone: cf.phone.value.trim(), email: cf.email.value.trim(), month: cf.month.value, day: cf.day.value, exp: cf.exp.value };
    store.set('bb-course', [...store.get('bb-course', []), a]);
    $('[data-c-name]').textContent = a.name.split(' ')[0]; $('[data-c-ref]').textContent = a.ref; $('[data-c-month]').textContent = `${a.month}, ${a.day.toLowerCase()}`;
    cf.hidden = true; cDone.hidden = false; cDone.focus({ preventScroll: true }); cDone.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderAgenda(); toast('Je aanmelding voor de cursus is binnen.');
  });
  const cert = $('[data-cert]'), certStage = $('[data-cert-stage]');
  if (cert && fine && !reduce) {
    certStage.addEventListener('pointermove', (e) => { const r = certStage.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; cert.style.setProperty('--cy', `${x * 30 - 8}deg`); cert.style.setProperty('--cx', `${-y * 20 + 4}deg`); });
    certStage.addEventListener('pointerleave', () => { cert.style.removeProperty('--cy'); cert.style.removeProperty('--cx'); });
  }

  // ---------- afsprakensysteem ----------
  const form = $('[data-book]');
  if (!form) return;
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nice = (s) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
  const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const bookings = () => store.get('bb-bookings', []);
  // voorbeeld-bezetting: per dag twee vaste tijden bezet (zaterdag drie) + demo-afspraken
  const taken = (day) => {
    const h = hash(day), s = DATA.slots, ex = new Set([s[h % s.length], s[(h >> 3) % s.length]]);
    if (new Date(`${day}T12:00`).getDay() === 6) ex.add(s[(h >> 6) % s.length]);
    bookings().forEach((b) => { if (b.date === day) ex.add(b.time); });
    return ex;
  };
  const state = { step: 0, date: null, time: null, month: new Date(today.getFullYear(), today.getMonth(), 1) };
  const stepsEl = $$('[data-step]'), dots = $$('[data-step-dot]'), err = $('[data-error]'), last_ = stepsEl.length - 1;
  const kTreat = $('[data-k-treat]'), kLook = $('[data-k-look]'), kWhen = $('[data-k-when]'), kPrice = $('[data-k-price]'), ticket = $('[data-ticket]');
  const bHand = $('[data-hand="book"]'), remBox = $('[data-rem]');
  const bLook = () => ({ color: form.color.value, shape: form.shape.value, french: form.french.value });

  const ticketUpdate = () => {
    const id = form.treat.value, t = T[id];
    kTreat.textContent = t ? t.n : 'Kies een behandeling';
    kLook.textContent = lookName(bLook());
    kWhen.textContent = state.date ? `${nice(state.date)}${state.time ? ` · ${state.time}` : ''}` : 'Dag en tijd nog open';
    kPrice.innerHTML = '';
    if (t) { kPrice.textContent = totalTxt(id, form.removal.value); if (t.set && DATA.rem[form.removal.value].p) { const s = document.createElement('small'); s.textContent = `incl. €${DATA.rem[form.removal.value].p} verwijderen`; if (t.p != null) kPrice.append(s); } }
    remBox.classList.toggle('is-off', !!t && !t.set);
    applyLook(bHand, bLook());
    if (fine && !reduce) { ticket.classList.remove('is-pulse'); void ticket.offsetWidth; ticket.classList.add('is-pulse'); }
  };
  const show = (n, focus = true) => {
    state.step = n;
    stepsEl.forEach((s, i) => s.classList.toggle('is-on', i === n));
    dots.forEach((d, i) => { d.classList.toggle('is-done', i < n); if (i === n) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    form.classList.toggle('is-first', n === 0); form.classList.toggle('is-last', n === last_);
    err.textContent = '';
    if (n === last_) summary($('[data-sum]'));
    if (focus) { const lg = stepsEl[n].querySelector('legend'); lg.tabIndex = -1; lg.focus({ preventScroll: true }); form.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); }
  };
  const valid = (n) => {
    if (n === 0 && !form.treat.value) return 'Kies eerst een behandeling.';
    if (n === 2 && !state.date) return 'Kies een dag in de kalender.';
    if (n === 2 && !state.time) return 'Kies een tijd.';
    if (n === 3) {
      for (const f of ['name', 'phone', 'email']) form[f].setAttribute('aria-invalid', !form[f].value.trim() || (f === 'email' && !form.email.checkValidity()) || (f === 'phone' && form.phone.value.replace(/\D/g, '').length < 9));
      if (!form.name.value.trim()) return 'Vul je naam in.';
      if (form.phone.value.replace(/\D/g, '').length < 9) return 'Vul een geldig telefoonnummer in.';
      if (!form.email.value.trim() || !form.email.checkValidity()) return 'Vul een geldig e-mailadres in, dan krijg je je bevestiging.';
    }
    if (n === 4 && !form.terms.checked) return 'Ga akkoord met de voorwaarden om te bevestigen.';
    return '';
  };
  const current = () => ({ treat: form.treat.value, removal: form.removal.value, look: bLook(), art: form.art.value.trim(), wish: form.wish.value.trim(), date: state.date, time: state.time, name: form.name.value.trim(), phone: form.phone.value.trim(), email: form.email.value.trim(), first: form.first.checked });
  const summary = (dl, b = current()) => {
    const t = T[b.treat];
    const rows = [['Behandeling', t?.n]];
    if (t?.set) rows.push(['Product op nagels', DATA.rem[b.removal].n]);
    rows.push(['Look', lookName(b.look)]);
    if (b.art) rows.push(['Nail art-wens', b.art]);
    rows.push(['Wanneer', b.date && `${nice(b.date)} om ${b.time}`], ['Totaal', totalTxt(b.treat, b.removal)], ['Betalen', 'Direct na afloop, contant of pin (liefst contant)'], ['Naam', b.name], ['Telefoon', b.phone], ['E-mail', b.email]);
    if (b.wish) rows.push(['Tijdwens', b.wish]);
    dl.replaceChildren(...rows.flatMap(([k, v]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v || '–'; return [dt, dd]; }));
  };
  $('[data-next]').addEventListener('click', () => { const m = valid(state.step); if (m) { err.textContent = m; return; } show(state.step + 1); });
  $('[data-prev]').addEventListener('click', () => show(Math.max(0, state.step - 1)));
  form.addEventListener('change', (e) => {
    if (['treat', 'removal', 'color', 'shape', 'french'].includes(e.target.name)) { ticketUpdate(); err.textContent = ''; }
    if (e.target.name === 'time') { state.time = e.target.value; ticketUpdate(); err.textContent = ''; }
  });
  form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));

  // kalender
  const grid = $('[data-cal-grid]'), title = $('[data-cal-title]'), slotsEl = $('[data-slots]'), picked = $('[data-picked]');
  const dayInfo = (d) => {
    const s = iso(d);
    if (d < today) return 'past';
    if (DATA.closed.includes(d.getDay())) return 'closed';
    if (DATA.fullDays.includes(s) || taken(s).size >= DATA.slots.length) return 'full';
    return 'free';
  };
  const label = { past: 'voorbij', closed: 'gesloten', full: 'volgeboekt', free: 'tijden vrij' };
  const renderCal = () => {
    const m = state.month, first = (m.getDay() + 6) % 7, days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    title.textContent = m.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
    const cells = [];
    for (let i = 0; i < first; i++) cells.push(document.createElement('span'));
    for (let d = 1; d <= days; d++) {
      const date = new Date(m.getFullYear(), m.getMonth(), d), info = dayInfo(date), s = iso(date);
      const b = document.createElement('button');
      b.type = 'button'; b.className = `day is-${info}${state.date === s ? ' is-pick' : ''}`; b.textContent = d; b.dataset.date = s;
      b.setAttribute('aria-label', `${nice(s)}, ${label[info]}`);
      if (info !== 'free') b.setAttribute('aria-disabled', 'true');
      if (state.date === s) b.setAttribute('aria-pressed', 'true');
      cells.push(b);
    }
    grid.replaceChildren(...cells);
    $('[data-cal-prev]').disabled = m <= new Date(today.getFullYear(), today.getMonth(), 1);
  };
  const renderSlots = () => {
    if (!state.date) { slotsEl.replaceChildren(); return; }
    const ex = taken(state.date);
    slotsEl.replaceChildren(...DATA.slots.map((s) => {
      const l = document.createElement('label'); l.className = 'slot';
      const i = document.createElement('input'); i.type = 'radio'; i.name = 'time'; i.value = s; i.disabled = ex.has(s); i.checked = state.time === s;
      const sp = document.createElement('span'); sp.textContent = s; if (i.disabled) sp.title = 'Bezet';
      l.append(i, sp); if (i.disabled) l.setAttribute('aria-label', `${s}, bezet`); return l;
    }));
  };
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.day'); if (!b) return;
    if (!b.classList.contains('is-free')) { toast(b.classList.contains('is-full') ? 'Deze dag is vol. Kies een andere dag of laat je tijdwens achter.' : 'Op deze dag kun je geen afspraak maken.'); return; }
    state.date = b.dataset.date; state.time = null;
    picked.textContent = `Gekozen: ${nice(state.date)}. Kies je tijd:`;
    renderCal(); renderSlots(); ticketUpdate(); err.textContent = '';
    grid.querySelector(`[data-date="${state.date}"]`)?.focus();
  });
  $('[data-cal-prev]').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() - 1, 1); renderCal(); });
  $('[data-cal-next]').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 1); renderCal(); });

  // look uit de kleurenstudio meenemen naar de afspraak
  const done = $('[data-done]');
  $('[data-take-look]')?.addEventListener('click', () => {
    const l = sLook();
    if (!done.hidden) reset();
    for (const [k, v] of Object.entries(l)) { const r = form.querySelector(`input[name="${k}"][value="${v}"]`); if (r) r.checked = true; }
    if (!form.treat.value) { const r = form.querySelector(`input[name="treat"][value="${l.french !== 'none' ? 'french' : 'biab'}"]`); if (r) r.checked = true; }
    ticketUpdate(); show(1, false);
    toast(`${lookName(l)} staat klaar in je afspraak.`);
  });

  // bevestigen
  let last = null;
  const ref = () => `BB-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    for (let n = 0; n <= last_; n++) { const m = valid(n); if (m) { if (n !== state.step) show(n); err.textContent = m; return; } }
    if (taken(state.date).has(state.time)) { show(2); err.textContent = 'Deze tijd is net geboekt. Kies een andere tijd.'; renderSlots(); return; }
    last = { ref: ref(), ...current(), at: Date.now() };
    store.set('bb-bookings', [...bookings(), last]);
    $('[data-d-name]').textContent = last.name.split(' ')[0];
    $('[data-d-ref]').textContent = last.ref;
    summary($('[data-d-sum]'), last);
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
    done.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    renderAgenda(); toast('Je afspraak is bevestigd.');
  });
  const reset = () => {
    form.reset(); state.date = null; state.time = null; picked.textContent = 'Nog geen dag gekozen.';
    renderCal(); renderSlots(); ticketUpdate(); form.hidden = false; done.hidden = true; show(0, false);
  };
  $('[data-again]').addEventListener('click', () => { reset(); form.scrollIntoView({ block: 'start' }); });
  $('[data-cancel]').addEventListener('click', () => {
    if (!last) return;
    const start = new Date(`${last.date}T${last.time}`);
    if (start - Date.now() < 24 * 3600e3) { toast('Binnen 24 uur: neem contact op met Biab Boss (50% wordt berekend).'); return; }
    store.set('bb-bookings', bookings().filter((b) => b.ref !== last.ref));
    toast(`Afspraak ${last.ref} kosteloos afgemeld.`); last = null; renderAgenda(); reset();
  });
  $('[data-ics]').addEventListener('click', () => {
    if (!last) return;
    const t = T[last.treat], s = new Date(`${last.date}T${last.time}`), e = new Date(s.getTime() + 90 * 60e3);
    const f = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BIAB BOSS//NL', 'BEGIN:VEVENT', `UID:${last.ref}@biab-boss`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`, `SUMMARY:${t.n} bij Biab Boss`, `DESCRIPTION:Afspraaknummer ${last.ref}. ${lookName(last.look)}. Afmelden uiterlijk 24 uur vooraf. Betalen contant of pin\\, liefst contant.`, `LOCATION:Biab Boss nail studio\\, Enschede`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `biab-boss-${last.ref}.ics`; document.body.append(a); a.click(); a.remove();
    toast('Afspraak opgeslagen voor je agenda.');
  });

  // achter de schermen: agenda van Biab Boss (demo)
  const agenda = $('[data-agenda]');
  function renderAgenda() {
    if (!agenda) return;
    const list = [...bookings().map((b) => ({ ...b, k: 'b' })), ...store.get('bb-course', []).map((a) => ({ ...a, k: 'c' }))].sort((x, y) => (x.date || 'z').localeCompare(y.date || 'z') || (x.time || '').localeCompare(y.time || ''));
    if (!list.length) return;
    agenda.replaceChildren(...list.map((x) => {
      const li = document.createElement('li'); if (x.k === 'c') li.className = 'is-cu';
      const when = document.createElement('b'), who = document.createElement('span'), tag = document.createElement('span');
      tag.className = 'agenda__tag'; tag.textContent = x.ref;
      who.innerHTML = '<b></b><small></small>';
      if (x.k === 'b') {
        when.textContent = `${new Date(`${x.date}T12:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })} · ${x.time}`;
        who.firstChild.textContent = `${x.name} · ${T[x.treat].n} · ${totalTxt(x.treat, x.removal)}`;
        who.lastChild.textContent = [lookName(x.look), T[x.treat].set && x.removal !== 'geen' ? DATA.rem[x.removal].n.toLowerCase() : '', x.art, x.first ? 'eerste BIAB' : '', x.phone].filter(Boolean).join(' · ');
      } else { when.textContent = 'Cursus'; who.firstChild.textContent = `${x.name} · BIAB clean manicure cursus`; who.lastChild.textContent = `voorkeur ${x.month}, ${x.day.toLowerCase()} · ${x.exp}`; }
      li.append(when, who, tag); return li;
    }));
  }

  renderCal(); renderSlots(); ticketUpdate(); show(0, false); renderAgenda();
})();
