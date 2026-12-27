// Lash perfection: direct online een afspraak plannen (demo, opslag in deze browser).
// De 3D-effecten lopen in CSS; met een muis kun je kaarten extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const D = JSON.parse($('#lp-data')?.textContent || '{}');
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

  // werk filteren
  $('[data-filters]')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    $$('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $$('[data-gal] > li').forEach((li) => { const on = b.dataset.f === 'all' || li.dataset.c.split(' ').includes(b.dataset.f); li.toggleAttribute('data-off', !on); if (on) li.classList.add('in'); });
  });

  // ---------- afspraak plannen ----------
  const f = $('[data-book]');
  if (!f || !D.items) return;
  const eur = (p) => (Number.isInteger(p) ? `€${p},-` : `€${p.toFixed(2).replace('.', ',')}`);
  const KEY = 'lp-bookings';
  const bookings = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* demo zonder opslag */ } };
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMin = (s) => { const [h, m] = s.split(':'); return +h * 60 + +m; };
  const toHM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} uur${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
  const nice = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', o);
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const err = $('[data-error]'), notice = $('[data-notice]'), daysEl = $('[data-days]'), slotsEl = $('[data-slots]'), done = $('[data-done]'), wrap = $('[data-bookwrap]');
  const now = new Date(), today = new Date(now); today.setHours(0, 0, 0, 0);
  const monday = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const st = { week: monday(today), date: null, time: null };
  const rmField = $('[data-rm-field]');

  // wenkbrauwen: brow lamination is incl. shapen en verven; pincet of wax
  const browRules = (changed) => {
    const bx = (v) => f.querySelector(`input[name="brow"][value="${v}"]`);
    if (changed === 'brow-tweeze' && bx('brow-tweeze').checked) bx('brow-wax').checked = false;
    if (changed === 'brow-wax' && bx('brow-wax').checked) bx('brow-tweeze').checked = false;
    const lam = bx('brow-lam').checked;
    ['brow-tweeze', 'brow-wax', 'brow-tint'].forEach((v) => { if (lam) bx(v).checked = false; bx(v).disabled = lam; });
    const lash = D.items[f.lash.value];
    const canRm = !!lash && lash.k !== 'refill';
    $$('input[name="takeoff"]', f).forEach((r) => { r.disabled = !canRm && r.value !== ''; });
    if (!canRm) f.querySelector('input[name="takeoff"][value=""]').checked = true;
    rmField.setAttribute('aria-disabled', !canRm);
    $('[data-rm-hint]').textContent = !lash ? 'Alleen nodig bij een wimperbehandeling.' : lash.k === 'refill' ? 'Je kiest opvullen: je eigen set blijft gewoon zitten.' : 'Heb je extensions van een andere styliste? Geef het hier aan, dan plan ik er tijd voor in.';
  };
  const choice = () => {
    const lash = D.items[f.lash.value], brows = $$('input[name="brow"]:checked', f).map((b) => ({ id: b.value, ...D.items[b.value] }));
    const rm = lash && lash.k !== 'refill' && D.items[f.takeoff.value];
    const parts = [...(lash ? [{ id: f.lash.value, ...lash }] : []), ...brows, ...(rm ? [{ id: f.takeoff.value, ...rm }] : [])];
    const main = parts[0];
    return { lash, lashId: f.lash.value, brows, rm, parts, main, title: main ? main.n : null, extras: parts.slice(1).map((x) => x.n), sum: parts.reduce((a, x) => a + x.p, 0), min: parts.reduce((a, x) => a + x.m, 0) };
  };
  const hoursOf = (s) => D.hours[new Date(`${s}T12:00`).getDay()];
  // voorbeeldbezetting (twee vaste blokken per dag) + afspraken uit deze demo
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
  const need = () => choice().min || 60;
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
    if (!list.length) return msg(`Op ${nice(st.date)} past deze behandeling niet meer. Kies een andere dag.`);
    slotsEl.replaceChildren(...list.map((t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.setAttribute('role', 'radio'); b.dataset.time = t; b.textContent = t; b.setAttribute('aria-checked', st.time === t); b.setAttribute('aria-label', c.main ? `${t} tot ${toHM(toMin(t) + c.min)}` : t); return b; }));
  };
  const renderCard = () => {
    const c = choice();
    $('[data-a-treat]').textContent = c.title || 'Kies een behandeling';
    $('[data-a-extras]').textContent = c.extras.map((x) => `+ ${x}`).join(' · ');
    $('[data-a-date]').textContent = st.date ? nice(st.date, { weekday: 'short', day: 'numeric', month: 'short' }) : '–';
    $('[data-a-time]').textContent = st.time ? (c.main ? `${st.time} – ${toHM(toMin(st.time) + c.min)}` : st.time) : '–';
    $('[data-a-dur]').textContent = c.main ? dur(c.min) : '–';
    $('[data-total]').textContent = eur(c.sum);
  };
  const render = () => {
    if (st.date && !free(st.date, need()).length) st.date = null;
    if (st.time && st.date && !free(st.date, need()).includes(st.time)) st.time = null;
    if (!st.date) st.time = null;
    renderDays(); renderSlots(); renderCard();
  };

  daysEl.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (!b || b.getAttribute('aria-disabled')) return; st.date = b.dataset.date; st.time = null; err.textContent = ''; render(); daysEl.querySelector(`[data-date="${st.date}"]`)?.focus(); });
  slotsEl.addEventListener('click', (e) => { const b = e.target.closest('.slot'); if (!b) return; st.time = b.dataset.time; err.textContent = ''; render(); slotsEl.querySelector(`[data-time="${st.time}"]`)?.focus(); });
  $$('[data-wk]').forEach((b) => b.addEventListener('click', () => { st.week.setDate(st.week.getDate() + 7 * +b.dataset.wk); render(); }));
  f.addEventListener('change', (e) => { e.target.removeAttribute('aria-invalid'); if (['lash', 'brow', 'takeoff'].includes(e.target.name)) { browRules(e.target.value); err.textContent = ''; render(); } });
  f.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    const id = a.dataset.pick, it = D.items[id];
    if (it.k === 'brow') { f.lash.value = f.lash.value || ''; const bx = f.querySelector(`input[name="brow"][value="${id}"]`); bx.checked = true; browRules(id); }
    else { f.lash.value = id; browRules(); }
    render(); $('#boeken').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    toast(`${it.n} staat klaar. Kies nu je dag en tijd.`);
  }));

  let last;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = choice(), v = (n) => f[n].value.trim();
    const bad = (n, cond) => { f[n].setAttribute('aria-invalid', cond); return cond; };
    const m = !c.main ? 'Kies eerst je behandeling.' : !st.date ? 'Kies een dag in de agenda.' : !st.time ? 'Kies een tijd.'
      : !free(st.date, c.min).includes(st.time) ? 'Deze tijd is net bezet. Kies een andere tijd.'
      : bad('name', !v('name')) ? 'Vul je naam in.' : bad('phone', v('phone').replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.'
      : bad('email', !v('email') || !f.email.checkValidity()) ? 'Vul een geldig e-mailadres in.'
      : bad('rules', !f.rules.checked) ? 'Lees de huisregels en vink aan dat je akkoord gaat.' : '';
    if (m) { err.textContent = m; f.querySelector('[aria-invalid="true"]')?.focus(); return; }
    last = { ref: `LP-${Date.now().toString(36).slice(-5).toUpperCase()}`, treat: c.title, lashId: c.lashId, kind: c.lash?.k, extras: c.extras, rm: c.rm ? c.rm.n : '', brows: c.brows.map((b) => b.id), sum: c.sum, min: c.min, date: st.date, time: st.time, name: v('name'), phone: v('phone'), email: v('email'), note: v('note') };
    save([...bookings(), last]);
    notice.hidden = true;
    $('.done__h').innerHTML = 'Tot dan, <span class="script" data-d-name></span>';
    $('[data-d-name]').textContent = last.name.split(' ')[0]; $('[data-d-ref]').textContent = last.ref;
    const rows = [['Behandeling', last.treat], ...(last.extras.length ? [['Erbij', last.extras.join(', ')]] : []),
      ['Wanneer', `${nice(last.date)}, ${last.time} – ${toHM(toMin(last.time) + last.min)}`], ['Duur', `± ${dur(last.min)}`], ['Totaal', `${eur(last.sum)}, contant na de behandeling`], ['Waar', `${D.place} (home based)`], ...(last.note ? [['Wens', last.note]] : [])];
    $('[data-d-sum]').replaceChildren(...rows.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
    $('[data-cancel]').hidden = false; $('[data-move]').hidden = false; $('[data-refill]').hidden = last.kind !== 'new';
    wrap.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderInbox(); toast('Je afspraak staat vast.');
  });
  $('[data-ics]').addEventListener('click', () => {
    const s = new Date(`${last.date}T${last.time}:00`), e2 = new Date(s.getTime() + last.min * 6e4);
    const fmt = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lash perfection//NL', 'BEGIN:VEVENT', `UID:${last.ref}@lashperfection`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(s)}`, `DTEND:${fmt(e2)}`, `SUMMARY:Lash perfection · ${last.treat}`, `LOCATION:${D.place}`, `DESCRIPTION:Afspraak ${last.ref}. Kom graag zonder oogmake-up\\, mascara en crème rondom de ogen. Betalen: contant na de behandeling.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `${last.ref}.ics`; document.body.append(a); a.click(); a.remove();
  });
  // huisregel: afmelden of verplaatsen minder dan 24 uur vooraf = 50% van de behandeling
  const lateFee = () => (new Date(`${last.date}T${last.time}:00`) - Date.now() < 24 * 3600e3 ? last.sum / 2 : 0);
  const release = (how) => { const fee = lateFee(); save(bookings().map((b) => (b.ref === last.ref ? { ...b, cancelled: how, fee } : b))); return fee; };
  $('[data-cancel]').addEventListener('click', () => {
    const fee = release('afgemeld');
    $('[data-cancel]').hidden = true; $('[data-move]').hidden = true; $('[data-refill]').hidden = true;
    $('.done__h').textContent = fee ? `Afgemeld. Omdat het binnen 24 uur is, wordt volgens de huisregels 50% (${eur(fee)}) in rekening gebracht.` : 'Je afspraak is kosteloos afgemeld.';
    renderInbox(); render(); toast(fee ? `Binnen 24 uur: ${eur(fee)} in rekening.` : 'Afgemeld. Het moment is weer vrij.');
  });
  const back = () => { st.date = null; st.time = null; wrap.hidden = false; done.hidden = true; err.textContent = ''; };
  $('[data-move]').addEventListener('click', () => {
    const fee = release('verplaatst');
    back(); browRules(); render(); renderInbox();
    notice.hidden = false;
    notice.textContent = fee ? `Je oude afspraak (${last.ref}) is vrijgegeven. Verplaatsen binnen 24 uur: volgens de huisregels wordt 50% (${eur(fee)}) in rekening gebracht. Kies hieronder een nieuw moment.` : `Je oude afspraak (${last.ref}) is kosteloos vrijgegeven. Kies hieronder een nieuw moment.`;
    $('#boeken').scrollIntoView({ block: 'start' });
  });
  // na een nieuwe set: meteen de opvulafspraak over 2 weken plannen
  $('[data-refill]').addEventListener('click', () => {
    const id = last.lashId.replace('-new', '-2'), d = new Date(`${last.date}T12:00`); d.setDate(d.getDate() + 14);
    back(); f.lash.value = id; f.takeoff.value = ''; $$('input[name="brow"]', f).forEach((b) => { b.checked = false; });
    browRules(); st.week = monday(d); render(); notice.hidden = true;
    $('#boeken').scrollIntoView({ block: 'start' }); toast(`${D.items[id].n} staat klaar, 2 weken na je nieuwe set.`);
  });
  $('[data-again]').addEventListener('click', () => { f.reset(); back(); notice.hidden = true; st.week = monday(today); browRules(); render(); $('#boeken').scrollIntoView({ block: 'start' }); });

  function renderInbox() {
    const list = bookings().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), ul = $('[data-inbox]');
    if (!list.length) return;
    ul.replaceChildren(...list.map((b) => {
      const li = document.createElement('li'); li.innerHTML = '<b></b><span></span><span></span>';
      if (b.cancelled) li.className = 'is-cancel';
      li.children[0].textContent = `${nice(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${b.time} · ${b.name}`;
      li.children[1].textContent = `${b.treat}${b.extras.length ? ` + ${b.extras.join(', ')}` : ''} · ± ${dur(b.min)} · ${eur(b.sum)}`;
      li.children[2].textContent = [b.ref, b.rm && `${b.rm.replace('Verwijderen: ', 'eerst verwijderen: ')}, extra tijd ingepland`, b.note, b.phone, b.cancelled && (b.fee ? `${b.cancelled} binnen 24 uur: ${eur(b.fee)}` : `kosteloos ${b.cancelled}`)].filter(Boolean).join(' · ');
      return li;
    }));
  }
  // staat er deze week niets meer open, begin dan bij de eerstvolgende week met een vrij moment
  for (let w = 0; w < 4; w++) {
    const any = Array.from({ length: 7 }, (_, i) => { const d = new Date(st.week); d.setDate(d.getDate() + i); return free(iso(d), 60).length; }).some(Boolean);
    if (any) break; st.week.setDate(st.week.getDate() + 7);
  }
  browRules(); render(); renderInbox();
})();
