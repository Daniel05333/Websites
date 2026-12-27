// Aluré care: direct online plannen (demo, opslag in deze browser), resultaat-schuifje en de Book now-actie.
// De 3D-effecten lopen in CSS; met een muis kun je kaarten extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const D = JSON.parse($('#al-data')?.textContent || '{}');
  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3800); };
  const eur = (p) => `€${Number.isInteger(p) ? p : p.toFixed(2).replace('.', ',')}`;
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nice = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', o);
  const now = new Date();
  const promoOn = (date) => !!D.promo && (!D.promo.end || (date || iso(now)) <= D.promo.end);
  if (promoOn()) document.documentElement.classList.add('is-promo');

  const nav = $('[data-nav]');
  const onScroll = () => nav?.classList.toggle('is-scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointerenter', () => { el.style.animation = 'none'; });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `perspective(1200px) rotateX(${-y * 7}deg) rotateY(${x * 10}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.animation = ''; });
  });

  // resultaat-schuifje: loopt vanzelf heen en weer (CSS), tot je zelf schuift
  const cmp = $('[data-cmp]'), cin = $('[data-cmp-in]');
  cin?.addEventListener('input', () => { cmp.classList.add('is-manual'); cmp.style.setProperty('--p', `${cin.value}%`); });

  // ---------- plannen ----------
  const f = $('[data-book]');
  if (!f || !D.facial) return;
  const F = D.facial;
  const KEY = 'alure-bookings';
  const bookings = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* demo zonder opslag */ } };
  const toMin = (s) => { const [h, m] = s.split(':'); return +h * 60 + +m; };
  const toHM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const err = $('[data-error]'), daysEl = $('[data-days]'), slotsEl = $('[data-slots]'), done = $('[data-done]'), wrap = $('[data-bookwrap]');
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const monday = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const st = { week: monday(today), date: null, time: null };
  const price = (date) => (promoOn(date) ? F.promo : F.p);
  const skin = () => f.querySelector('input[name="skin"]:checked')?.value || 'Weet ik niet';
  const wishes = () => $$('input[name="wish"]:checked', f).map((b) => b.value);

  const hoursOf = (s) => D.hours[new Date(`${s}T12:00`).getDay()];
  const busy = (s) => {
    const h = hoursOf(s); if (!h) return [];
    const [o, c] = h.map(toMin), span = (c - o) / 30, out = [];
    for (let k = 0; k < 3; k++) { const a = o + (hash(s + k) % span) * 30; out.push([a, a + 60]); }
    bookings().filter((b) => b.date === s && !b.cancelled).forEach((b) => out.push([toMin(b.time), toMin(b.time) + F.m]));
    return out;
  };
  const free = (s) => {
    const h = hoursOf(s);
    if (!h || new Date(`${s}T00:00`) < today) return [];
    const [o, c] = h.map(toMin), bz = busy(s), lead = s === iso(now) ? now.getHours() * 60 + now.getMinutes() + 120 : 0, out = [];
    for (let t = o; t + F.m <= c; t += 30) if (t >= lead && !bz.some(([a, b]) => t < b && t + F.m > a)) out.push(toHM(t));
    return out;
  };

  const renderDays = () => {
    const out = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(st.week); d.setDate(d.getDate() + i);
      const s = iso(d), open = !!hoursOf(s), past = d < today, n = past || !open ? 0 : free(s).length;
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
    const msg = (t) => slotsEl.replaceChildren(Object.assign(document.createElement('p'), { className: 'fine', textContent: t }));
    if (!st.date) return msg('Kies een dag hierboven.');
    const list = free(st.date);
    if (!list.length) return msg(`Op ${nice(st.date)} is alles vol. Kies een andere dag.`);
    slotsEl.replaceChildren(...list.map((t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.setAttribute('role', 'radio'); b.dataset.time = t; b.textContent = t; b.setAttribute('aria-checked', st.time === t); b.setAttribute('aria-label', `${t} tot ${toHM(toMin(t) + F.m)}`); return b; }));
  };
  const renderCard = () => {
    const w = wishes();
    $('[data-a-skin]').textContent = `Huidtype: ${skin().toLowerCase()}${w.length ? ` · ${w.join(', ').toLowerCase()}` : ''}`;
    $('[data-a-date]').textContent = st.date ? nice(st.date, { weekday: 'short', day: 'numeric', month: 'short' }) : '–';
    $('[data-a-time]').textContent = st.time ? `${st.time} – ${toHM(toMin(st.time) + F.m)}` : '–';
  };
  const render = () => {
    if (st.date && !free(st.date).length) st.date = null;
    if (st.time && st.date && !free(st.date).includes(st.time)) st.time = null;
    if (!st.date) st.time = null;
    renderDays(); renderSlots(); renderCard();
  };

  f.addEventListener('change', () => { err.textContent = ''; render(); });
  f.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  daysEl.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (!b || b.getAttribute('aria-disabled')) return; st.date = b.dataset.date; st.time = null; err.textContent = ''; render(); daysEl.querySelector(`[data-date="${st.date}"]`)?.focus(); });
  slotsEl.addEventListener('click', (e) => { const b = e.target.closest('.slot'); if (!b) return; st.time = b.dataset.time; err.textContent = ''; render(); slotsEl.querySelector(`[data-time="${st.time}"]`)?.focus(); });
  $$('[data-wk]').forEach((b) => b.addEventListener('click', () => { st.week.setDate(st.week.getDate() + 7 * +b.dataset.wk); render(); }));

  let last;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (n) => f.elements[n].value.trim();
    const bad = (n, cond) => { f.elements[n].setAttribute('aria-invalid', cond); return cond; };
    const m = !st.date ? 'Kies een dag in de agenda.' : !st.time ? 'Kies een tijd.'
      : !free(st.date).includes(st.time) ? 'Deze tijd is net bezet. Kies een andere tijd.'
      : bad('name', !v('name')) ? 'Vul je naam in.' : bad('phone', v('phone').replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.'
      : bad('email', !v('email') || !f.elements.email.checkValidity()) ? 'Vul een geldig e-mailadres in.' : '';
    if (m) { err.textContent = m; f.querySelector('[aria-invalid="true"]')?.focus(); return; }
    const p = price(st.date);
    last = { ref: `AL-${(Date.now().toString(36).slice(-3) + Math.random().toString(36).slice(2, 4)).toUpperCase().padEnd(5, "0")}`, date: st.date, time: st.time, skin: skin(), wishes: wishes(), sum: p, was: F.p, first: f.elements.first.checked, him: f.elements.him.checked, name: v('name'), phone: v('phone'), email: v('email'), note: v('note') };
    save([...bookings(), last]);
    $('.done__h').innerHTML = 'Tot snel, <i data-d-name></i>';
    $('[data-d-name]').textContent = last.name.split(' ')[0]; $('[data-d-ref]').textContent = last.ref;
    const rows = [['Behandeling', `${F.n}${last.him ? ' (for him)' : ''}`], ['Wanneer', `${nice(last.date)}, ${last.time} – ${toHM(toMin(last.time) + F.m)}`], ['Duur', `± ${F.treat} minuten behandeling`], ['Prijs', `${eur(last.sum)}${last.was > last.sum ? ` (Book now: ${D.promo.pct}% off, was ${eur(last.was)})` : ''}`], ['Waar', 'Aluré care, Enschede'], ...(last.note ? [['Opmerking', last.note]] : [])];
    $('[data-d-sum]').replaceChildren(...rows.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
    const notes = [['Afgestemd op jou', `Huidtype: ${last.skin.toLowerCase()}.${last.wishes.length ? ` Je wilt werken aan: ${last.wishes.join(', ').toLowerCase()}.` : ''} Zo kan je facial al worden voorbereid.`]];
    if (last.first) notes.push(['Je eerste facial', 'Je huid wordt eerst rustig bekeken, zodat de behandeling aansluit op jouw huidtype en behoeften.']);
    if (last.note) notes.push(['Doorgegeven', 'Je opmerking over allergieën, huid of medicatie is meegestuurd.']);
    notes.push(['Your moment', 'Take a moment for your self. ± 50 minuten alleen voor jou.']);
    notes.push(['Na je facial', 'Things your skin wishes you knew: consistency matters more than using lots of products.']);
    $('[data-d-notes]').replaceChildren(...notes.map(([h, t]) => { const li = document.createElement('li'); li.innerHTML = '<b></b><span></span>'; li.firstChild.textContent = h; li.lastChild.textContent = t; return li; }));
    $('[data-cancel]').hidden = false; $('[data-move]').hidden = false;
    wrap.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderInbox(); toast('Je facial staat vast.');
  });
  $('[data-ics]').addEventListener('click', () => {
    const s = new Date(`${last.date}T${last.time}:00`), e2 = new Date(s.getTime() + F.m * 6e4);
    const fmt = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Alure care//NL', 'BEGIN:VEVENT', `UID:${last.ref}@alurecare`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(s)}`, `DTEND:${fmt(e2)}`, `SUMMARY:Aluré care · ${F.n}`, 'LOCATION:Aluré care\\, Enschede', `DESCRIPTION:Afspraak ${last.ref}. Take a moment for your self.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `${last.ref}.ics`; document.body.append(a); a.click(); a.remove();
  });
  const release = (how) => save(bookings().map((b) => (b.ref === last.ref ? { ...b, cancelled: how } : b)));
  const back = () => { st.date = null; st.time = null; wrap.hidden = false; done.hidden = true; err.textContent = ''; };
  $('[data-cancel]').addEventListener('click', () => {
    release('geannuleerd'); $('[data-cancel]').hidden = true; $('[data-move]').hidden = true;
    $('.done__h').textContent = 'Je afspraak is geannuleerd.'; renderInbox(); render(); toast('Geannuleerd. Het moment is weer vrij.');
  });
  $('[data-move]').addEventListener('click', () => {
    release('gewijzigd'); back(); render(); renderInbox();
    $('#boeken').scrollIntoView({ block: 'start' }); toast(`Afspraak ${last.ref} is vrijgegeven. Je huidinfo staat nog klaar: kies een nieuw moment.`);
  });
  $('[data-again]').addEventListener('click', () => { f.reset(); back(); st.week = monday(today); render(); $('#boeken').scrollIntoView({ block: 'start' }); });

  function renderInbox() {
    const list = bookings().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), ul = $('[data-inbox]');
    if (!list.length) return;
    ul.replaceChildren(...list.map((b) => {
      const li = document.createElement('li'); li.innerHTML = '<b></b><span></span><span></span>';
      if (b.cancelled) li.className = 'is-cancel';
      li.children[0].textContent = `${nice(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${b.time} · ${b.name}${b.him ? ' (for him)' : ''}`;
      li.children[1].textContent = `Huid: ${b.skin.toLowerCase()}${b.wishes.length ? ` · ${b.wishes.join(', ').toLowerCase()}` : ''} · ${eur(b.sum)}`;
      li.children[2].textContent = [b.ref, b.phone, b.first ? 'eerste facial' : '', b.note, b.cancelled].filter(Boolean).join(' · ');
      return li;
    }));
  }
  for (let w = 0; w < 4; w++) {
    const any = Array.from({ length: 7 }, (_, i) => { const d = new Date(st.week); d.setDate(d.getDate() + i); return free(iso(d)).length; }).some(Boolean);
    if (any) break; st.week.setDate(st.week.getDate() + 7);
  }
  render(); renderInbox();
})();
