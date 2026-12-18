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
    el.addEventListener('pointerenter', () => { el.style.animation = 'none'; });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `rotateX(${-y * 8}deg) rotateY(${x * 12}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.animation = ''; });
  });

  // ---------- hero: zwaaien, glanzen en zweven gebeurt in CSS; met een muis stuur je de bogen en CANA bij ----------
  const hero = $('[data-hero]'), arches = $('[data-arches]'), emboss = $('[data-emboss]');
  if (hero && arches && fine && !reduce) {
    let px = 0, py = 0, cx = 0, cy = 0, raf = 0;
    const floats = $$('.float', hero);
    const step = () => {
      cx += (px - cx) * 0.08; cy += (py - cy) * 0.08;
      arches.style.setProperty('--ry', `${-18 + cx * 40}deg`); arches.style.setProperty('--rx', `${4 - cy * 14}deg`);
      emboss?.style.setProperty('--ery', `${14 + cx * 34}deg`); emboss?.style.setProperty('--erx', `${8 - cy * 14}deg`); emboss?.style.setProperty('--sheen', `${40 - cx * 110}%`);
      floats.forEach((f) => { const d = +f.dataset.depth; f.style.setProperty('--x', `${cx * d * -0.5}px`); f.style.setProperty('--y', `${cy * d * -0.4}px`); });
      raf = Math.abs(px - cx) + Math.abs(py - cy) > 0.001 ? requestAnimationFrame(step) : 0;
    };
    hero.addEventListener('pointermove', (e) => { hero.classList.add('is-live'); px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; if (!raf) raf = requestAnimationFrame(step); });
    hero.addEventListener('pointerleave', () => { hero.classList.remove('is-live'); arches.removeAttribute('style'); emboss?.removeAttribute('style'); });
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
  if (booth && fine && !reduce) {
    bStage.addEventListener('pointermove', (e) => { const r = bStage.getBoundingClientRect(); booth.classList.add('is-live'); booth.style.setProperty('--by', `${-24 + ((e.clientX - r.left) / r.width - 0.5) * 70}deg`); booth.style.setProperty('--bx', `${4 - ((e.clientY - r.top) / r.height - 0.5) * 16}deg`); });
    bStage.addEventListener('pointerleave', () => { booth.classList.remove('is-live'); booth.style.removeProperty('--by'); booth.style.removeProperty('--bx'); });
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
