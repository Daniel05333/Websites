// DJ Giorgio: 3D-hero met draaiend deck en lichtbundels, sets, 3D-videowand, globe en datumcheck + offerte. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const toastEl = $('[data-toast]');
  let tt;
  const toast = (m) => { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3200); };

  const nav = $('[data-nav]'), dock = $('[data-dock]'), dt = $('#datum');
  const onScroll = () => {
    nav?.classList.toggle('is-scrolled', scrollY > 30);
    if (dock && dt) { const r = dt.getBoundingClientRect(); dock.classList.toggle('is-on', scrollY > innerHeight * 0.8 && !(r.top < innerHeight && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `rotateX(${-y * 8}deg) rotateY(${x * 10}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  const DATA = JSON.parse($('#dj-data')?.textContent || '{}');
  if (!DATA.lands) return;

  // ---------- hero ----------
  const hero = $('[data-hero]');
  if (hero) {
    const stills = $$('.hero__still'), deck = $('[data-deck]'), me = $('.hero__me'), name = $('.hero__name'), cv = $('[data-beams]'), ctx = cv.getContext('2d');
    let si = 0, visible = true, px = 0.15, py = -0.1, cx = 0, cy = 0, W = 0, H = 0, d = 1;
    if (!reduce) setInterval(() => { if (!visible) return; stills[si].classList.remove('is-on'); si = (si + 1) % stills.length; stills[si].classList.add('is-on'); }, 5200);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
    if (fine) hero.addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; });
    const size = () => { d = Math.min(devicePixelRatio, 2); W = cv.width = hero.offsetWidth * d; H = cv.height = hero.offsetHeight * d; };
    size(); addEventListener('resize', size);
    // moving heads: bundels vanaf de bovenrand die zwaaien naar de muis
    const heads = [[0.18, '181,140,255'], [0.42, '92,220,255'], [0.66, '255,92,200'], [0.88, '143,184,255']];
    const beams = (t) => {
      ctx.clearRect(0, 0, W, H);
      heads.forEach(([x, c], i) => {
        const ox = x * W, oy = -10 * d;
        const ang = Math.PI / 2 + Math.sin(t / 1600 + i * 1.7) * 0.45 + (cx * 0.9) * (i % 2 ? 1 : -1) * 0.6;
        const len = H * 1.25, spread = 0.09;
        const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
        g.addColorStop(0, `rgba(${c},.55)`); g.addColorStop(0.6, `rgba(${c},.10)`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(ang - spread) * len, oy + Math.sin(ang - spread) * len);
        ctx.lineTo(ox + Math.cos(ang + spread) * len, oy + Math.sin(ang + spread) * len); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.fillStyle = `rgba(${c},.9)`; ctx.arc(ox, oy + 6 * d, 5 * d, 0, 7); ctx.fill();
      });
    };
    const frame = (t) => {
      if (visible) {
        const sp = Math.min(scrollY / innerHeight, 1);
        cx += (px - cx) * 0.06; cy += (py - cy) * 0.06;
        deck.style.setProperty('--dx', `${64 - sp * 30 + cy * 8}deg`);
        deck.style.setProperty('--a', `${(t / 12) % 360}deg`);
        me.style.setProperty('--mx', `${cx * -24}px`); me.style.setProperty('--my', `${sp * 60}px`);
        name.style.setProperty('--gx', `${4 + cx * 10}px`); name.style.setProperty('--gy', `${4 + cy * 8}px`);
        beams(t);
      }
      if (!reduce) requestAnimationFrame(frame);
    };
    if (reduce) { deck.style.setProperty('--play', 'paused'); frame(0); } else requestAnimationFrame(frame);
  }

  // ---------- sets ----------
  const tabs = $$('[data-set]');
  const setTab = (b, focus) => {
    tabs.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    $$('[data-pane]').forEach((p) => { const on = p.dataset.pane === b.dataset.set; p.toggleAttribute('data-off', !on); if (on) { p.classList.add('in'); p.classList.remove('is-in'); void p.offsetWidth; p.classList.add('is-in'); } });
    if (focus) b.focus();
  };
  tabs.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0;
    b.addEventListener('click', () => setTab(b));
    b.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); setTab(tabs[(i + k + tabs.length) % tabs.length], true); } });
  });

  // ---------- videowand ----------
  const wall = $('[data-wall]'), ring = $('[data-ring]'), reels = $$('.reel'), now = $('[data-wall-now]'), lb = $('[data-lb]');
  const n = reels.length, step = 360 / n;
  let rot = 0, front = 0, dragging = false, moved = 0, sx = 0, sr = 0, auto = !reduce, wallVis = false;
  const setRot = (r, snap) => {
    rot = r; ring.style.setProperty('--rot', `${rot}deg`);
    const f = ((Math.round(-rot / step) % n) + n) % n;
    if (f !== front || snap) { front = f; reels.forEach((el, i) => el.classList.toggle('is-front', i === f)); now.textContent = DATA.reels[f].t; }
  };
  const go = (i) => { const target = -i * step, cur = rot; let diff = ((target - cur) % 360 + 540) % 360 - 180; ring.style.transition = 'transform .8s cubic-bezier(.2,.8,.1,1)'; setRot(cur + diff, true); setTimeout(() => { ring.style.transition = ''; }, 820); };
  setRot(0, true);
  $('[data-wall-prev]').addEventListener('click', () => { auto = false; go(front - 1); });
  $('[data-wall-next]').addEventListener('click', () => { auto = false; go(front + 1); });
  wall.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; sx = e.clientX; sr = rot; auto = false; wall.classList.add('is-drag'); });
  addEventListener('pointermove', (e) => { if (!dragging) return; const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); if (moved > 4) setRot(sr + dx * 0.25); });
  addEventListener('pointerup', () => { if (!dragging) return; dragging = false; wall.classList.remove('is-drag'); if (moved > 4) go(Math.round(-rot / step)); });
  reels.forEach((el, i) => {
    el.addEventListener('click', (e) => { if (moved > 4) { e.preventDefault(); return; } if (i !== front) { auto = false; go(i); return; } openLb(i); });
    el.addEventListener('focus', () => { auto = false; if (i !== front) go(i); });
    el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n; reels[j].focus(); } });
  });
  new IntersectionObserver(([e]) => { wallVis = e.isIntersecting; }).observe(wall);
  if (!reduce) setInterval(() => { if (auto && wallVis && !document.hidden) go(front + 1); }, 2800);
  const openLb = (i) => {
    const r = DATA.reels[i];
    $('[data-lb-img]').src = $('img', reels[i]).src; $('[data-lb-img]').alt = r.t; $('[data-lb-t]').textContent = r.t;
    $('[data-lb-book]').dataset.type = r.c;
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  };
  $('[data-lb-close]').addEventListener('click', () => lb.close());
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  $('[data-lb-book]').addEventListener('click', () => lb.close());

  // ---------- globe ----------
  const gc = $('[data-globe]'), gtag = $('[data-globe-tag]');
  if (gc) {
    const g = gc.getContext('2d'), R = Math.PI / 180, lands = DATA.lands;
    let S = 0, lon0 = 8, lat0 = 48, tLon = 8, tLat = 48, active = 0, gVis = false, gDrag = false, gx = 0, gl = 0, lastPick = 0;
    const size = () => { const dpr = Math.min(devicePixelRatio, 2); S = gc.width = gc.height = gc.offsetWidth * dpr; };
    size(); addEventListener('resize', size);
    const proj = (lat, lon, alt = 1) => {
      const p = lat * R, l = (lon - lon0) * R, p0 = lat0 * R, r = S * 2.1 * alt;
      const x = Math.cos(p) * Math.sin(l), y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l);
      const z = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
      return [S / 2 + x * r, S / 2 - y * r, z];
    };
    const slerp = (a, b, t) => {
      const v = (q) => [Math.cos(q.lat * R) * Math.cos(q.lon * R), Math.cos(q.lat * R) * Math.sin(q.lon * R), Math.sin(q.lat * R)];
      const A = v(a), B = v(b), w = Math.acos(Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])) || 1e-6;
      const s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
      const P = A.map((x, i) => x * s1 + B[i] * s2);
      return { lat: Math.asin(P[2]) / R, lon: Math.atan2(P[1], P[0]) / R };
    };
    const draw = (t) => {
      g.clearRect(0, 0, S, S);
      const grd = g.createRadialGradient(S * 0.42, S * 0.4, S * 0.05, S / 2, S / 2, S * 0.44);
      grd.addColorStop(0, 'rgba(60,48,110,.55)'); grd.addColorStop(1, 'rgba(10,10,16,.9)');
      g.save(); g.beginPath(); g.arc(S / 2, S / 2, S * 0.47, 0, 7); g.fillStyle = grd; g.fill(); g.clip();
      for (let la = 20; la <= 76; la += 1.5) for (let lo = -40; lo < 60; lo += 1.5 / Math.max(0.2, Math.cos(la * R))) {
        const [x, y, z] = proj(la, lo); if (z <= 0.6 || x < 0 || x > S || y < 0 || y > S) continue;
        g.fillStyle = `rgba(169,169,210,${(z - 0.6) * 0.7})`; g.fillRect(x, y, S / 420, S / 420);
      }
      const home = lands[0];
      lands.slice(1).forEach((c, k) => {
        g.beginPath(); let started = false;
        for (let i = 0; i <= 40; i++) {
          const q = slerp(home, c, i / 40), [x, y, z] = proj(q.lat, q.lon, 1 + Math.sin(Math.PI * i / 40) * 0.12);
          if (z <= 0) { started = false; continue; } if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
        }
        g.strokeStyle = lands[active] === c ? 'rgba(92,220,255,.95)' : 'rgba(181,140,255,.55)'; g.lineWidth = S / (lands[active] === c ? 220 : 380); g.stroke();
        const tt = ((t / 1800 + k * 0.17) % 1), q = slerp(home, c, tt), [x, y, z] = proj(q.lat, q.lon, 1 + Math.sin(Math.PI * tt) * 0.12);
        if (z > 0) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, S / 260, 0, 7); g.fill(); }
      });
      const A = proj(lands[active].lat, lands[active].lon);
      lands.forEach((c, i) => {
        const [x, y, z] = proj(c.lat, c.lon); if (z <= 0) return;
        const near = i !== active && Math.hypot(x - A[0], y - A[1]) < S / 7;
        const on = i === active, pr = S / (on ? 60 : 90);
        g.fillStyle = on ? 'rgba(92,220,255,.25)' : 'rgba(255,92,200,.18)'; g.beginPath(); g.arc(x, y, pr * (1.6 + Math.sin(t / 300 + i) * 0.3), 0, 7); g.fill();
        g.fillStyle = on ? '#5cdcff' : '#ff5cc8'; g.beginPath(); g.arc(x, y, pr * 0.55, 0, 7); g.fill();
        if (on) { g.font = `700 ${S / 28}px Manrope, sans-serif`; g.fillStyle = "#fff"; } else { g.font = `600 ${S / 46}px Manrope, sans-serif`; g.fillStyle = "rgba(255,255,255,.45)"; } if (!near) g.fillText(c.n.toUpperCase(), x + pr * 1.6, y + pr * 0.4);
      });
      g.restore();
      g.beginPath(); g.arc(S / 2, S / 2, S * 0.47, 0, 7); g.strokeStyle = 'rgba(143,184,255,.35)'; g.lineWidth = S / 400; g.stroke();
    };
    const setActive = (i) => { active = i; tLon = 8 + (lands[i].lon - 8) * 0.5; tLat = 48 + (lands[i].lat - 48) * 0.5; gtag.textContent = lands[i].n; $$('[data-land]').forEach((li, j) => li.classList.toggle('is-on', j === i)); lastPick = performance.now(); };
    $$('[data-land]').forEach((li, i) => { li.addEventListener('pointerenter', () => setActive(i)); li.addEventListener('focus', () => setActive(i)); li.addEventListener('click', () => setActive(i)); });
    gc.addEventListener('pointerdown', (e) => { gDrag = true; gx = e.clientX; gl = lon0; gc.setPointerCapture(e.pointerId); });
    gc.addEventListener('pointermove', (e) => { if (gDrag) { lon0 = tLon = gl - (e.clientX - gx) * 0.08; lastPick = performance.now(); } });
    gc.addEventListener('pointerup', () => { gDrag = false; });
    new IntersectionObserver(([e]) => { gVis = e.isIntersecting; if (gVis && !reduce) requestAnimationFrame(loop); }).observe(gc);
    const loop = (t) => {
      if (!gVis) return;
      if (!gDrag && t - lastPick > 4000) { const i = Math.floor(t / 2600) % lands.length; if (i !== active) setActive(i); lastPick = t - 4000; }
      lon0 += (tLon - lon0) * 0.05; lat0 += (tLat - lat0) * 0.05;
      draw(t); requestAnimationFrame(loop);
    };
    setActive(0); draw(0);
    if (reduce) { lon0 = tLon; lat0 = tLat; draw(0); }
  }

  // ---------- datumcheck + offerte ----------
  const form = $('[data-quote]');
  const pad = (x) => String(x).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nice = (s) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const reqs = () => store.get('dj-requests', []);
  // voorbeeld-bezetting: vrijdag/zaterdag/zondag vaker bezet, doordeweeks bijna altijd vrij
  const status = (s) => {
    const d = new Date(`${s}T12:00`); if (d < today) return 'past';
    const h = hash(s) % 20, wd = d.getDay();
    if (wd === 6) return h < 9 ? 'full' : h < 13 ? 'opt' : 'free';
    if (wd === 5 || wd === 0) return h < 5 ? 'full' : h < 8 ? 'opt' : 'free';
    return h === 0 ? 'full' : 'free';
  };
  const label = { free: 'vrij', opt: 'in optie', full: 'geboekt', past: 'voorbij' };
  const st = { month: new Date(today.getFullYear(), today.getMonth(), 1), date: null };
  const grid = $('[data-cal-grid]'), title = $('[data-cal-title]'), box = $('[data-status]'), err = $('[data-error]');
  const renderCal = () => {
    const m = st.month, first = (m.getDay() + 6) % 7, days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), mine = new Set(reqs().map((r) => r.date));
    title.textContent = m.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
    const cells = [];
    for (let i = 0; i < first; i++) cells.push(document.createElement('span'));
    for (let x = 1; x <= days; x++) {
      const s = iso(new Date(m.getFullYear(), m.getMonth(), x)), k = status(s), b = document.createElement('button');
      b.type = 'button'; b.className = `day is-${k}${mine.has(s) ? ' is-mine' : ''}${st.date === s ? ' is-pick' : ''}`; b.textContent = x; b.dataset.date = s;
      b.setAttribute('aria-label', `${nice(s)}, ${mine.has(s) ? 'jouw aanvraag' : label[k]}`);
      if (k === 'past') b.setAttribute('aria-disabled', 'true');
      if (st.date === s) b.setAttribute('aria-pressed', 'true');
      cells.push(b);
    }
    grid.replaceChildren(...cells);
    $('[data-cal-prev]').disabled = m <= new Date(today.getFullYear(), today.getMonth(), 1);
  };
  const showStatus = () => {
    const s = st.date; box.className = 'status';
    if (!s) return;
    const k = status(s), mine = reqs().some((r) => r.date === s);
    box.classList.add(`is-${k}`);
    $('[data-status-d]').textContent = nice(s);
    $('[data-status-s]').textContent = mine ? 'Je hebt voor deze datum al een aanvraag gedaan.' : { free: 'Vrij! Vraag nu je offerte aan, dan houdt Giorgio rekening met je.', opt: 'In optie bij een ander. Vraag toch aan: komt de datum vrij, dan ben jij de eerste.', full: 'Helaas al geboekt. Kies een andere datum, of vraag naar een collega-DJ.' }[k];
  };
  const pick = (s, from) => {
    st.date = s; const d = new Date(`${s}T12:00`); st.month = new Date(d.getFullYear(), d.getMonth(), 1);
    if (from !== 'input') form.date.value = s;
    renderCal(); showStatus(); err.textContent = '';
  };
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.day'); if (!b) return;
    if (b.classList.contains('is-past')) { toast('Deze datum is al voorbij.'); return; }
    pick(b.dataset.date); grid.querySelector(`[data-date="${b.dataset.date}"]`)?.focus();
  });
  $('[data-cal-prev]').addEventListener('click', () => { st.month = new Date(st.month.getFullYear(), st.month.getMonth() - 1, 1); renderCal(); });
  $('[data-cal-next]').addEventListener('click', () => { st.month = new Date(st.month.getFullYear(), st.month.getMonth() + 1, 1); renderCal(); });
  form.date.min = iso(today);
  form.date.addEventListener('change', () => { if (form.date.value) pick(form.date.value, 'input'); });
  const gOut = $('[data-guests-out]');
  form.guests.addEventListener('input', () => { gOut.textContent = form.guests.value === '1000' ? '1000+' : form.guests.value; });
  form.addEventListener('input', (e) => e.target.removeAttribute?.('aria-invalid'));
  $$('[data-type]').forEach((a) => a.addEventListener('click', () => { const r = form.querySelector(`[name=type][value="${a.dataset.type}"]`); if (r) { r.checked = true; toast(`${DATA.sets[a.dataset.type]} gekozen. Kies je datum.`); } }));

  const sent = $('[data-sent]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = (f, c) => { form[f].setAttribute('aria-invalid', c); return c; };
    const ds = form.date.value, k = ds ? status(ds) : null;
    const msg = bad('date', !ds) ? 'Kies je datum in de kalender of vul hem in.' : k === 'past' ? 'Deze datum is al voorbij.' : k === 'full' ? 'Deze datum is al geboekt. Kies een andere datum.'
      : bad('place', !form.place.value.trim()) ? 'Vul de plaats of het land in.' : bad('name', !form.name.value.trim()) ? 'Vul je naam in.'
      : bad('phone', form.phone.value.replace(/\D/g, '').length < 9) ? 'Vul een geldig telefoonnummer in.' : bad('email', !form.email.value.trim() || !form.email.checkValidity()) ? 'Vul een geldig e-mailadres in, daar komt je offerte naartoe.' : '';
    if (msg) { err.textContent = msg; return; }
    const extras = $$('[name=extra]:checked', form).map((x) => DATA.extras[x.value]);
    const r = { ref: `DJG-${Date.now().toString(36).slice(-5).toUpperCase()}`, type: form.type.value, date: ds, k, place: form.place.value.trim(), venue: form.venue.value.trim(), from: form.from.value, to: form.to.value, guests: form.guests.value, extras, name: form.name.value.trim(), phone: form.phone.value.trim(), email: form.email.value.trim(), wish: form.wish.value.trim() };
    store.set('dj-requests', [...reqs(), r]);
    $('[data-s-name]').textContent = r.name.split(' ')[0]; $('[data-s-ref]').textContent = r.ref;
    const rows = [['Wat', DATA.sets[r.type]], ['Datum', `${nice(r.date)}${k === 'opt' ? ' (in optie, wachtlijst)' : ''}`], ['Waar', [r.venue, r.place].filter(Boolean).join(', ')], ['Tijden', `${r.from} tot ${r.to}`], ['Gasten', r.guests === '1000' ? '1000+' : r.guests], ['Extra\'s', extras.join(', ') || 'geen'], ['Contact', `${r.phone} · ${r.email}`]];
    if (r.wish) rows.push(['Wensen', r.wish]);
    $('[data-s-sum]').replaceChildren(...rows.flatMap(([a, b]) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; return [x, y]; }));
    form.hidden = true; sent.hidden = false; sent.focus({ preventScroll: true }); sent.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    renderCal(); showStatus(); renderInbox(); toast('Je aanvraag is verstuurd.');
  });
  $('[data-again]').addEventListener('click', () => { form.reset(); gOut.textContent = '250'; st.date = null; form.hidden = false; sent.hidden = true; box.className = 'status'; $('[data-status-d]').textContent = 'Kies een datum'; $('[data-status-s]').textContent = 'Groen = vrij. Een datum in optie kan nog vrijkomen.'; renderCal(); form.scrollIntoView({ block: 'start' }); });

  const inbox = $('[data-inbox]');
  const renderInbox = () => {
    const list = reqs(); if (!list.length) return;
    inbox.replaceChildren(...list.map((r) => {
      const li = document.createElement('li'), a = document.createElement('b'), b = document.createElement('span'), c = document.createElement('span');
      a.textContent = new Date(`${r.date}T12:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
      b.innerHTML = '<b></b><small></small>'; b.firstChild.textContent = `${r.name} · ${DATA.sets[r.type]} · ${r.place}`;
      b.lastChild.textContent = [`${r.guests} gasten`, `${r.from}–${r.to}`, r.extras.join(', '), r.phone].filter(Boolean).join(' · ');
      c.className = 'inbox__tag'; c.textContent = r.ref; li.append(a, b, c); return li;
    }));
  };
  renderCal(); renderInbox();
})();
