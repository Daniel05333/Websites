// Oh My Nails: filter op resultaten en online boeken met vrije tijden op basis van de behandelduur.
// De 3D-effecten lopen in CSS; met een muis kun je kaarten extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#om-data')?.textContent || '{}');
  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3200); };

  const nav = $('[data-nav]');
  const onScroll = () => nav?.classList.toggle('is-scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointerenter', () => { el.style.animation = 'none'; });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `rotateX(${-y * 8}deg) rotateY(${x * 12}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.animation = ''; });
  });

  // ---------- resultaten filteren ----------
  const fBtns = $$('[data-filter]');
  const setF = (b, focus) => {
    fBtns.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    $$('.wki').forEach((li) => { li.classList.toggle('is-out', b.dataset.filter !== 'all' && li.dataset.tag !== b.dataset.filter); li.classList.add('in'); });
    if (focus) b.focus();
  };
  fBtns.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0;
    b.addEventListener('click', () => setF(b));
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setF(fBtns[(i + d + fBtns.length) % fBtns.length], true); } });
  });

  // ---------- online boeken: behandeling -> duur -> vrije tijden -> bevestigd ----------
  const f = $('[data-book]');
  if (!f || !DATA.items) return;
  const eur = (p) => `€${p},-`;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const KEY = 'omn-bookings';
  const bookings = () => store.get(KEY, []);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMin = (s) => { const [h, m] = s.split(':'); return +h * 60 + +m; };
  const toHM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} uur${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
  const nice = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', o);
  const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const vsOut = $('[data-vs-out]'), err = $('[data-error]'), daysEl = $('[data-days]'), slotsEl = $('[data-slots]'), done = $('[data-done]'), side = $('.side');
  const now = new Date(), today = new Date(now); today.setHours(0, 0, 0, 0);
  const monday = (d) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const st = { week: monday(today), date: null, time: null };

  const choice = () => {
    const treat = f.treat.value, t = DATA.items[treat], extras = $$('input[name="extra"]:checked', f).map((i) => i.value), vs = +f.versiering.value;
    const xs = extras.map((x) => ({ n: DATA.items[x].n, p: DATA.items[x].p, m: DATA.items[x].m }));
    if (vs) xs.push({ n: `Versiering ${vs} ${vs === 1 ? 'nagel' : 'nagels'}`, p: vs * DATA.items.versiering.p, m: vs * DATA.items.versiering.m });
    return { treat, t, xs, sum: (t ? t.p : 0) + xs.reduce((a, x) => a + x.p, 0), min: t ? t.m + xs.reduce((a, x) => a + x.m, 0) : 0 };
  };
  // voorbeeldbezetting per dag + echte boekingen uit deze demo
  const busy = (s) => {
    const h = hash(s), open = DATA.hours[new Date(`${s}T12:00`).getDay()];
    if (!open) return [];
    const [o] = open.map(toMin), blocks = [];
    for (let k = 0; k < 1 + (h % 2); k++) { const start = o + (((h >> (k * 4)) % 4) + k * 4) * 60; blocks.push([start, start + 60 + ((h >> k) % 2) * 30]); }
    bookings().filter((b) => b.date === s && !b.cancelled).forEach((b) => blocks.push([toMin(b.time), toMin(b.time) + b.min]));
    return blocks;
  };
  const freeSlots = (s, need) => {
    const open = DATA.hours[new Date(`${s}T12:00`).getDay()];
    if (!open || new Date(`${s}T00:00`) < today) return [];
    const [o, c] = open.map(toMin), b = busy(s), out = [];
    const lead = s === iso(now) ? now.getHours() * 60 + now.getMinutes() + 120 : 0;
    for (let m = o; m + need <= c; m += 30) if (m >= lead && !b.some(([x, y]) => m < y && m + need > x)) out.push(m);
    return out;
  };
  const renderDays = () => {
    const need = choice().min || 60, days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(st.week); d.setDate(d.getDate() + i);
      const s = iso(d), open = DATA.hours[d.getDay()], past = d < today, n = past || !open ? 0 : freeSlots(s, need).length;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'day'; b.dataset.date = s; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', st.date === s);
      b.innerHTML = `${d.toLocaleDateString('nl-NL', { weekday: 'short' })}<b>${d.getDate()}</b><small></small>`;
      b.querySelector('small').textContent = past ? 'voorbij' : !open ? 'dicht' : n ? `${n} vrij` : 'vol';
      b.setAttribute('aria-label', `${nice(s)}, ${b.querySelector('small').textContent}`);
      if (past || !open || !n) b.setAttribute('aria-disabled', 'true');
      days.push(b);
    }
    daysEl.replaceChildren(...days);
    const end = new Date(st.week); end.setDate(end.getDate() + 6);
    $('[data-wk-l]').textContent = `${st.week.getDate()} ${st.week.toLocaleDateString('nl-NL', { month: 'short' })} – ${end.getDate()} ${end.toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })}`;
    $('[data-wk="-1"]').disabled = st.week <= monday(today);
  };
  const renderSlots = () => {
    const c = choice();
    if (!c.t || !st.date) { slotsEl.replaceChildren(Object.assign(document.createElement('p'), { className: 'fine', textContent: !c.t ? 'Kies eerst je behandeling, dan zie je welke tijden passen.' : 'Kies een dag hierboven.' })); return; }
    const list = freeSlots(st.date, c.min);
    if (!list.length) { slotsEl.replaceChildren(Object.assign(document.createElement('p'), { className: 'fine', textContent: `Op ${nice(st.date)} past ${dur(c.min)} niet meer. Kies een andere dag.` })); return; }
    slotsEl.replaceChildren(...list.map((m) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.setAttribute('role', 'radio'); b.dataset.time = toHM(m); b.textContent = toHM(m); b.setAttribute('aria-checked', st.time === toHM(m)); b.setAttribute('aria-label', `${toHM(m)} tot ${toHM(m + c.min)}`); return b; }));
  };
  const renderCard = () => {
    const c = choice();
    $('[data-a-treat]').textContent = c.t ? c.t.n : 'Kies een behandeling';
    $('[data-a-extras]').textContent = c.xs.map((x) => `+ ${x.n}`).join(' · ');
    $('[data-a-date]').textContent = st.date ? nice(st.date, { weekday: 'short', day: 'numeric', month: 'short' }) : '–';
    $('[data-a-time]').textContent = st.time ? `${st.time} – ${toHM(toMin(st.time) + c.min)}` : '–';
    $('[data-a-dur]').textContent = c.t ? dur(c.min) : '–';
    $('[data-total]').textContent = eur(c.sum);
    f.date.value = st.date || ''; f.time.value = st.time || '';
  };
  const render = () => {
    const c = choice();
    if (st.time && st.date && !freeSlots(st.date, c.min).includes(toMin(st.time))) { st.time = null; if (c.t) toast(`Je behandeling duurt nu ${dur(c.min)}. Kies opnieuw een tijd.`); }
    renderDays(); renderSlots(); renderCard();
  };
  daysEl.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (!b || b.getAttribute('aria-disabled')) return; st.date = b.dataset.date; st.time = null; err.textContent = ''; render(); daysEl.querySelector(`[data-date="${st.date}"]`)?.focus(); });
  slotsEl.addEventListener('click', (e) => { const b = e.target.closest('.slot'); if (!b) return; st.time = b.dataset.time; err.textContent = ''; render(); slotsEl.querySelector(`[data-time="${st.time}"]`)?.focus(); });
  $$('[data-wk]').forEach((b) => b.addEventListener('click', () => { st.week.setDate(st.week.getDate() + 7 * +b.dataset.wk); render(); }));
  const setVs = (n) => { n = Math.max(0, Math.min(20, n)); f.versiering.value = n; vsOut.textContent = n; $('[data-vs="-1"]').disabled = !n; $('[data-vs="1"]').disabled = n >= 20; render(); };
  $$('[data-vs]').forEach((b) => b.addEventListener('click', () => setVs(+f.versiering.value + +b.dataset.vs)));
  f.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); if (e.target.name === 'treat' || e.target.name === 'extra') { err.textContent = ''; render(); } });
  $$('[data-plan]').forEach((a) => a.addEventListener('click', () => {
    const r = f.querySelector(`input[name="treat"][value="${a.dataset.plan}"]`); if (r) { r.checked = true; render(); toast(`${DATA.items[a.dataset.plan].n} staat klaar. Kies nu je dag en tijd.`); }
  }));

  let last;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = choice();
    const bad = (n, cond) => { f[n].setAttribute('aria-invalid', cond); return cond; };
    const m = !c.t ? 'Kies eerst je behandeling.' : !st.date ? 'Kies een dag in de agenda.' : !st.time ? 'Kies een tijd.' : !freeSlots(st.date, c.min).includes(toMin(st.time)) ? 'Deze tijd is net bezet. Kies een andere tijd.' : bad('name', !f.name.value.trim()) ? 'Vul je naam in.' : bad('phone', f.phone.value.replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.' : bad('email', !f.email.value.trim() || !f.email.checkValidity()) ? 'Vul een geldig e-mailadres in.' : '';
    if (m) { err.textContent = m; return; }
    last = { ref: `OMN-${Date.now().toString(36).slice(-4).toUpperCase()}`, treat: c.t.n, extras: c.xs.map((x) => x.n), sum: c.sum, min: c.min, date: st.date, time: st.time, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), note: f.note.value.trim(), first: f.first.checked };
    store.set(KEY, [...bookings(), last]);
    $('[data-d-name]').textContent = last.name.split(' ')[0]; $('[data-d-ref]').textContent = last.ref;
    const rows = [['Behandeling', last.treat]];
    if (last.extras.length) rows.push(['Extra\'s', last.extras.join(', ')]);
    rows.push(['Wanneer', `${nice(last.date)}, ${last.time} – ${toHM(toMin(last.time) + last.min)}`], ['Duur', dur(last.min)], ['Totaal', `${eur(last.sum)} (betalen in de studio)`], ['Waar', DATA.place]);
    if (last.note) rows.push(['Opmerking', last.note]);
    $('[data-d-sum]').replaceChildren(...rows.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
    $('[data-cancel]').hidden = false;
    f.hidden = true; side.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderInbox(); toast('Je afspraak staat vast.');
  });
  $('[data-ics]').addEventListener('click', () => {
    const s = new Date(`${last.date}T${last.time}:00`), e2 = new Date(s.getTime() + last.min * 6e4);
    const fmt = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Oh My Nails//NL', 'BEGIN:VEVENT', `UID:${last.ref}@ohmynails`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(s)}`, `DTEND:${fmt(e2)}`, `SUMMARY:Oh My Nails · ${last.treat}`, `LOCATION:${DATA.place.replace(/,/g, '\\,')}`, `DESCRIPTION:Afspraak ${last.ref}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `${last.ref}.ics`; document.body.append(a); a.click(); a.remove();
  });
  $('[data-cancel]').addEventListener('click', () => {
    if (new Date(`${last.date}T${last.time}:00`) - Date.now() < 24 * 3600e3) { toast('Binnen 24 uur annuleren kan alleen via WhatsApp.'); return; }
    store.set(KEY, bookings().map((b) => (b.ref === last.ref ? { ...b, cancelled: true } : b)));
    $('[data-cancel]').hidden = true; $('.done__h').textContent = 'Je afspraak is geannuleerd.'; renderInbox(); toast('Geannuleerd. De tijd is weer vrij.');
  });
  $('[data-again]').addEventListener('click', () => { f.reset(); st.date = null; st.time = null; $('.done__h').innerHTML = 'Tot dan, <span data-d-name></span>!'; f.hidden = false; side.hidden = false; done.hidden = true; setVs(0); f.scrollIntoView({ block: 'start' }); });

  const inbox = $('[data-inbox]');
  function renderInbox() {
    const list = bookings().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    if (!list.length) return;
    inbox.replaceChildren(...list.map((b) => {
      const li = document.createElement('li'), when = document.createElement('b'), who = document.createElement('span'), tag = document.createElement('span');
      if (b.cancelled) li.className = 'is-cancel';
      when.textContent = `${nice(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${b.time}`;
      who.innerHTML = '<b></b><small></small>';
      who.firstChild.textContent = `${b.name} · ${b.treat}${b.extras.length ? ` + ${b.extras.join(', ')}` : ''}`;
      who.lastChild.textContent = [dur(b.min), eur(b.sum), b.first && 'nieuwe klant', b.note, b.phone].filter(Boolean).join(' · ');
      tag.className = 'inbox__tag'; tag.textContent = b.cancelled ? 'geannuleerd' : b.ref;
      li.append(when, who, tag); return li;
    }));
  }
  setVs(0); renderInbox();
})();
