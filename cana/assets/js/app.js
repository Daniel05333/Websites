// Cana.Moments: 3D-hero, styling per gelegenheid, photobooth-ontwerper, verhuur met aanvraaglijst en datumcheck. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const DATA = JSON.parse($('#cana-data')?.textContent || '{}');
  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3200); };

  const nav = $('[data-nav]');
  const onScroll = () => nav?.classList.toggle('is-scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `rotateX(${-y * 8}deg) rotateY(${x * 12}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  // ---------- hero: CANA in 3D, gelaagde bogen en gouden glinstering ----------
  const hero = $('[data-hero]'), arches = $('[data-arches]'), emboss = $('[data-emboss]'), canvas = $('[data-glow]');
  if (hero && arches) {
    let px = 0, py = 0, cx = 0, cy = 0, visible = true;
    const t0 = performance.now(), floats = $$('.float', hero);
    if (fine) hero.addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
    const ctx = canvas?.getContext('2d');
    let W = 0, H = 0, dots = [];
    const size = () => { if (!ctx) return; const d = Math.min(devicePixelRatio, 2); W = canvas.width = canvas.offsetWidth * d; H = canvas.height = canvas.offsetHeight * d; dots = Array.from({ length: Math.round(Math.min(60, W / 26)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.4 + 0.4) * d, s: Math.random() * 0.25 + 0.05, p: Math.random() * 6 })); };
    size(); addEventListener('resize', size);
    const frame = (t) => {
      if (visible) {
        const idle = reduce ? 0 : Math.sin((t - t0) / 2600) * 0.25, sp = Math.min(scrollY / innerHeight, 1);
        cx += (px - cx) * 0.06; cy += (py - cy) * 0.06;
        arches.style.setProperty('--ry', `${-18 + (cx + idle) * 30}deg`); arches.style.setProperty('--rx', `${4 - cy * 12 + sp * 10}deg`);
        emboss?.style.setProperty('--ery', `${14 + (cx + idle) * 22}deg`); emboss?.style.setProperty('--erx', `${8 - cy * 12}deg`); emboss?.style.setProperty('--sheen', `${40 - (cx + idle) * 80}%`);
        floats.forEach((f) => { const d = +f.dataset.depth; f.style.setProperty('--x', `${cx * d * -0.5}px`); f.style.setProperty('--y', `${cy * d * -0.4 - sp * d * 0.8}px`); });
        if (ctx && !reduce) {
          ctx.clearRect(0, 0, W, H);
          for (const d of dots) { d.y -= d.s; if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; } ctx.beginPath(); ctx.fillStyle = `rgba(200,173,127,${0.2 + 0.3 * Math.sin(t / 900 + d.p)})`; ctx.arc(d.x + Math.sin(t / 2000 + d.p) * 8, d.y, d.r, 0, 7); ctx.fill(); }
        }
      }
      if (!reduce) requestAnimationFrame(frame);
    };
    if (reduce) frame(0); else requestAnimationFrame(frame);
  }

  // ---------- tabs ----------
  const tabset = (btns, onSet) => {
    const set = (b, focus) => { btns.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; }); onSet(b); if (focus) b.focus(); };
    btns.forEach((b, i) => {
      b.tabIndex = b.getAttribute('aria-selected') === 'true' ? 0 : -1;
      b.addEventListener('click', () => set(b));
      b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set(btns[(i + d + btns.length) % btns.length], true); } });
    });
    return set;
  };
  tabset($$('[data-otab]'), (b) => $$('[data-pane]').forEach((p) => { const on = p.dataset.pane === b.dataset.otab; p.toggleAttribute('data-off', !on); p.classList.toggle('is-in', on && !reduce); }));
  tabset($$('[data-rtab]'), (b) => $$('.rti').forEach((el) => { el.classList.toggle('is-out', b.dataset.rtab !== 'all' && el.dataset.cat !== b.dataset.rtab); el.classList.add('in'); }));

  // ---------- photobooth: 3D en eigen startscherm ----------
  const booth = $('[data-booth]'), bStage = $('[data-booth-stage]'), bf = $('[data-booth-form]');
  if (booth) {
    let bx = 0, by = 0, cbx = 0, cby = 0, on = false;
    if (fine) bStage.addEventListener('pointermove', (e) => { const r = bStage.getBoundingClientRect(); bx = (e.clientX - r.left) / r.width - 0.5; by = (e.clientY - r.top) / r.height - 0.5; });
    const spin = (t) => { if (!on) return; const idle = Math.sin(t / 2400) * 0.35; cbx += (bx - cbx) * 0.07; cby += (by - cby) * 0.07; booth.style.setProperty('--by', `${-24 + (cbx + idle) * 50}deg`); booth.style.setProperty('--bx', `${4 - cby * 14}deg`); requestAnimationFrame(spin); };
    if (!reduce) new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) requestAnimationFrame(spin); }).observe(bStage);
  }
  bf?.addEventListener('input', () => {
    const n = bf.bname.value.trim() || 'Jouw naam', o = bf.bocc.value.trim() || 'jouw feest';
    $('[data-b-name]').textContent = n; $('[data-s-name]').textContent = n; $('[data-b-occ]').textContent = o;
    booth.style.setProperty('--led', bf.led.value);
  });
  bf?.addEventListener('submit', (e) => e.preventDefault());

  // ---------- aanvraaglijst ----------
  const rq = $('[data-request]');
  if (!DATA.items || !rq) return;
  const wishbar = $('[data-wishbar]'), wishN = $('[data-wish-n]');
  const picked = () => $$('input[name="items"]:checked', rq).map((i) => i.value);
  const syncWish = () => {
    const p = picked();
    $$('[data-add]').forEach((b) => { const on = p.includes(b.dataset.add); if (b.classList.contains('add')) { b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Op je aanvraag' : 'Op mijn aanvraag'; } });
    wishN.textContent = p.length; wishbar.hidden = !p.length || !done.hidden;
  };
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const box = rq.querySelector(`input[name="items"][value="${b.dataset.add}"]`); if (!box) return;
    box.checked = b.classList.contains('add') ? !box.checked : true;
    syncWish(); toast(box.checked ? `${DATA.items[b.dataset.add].n} staat op je aanvraag.` : `${DATA.items[b.dataset.add].n} van je aanvraag gehaald.`);
  }));
  rq.addEventListener('change', (e) => { if (e.target.name === 'items') syncWish(); });
  $$('[data-occ]').forEach((a) => a.addEventListener('click', () => { const r = rq.querySelector(`input[name="occ"][value="${a.dataset.occ}"]`); if (r) r.checked = true; }));

  // ---------- kalender met beschikbaarheid ----------
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nice = (s) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const requests = () => store.get('cana-requests', []);
  const info = (s) => {
    const d = new Date(`${s}T12:00`); d.setHours(0, 0, 0, 0);
    if (d < today) return 'past';
    if (DATA.full.includes(s)) return 'full';
    if (DATA.option.includes(s) || requests().some((r) => r.date === s)) return 'opt';
    const h = hash(s) % 10, wk = [0, 5, 6].includes(d.getDay());
    if (wk && h < 2) return 'full';
    if (wk && h < 4) return 'opt';
    return 'free';
  };
  const label = { past: 'voorbij', free: 'vrij', opt: 'in optie', full: 'volgeboekt' };
  const text = { free: 'Deze datum is vrij. Vraag hem direct aan.', opt: 'Deze datum staat in optie. Vraag toch aan: valt de optie af, dan is hij van jou.', full: 'Deze datum is volgeboekt. Kies een andere datum.', past: 'Deze datum is al voorbij.' };
  const state = { date: null, month: new Date(today.getFullYear(), today.getMonth(), 1) };
  const grid = $('[data-cal-grid]'), title = $('[data-cal-title]'), status = $('[data-status]'), dateIn = $('[data-date-input]');
  dateIn.min = iso(today);
  const renderCal = () => {
    const m = state.month, first = (m.getDay() + 6) % 7, days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    title.textContent = m.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
    const cells = [];
    for (let i = 0; i < first; i++) cells.push(document.createElement('span'));
    for (let d = 1; d <= days; d++) {
      const s = iso(new Date(m.getFullYear(), m.getMonth(), d)), k = info(s), b = document.createElement('button');
      b.type = 'button'; b.className = `day is-${k}${state.date === s ? ' is-pick' : ''}`; b.textContent = d; b.dataset.date = s;
      b.setAttribute('aria-label', `${nice(s)}, ${label[k]}`);
      if (k === 'past' || k === 'full') b.setAttribute('aria-disabled', 'true');
      if (state.date === s) b.setAttribute('aria-pressed', 'true');
      cells.push(b);
    }
    grid.replaceChildren(...cells);
    $('[data-cal-prev]').disabled = m <= new Date(today.getFullYear(), today.getMonth(), 1);
  };
  const showStatus = (s) => {
    const k = s ? info(s) : null;
    status.className = `status${k ? ` is-${k}` : ''}`;
    $('[data-st-date]').textContent = s ? nice(s).replace(/^./, (c) => c.toUpperCase()) : 'Nog geen datum gekozen';
    $('[data-st-text]').textContent = k ? text[k] : 'Kies een dag in de kalender.';
  };
  const pick = (s, fromInput) => {
    const k = info(s);
    if (k === 'past' || k === 'full') { toast(text[k]); showStatus(s); if (!fromInput) return; state.date = null; const d = new Date(`${s}T12:00`); if (k === 'full') state.month = new Date(d.getFullYear(), d.getMonth(), 1); renderCal(); return; }
    state.date = s; if (!fromInput) dateIn.value = s;
    const d = new Date(`${s}T12:00`); state.month = new Date(d.getFullYear(), d.getMonth(), 1);
    renderCal(); showStatus(s); err.textContent = '';
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (b) { pick(b.dataset.date); grid.querySelector(`[data-date="${b.dataset.date}"]`)?.focus(); } });
  dateIn.addEventListener('change', () => { if (dateIn.value) pick(dateIn.value, true); });
  $('[data-cal-prev]').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() - 1, 1); renderCal(); });
  $('[data-cal-next]').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 1); renderCal(); });

  // ---------- aanvraag versturen ----------
  const err = $('[data-error]'), done = $('[data-done]');
  rq.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  const itemsTxt = (ids) => (ids.length ? ids.map((i) => DATA.items[i].n).join(', ') : 'Nog niets gekozen, advies graag');
  rq.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = (f, c) => { rq[f].setAttribute('aria-invalid', c); return c; };
    const k = rq.date.value ? info(rq.date.value) : null;
    const m = bad('date', !rq.date.value) ? 'Kies je datum in de kalender of vul hem in.' : k === 'full' || k === 'past' ? text[k] : bad('place', !rq.place.value.trim()) ? 'Vul de plaats van je feest in.' : bad('name', !rq.name.value.trim()) ? 'Vul je naam in.' : bad('phone', rq.phone.value.replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.' : bad('email', !rq.email.value.trim() || !rq.email.checkValidity()) ? 'Vul een geldig e-mailadres in.' : '';
    if (m) { err.textContent = m; return; }
    err.textContent = '';
    const until = new Date(Date.now() + 48 * 3600e3);
    const r = { ref: `CANA-${Date.now().toString(36).slice(-4).toUpperCase()}`, occ: rq.occ.value, date: rq.date.value, status: k, guests: rq.guests.value, place: rq.place.value.trim(), venue: rq.venue.value.trim(), items: picked(), color: rq.color.value, text: rq.text.value.trim(), name: rq.name.value.trim(), phone: rq.phone.value.trim(), email: rq.email.value.trim() };
    store.set('cana-requests', [...requests(), r]);
    $('[data-d-name]').textContent = r.name.split(' ')[0]; $('[data-d-ref]').textContent = r.ref;
    $('[data-d-until]').textContent = until.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) + ' ' + until.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    const rows = [['Gelegenheid', DATA.occ[r.occ]], ['Datum', nice(r.date)], ['Plaats', [r.place, r.venue].filter(Boolean).join(' · ')], ['Gasten', r.guests || '–'], ['Verhuur', itemsTxt(r.items)], ['Kleurwens', DATA.colors[r.color]]];
    if (r.text) rows.push(['Tekst borden', r.text]);
    rows.push(['Prijs', 'Voorstel op maat volgt']);
    $('[data-d-sum]').replaceChildren(...rows.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
    rq.hidden = true; done.hidden = false; syncWish(); done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    renderCal(); showStatus(r.date); $('[data-st-text]').textContent = `Deze datum staat 48 uur voor jou in optie (${r.ref}).`; renderInbox(); toast('Je aanvraag is binnen.');
  });
  $('[data-again]').addEventListener('click', () => { rq.reset(); state.date = null; rq.hidden = false; done.hidden = true; renderCal(); showStatus(null); syncWish(); rq.scrollIntoView({ block: 'start' }); });

  const inbox = $('[data-inbox]');
  function renderInbox() {
    const list = requests().sort((a, b) => a.date.localeCompare(b.date));
    if (!list.length) return;
    inbox.replaceChildren(...list.map((r) => {
      const li = document.createElement('li'), when = document.createElement('b'), who = document.createElement('span'), tag = document.createElement('span');
      when.textContent = new Date(`${r.date}T12:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
      who.innerHTML = '<b></b><small></small>';
      who.firstChild.textContent = `${r.name} · ${DATA.occ[r.occ]} · ${r.place}`;
      who.lastChild.textContent = [r.guests && `${r.guests} gasten`, DATA.colors[r.color], itemsTxt(r.items), r.text, r.phone].filter(Boolean).join(' · ');
      tag.className = 'inbox__tag'; tag.textContent = r.ref;
      li.append(when, who, tag); return li;
    }));
  }
  renderCal(); showStatus(null); syncWish(); renderInbox();
})();
