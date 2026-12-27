// SAIA beauty: 3D-hero, behandelingen, eigen boekingssysteem en Academy-pagina. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3200); };

  // nav + dock
  const nav = $('[data-nav]'), dock = $('[data-dock]'), bk = $('#boeken');
  const onScroll = () => {
    nav?.classList.toggle('is-scrolled', scrollY > 30);
    if (dock && bk) { const r = bk.getBoundingClientRect(); dock.classList.toggle('is-on', scrollY > innerHeight * 0.8 && !(r.top < innerHeight && r.bottom > 0) && !document.body.classList.contains('on-ac')); }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // reveal
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  // tilt (fijne pointer)
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `rotateX(${-y * 7}deg) rotateY(${x * 9}deg) translateZ(6px)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  // ---------- views: home / academy ----------
  const home = $('[data-view="home"]'), ac = $('[data-view="academy"]');
  const route = (first) => {
    if (!home || !ac) return;
    const isAc = location.hash === '#academy' || location.hash.startsWith('#ac-');
    const was = ac.classList.contains('is-on');
    ac.classList.toggle('is-on', isAc); home.classList.toggle('is-off', isAc); document.body.classList.toggle('on-ac', isAc);
    document.title = isAc ? 'SAIA Beauty Academy · Brow Artist opleiding' : 'SAIA beauty · Facials, brows, PMU & Academy';
    if (isAc && !was && location.hash === '#academy') { scrollTo(0, 0); if (!first) ac.focus({ preventScroll: true }); }
    if (!isAc && was) { const t = location.hash && $(location.hash); if (t) requestAnimationFrame(() => t.scrollIntoView()); else scrollTo(0, 0); }
    onScroll();
  };
  addEventListener('hashchange', () => route(false)); route(true);

  // ---------- hero 3D ----------
  const hero = $('[data-hero]'), emboss = $('[data-emboss]'), floats = $$('.float'), canvas = $('[data-dust]');
  if (hero && emboss) {
    let px = 0, py = 0, cx = 0, cy = 0, visible = true, t0 = performance.now();
    if (fine) hero.addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
    const ctx = canvas?.getContext('2d');
    let W = 0, H = 0, dots = [];
    const size = () => { if (!ctx) return; const d = Math.min(devicePixelRatio, 2); W = canvas.width = hero.offsetWidth * d; H = canvas.height = hero.offsetHeight * d; dots = Array.from({ length: Math.round(Math.min(70, W / 22)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.6 + 0.4) * d, s: Math.random() * 0.3 + 0.08, p: Math.random() * 6 })); };
    size(); addEventListener('resize', size);
    const draw = (t) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      for (const d of dots) {
        d.y -= d.s; if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; }
        const a = 0.25 + 0.35 * Math.sin(t / 900 + d.p);
        ctx.beginPath(); ctx.fillStyle = `rgba(184,144,79,${a})`; ctx.arc(d.x + Math.sin(t / 2000 + d.p) * 8, d.y, d.r, 0, 7); ctx.fill();
      }
    };
    const frame = (t) => {
      if (visible) {
        const sp = Math.min(scrollY / innerHeight, 1);
        const idle = reduce ? 0 : Math.sin((t - t0) / 2600) * 0.12;
        cx += (px - cx) * 0.06; cy += (py - cy) * 0.06;
        emboss.style.setProperty('--ry', `${-14 + (cx + idle) * 26}deg`);
        emboss.style.setProperty('--rx', `${8 - cy * 14 + sp * 16}deg`);
        emboss.style.setProperty('--sheen', `${30 + (cx + idle) * 90 + sp * 60}%`);
        floats.forEach((f) => { const d = +f.dataset.depth; f.style.setProperty('--x', `${cx * d * -0.5}px`); f.style.setProperty('--y', `${cy * d * -0.4 - sp * d * 1.2}px`); });
        if (!reduce) draw(t);
      }
      if (!reduce) requestAnimationFrame(frame);
    };
    if (reduce) { draw(0); frame(0); } else requestAnimationFrame(frame);
  }

  // PDRN-orbit
  const orbit = $('[data-orbit]');
  if (orbit && !reduce) {
    let on = false, a = 0;
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) requestAnimationFrame(spin); }).observe(orbit);
    const spin = () => { if (!on) return; a = (a + 0.18) % 360; orbit.style.setProperty('--spin', `${a}deg`); requestAnimationFrame(spin); };
  }

  // tabs (behandelingen + werk)
  const tabs = (sel, attr, items, after) => {
    const btns = $$(sel);
    const set = (b, focus) => {
      btns.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
      const v = b.getAttribute(attr);
      items().forEach((el) => el.classList.toggle('is-out', v !== 'all' && el.dataset.cat !== v));
      after?.(v); if (focus) b.focus();
    };
    btns.forEach((b, i) => {
      b.tabIndex = i ? -1 : 0;
      b.addEventListener('click', () => set(b));
      b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set(btns[(i + d + btns.length) % btns.length], true); } });
    });
  };
  tabs('[data-tab]', 'data-tab', () => $$('.tr'));
  tabs('[data-wtab]', 'data-wtab', () => $$('.wks__i'), (v) => { $('[data-wks]')?.classList.toggle('is-filtered', v !== 'all'); $$('.wks__i').forEach((el) => el.classList.add('in')); });

  // ---------- boekingssysteem ----------
  const DATA = JSON.parse($('#saia-data')?.textContent || '{}');
  const form = $('[data-book]');
  if (!DATA.t || !form) return;
  const T = DATA.t;
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nice = (s) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
  const priceHtml = (p) => (p == null ? '<span class="price price--tbd">prijs volgt</span>' : `€${p}`);
  const priceTxt = (p) => (p == null ? 'prijs volgt' : `€${p}`);
  const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const bookings = () => store.get('saia-bookings', []);
  // voorbeeld-bezetting: per dag een paar vaste tijden bezet + echte demo-boekingen
  const taken = (day) => {
    const h = hash(day), s = DATA.slots;
    const ex = new Set([s[h % s.length], s[(h >> 3) % s.length]]);
    bookings().forEach((b) => { if (b.date === day) ex.add(b.time); });
    return ex;
  };
  const state = { step: 0, date: null, time: null, month: new Date(today.getFullYear(), today.getMonth(), 1) };
  const stepsEl = $$('[data-step]'), dots = $$('[data-step-dot]'), err = $('[data-error]');
  const kTreat = $('[data-k-treat]'), kWhen = $('[data-k-when]'), kPrice = $('[data-k-price]'), ticket = $('[data-ticket]');

  const ticketUpdate = () => {
    const id = form.treat.value, t = T[id];
    kTreat.textContent = t ? t.n : 'Kies een behandeling';
    kWhen.textContent = state.date ? `${nice(state.date)}${state.time ? ` · ${state.time}` : ''}` : 'Dag en tijd nog open';
    kPrice.innerHTML = t ? priceHtml(t.p) : '';
    if (fine && !reduce) { ticket.classList.remove('is-pulse'); void ticket.offsetWidth; ticket.classList.add('is-pulse'); }
  };
  const show = (n, focus = true) => {
    state.step = n;
    stepsEl.forEach((s, i) => s.classList.toggle('is-on', i === n));
    dots.forEach((d, i) => { d.classList.toggle('is-done', i < n); if (i === n) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    form.classList.toggle('is-first', n === 0); form.classList.toggle('is-last', n === stepsEl.length - 1);
    err.textContent = '';
    if (n === 3) summary($('[data-sum]'));
    if (focus) { const lg = stepsEl[n].querySelector('legend'); lg.tabIndex = -1; lg.focus({ preventScroll: true }); form.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); }
  };
  const valid = (n) => {
    if (n === 0 && !form.treat.value) return 'Kies eerst een behandeling.';
    if (n === 1 && !state.date) return 'Kies een dag in de kalender.';
    if (n === 1 && !state.time) return 'Kies een tijd.';
    if (n === 2) {
      for (const f of ['name', 'phone', 'email']) form[f].setAttribute('aria-invalid', !form[f].value.trim() || (f === 'email' && !form.email.checkValidity()) || (f === 'phone' && form.phone.value.replace(/\D/g, '').length < 9));
      if (!form.name.value.trim()) return 'Vul je naam in.';
      if (form.phone.value.replace(/\D/g, '').length < 9) return 'Vul een geldig telefoonnummer in.';
      if (!form.email.value.trim() || !form.email.checkValidity()) return 'Vul een geldig e-mailadres in, dan krijg je je bevestiging.';
    }
    if (n === 3 && !form.policy.checked) return 'Ga akkoord met het salonbeleid om te bevestigen.';
    return '';
  };
  const summary = (dl, b) => {
    const t = T[b ? b.treat : form.treat.value];
    const rows = [['Behandeling', t?.n], ['Wanneer', b ? `${nice(b.date)} om ${b.time}` : state.date && `${nice(state.date)} om ${state.time}`], ['Prijs', priceTxt(t?.p)], ['Naam', b ? b.name : form.name.value], ['Telefoon', b ? b.phone : form.phone.value], ['E-mail', b ? b.email : form.email.value]];
    const med = b ? b.medical : form.medical.value.trim(); if (med) rows.push(['Medische info', med]);
    dl.replaceChildren(...rows.flatMap(([k, v]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v || '–'; return [dt, dd]; }));
  };
  $('[data-next]').addEventListener('click', () => { const m = valid(state.step); if (m) { err.textContent = m; return; } show(state.step + 1); });
  $('[data-prev]').addEventListener('click', () => show(Math.max(0, state.step - 1)));
  form.addEventListener('change', (e) => { if (e.target.name === 'treat') { ticketUpdate(); err.textContent = ''; } if (e.target.name === 'time') { state.time = e.target.value; ticketUpdate(); err.textContent = ''; } });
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
    if (!b.classList.contains('is-free')) { toast(b.classList.contains('is-full') ? 'Deze dag is volgeboekt. Kies een andere dag.' : 'Op deze dag kun je niet boeken.'); return; }
    state.date = b.dataset.date; state.time = null;
    picked.textContent = `Gekozen: ${nice(state.date)}. Kies je tijd:`;
    renderCal(); renderSlots(); ticketUpdate(); err.textContent = '';
    grid.querySelector(`[data-date="${state.date}"]`)?.focus();
  });
  $('[data-cal-prev]').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() - 1, 1); renderCal(); });
  $('[data-cal-next]').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 1); renderCal(); });

  // vanuit een behandeling direct naar boeken
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    const r = form.querySelector(`input[name="treat"][value="${a.dataset.pick}"]`);
    if (r) { r.checked = true; ticketUpdate(); if (!done.hidden) reset(); show(1, false); toast(`${T[a.dataset.pick].n} gekozen. Kies nu je dag.`); }
  }));

  // bevestigen
  const done = $('[data-done]');
  let last = null;
  const ref = () => `SAIA-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    for (let n = 0; n < 4; n++) { const m = valid(n); if (m) { if (n !== state.step) show(n); err.textContent = m; return; } }
    if (taken(state.date).has(state.time)) { show(1); err.textContent = 'Deze tijd is net geboekt. Kies een andere tijd.'; renderSlots(); return; }
    last = { ref: ref(), treat: form.treat.value, date: state.date, time: state.time, name: form.name.value.trim(), phone: form.phone.value.trim(), email: form.email.value.trim(), medical: form.medical.value.trim(), notes: form.notes.value.trim(), first: form.first.checked, at: Date.now() };
    store.set('saia-bookings', [...bookings(), last]);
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
    if (start - Date.now() < 24 * 3600e3) { toast('Binnen 24 uur: neem contact op met SAIA (50% wordt berekend).'); return; }
    store.set('saia-bookings', bookings().filter((b) => b.ref !== last.ref));
    toast(`Afspraak ${last.ref} kosteloos geannuleerd.`); last = null; renderAgenda(); reset();
  });
  $('[data-ics]').addEventListener('click', () => {
    if (!last) return;
    const t = T[last.treat], s = new Date(`${last.date}T${last.time}`), e = new Date(s.getTime() + 90 * 60e3);
    const f = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SAIA beauty//NL', 'BEGIN:VEVENT', `UID:${last.ref}@saia-beauty`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`, `SUMMARY:${t.n} bij SAIA beauty`, `DESCRIPTION:Boekingsnummer ${last.ref}. Kosteloos annuleren of verzetten tot 24 uur vooraf.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `saia-${last.ref}.ics`; document.body.append(a); a.click(); a.remove();
    toast('Afspraak opgeslagen voor je agenda.');
  });

  // achter de schermen: agenda van SAIA (demo)
  const agenda = $('[data-agenda]');
  const renderAgenda = () => {
    const list = [...bookings().map((b) => ({ ...b, k: 'b' })), ...store.get('saia-academy', []).map((a) => ({ ...a, k: 'a' }))].sort((x, y) => (x.date || 'z').localeCompare(y.date || 'z') || (x.time || '').localeCompare(y.time || ''));
    if (!list.length) return;
    agenda.replaceChildren(...list.map((x) => {
      const li = document.createElement('li'); if (x.k === 'a') li.className = 'is-ac';
      const when = document.createElement('b'), who = document.createElement('span'), tag = document.createElement('span');
      tag.className = 'agenda__tag';
      if (x.k === 'b') { when.textContent = `${new Date(`${x.date}T12:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })} · ${x.time}`; who.innerHTML = '<b></b><small></small>'; who.firstChild.textContent = `${x.name} · ${T[x.treat].n}`; who.lastChild.textContent = [x.phone, x.first ? 'eerste afspraak' : '', x.medical ? `medisch: ${x.medical}` : ''].filter(Boolean).join(' · '); tag.textContent = x.ref; }
      else { when.textContent = 'Academy'; who.innerHTML = '<b></b><small></small>'; who.firstChild.textContent = `${x.name} · Brow Artist opleiding`; who.lastChild.textContent = `voorkeur ${x.month} · ${x.exp}`; tag.textContent = x.ref; }
      li.append(when, who, tag); return li;
    }));
  };

  // academy-aanmelding
  const acf = $('[data-ac]'), acDone = $('[data-ac-done]'), acErr = $('[data-ac-error]'), certName = $('[data-cert-name]');
  acf?.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); if (e.target.name === 'name' && certName) certName.textContent = e.target.value.trim() || 'Jouw naam'; });
  acf?.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = (f, c) => { acf[f].setAttribute('aria-invalid', c); return c; };
    const m = !acf.month.value ? 'Kies je voorkeursmaand.' : bad('name', !acf.name.value.trim()) ? 'Vul je naam in.' : bad('phone', acf.phone.value.replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.' : bad('email', !acf.email.value.trim() || !acf.email.checkValidity()) ? 'Vul een geldig e-mailadres in.' : '';
    if (m) { acErr.textContent = m; return; }
    acErr.textContent = '';
    const a = { ref: `ACA-${Date.now().toString(36).slice(-4).toUpperCase()}`, name: acf.name.value.trim(), phone: acf.phone.value.trim(), email: acf.email.value.trim(), month: acf.month.value, exp: acf.exp.value, q: acf.q.value.trim() };
    store.set('saia-academy', [...store.get('saia-academy', []), a]);
    $('[data-a-name]').textContent = a.name.split(' ')[0]; $('[data-a-ref]').textContent = a.ref; $('[data-a-month]').textContent = a.month;
    acf.hidden = true; acDone.hidden = false; acDone.focus({ preventScroll: true }); acDone.scrollIntoView({ block: 'center' });
    renderAgenda(); toast('Je aanmelding is binnen.');
  });

  // certificaat 3D
  const cert = $('[data-cert]'), certStage = $('[data-cert-stage]');
  if (cert && fine && !reduce) {
    certStage.addEventListener('pointermove', (e) => { const r = certStage.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; cert.style.setProperty('--cy', `${x * 30 - 8}deg`); cert.style.setProperty('--cx', `${-y * 20 + 4}deg`); cert.style.setProperty('--glint', `${x * 160}%`); });
    certStage.addEventListener('pointerleave', () => { cert.style.removeProperty('--cy'); cert.style.removeProperty('--cx'); });
  }
  cert?.addEventListener('click', () => cert.style.setProperty('--cy', cert.style.getPropertyValue('--cy') === '180deg' ? '-18deg' : '180deg'));

  renderCal(); renderSlots(); ticketUpdate(); show(0, false); renderAgenda();
})();
