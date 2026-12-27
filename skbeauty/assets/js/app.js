// SK Beauty Studio: direct online boeken (demo, opslag in deze browser), resultaten filteren en een nazorg-timer.
// De 3D-effecten lopen in CSS; met een muis kun je kaarten extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const D = JSON.parse($('#sk-data')?.textContent || '{}');
  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3400); };
  const eur = (p) => `€${p}`;

  const nav = $('[data-nav]');
  const onScroll = () => nav?.classList.toggle('is-scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointerenter', () => { el.style.animation = 'none'; });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `perspective(1200px) rotateX(${-y * 8}deg) rotateY(${x * 12}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.animation = ''; });
  });

  // resultaten filteren
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $$('.gal__i').forEach((i) => { i.hidden = b.dataset.filter !== 'all' && i.dataset.f !== b.dataset.filter; if (!i.hidden) i.classList.add('in'); });
  }));

  const pad = (n) => String(n).padStart(2, '0');
  const nice = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', o);

  // nazorg-timer: 24 uur na de behandeling
  const tIn = $('[data-timer-in]'), tOut = $('[data-timer-out]');
  tIn?.addEventListener('input', () => {
    const d = new Date(tIn.value);
    if (Number.isNaN(+d)) { tOut.textContent = 'Vul de datum en tijd van je behandeling in.'; return; }
    const e = new Date(d.getTime() + 864e5), left = e - new Date();
    const when = `${e.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })} om ${pad(e.getHours())}:${pad(e.getMinutes())}`;
    tOut.innerHTML = left > 0
      ? `Houd je wimpers en wenkbrauwen droog, gebruik geen mascara of producten en raak ze niet aan tot <b></b>. Nog ${Math.floor(left / 36e5)} uur en ${Math.floor((left % 36e5) / 6e4)} min.`
      : 'De eerste 24 uur zijn voorbij sinds <b></b>. Blijf je wenkbrauwen dagelijks in model borstelen en gebruik een voedend serum voor je wimpers.';
    $('b', tOut).textContent = when;
  });

  // ---------- boeken ----------
  const f = $('[data-book]');
  if (!f || !D.items) return;
  const IT = D.items;
  const KEY = 'sk-bookings';
  const bookings = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* demo zonder opslag */ } };
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMin = (s) => { const [h, m] = s.split(':'); return +h * 60 + +m; };
  const toHM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} uur${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const err = $('[data-error]'), daysEl = $('[data-days]'), slotsEl = $('[data-slots]'), done = $('[data-done]'), wrap = $('[data-bookwrap]');
  const now = new Date(), today = new Date(now); today.setHours(0, 0, 0, 0);
  const monday = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const st = { week: monday(today), date: null, time: null };
  const sel = () => $$('input[name="t"]:checked', f).map((b) => b.value);
  const place = () => f.querySelector('input[name="place"]:checked')?.value || 'enschede';
  const choice = () => { const items = sel().map((id) => ({ id, ...IT[id] })); return { items, sum: items.reduce((a, i) => a + i.p, 0), min: items.reduce((a, i) => a + i.m, 0) }; };

  const hoursOf = (s) => D.hours[new Date(`${s}T12:00`).getDay()];
  const busy = (s) => {
    const h = hoursOf(s); if (!h) return [];
    const [o, c] = h.map(toMin), span = (c - o) / 30, out = [];
    for (let k = 0; k < 2; k++) { const a = o + (hash(s + k) % span) * 30; out.push([a, a + [60, 90, 120][hash(`${s}L${k}`) % 3]]); }
    bookings().filter((b) => b.date === s && !b.cancelled).forEach((b) => out.push([toMin(b.time), toMin(b.time) + b.min]));
    return out;
  };
  const free = (s, need) => {
    const h = hoursOf(s);
    if (!h || new Date(`${s}T00:00`) < today) return [];
    const [o, c] = h.map(toMin), bz = busy(s), lead = s === iso(now) ? now.getHours() * 60 + now.getMinutes() + 120 : 0, out = [];
    for (let t = o; t + need <= c; t += 30) if (t >= lead && !bz.some(([a, b]) => t < b && t + need > a)) out.push(toHM(t));
    return out;
  };
  const need = () => choice().min || 30;

  const renderDays = () => {
    const out = [], n0 = need();
    for (let i = 0; i < 7; i++) {
      const d = new Date(st.week); d.setDate(d.getDate() + i);
      const s = iso(d), open = !!hoursOf(s), past = d < today, n = past || !open ? 0 : free(s, n0).length;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'day'; b.dataset.date = s; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', st.date === s);
      b.innerHTML = '<span></span><b></b><small></small>';
      b.firstChild.textContent = d.toLocaleDateString('nl-NL', { weekday: 'short' });
      b.children[1].textContent = d.getDate();
      b.lastChild.textContent = past ? 'voorbij' : !open ? 'dicht' : n ? `${n} vrij` : 'vol';
      b.setAttribute('aria-label', `${nice(s)}, ${b.lastChild.textContent}`);
      if (past || !open || !n) b.setAttribute('aria-disabled', 'true');
      out.push(b);
    }
    daysEl.replaceChildren(...out);
    const end = new Date(st.week); end.setDate(end.getDate() + 6);
    $('[data-wk-l]').textContent = `${st.week.getDate()} ${st.week.toLocaleDateString('nl-NL', { month: 'short' })} – ${end.getDate()} ${end.toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })}`;
    $('[data-wk="-1"]').disabled = st.week <= monday(today);
  };
  const renderSlots = () => {
    const c = choice();
    const msg = (t) => slotsEl.replaceChildren(Object.assign(document.createElement('p'), { className: 'fine', textContent: t }));
    if (!st.date) return msg('Kies een dag hierboven.');
    const list = free(st.date, need());
    if (!list.length) return msg(`Op ${nice(st.date)} past dit niet meer. Kies een andere dag.`);
    slotsEl.replaceChildren(...list.map((t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.setAttribute('role', 'radio'); b.dataset.time = t; b.textContent = t; b.setAttribute('aria-checked', st.time === t); b.setAttribute('aria-label', c.items.length ? `${t} tot ${toHM(toMin(t) + c.min)}` : t); return b; }));
  };
  const renderCard = () => {
    const c = choice();
    $('[data-a-list]').replaceChildren(...(c.items.length ? c.items.map((i) => { const li = document.createElement('li'); li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = i.n; li.lastChild.textContent = eur(i.p); return li; }) : [Object.assign(document.createElement('li'), { className: 'appt__empty', textContent: 'Kies een behandeling' })]));
    $('[data-a-date]').textContent = st.date ? nice(st.date, { weekday: 'short', day: 'numeric', month: 'short' }) : '–';
    $('[data-a-time]').textContent = st.time ? (c.items.length ? `${st.time} – ${toHM(toMin(st.time) + c.min)}` : st.time) : '–';
    $('[data-a-dur]').textContent = c.items.length ? dur(c.min) : '–';
    $('[data-total]').textContent = eur(c.sum);
    $('[data-a-place]').textContent = D.places[place()];
  };
  const render = () => {
    if (st.date && !free(st.date, need()).length) st.date = null;
    if (st.time && st.date && !free(st.date, need()).includes(st.time)) st.time = null;
    if (!st.date) st.time = null;
    renderDays(); renderSlots(); renderCard();
  };

  f.addEventListener('change', () => { err.textContent = ''; render(); });
  f.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  daysEl.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (!b || b.getAttribute('aria-disabled')) return; st.date = b.dataset.date; st.time = null; err.textContent = ''; render(); daysEl.querySelector(`[data-date="${st.date}"]`)?.focus(); });
  slotsEl.addEventListener('click', (e) => { const b = e.target.closest('.slot'); if (!b) return; st.time = b.dataset.time; err.textContent = ''; render(); slotsEl.querySelector(`[data-time="${st.time}"]`)?.focus(); });
  $$('[data-wk]').forEach((b) => b.addEventListener('click', () => { st.week.setDate(st.week.getDate() + 7 * +b.dataset.wk); render(); }));
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    f.querySelector(`input[name="t"][value="${a.dataset.pick}"]`).checked = true; render();
    $('#boeken').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); toast(`${IT[a.dataset.pick].n} staat klaar. Kies nu je locatie, dag en tijd.`);
  }));

  let last;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = choice(), v = (n) => f.elements[n].value.trim();
    const bad = (n, cond) => { f.elements[n].setAttribute('aria-invalid', cond); return cond; };
    const m = !c.items.length ? 'Kies eerst een behandeling.' : !st.date ? 'Kies een dag in de agenda.' : !st.time ? 'Kies een tijd.'
      : !free(st.date, c.min).includes(st.time) ? 'Deze tijd is net bezet. Kies een andere tijd.'
      : bad('name', !v('name')) ? 'Vul je naam in.' : bad('phone', v('phone').replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.'
      : bad('email', !v('email') || !f.elements.email.checkValidity()) ? 'Vul een geldig e-mailadres in.' : '';
    if (m) { err.textContent = m; f.querySelector('[aria-invalid="true"]')?.focus(); return; }
    last = { ref: `SK-${Date.now().toString(36).slice(-5).toUpperCase()}`, ids: c.items.map((i) => i.id), items: c.items.map((i) => i.n), sum: c.sum, min: c.min, date: st.date, time: st.time, place: D.places[place()], name: v('name'), phone: v('phone'), email: v('email'), note: v('note') };
    save([...bookings(), last]);
    $('.done__h').innerHTML = 'Tot snel, <em data-d-name></em>';
    $('[data-d-name]').textContent = last.name.split(' ')[0]; $('[data-d-ref]').textContent = last.ref;
    const rows = [['Behandeling', last.items.join(', ')], ['Wanneer', `${nice(last.date)}, ${last.time} – ${toHM(toMin(last.time) + last.min)}`], ['Duur', `± ${dur(last.min)}`], ['Totaal', eur(last.sum)], ['Waar', `SK Beauty Studio, ${last.place}`], ...(last.note ? [['Opmerking', last.note]] : [])];
    $('[data-d-sum]').replaceChildren(...rows.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
    const tips = [...new Set(last.ids.map((id) => IT[id].care).filter(Boolean))].flatMap((k) => D.care[k]);
    $('[data-d-care]').hidden = !tips.length;
    $('[data-d-care-l]').replaceChildren(...tips.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    $('[data-cancel]').hidden = false; $('[data-move]').hidden = false;
    wrap.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderInbox(); toast('Je afspraak staat vast.');
  });
  $('[data-ics]').addEventListener('click', () => {
    const s = new Date(`${last.date}T${last.time}:00`), e2 = new Date(s.getTime() + last.min * 6e4);
    const fmt = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SK Beauty Studio//NL', 'BEGIN:VEVENT', `UID:${last.ref}@skbeautystudio`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(s)}`, `DTEND:${fmt(e2)}`, `SUMMARY:SK Beauty Studio · ${last.items.join('\\, ')}`, `LOCATION:${last.place.replace(/,/g, '\\,')}`, `DESCRIPTION:Afspraak ${last.ref} bij Seyma Köse.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `${last.ref}.ics`; document.body.append(a); a.click(); a.remove();
  });
  const release = (how) => save(bookings().map((b) => (b.ref === last.ref ? { ...b, cancelled: how } : b)));
  const back = () => { st.date = null; st.time = null; wrap.hidden = false; done.hidden = true; err.textContent = ''; };
  $('[data-cancel]').addEventListener('click', () => {
    release('geannuleerd'); $('[data-cancel]').hidden = true; $('[data-move]').hidden = true;
    $('.done__h').textContent = 'Je afspraak is geannuleerd.'; renderInbox(); render(); toast('Geannuleerd. Het moment is weer vrij.');
  });
  $('[data-move]').addEventListener('click', () => {
    release('verplaatst'); back(); render(); renderInbox();
    $('#boeken').scrollIntoView({ block: 'start' }); toast(`Afspraak ${last.ref} is vrijgegeven. Je behandeling staat nog klaar: kies een nieuw moment.`);
  });
  $('[data-again]').addEventListener('click', () => { f.reset(); back(); st.week = monday(today); render(); $('#boeken').scrollIntoView({ block: 'start' }); });

  function renderInbox() {
    const list = bookings().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), ul = $('[data-inbox]');
    if (!list.length) return;
    ul.replaceChildren(...list.map((b) => {
      const li = document.createElement('li'); li.innerHTML = '<b></b><span></span><span></span>';
      if (b.cancelled) li.className = 'is-cancel';
      li.children[0].textContent = `${nice(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${b.time} · ${b.name}`;
      li.children[1].textContent = `${b.items.join(', ')} · ± ${dur(b.min)} · ${eur(b.sum)} · ${b.place}`;
      li.children[2].textContent = [b.ref, b.phone, b.note, b.cancelled].filter(Boolean).join(' · ');
      return li;
    }));
  }
  for (let w = 0; w < 4; w++) {
    const any = Array.from({ length: 7 }, (_, i) => { const d = new Date(st.week); d.setDate(d.getDate() + i); return free(iso(d), 30).length; }).some(Boolean);
    if (any) break; st.week.setDate(st.week.getDate() + 7);
  }
  render(); renderInbox();
})();
