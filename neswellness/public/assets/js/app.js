// Nes Wellness: behandelingen samenstellen en direct online boeken (demo, opslag in deze browser).
// Herkent losse behandelingen die samen een combideal of bundel vormen en laat zien wat je bespaart.
// De 3D-effecten lopen in CSS; met een muis kun je kaarten extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const D = JSON.parse($('#ns-data')?.textContent || '{}');
  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3400); };
  const eur = (p) => `€${p.toFixed(2).replace('.', ',')}`;

  const nav = $('[data-nav]');
  const onScroll = () => nav?.classList.toggle('is-scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointerenter', () => { el.style.animation = 'none'; });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `rotateX(${-y * 10}deg) rotateY(${x * 14}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.animation = ''; });
  });

  // massages: tabs
  const mtabs = $$('[data-mtab]');
  const showM = (id, focus) => {
    mtabs.forEach((t) => { const on = t.dataset.mtab === id; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    $$('[data-mpanel]').forEach((p) => { p.toggleAttribute('data-off', p.dataset.mpanel !== id); if (p.dataset.mpanel === id) $$('.reveal', p).forEach((r) => r.classList.add('in')); });
  };
  mtabs.forEach((t, i) => {
    t.addEventListener('click', () => showM(t.dataset.mtab));
    t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); showM(mtabs[(i + d + mtabs.length) % mtabs.length].dataset.mtab, true); });
  });

  // ---------- boeken ----------
  const f = $('[data-book]');
  if (!f || !D.items) return;
  const IT = D.items;
  const KEY = 'ns-bookings';
  const bookings = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* demo zonder opslag */ } };
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMin = (s) => { const [h, m] = s.split(':'); return +h * 60 + +m; };
  const toHM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} uur${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
  const nice = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', o);
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const err = $('[data-error]'), daysEl = $('[data-days]'), slotsEl = $('[data-slots]'), done = $('[data-done]'), wrap = $('[data-bookwrap]');
  const now = new Date(), today = new Date(now); today.setHours(0, 0, 0, 0);
  const monday = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const st = { week: monday(today), date: null, time: null };
  const box = (id) => f.querySelector(`input[name="t"][value="${id}"]`);
  const sel = () => $$('input[name="t"]:checked', f).map((b) => b.value);
  const overlap = (a, b) => IT[a].atoms.some((x) => IT[b].atoms.includes(x));

  // iets aanvinken: dubbele onderdelen (bijv. lashlift én lashlift incl. verven) en een tweede massage gaan eruit
  const add = (id) => {
    box(id).checked = true;
    sel().forEach((o) => { if (o !== id && (overlap(o, id) || (IT[o].cat === 'm' && IT[id].cat === 'm'))) box(o).checked = false; });
  };
  // beste besparing: losse keuzes die samen precies een combideal of bundel vormen
  const bestTip = () => {
    const s = sel(); let best = null;
    Object.entries(IT).forEach(([id, b]) => {
      if (b.atoms.length < 2 || s.includes(id)) return;
      const cov = s.filter((x) => IT[x].atoms.every((a) => b.atoms.includes(a)));
      const got = new Set(cov.flatMap((x) => IT[x].atoms));
      if (cov.length < 2 && !(cov.length === 1 && IT[cov[0]].atoms.length < b.atoms.length)) return;
      if (got.size !== b.atoms.length) return;
      const loose = cov.reduce((a, x) => a + IT[x].p, 0), save = loose - b.p;
      if (save > 0.001 && (!best || save > best.save)) best = { id, cov, save, loose };
    });
    return best;
  };
  const choice = () => {
    const ids = sel(), items = ids.map((id) => ({ id, ...IT[id] }));
    const order = { c: 0, m: 1, b: 2, h: 3 };
    items.sort((a, b) => order[a.cat] - order[b.cat]);
    const saved = items.filter((i) => i.parts).reduce((a, i) => a + i.parts.reduce((s, x) => s + IT[x].p, 0) - i.p, 0);
    return { items, sum: items.reduce((a, i) => a + i.p, 0), min: items.reduce((a, i) => a + i.m, 0), saved };
  };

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
    const ul = $('[data-a-list]');
    ul.replaceChildren(...(c.items.length ? c.items.map((i) => { const li = document.createElement('li'); li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = i.n; li.lastChild.textContent = eur(i.p); return li; }) : [Object.assign(document.createElement('li'), { className: 'appt__empty', textContent: 'Kies een behandeling' })]));
    $('[data-a-date]').textContent = st.date ? nice(st.date, { weekday: 'short', day: 'numeric', month: 'short' }) : '–';
    $('[data-a-time]').textContent = st.time ? (c.items.length ? `${st.time} – ${toHM(toMin(st.time) + c.min)}` : st.time) : '–';
    $('[data-a-dur]').textContent = c.items.length ? dur(c.min) : '–';
    $('[data-total]').textContent = eur(c.sum);
    $('[data-a-save]').textContent = c.saved > 0.001 ? `Je bespaart ${eur(c.saved)} ten opzichte van los boeken.` : '';
    $$('[data-cat-n]').forEach((n) => { const k = c.items.filter((i) => i.cat === n.dataset.catN).length; n.textContent = k || ''; });
    const tip = bestTip(), tEl = $('[data-tip]');
    tEl.hidden = !tip;
    if (tip) { tEl.dataset.id = tip.id; $('[data-tip-t]').textContent = `Tip: ${tip.cov.map((x) => IT[x].n).join(' + ')} kost los ${eur(tip.loose)}. Als ${IT[tip.id].n} betaal je ${eur(IT[tip.id].p)}: je bespaart ${eur(tip.save)}.`; }
  };
  const render = () => {
    if (st.date && !free(st.date, need()).length) st.date = null;
    if (st.time && st.date && !free(st.date, need()).includes(st.time)) st.time = null;
    if (!st.date) st.time = null;
    renderDays(); renderSlots(); renderCard();
  };
  const showCat = (c) => { $$('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === c)); $$('[data-catpanel]').forEach((p) => { p.hidden = p.dataset.catpanel !== c; }); };

  $$('[data-cat]').forEach((b) => b.addEventListener('click', () => showCat(b.dataset.cat)));
  f.addEventListener('change', (e) => {
    if (e.target.name === 't') { if (e.target.checked) add(e.target.value); err.textContent = ''; render(); }
  });
  f.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  $('[data-tip-go]').addEventListener('click', () => { const id = $('[data-tip]').dataset.id; add(id); showCat(IT[id].cat); render(); toast(`${IT[id].n} gekozen. Zelfde behandeling, lagere prijs.`); });
  daysEl.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (!b || b.getAttribute('aria-disabled')) return; st.date = b.dataset.date; st.time = null; err.textContent = ''; render(); daysEl.querySelector(`[data-date="${st.date}"]`)?.focus(); });
  slotsEl.addEventListener('click', (e) => { const b = e.target.closest('.slot'); if (!b) return; st.time = b.dataset.time; err.textContent = ''; render(); slotsEl.querySelector(`[data-time="${st.time}"]`)?.focus(); });
  $$('[data-wk]').forEach((b) => b.addEventListener('click', () => { st.week.setDate(st.week.getDate() + 7 * +b.dataset.wk); render(); }));
  const goBook = (ids, msg) => {
    ids.forEach(add); showCat(IT[ids[ids.length - 1]].cat); render();
    $('#boeken').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); toast(msg);
  };
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => goBook([a.dataset.pick], `${IT[a.dataset.pick].n} staat klaar. Kies nu je dag en tijd.`)));

  // harsen: zones aantikken
  const zones = $$('[data-zone]');
  const waxSum = () => {
    const on = zones.filter((z) => z.getAttribute('aria-pressed') === 'true').map((z) => z.dataset.zone);
    const p = on.reduce((a, id) => a + IT[id].p, 0), m = on.reduce((a, id) => a + IT[id].m, 0);
    $('[data-wax-sum]').textContent = on.length ? `${on.length} ${on.length === 1 ? 'zone' : 'zones'} · ${eur(p)} · ± ${dur(m)}` : 'Nog niets gekozen.';
    $('[data-wax-book]').disabled = !on.length;
    return on;
  };
  zones.forEach((z) => z.addEventListener('click', () => {
    const on = z.getAttribute('aria-pressed') !== 'true';
    z.setAttribute('aria-pressed', on);
    if (on) zones.forEach((o) => { if (o !== z && overlap(o.dataset.zone, z.dataset.zone)) o.setAttribute('aria-pressed', 'false'); });
    waxSum();
  }));
  $('[data-wax-book]').addEventListener('click', () => { const on = waxSum(); if (on.length) goBook(on, 'Je harszones staan klaar. Kies nu je dag en tijd.'); });

  let last;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = choice(), v = (n) => f[n].value.trim();
    const bad = (n, cond) => { f[n].setAttribute('aria-invalid', cond); return cond; };
    const m = !c.items.length ? 'Kies eerst een behandeling.' : !st.date ? 'Kies een dag in de agenda.' : !st.time ? 'Kies een tijd.'
      : !free(st.date, c.min).includes(st.time) ? 'Deze tijd is net bezet. Kies een andere tijd.'
      : bad('name', !v('name')) ? 'Vul je naam in.' : bad('phone', v('phone').replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.'
      : bad('email', !v('email') || !f.email.checkValidity()) ? 'Vul een geldig e-mailadres in.' : '';
    if (m) { err.textContent = m; f.querySelector('[aria-invalid="true"]')?.focus(); return; }
    last = { ref: `NS-${Date.now().toString(36).slice(-5).toUpperCase()}`, ids: c.items.map((i) => i.id), items: c.items.map((i) => i.n), sum: c.sum, saved: c.saved, min: c.min, date: st.date, time: st.time, name: v('name'), phone: v('phone'), email: v('email'), note: v('note') };
    save([...bookings(), last]);
    $('.done__h').innerHTML = 'Tot dan, <span class="script" data-d-name></span>';
    $('[data-d-name]').textContent = last.name.split(' ')[0]; $('[data-d-ref]').textContent = last.ref;
    const rows = [['Behandeling', last.items.join(', ')], ['Wanneer', `${nice(last.date)}, ${last.time} – ${toHM(toMin(last.time) + last.min)}`], ['Duur', `± ${dur(last.min)}`],
      ['Totaal', `${eur(last.sum)}${last.saved > 0.001 ? ` (je bespaart ${eur(last.saved)})` : ''}`], ['Waar', `Nes Wellness, ${D.place}`], ...(last.note ? [['Opmerking', last.note]] : [])];
    $('[data-d-sum]').replaceChildren(...rows.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
    $('[data-cancel]').hidden = false; $('[data-move]').hidden = false;
    wrap.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderInbox(); toast('Je afspraak staat vast.');
  });
  $('[data-ics]').addEventListener('click', () => {
    const s = new Date(`${last.date}T${last.time}:00`), e2 = new Date(s.getTime() + last.min * 6e4);
    const fmt = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nes Wellness//NL', 'BEGIN:VEVENT', `UID:${last.ref}@neswellness`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(s)}`, `DTEND:${fmt(e2)}`, `SUMMARY:Nes Wellness · ${last.items.join('\\, ')}`, `LOCATION:${D.place}`, `DESCRIPTION:Afspraak ${last.ref}. Time to Shine!`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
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
    $('#boeken').scrollIntoView({ block: 'start' }); toast(`Afspraak ${last.ref} is vrijgegeven. Je behandelingen staan nog klaar: kies een nieuw moment.`);
  });
  $('[data-again]').addEventListener('click', () => { f.reset(); back(); st.week = monday(today); showCat('m'); render(); $('#boeken').scrollIntoView({ block: 'start' }); });

  function renderInbox() {
    const list = bookings().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), ul = $('[data-inbox]');
    if (!list.length) return;
    ul.replaceChildren(...list.map((b) => {
      const li = document.createElement('li'); li.innerHTML = '<b></b><span></span><span></span>';
      if (b.cancelled) li.className = 'is-cancel';
      li.children[0].textContent = `${nice(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${b.time} · ${b.name}`;
      li.children[1].textContent = `${b.items.join(', ')} · ± ${dur(b.min)} · ${eur(b.sum)}`;
      li.children[2].textContent = [b.ref, b.phone, b.note, b.cancelled].filter(Boolean).join(' · ');
      return li;
    }));
  }
  for (let w = 0; w < 4; w++) {
    const any = Array.from({ length: 7 }, (_, i) => { const d = new Date(st.week); d.setDate(d.getDate() + i); return free(iso(d), 30).length; }).some(Boolean);
    if (any) break; st.week.setDate(st.week.getDate() + 7);
  }
  render(); renderInbox(); waxSum();
})();
