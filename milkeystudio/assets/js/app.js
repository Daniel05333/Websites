// Milkey Studio: direct online plannen (demo, opslag in deze browser), policies in tabs en de December Deal.
// De 3D-effecten lopen in CSS; met een muis kun je kaarten extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const D = JSON.parse($('#mk-data')?.textContent || '{}');
  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3800); };
  const eur = (p) => `€${p}`;
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nice = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', o);
  const now = new Date();
  if (D.dealEnd && iso(now) <= D.dealEnd) document.documentElement.classList.add('is-deal');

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

  // policies als tabs (pijltjestoetsen werken ook)
  const tabs = $$('[role="tab"]');
  const show = (t, focus) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $(`#${x.getAttribute('aria-controls')}`).toggleAttribute('data-hide', !on); });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); show(tabs[(i + k + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); show(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); show(tabs[tabs.length - 1], true); }
    });
  });
  const openPolicy = (id) => { const t = $(`#tab-${id}`); if (t) show(t); };
  $$('a[href="#policies"]').forEach((a) => a.addEventListener('click', () => openPolicy('voorwaarden')));

  // ---------- plannen ----------
  const f = $('[data-book]');
  if (!f || !D.items) return;
  const IT = D.items, XT = D.extras;
  const KEY = 'milkey-bookings';
  const bookings = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* demo zonder opslag */ } };
  const toMin = (s) => { const [h, m] = s.split(':'); return +h * 60 + +m; };
  const toHM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} uur${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const err = $('[data-error]'), daysEl = $('[data-days]'), slotsEl = $('[data-slots]'), done = $('[data-done]'), wrap = $('[data-bookwrap]');
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const monday = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const st = { week: monday(today), date: null, time: null };
  const main = () => f.querySelector('input[name="t"]:checked')?.value || null;
  const extras = () => $$('input[name="x"]:checked', f).map((b) => b.value);
  const price = (id, date) => (IT[id].deal && (date || iso(now)) <= D.dealEnd ? IT[id].deal : IT[id].p);
  const choice = (date = st.date) => {
    const m = main(), items = [];
    if (m) items.push({ id: m, n: IT[m].n, p: price(m, date), was: IT[m].p, m: IT[m].m });
    extras().forEach((id) => items.push({ id, n: XT[id].n, p: XT[id].p, was: XT[id].p, m: XT[id].m }));
    return { items, sum: items.reduce((a, i) => a + i.p, 0), was: items.reduce((a, i) => a + i.was, 0), min: items.reduce((a, i) => a + i.m, 0) };
  };
  const drink = () => {
    const d = f.querySelector('input[name="drink"]:checked')?.value || '';
    const bits = [d];
    if (D.milk.includes(d)) bits.push(`met ${f.querySelector('input[name="milk"]:checked').value}`);
    if (D.cream.includes(d) && f.elements.cream.checked) bits.push('met slagroom');
    return bits.join(' ');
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
  const renderForm = () => {
    const m = main();
    $$('input[name="x"]', f).forEach((x) => {
      const nd = XT[x.value].needs, ok = !nd || (m && nd.includes(m));
      x.disabled = !ok; if (!ok) x.checked = false;
    });
    const d = f.querySelector('input[name="drink"]:checked')?.value;
    $('[data-milk]').hidden = !D.milk.includes(d);
    $('[data-cream]').hidden = !D.cream.includes(d);
    $('[data-first]').hidden = !f.elements.first.checked;
    $('[data-mini-hint]').hidden = !extras().includes('mini');
    $('[data-blow-hint]').hidden = !(m && IT[m].hair);
  };
  const renderCard = () => {
    const c = choice();
    $('[data-a-list]').replaceChildren(...(c.items.length ? c.items.map((i) => { const li = document.createElement('li'); li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = i.n; li.lastChild.textContent = (i.id in XT ? '+' : '') + eur(i.p); return li; }) : [Object.assign(document.createElement('li'), { className: 'appt__empty', textContent: 'Kies een behandeling' })]));
    $('[data-a-drink]').textContent = drink();
    $('[data-a-date]').textContent = st.date ? nice(st.date, { weekday: 'short', day: 'numeric', month: 'short' }) : '–';
    $('[data-a-time]').textContent = st.time ? (c.items.length ? `${st.time} – ${toHM(toMin(st.time) + c.min)}` : st.time) : '–';
    $('[data-a-dur]').textContent = c.items.length ? dur(c.min) : '–';
    $('[data-total]').textContent = eur(c.sum);
    $('[data-save]').textContent = c.was > c.sum ? `December Deal: je bespaart ${eur(c.was - c.sum)}` : '';
  };
  const render = () => {
    renderForm();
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
  const goBook = (m) => { $('#boeken').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); toast(m); };
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    f.querySelector(`input[name="t"][value="${a.dataset.pick}"]`).checked = true; render();
    goBook(`${IT[a.dataset.pick].n} staat klaar. Kies nu je drankje, dag en tijd.`);
  }));
  $$('[data-pick-x]').forEach((a) => a.addEventListener('click', () => {
    const id = a.dataset.pickX, nd = XT[id].needs;
    let extra = '';
    if (nd && !nd.includes(main())) { f.querySelector('input[name="t"][value="bg"]').checked = true; extra = ` Dit kan bij buildergel, dus die staat er ook bij.`; }
    renderForm();
    f.querySelector(`input[name="x"][value="${id}"]`).checked = true; render();
    goBook(`${XT[id].n} is toegevoegd.${extra}`);
  }));

  let last, armed = null;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = choice(), v = (n) => f.elements[n].value.trim();
    const bad = (n, cond) => { f.elements[n].setAttribute('aria-invalid', cond); return cond; };
    const m = !main() ? (c.items.length ? 'Kies ook een hoofdbehandeling. Mama kiest haar eigen behandeling bij de Mini Spa.' : 'Kies eerst een behandeling.') : !st.date ? 'Kies een dag in de agenda.' : !st.time ? 'Kies een tijd.'
      : !free(st.date, c.min).includes(st.time) ? 'Deze tijd is net bezet. Kies een andere tijd.'
      : bad('name', !v('name')) ? 'Vul je naam in.' : bad('phone', v('phone').replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.'
      : bad('email', !v('email') || !f.elements.email.checkValidity()) ? 'Vul een geldig e-mailadres in.'
      : bad('agree', !f.elements.agree.checked) ? 'Lees de policies en vink aan dat je akkoord gaat.' : '';
    if (m) { err.textContent = m; f.querySelector('[aria-invalid="true"]')?.focus(); return; }
    const first = f.elements.first.checked, product = first ? f.querySelector('input[name="product"]:checked').value : null;
    last = { ref: `MK-${Date.now().toString(36).slice(-5).toUpperCase()}`, main: main(), ids: c.items.map((i) => i.id), items: c.items.map((i) => i.n), sum: c.sum, was: c.was, min: c.min, date: st.date, time: st.time, drink: drink(), first, product, name: v('name'), phone: v('phone'), email: v('email'), note: v('note') };
    save([...bookings(), last]);
    armed = null; $('[data-late]').hidden = true;
    $('.done__h').innerHTML = 'Tot snel, <em data-d-name></em>';
    $('[data-d-name]').textContent = last.name.split(' ')[0]; $('[data-d-ref]').textContent = last.ref;
    const rows = [['Behandeling', last.items.join(' + ')], ['Wanneer', `${nice(last.date)}, ${last.time} – ${toHM(toMin(last.time) + last.min)}`], ['Duur', `± ${dur(last.min)}`], ['Totaal', `${eur(last.sum)}${last.was > last.sum ? ` (December Deal, was ${eur(last.was)})` : ''}`], ['Drankje', last.drink], ['Waar', 'Milkey Studio, Enschede'], ...(last.note ? [['Opmerking', last.note]] : [])];
    $('[data-d-sum]').replaceChildren(...rows.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
    const notes = [['Betaling', 'Contant, direct na de behandeling.']];
    if (!IT[last.main].hair) { const g = new Date(`${last.date}T12:00`); g.setDate(g.getDate() + 5); notes.push(['Garantie', `5 dagen, t/m ${nice(iso(g))}. Bij een geldig garantiegeval krijg je een kosteloze correctie.`]); }
    if (first) notes.push(['Eerste afspraak', product === 'geen' ? 'Fijn! Kom zonder product op je nagels, dan kan Sonja de conditie van je natuurlijke nagels goed beoordelen.' : `Je gaf aan dat je nog ${{ buildergel: 'buildergel', biab: 'BIAB', acryl: 'acryl', anders: 'een ander product' }[product]} op je nagels hebt. Sonja weet het en houdt er rekening mee.`]);
    if (IT[last.main].hair) notes.push(['Voor je Fake Blow Out', D.blowTips.join(' ')]);
    if (last.ids.includes('mini')) notes.push(['Milkey Mini Spa', 'Maximaal één kindje per afspraak en mama blijft erbij. Laat je kindje vóór de behandeling nog even naar het toilet gaan.']);
    notes.push(['Te laat?', 'Ben je 15 minuten of meer te laat, dan kan de afspraak helaas niet doorgaan.']);
    $('[data-d-notes]').replaceChildren(...notes.map(([h, t]) => { const li = document.createElement('li'); li.innerHTML = '<b></b><span></span>'; li.firstChild.textContent = h; li.lastChild.textContent = t; return li; }));
    $('[data-cancel]').hidden = false; $('[data-move]').hidden = false;
    wrap.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderInbox(); toast('Je afspraak staat vast.');
  });
  $('[data-ics]').addEventListener('click', () => {
    const s = new Date(`${last.date}T${last.time}:00`), e2 = new Date(s.getTime() + last.min * 6e4);
    const fmt = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Milkey Studio//NL', 'BEGIN:VEVENT', `UID:${last.ref}@milkeystudio`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(s)}`, `DTEND:${fmt(e2)}`, `SUMMARY:Milkey Studio · ${last.items.join(' + ')}`, 'LOCATION:Milkey Studio\\, Enschede', `DESCRIPTION:Afspraak ${last.ref}. Drankje: ${last.drink}. Contant betalen na de behandeling.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `${last.ref}.ics`; document.body.append(a); a.click(); a.remove();
  });
  // Annuleren of wijzigen binnen 24 uur: eerst de policy tonen (50% van de behandeling), pas bij de tweede klik doorvoeren.
  const within24 = () => new Date(`${last.date}T${last.time}:00`) - new Date() < 864e5;
  const guard = (how) => {
    if (!within24() || armed === how) return true;
    armed = how;
    const w = $('[data-late]'); w.hidden = false;
    w.textContent = `Je afspraak is binnen 24 uur. Volgens de policies wordt bij ${how === 'cancel' ? 'annuleren' : 'wijzigen'} 50% van de behandeling (€${Number.isInteger(last.sum / 2) ? last.sum / 2 : (last.sum / 2).toFixed(2).replace(".", ",")}) in rekening gebracht. Klik nogmaals om toch te ${how === 'cancel' ? 'annuleren' : 'wijzigen'}.`;
    return false;
  };
  const release = (how) => save(bookings().map((b) => (b.ref === last.ref ? { ...b, cancelled: how } : b)));
  const back = () => { st.date = null; st.time = null; wrap.hidden = false; done.hidden = true; err.textContent = ''; };
  $('[data-cancel]').addEventListener('click', () => {
    if (!guard('cancel')) return;
    release('geannuleerd'); $('[data-cancel]').hidden = true; $('[data-move]').hidden = true; $('[data-late]').hidden = true;
    $('.done__h').textContent = 'Je afspraak is geannuleerd.'; renderInbox(); render(); toast('Geannuleerd. Het moment is weer vrij.');
  });
  $('[data-move]').addEventListener('click', () => {
    if (!guard('move')) return;
    release('gewijzigd'); back(); render(); renderInbox();
    $('#boeken').scrollIntoView({ block: 'start' }); toast(`Afspraak ${last.ref} is vrijgegeven. Je keuzes staan nog klaar: kies een nieuw moment.`);
  });
  $('[data-again]').addEventListener('click', () => { f.reset(); back(); st.week = monday(today); render(); $('#boeken').scrollIntoView({ block: 'start' }); });

  function renderInbox() {
    const list = bookings().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), ul = $('[data-inbox]');
    if (!list.length) return;
    ul.replaceChildren(...list.map((b) => {
      const li = document.createElement('li'); li.innerHTML = '<b></b><span></span><span></span>';
      if (b.cancelled) li.className = 'is-cancel';
      li.children[0].textContent = `${nice(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${b.time} · ${b.name}`;
      li.children[1].textContent = `${b.items.join(' + ')} · ± ${dur(b.min)} · ${eur(b.sum)} · ${b.drink}`;
      li.children[2].textContent = [b.ref, b.phone, b.first ? `eerste keer (product: ${b.product})` : '', b.note, b.cancelled].filter(Boolean).join(' · ');
      return li;
    }));
  }
  for (let w = 0; w < 4; w++) {
    const any = Array.from({ length: 7 }, (_, i) => { const d = new Date(st.week); d.setDate(d.getDate() + i); return free(iso(d), 30).length; }).some(Boolean);
    if (any) break; st.week.setDate(st.week.getDate() + 7);
  }
  render(); renderInbox();
})();
