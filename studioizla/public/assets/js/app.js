// Studio Izla: direct online een afspraak plannen (demo, opslag in deze browser).
// De 3D-effecten lopen in CSS; met een muis kun je kaarten extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const D = JSON.parse($('#si-data')?.textContent || '{}');
  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3400); };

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

  // ---------- afspraak plannen ----------
  const f = $('[data-book]');
  if (!f || !D.items) return;
  const eur = (p) => (Number.isInteger(p) ? `€${p}` : `€${p.toFixed(2).replace('.', ',')}`);
  const KEY = 'si-bookings';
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
  const monday = (d) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const st = { week: monday(today), date: null, time: null };

  const choice = () => {
    const t = D.items[f.treat.value], ns = +f.stickers.value, xs = [];
    if (f.removal.checked) xs.push({ n: D.items.removal.n, p: D.items.removal.p, m: D.items.removal.m });
    if (ns) xs.push({ n: `Stickers (${ns} ${ns === 1 ? 'nagel' : 'nagels'})`, p: ns * D.items.sticker.p, m: ns * D.items.sticker.m });
    return { id: f.treat.value, t, xs, sum: (t ? t.p : 0) + xs.reduce((a, x) => a + x.p, 0), min: t ? t.m + xs.reduce((a, x) => a + x.m, 0) : 0 };
  };
  const slotsOf = (s) => D.slots[new Date(`${s}T12:00`).getDay()] || [];
  // voorbeeldbezetting (ongeveer een derde van de plekken) + afspraken uit deze demo
  const taken = (s) => {
    const out = new Set(slotsOf(s).filter((t) => hash(s + t) % 3 === 0));
    bookings().filter((b) => b.date === s && !b.cancelled).forEach((b) => out.add(b.time));
    return out;
  };
  const free = (s) => {
    if (new Date(`${s}T00:00`) < today) return [];
    const tk = taken(s), lead = s === iso(now) ? now.getHours() * 60 + now.getMinutes() + 180 : 0;
    return slotsOf(s).filter((t) => toMin(t) >= lead && !tk.has(t));
  };
  const renderDays = () => {
    const out = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(st.week); d.setDate(d.getDate() + i);
      const s = iso(d), open = slotsOf(s).length, past = d < today, n = past || !open ? 0 : free(s).length;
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
    const list = free(st.date);
    if (!list.length) return msg(`Op ${nice(st.date)} is alles bezet. Kies een andere dag.`);
    slotsEl.replaceChildren(...list.map((t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.setAttribute('role', 'radio'); b.dataset.time = t; b.textContent = t; b.setAttribute('aria-checked', st.time === t); b.setAttribute('aria-label', c.t ? `${t} tot ${toHM(toMin(t) + c.min)}` : t); return b; }));
  };
  const renderCard = () => {
    const c = choice();
    $('[data-a-treat]').textContent = c.t ? c.t.n : 'Kies een behandeling';
    $('[data-a-extras]').textContent = c.xs.map((x) => `+ ${x.n}`).join(' · ');
    $('[data-a-date]').textContent = st.date ? nice(st.date, { weekday: 'short', day: 'numeric', month: 'short' }) : '–';
    $('[data-a-time]').textContent = st.time ? (c.t ? `${st.time} – ${toHM(toMin(st.time) + c.min)}` : st.time) : '–';
    $('[data-a-dur]').textContent = c.t ? dur(c.min) : '–';
    $('[data-total]').textContent = eur(c.sum);
  };
  const render = () => { if (st.time && st.date && !free(st.date).includes(st.time)) st.time = null; renderDays(); renderSlots(); renderCard(); };

  daysEl.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (!b || b.getAttribute('aria-disabled')) return; st.date = b.dataset.date; st.time = null; err.textContent = ''; render(); daysEl.querySelector(`[data-date="${st.date}"]`)?.focus(); });
  slotsEl.addEventListener('click', (e) => { const b = e.target.closest('.slot'); if (!b) return; st.time = b.dataset.time; err.textContent = ''; render(); slotsEl.querySelector(`[data-time="${st.time}"]`)?.focus(); });
  $$('[data-wk]').forEach((b) => b.addEventListener('click', () => { st.week.setDate(st.week.getDate() + 7 * +b.dataset.wk); render(); }));
  const setSt = (n) => { n = Math.max(0, Math.min(10, n)); f.stickers.value = n; $('[data-st-out]').textContent = n; $('[data-st="-1"]').disabled = !n; $('[data-st="1"]').disabled = n >= 10; render(); };
  $$('[data-st]').forEach((b) => b.addEventListener('click', () => setSt(+f.stickers.value + +b.dataset.st)));
  f.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); if (['treat', 'removal'].includes(e.target.name)) { err.textContent = ''; render(); } });
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    const r = f.querySelector(`input[name="treat"][value="${a.dataset.pick}"]`);
    r.checked = true; render(); $('#boeken').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    toast(`${D.items[a.dataset.pick].n} staat klaar. Kies nu je dag en tijd.`);
  }));

  let last;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = choice(), v = (n) => f[n].value.trim();
    const bad = (n, cond) => { f[n].setAttribute('aria-invalid', cond); return cond; };
    const m = !c.t ? 'Kies eerst je behandeling.' : !st.date ? 'Kies een dag in de agenda.' : !st.time ? 'Kies een tijd.'
      : !free(st.date).includes(st.time) ? 'Deze tijd is net bezet. Kies een andere tijd.'
      : bad('name', !v('name')) ? 'Vul je naam in.' : bad('phone', v('phone').replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.'
      : bad('email', !v('email') || !f.email.checkValidity()) ? 'Vul een geldig e-mailadres in.'
      : bad('rules', !f.rules.checked) ? 'Lees de huisregels en vink aan dat je akkoord gaat.' : '';
    if (m) { err.textContent = m; f.querySelector('[aria-invalid="true"]')?.focus(); return; }
    last = { ref: `SI-${Date.now().toString(36).slice(-5).toUpperCase()}`, treat: c.t.n, tp: c.t.p, extras: c.xs.map((x) => x.n), removal: f.removal.checked, sum: c.sum, min: c.min, date: st.date, time: st.time, name: v('name'), phone: v('phone'), email: v('email'), note: v('note') };
    save([...bookings(), last]);
    $('.done__h').innerHTML = 'Tot dan, <em data-d-name></em>!';
    $('[data-d-name]').textContent = last.name.split(' ')[0]; $('[data-d-ref]').textContent = last.ref;
    const rows = [['Behandeling', last.treat], ...(last.extras.length ? [['Extra\'s', last.extras.join(', ')]] : []),
      ['Wanneer', `${nice(last.date)}, ${last.time} – ${toHM(toMin(last.time) + last.min)}`], ['Duur', `± ${dur(last.min)}`], ['Totaal', `${eur(last.sum)}, betalen in de studio`], ['Waar', D.place], ...(last.note ? [['Wens', last.note]] : [])];
    $('[data-d-sum]').replaceChildren(...rows.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
    $('[data-cancel]').hidden = false;
    wrap.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderInbox(); toast('Je afspraak staat vast.');
  });
  $('[data-ics]').addEventListener('click', () => {
    const s = new Date(`${last.date}T${last.time}:00`), e2 = new Date(s.getTime() + last.min * 6e4);
    const fmt = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Studio Izla//NL', 'BEGIN:VEVENT', `UID:${last.ref}@studioizla`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(s)}`, `DTEND:${fmt(e2)}`, `SUMMARY:Studio Izla · ${last.treat}`, `LOCATION:${D.place}`, `DESCRIPTION:Afspraak ${last.ref}. Kom op tijd: bij 15 minuten of meer vertraging kan de afspraak niet doorgaan.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `${last.ref}.ics`; document.body.append(a); a.click(); a.remove();
  });
  // huisregel: kosteloos tot 24 uur vooraf, daarna 50% van de behandeling
  $('[data-cancel]').addEventListener('click', () => {
    const late = new Date(`${last.date}T${last.time}:00`) - Date.now() < 24 * 3600e3, fee = late ? last.tp / 2 : 0;
    save(bookings().map((b) => (b.ref === last.ref ? { ...b, cancelled: true, fee } : b)));
    $('[data-cancel]').hidden = true;
    $('.done__h').textContent = late ? `Geannuleerd. Volgens de huisregels wordt 50% (${eur(fee)}) in rekening gebracht.` : 'Je afspraak is kosteloos geannuleerd.';
    renderInbox(); render(); toast(late ? `Binnen 24 uur: ${eur(fee)} annuleringskosten.` : 'Geannuleerd. De plek is weer vrij.');
  });
  $('[data-again]').addEventListener('click', () => { f.reset(); st.date = null; st.time = null; wrap.hidden = false; done.hidden = true; setSt(0); $('#boeken').scrollIntoView({ block: 'start' }); });

  function renderInbox() {
    const list = bookings().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), ul = $('[data-inbox]');
    if (!list.length) return;
    ul.replaceChildren(...list.map((b) => {
      const li = document.createElement('li'); li.innerHTML = '<b></b><span></span><span></span>';
      if (b.cancelled) li.className = 'is-cancel';
      li.children[0].textContent = `${nice(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${b.time} · ${b.name}`;
      li.children[1].textContent = `${b.treat}${b.extras.length ? ` + ${b.extras.join(', ')}` : ''} · ± ${dur(b.min)} · ${eur(b.sum)}`;
      li.children[2].textContent = [b.ref, b.removal && 'oude set eraf: extra tijd ingepland', b.note, b.phone, b.cancelled && (b.fee ? `geannuleerd binnen 24 uur: ${eur(b.fee)}` : 'kosteloos geannuleerd')].filter(Boolean).join(' · ');
      return li;
    }));
  }
  // staat er deze week niets meer open, begin dan bij de eerstvolgende week met een vrije plek
  for (let w = 0; w < 4; w++) {
    const any = Array.from({ length: 7 }, (_, i) => { const d = new Date(st.week); d.setDate(d.getDate() + i); return free(iso(d)).length; }).some(Boolean);
    if (any) break; st.week.setDate(st.week.getDate() + 7);
  }
  setSt(0); renderInbox();
})();
