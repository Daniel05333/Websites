// HogeBoekel Events: 3D-hero met zalencarrousel, zalen met fotowissel, New Years-reservering met aftelklok,
// beschikbaarheid per zaal en aanvraag van datum of bezichtiging. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const DATA = JSON.parse($('#hb-data')?.textContent || '{}');
  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3200); };
  const ref = (p) => `${p}-${Date.now().toString(36).slice(-4).toUpperCase()}`;

  const nav = $('[data-nav]');
  const onScroll = () => nav?.classList.toggle('is-scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `rotateX(${-y * 8}deg) rotateY(${x * 12}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  // ---------- hero: HB in 3D, draaiende zalencarrousel en gouden glinstering ----------
  const hero = $('[data-hero]'), ring = $('[data-ring]'), emboss = $('[data-emboss]'), canvas = $('[data-glow]');
  if (hero && ring) {
    let px = 0, py = 0, cx = 0, cy = 0, visible = true, spin = 0, last = performance.now();
    if (fine) hero.addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
    let hover = false;
    ring.addEventListener('pointerenter', () => { hover = true; }); ring.addEventListener('pointerleave', () => { hover = false; });
    ring.addEventListener('focusin', (e) => { const i = +e.target.closest('.card3d').style.getPropertyValue('--i'); spin = -i * 90; });
    const ctx = canvas?.getContext('2d');
    let W = 0, H = 0, dots = [];
    const size = () => { if (!ctx) return; const d = Math.min(devicePixelRatio, 2); W = canvas.width = canvas.offsetWidth * d; H = canvas.height = canvas.offsetHeight * d; dots = Array.from({ length: Math.round(Math.min(70, W / 24)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.5 + 0.4) * d, s: Math.random() * 0.3 + 0.05, p: Math.random() * 6 })); };
    size(); addEventListener('resize', size);
    const frame = (t) => {
      const dt = Math.min(t - last, 50); last = t;
      if (visible) {
        if (!reduce && !hover) spin -= dt * 0.012;
        cx += (px - cx) * 0.06; cy += (py - cy) * 0.06;
        ring.style.setProperty('--ry', `${spin + cx * 40}deg`); ring.style.setProperty('--rx', `${-6 - cy * 10}deg`);
        const idle = reduce ? 0 : Math.sin(t / 2600) * 0.25;
        emboss?.style.setProperty('--ery', `${16 + (cx + idle) * 24}deg`); emboss?.style.setProperty('--erx', `${8 - cy * 14}deg`); emboss?.style.setProperty('--sheen', `${40 - (cx + idle) * 90}%`);
        if (ctx && !reduce) {
          ctx.clearRect(0, 0, W, H);
          for (const d of dots) { d.y -= d.s; if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; } ctx.beginPath(); ctx.fillStyle = `rgba(222,186,112,${0.18 + 0.32 * Math.sin(t / 900 + d.p)})`; ctx.arc(d.x + Math.sin(t / 2000 + d.p) * 8, d.y, d.r, 0, 7); ctx.fill(); }
        }
      }
      if (!reduce) requestAnimationFrame(frame);
    };
    if (reduce) frame(performance.now()); else requestAnimationFrame(frame);
  }

  // ---------- zalen: tabs en fotowissel ----------
  const tabset = (btns, onSet) => {
    const set = (b, focus) => { btns.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; }); onSet(b); if (focus) b.focus(); };
    btns.forEach((b, i) => {
      b.tabIndex = b.getAttribute('aria-selected') === 'true' ? 0 : -1;
      b.addEventListener('click', () => set(b));
      b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set(btns[(i + d + btns.length) % btns.length], true); } });
    });
    return set;
  };
  const hTabs = $$('[data-htab]');
  const setHall = tabset(hTabs, (b) => $$('[data-pane]').forEach((p) => { const on = p.dataset.pane === b.dataset.htab; p.toggleAttribute('data-off', !on); p.classList.toggle('is-in', on && !reduce); }));
  $$('[data-go]').forEach((a) => a.addEventListener('click', () => { const b = hTabs.find((x) => x.dataset.htab === a.dataset.go); if (b) setHall(b); }));
  $$('[data-pane]').forEach((p) => {
    const main = $('[data-main]', p), thumbs = $$('[data-thumb]', p);
    thumbs.forEach((t) => t.addEventListener('click', () => {
      thumbs.forEach((x) => x.setAttribute('aria-pressed', x === t));
      const src = t.querySelector('img').currentSrc || t.querySelector('img').src;
      if (reduce) { main.src = src; return; }
      main.classList.add('is-swap'); setTimeout(() => { main.src = src; main.classList.remove('is-swap'); }, 200);
    }));
  });

  // ---------- New Years Party: aftelklok, ticket en reserveren ----------
  const nye = DATA.nye;
  if (nye) {
    const start = new Date(nye.start).getTime(), cd = $('[data-countdown]'), mini = $('[data-countdown-mini]');
    const tick = () => {
      const ms = start - Date.now();
      if (ms <= 0) { cd?.replaceChildren(Object.assign(document.createElement('p'), { textContent: 'Het feest is begonnen. Gelukkig nieuwjaar!' })); if (mini) mini.textContent = 'Nu bezig'; return false; }
      const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
      const v = { d, h, m, s };
      $$('[data-cd]').forEach((el) => { el.textContent = String(v[el.dataset.cd]).padStart(el.dataset.cd === 'd' ? 1 : 2, '0'); });
      if (mini) mini.textContent = `31.12.26 · 20:30 · nog ${d} ${d === 1 ? 'dag' : 'dagen'} en ${h} uur`;
      return true;
    };
    if (tick()) setInterval(tick, 1000);
    const tStage = $('[data-ticket-stage]'), ticket = $('[data-ticket]');
    if (fine && !reduce && tStage) {
      tStage.addEventListener('pointermove', (e) => { const r = ticket.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; ticket.style.setProperty('--ty', `${x * 26}deg`); ticket.style.setProperty('--tx', `${-y * 18}deg`); ticket.style.setProperty('--shine', `${60 - x * 120}%`); });
      tStage.addEventListener('pointerleave', () => { ticket.style.removeProperty('--ty'); ticket.style.removeProperty('--tx'); ticket.style.removeProperty('--shine'); });
    }
  }
  const icsDownload = (name, title, startD, mins, desc) => {
    const f = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
    const end = new Date(startD.getTime() + mins * 6e4);
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HogeBoekel Events//NL', 'BEGIN:VEVENT', `UID:${name}@hogeboekel`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(startD)}`, `DTEND:${f(end)}`, `SUMMARY:${title}`, `LOCATION:${DATA.nye.place.replace(/,/g, '\\,')}`, `DESCRIPTION:${desc}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `${name}.ics`; document.body.append(a); a.click(); a.remove();
  };
  const dl = (el, rows) => el.replaceChildren(...rows.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
  const validContact = (f, errEl) => {
    const bad = (n, c) => { f[n].setAttribute('aria-invalid', c); return c; };
    const m = bad('name', !f.name.value.trim()) ? 'Vul je naam in.' : bad('phone', f.phone.value.replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.' : bad('email', !f.email.value.trim() || !f.email.checkValidity()) ? 'Vul een geldig e-mailadres in.' : '';
    errEl.textContent = m; return !m;
  };

  const res = $('[data-res]'), resDone = $('[data-res-done]');
  let lastRes;
  if (res && nye) {
    const out = $('[data-qty-out]'), total = $('[data-total]');
    const setQty = (n) => { n = Math.max(1, Math.min(20, n)); res.people.value = n; out.textContent = n; total.textContent = `€${n * nye.price},-`; $('[data-qty="-1"]').disabled = n <= 1; $('[data-qty="1"]').disabled = n >= 20; };
    $$('[data-qty]', res).forEach((b) => b.addEventListener('click', () => setQty(+res.people.value + +b.dataset.qty)));
    setQty(2);
    res.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
    res.addEventListener('submit', (e) => {
      e.preventDefault();
      if (new Date(nye.start).getTime() < Date.now()) { $('[data-res-error]').textContent = 'Dit event is al begonnen.'; return; }
      if (!validContact(res, $('[data-res-error]'))) return;
      const n = +res.people.value;
      lastRes = { kind: 'nye', ref: ref('NY27'), people: n, total: n * nye.price, name: res.name.value.trim(), phone: res.phone.value.trim(), email: res.email.value.trim(), note: res.note.value.trim(), date: '2026-12-31' };
      store.set('hb-nye', [...store.get('hb-nye', []), lastRes]);
      $('[data-r-name]').textContent = lastRes.name.split(' ')[0]; $('[data-r-ref]').textContent = lastRes.ref;
      const rows = [['Event', 'New Years Party 2027'], ['Wanneer', 'Do 31 december 2026, 20:30'], ['Personen', String(n)], ['Totaal', `€${lastRes.total},- (€${nye.price},- p.p.)`]];
      if (lastRes.note) rows.push(['Aan tafel met', lastRes.note]);
      rows.push(['Betalen', 'Je ontvangt de betaallink per e-mail']);
      dl($('[data-r-sum]'), rows);
      res.hidden = true; resDone.hidden = false; resDone.focus({ preventScroll: true }); resDone.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      renderInbox(); toast('Je plekken voor New Years zijn gereserveerd.');
    });
    $('[data-r-ics]').addEventListener('click', () => icsDownload(lastRes.ref, 'New Years Party 2027 · HogeBoekel', new Date(nye.start), 330, `Reservering ${lastRes.ref} · ${lastRes.people} personen`));
    $('[data-r-again]').addEventListener('click', () => { res.reset(); setQty(2); res.hidden = false; resDone.hidden = true; res.name.focus(); });
  }

  // ---------- beschikbaarheid per zaal ----------
  const rq = $('[data-request]');
  if (!DATA.halls || !rq) return;
  const HALLS = Object.keys(DATA.halls);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nice = (s) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const cap1 = (s) => s.replace(/^./, (c) => c.toUpperCase());
  const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const requests = () => store.get('hb-requests', []);
  const NYE_DAY = '2026-12-31';
  const info = (s, hall) => {
    const d = new Date(`${s}T12:00`); d.setHours(0, 0, 0, 0);
    if (d < today) return 'past';
    if (hall === 'advies') { const all = HALLS.map((h) => info(s, h)); return all.includes('free') ? 'free' : all.includes('opt') ? 'opt' : 'full'; }
    if (s === NYE_DAY) return 'full';
    if (DATA.full[hall]?.includes(s)) return 'full';
    if (DATA.option[hall]?.includes(s) || requests().some((r) => r.mode === 'date' && r.date === s && r.hall === hall)) return 'opt';
    const h = hash(s + hall) % 10, wk = [5, 6].includes(d.getDay()), sun = d.getDay() === 0;
    if (wk && h < 3) return 'full';
    if ((wk && h < 5) || (sun && h < 2)) return 'opt';
    return 'free';
  };
  const label = { past: 'voorbij', free: 'vrij', opt: 'in optie', full: 'bezet' };
  const text = { free: 'Deze datum is vrij. Vraag hem direct aan.', opt: 'Deze datum staat in optie. Vraag toch aan: valt de optie af, dan is hij van jullie.', full: 'Deze zaal is op deze datum bezet. Kijk bij een andere zaal of datum.', past: 'Deze datum is al voorbij.', nye: 'Op deze avond is de New Years Party. Reserveer daar je plekken.' };
  const state = { date: null, hall: 'zaal1', month: new Date(today.getFullYear(), today.getMonth(), 1) };
  const grid = $('[data-cal-grid]'), title = $('[data-cal-title]'), status = $('[data-status]'), dateIn = $('[data-date-input]'), err = $('[data-error]'), done = $('[data-done]');
  dateIn.min = iso(today);
  const renderCal = () => {
    const m = state.month, first = (m.getDay() + 6) % 7, days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    title.textContent = `${m.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })}`;
    const cells = [];
    for (let i = 0; i < first; i++) cells.push(document.createElement('span'));
    for (let d = 1; d <= days; d++) {
      const s = iso(new Date(m.getFullYear(), m.getMonth(), d)), k = info(s, state.hall), b = document.createElement('button');
      b.type = 'button'; b.className = `day is-${k}${state.date === s ? ' is-pick' : ''}${s === NYE_DAY ? ' is-nye' : ''}`; b.textContent = d; b.dataset.date = s;
      b.setAttribute('aria-label', `${nice(s)}, ${DATA.halls[state.hall]} ${s === NYE_DAY && k !== 'past' ? 'bezet door de New Years Party' : label[k]}`);
      if (k === 'past' || k === 'full') b.setAttribute('aria-disabled', 'true');
      if (state.date === s) b.setAttribute('aria-pressed', 'true');
      cells.push(b);
    }
    grid.replaceChildren(...cells);
    $('[data-cal-prev]').disabled = m <= new Date(today.getFullYear(), today.getMonth(), 1);
  };
  const showStatus = (s) => {
    const k = s ? info(s, state.hall) : null;
    status.className = `status${k ? ` is-${k}` : ''}`;
    $('[data-st-date]').textContent = s ? cap1(nice(s)) : 'Nog geen datum gekozen';
    $('[data-st-text]').textContent = !k ? 'Kies een dag in de kalender.' : s === NYE_DAY && k !== 'past' ? text.nye : k === 'full' ? text.full : `${DATA.halls[state.hall]}: ${text[k].charAt(0).toLowerCase()}${text[k].slice(1)}`;
    $('[data-st-halls]').replaceChildren(...(s && k !== 'past' ? HALLS.map((h) => { const kk = info(s, h), li = document.createElement('li'), b = document.createElement('b'), sp = document.createElement('span'); b.textContent = DATA.halls[h]; sp.textContent = label[kk]; sp.className = `s-${kk}`; li.append(b, sp); return li; }) : []));
  };
  const pick = (s, fromInput) => {
    const k = info(s, state.hall), d = new Date(`${s}T12:00`);
    state.month = new Date(d.getFullYear(), d.getMonth(), 1);
    if (k === 'past' || k === 'full') { toast(s === NYE_DAY && k === 'full' ? text.nye : text[k]); state.date = null; renderCal(); showStatus(s); return; }
    state.date = s; if (!fromInput) dateIn.value = s;
    renderCal(); showStatus(s); err.textContent = ''; dateIn.removeAttribute('aria-invalid');
  };
  const setCalHall = (h, sync = true) => {
    if (h === 'advies') return;
    state.hall = h; const r = $(`input[name="calhall"][value="${h}"]`); if (r) r.checked = true;
    if (sync) { const f = rq.querySelector(`input[name="hall"][value="${h}"]`); if (f) f.checked = true; }
    if (state.date && ['full', 'past'].includes(info(state.date, h))) { toast(`${DATA.halls[h]} is op die datum bezet.`); }
    renderCal(); showStatus(state.date || (dateIn.value || null));
  };
  $$('input[name="calhall"]').forEach((r) => r.addEventListener('change', () => setCalHall(r.value)));
  rq.addEventListener('change', (e) => { if (e.target.name === 'hall') setCalHall(e.target.value, false); if (e.target.name === 'mode') setMode(e.target.value); });
  grid.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (b) { pick(b.dataset.date); grid.querySelector(`[data-date="${b.dataset.date}"]`)?.focus(); } });
  dateIn.addEventListener('change', () => { if (dateIn.value) pick(dateIn.value, true); });
  $('[data-cal-prev]').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() - 1, 1); renderCal(); });
  $('[data-cal-next]').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 1); renderCal(); });

  // ---------- aanvraag: datum of bezichtiging ----------
  const visit = $('[data-visit]'), vdate = $('[data-vdate]'), submitL = $('[data-submit-l]');
  vdate.min = iso(new Date(today.getTime() + 864e5));
  const setMode = (m) => { const r = rq.querySelector(`input[name="mode"][value="${m}"]`); if (r) r.checked = true; visit.hidden = m !== 'visit'; submitL.textContent = m === 'visit' ? 'Plan de bezichtiging' : 'Vraag de datum aan'; };
  $$('[data-hall]').forEach((a) => a.addEventListener('click', () => { setMode(a.dataset.mode); const f = rq.querySelector(`input[name="hall"][value="${a.dataset.hall}"]`); if (f) f.checked = true; setCalHall(a.dataset.hall, false); }));
  rq.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  let lastReq;
  rq.addEventListener('submit', (e) => {
    e.preventDefault();
    const mode = rq.mode.value, hall = rq.hall.value, s = rq.date.value;
    const bad = (f, c) => { rq[f].setAttribute('aria-invalid', c); return c; };
    let m = '';
    if (mode === 'date') {
      const k = s ? info(s, hall) : null;
      m = bad('date', !s) ? 'Kies jullie datum in de kalender of vul hem in.' : k === 'past' ? text.past : k === 'full' ? (s === NYE_DAY ? text.nye : `${hall === 'advies' ? 'Alle zalen zijn' : `${DATA.halls[hall]} is`} op deze datum bezet. Kies een andere zaal of datum.`) : '';
    } else {
      const v = rq.vdate.value, vd = v ? new Date(`${v}T12:00`) : null;
      m = bad('vdate', !v) ? 'Kies een dag voor de bezichtiging.' : vd < new Date(today.getTime() + 864e5) ? 'Kies een dag vanaf morgen.' : bad('vdate', ![1, 2, 3, 4].includes(vd.getDay())) ? 'Bezichtigen kan van maandag tot en met donderdag.' : s && info(s, hall) === 'past' ? text.past : '';
    }
    if (m) { err.textContent = m; return; }
    if (!validContact(rq, err)) return;
    const r = { kind: 'req', mode, ref: ref('HB'), hall, type: rq.type.value, date: s, status: s ? info(s, hall) : null, guests: rq.guests.value, vdate: mode === 'visit' ? rq.vdate.value : '', slot: mode === 'visit' ? rq.slot.value : '', name: rq.name.value.trim(), phone: rq.phone.value.trim(), email: rq.email.value.trim(), msg: rq.msg.value.trim() };
    store.set('hb-requests', [...requests(), r]); lastReq = r;
    const hallN = hall === 'advies' ? 'Advies over de zaal' : DATA.halls[hall];
    $('[data-d-name]').textContent = r.name.split(' ')[0]; $('[data-d-ref]').textContent = r.ref;
    $('[data-d-k]').textContent = mode === 'visit' ? 'Bezichtiging bevestigd' : 'Datum aangevraagd';
    const rows = [['Zaal', hallN], ['Soort event', DATA.types[r.type]]];
    if (s) rows.push(['Datum event', nice(s)]);
    if (r.guests) rows.push(['Gasten', r.guests]);
    if (mode === 'visit') rows.push(['Bezichtiging', `${cap1(nice(r.vdate))}, ${r.slot}`]);
    if (r.msg) rows.push(['Wensen', r.msg]);
    dl($('[data-d-sum]'), rows);
    const until = new Date(Date.now() + 48 * 3600e3);
    $('[data-d-fine]').textContent = mode === 'visit' ? `Jullie zijn welkom aan de ${DATA.nye.place.split(',')[0]}. Neem gerust jullie vragen en wensen mee.` : `De datum staat tot ${until.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })} ${until.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })} voor jullie in optie. HogeBoekel neemt contact op met een voorstel.`;
    $('[data-d-ics]').hidden = mode !== 'visit';
    rq.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderCal(); if (s) { state.date = s; showStatus(s); if (mode === 'date') $('[data-st-text]').textContent = `Deze datum staat 48 uur voor jullie in optie (${r.ref}).`; }
    renderInbox(); toast(mode === 'visit' ? 'Jullie bezichtiging staat gepland.' : 'Jullie aanvraag is binnen.');
  });
  $('[data-d-ics]').addEventListener('click', () => { const [hh, mm] = lastReq.slot.split(':'); const d = new Date(`${lastReq.vdate}T${hh}:${mm}:00`); icsDownload(lastReq.ref, 'Bezichtiging HogeBoekel Events', d, 60, `Bezichtiging ${lastReq.ref}`); });
  $('[data-again]').addEventListener('click', () => { rq.reset(); state.date = null; setMode('date'); setCalHall('zaal1'); rq.hidden = false; done.hidden = true; showStatus(null); rq.scrollIntoView({ block: 'start' }); });

  const inbox = $('[data-inbox]');
  function renderInbox() {
    const list = [...requests(), ...store.get('hb-nye', [])].sort((a, b) => (a.vdate || a.date || '9').localeCompare(b.vdate || b.date || '9'));
    if (!list.length) return;
    inbox.replaceChildren(...list.map((r) => {
      const li = document.createElement('li'), when = document.createElement('b'), who = document.createElement('span'), tag = document.createElement('span');
      const d = r.kind === 'nye' ? r.date : r.mode === 'visit' ? r.vdate : r.date;
      when.textContent = new Date(`${d}T12:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
      who.innerHTML = '<b></b><small></small>';
      if (r.kind === 'nye') {
        li.className = 'is-nye';
        who.firstChild.textContent = `${r.name} · New Years Party · ${r.people} personen`;
        who.lastChild.textContent = [`€${r.total},-`, r.note, r.phone].filter(Boolean).join(' · ');
      } else {
        who.firstChild.textContent = `${r.name} · ${r.mode === 'visit' ? `Bezichtiging ${r.slot}` : 'Datumaanvraag'} · ${r.hall === 'advies' ? 'zaal nog open' : DATA.halls[r.hall]}`;
        who.lastChild.textContent = [DATA.types[r.type], r.date && r.mode === 'visit' && `event ${r.date}`, r.guests && `${r.guests} gasten`, r.msg, r.phone].filter(Boolean).join(' · ');
      }
      tag.className = 'inbox__tag'; tag.textContent = r.ref;
      li.append(when, who, tag); return li;
    }));
  }
  setMode('date'); renderCal(); showStatus(null); renderInbox();
})();
