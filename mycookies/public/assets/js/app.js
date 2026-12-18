// mycookies.nl: box samenstellen, bakdag kiezen en direct bestellen (demo, opslag in deze browser).
// De 3D-effecten lopen in CSS; met een muis kun je ze extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const D = JSON.parse($('#mc-data')?.textContent || '{}');
  const eur = (p) => `€${p.toFixed(2).replace('.', ',')}`;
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
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `rotateX(${-y * 16}deg) rotateY(${x * 22}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.animation = ''; });
  });

  // ---------- bestellen ----------
  const f = $('#of');
  if (!f || !D.cookies) return;
  const ids = Object.keys(D.cookies);
  const q = Object.fromEntries(ids.map((id) => [id, 0]));
  let day = null;
  const err = $('[data-error]');
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${s}T12:00`).toLocaleDateString('nl-NL', o);
  const KEY = 'mc-orders';
  const orders = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* demo zonder opslag */ } };

  // komende bakdagen; open zolang de deadline (dag ervoor 23:59) nog niet voorbij is
  const bakeDays = () => {
    const now = new Date(), d = new Date(now.getFullYear(), now.getMonth(), now.getDate()), out = [];
    while (out.length < 4) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== D.bake.day) continue;
      const dl = new Date(d); dl.setDate(dl.getDate() - ((D.bake.day - D.bake.deadline + 7) % 7)); dl.setHours(23, 59, 59);
      out.push({ s: iso(d), open: now <= dl, dl });
    }
    return out;
  };
  const deliver = (s) => { const d = new Date(`${s}T12:00`); d.setDate(d.getDate() + 1); return iso(d); };
  const calc = () => {
    const n = ids.reduce((a, id) => a + q[id], 0), sub = n * D.price, ship = n >= D.free || !n ? 0 : D.ship;
    return { n, sub, ship, tot: sub + ship, lines: ids.filter((id) => q[id]).map((id) => ({ id, n: D.cookies[id].n, q: q[id] })) };
  };

  const daysEl = $('[data-bdays]');
  const renderDays = () => {
    daysEl.replaceChildren(...bakeDays().map((b) => {
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'bday'; el.dataset.day = b.s; el.setAttribute('role', 'radio'); el.setAttribute('aria-checked', day === b.s);
      el.innerHTML = '<small></small><b></b><span></span>';
      el.querySelector('small').textContent = nice(b.s, { weekday: 'short' });
      el.querySelector('b').textContent = new Date(`${b.s}T12:00`).getDate();
      el.querySelector('span').textContent = b.open ? nice(b.s, { month: 'short' }) : 'gesloten';
      el.setAttribute('aria-label', `Bakdag ${nice(b.s)}${b.open ? `, bestellen tot ${nice(iso(b.dl), { weekday: 'long', day: 'numeric', month: 'long' })} 23:59` : ', bestellen gesloten'}`);
      if (!b.open) el.setAttribute('aria-disabled', 'true');
      return el;
    }));
  };
  const render = () => {
    const c = calc();
    ids.forEach((id) => {
      $(`[data-qo="${id}"]`).textContent = q[id];
      $(`[data-q="${id}"][data-d="-1"]`).disabled = !q[id];
      $(`[data-q="${id}"][data-d="1"]`).disabled = c.n >= 48;
      $(`[data-qo="${id}"]`).closest('.pick__i').classList.toggle('is-on', !!q[id]);
    });
    const flat = c.lines.flatMap((l) => Array(l.q).fill(l.id));
    $$('[data-tray] .slot').forEach((s, i) => {
      const id = flat[i], was = s.dataset.id;
      s.dataset.id = id || ''; s.classList.toggle('is-on', !!id);
      s.style.backgroundImage = id ? `url("${D.cookies[id].img}")` : '';
      if (id && id !== was) { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; }
    });
    $('[data-s-n]').textContent = `${c.n} ${c.n === 1 ? 'cookie' : 'cookies'}`;
    $('[data-s-day]').textContent = day ? `Bakdag ${nice(day, { weekday: 'short', day: 'numeric', month: 'short' })}` : 'Nog geen bakdag';
    const ul = $('[data-s-lines]');
    if (!c.lines.length) ul.innerHTML = '<li class="fine">Je box is nog leeg.</li>';
    else ul.replaceChildren(...c.lines.map((l) => { const li = document.createElement('li'); li.innerHTML = '<span></span><span></span>'; li.firstChild.textContent = `${l.q}× ${l.n}`; li.lastChild.textContent = eur(l.q * D.price); return li; }));
    $('[data-s-sub]').textContent = eur(c.sub);
    $('[data-s-ship]').textContent = c.n && !c.ship ? 'gratis' : eur(D.ship);
    $('[data-s-tot]').textContent = eur(c.n ? c.tot : 0);
    $('[data-s-hint]').textContent = c.n < D.min ? `Nog ${D.min - c.n} ${D.min - c.n === 1 ? 'cookie' : 'cookies'} tot je kunt bestellen.` : c.n < D.free ? `Nog ${D.free - c.n} voor gratis verzending.` : 'Je verzending is gratis.';
    const cnt = $('[data-count]'); cnt.textContent = c.n; cnt.hidden = !c.n;
  };
  const set = (id, v) => { q[id] = Math.max(0, Math.min(48, v)); err.textContent = ''; render(); };

  f.addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (b) return set(b.dataset.q, q[b.dataset.q] + +b.dataset.d);
    const d = e.target.closest('.bday');
    if (d) {
      if (d.getAttribute('aria-disabled')) return toast('Voor deze bakdag kun je niet meer bestellen.');
      day = d.dataset.day; err.textContent = ''; renderDays(); render(); daysEl.querySelector(`[data-day="${day}"]`)?.focus();
    }
  });
  const mix = (n) => { ids.forEach((id) => { q[id] = 0; }); for (let i = 0; i < n; i++) q[ids[i % ids.length]]++; err.textContent = ''; render(); if (n) toast(`${n} cookies in je box, gemixt.`); };
  $$('[data-mix]').forEach((b) => b.addEventListener('click', () => { mix(+b.dataset.mix); if (!f.contains(b)) $('#bestellen').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }));
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => { set(b.dataset.add, q[b.dataset.add] + 1); toast(`${D.cookies[b.dataset.add].n} zit in je box (${calc().n}).`); }));
  f.gift.addEventListener('change', () => { $('[data-gift]').hidden = !f.gift.checked; });
  f.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  f.addEventListener('submit', (e) => e.preventDefault());

  const send = $('[data-send]'), grid = $('[data-order]'), done = $('[data-done]');
  send.addEventListener('click', (e) => {
    e.preventDefault();
    const c = calc(), v = (n) => f[n].value.trim();
    const bad = (n, cond) => { f[n].setAttribute('aria-invalid', cond); return cond; };
    const zipOk = /^[1-9]\d{3}\s?[a-z]{2}$/i.test(v('zip'));
    const m = c.n < D.min ? `Kies minimaal ${D.min} cookies.` : !day ? 'Kies een bakdag.'
      : bad('name', !v('name')) ? 'Vul je naam in.' : bad('email', !v('email') || !f.email.checkValidity()) ? 'Vul een geldig e-mailadres in.'
      : bad('zip', !zipOk) ? 'Vul een geldige postcode in, zoals 1234 AB.' : bad('nr', !v('nr')) ? 'Vul je huisnummer in.'
      : bad('street', !v('street')) ? 'Vul je straat in.' : bad('city', !v('city')) ? 'Vul je plaats in.' : '';
    if (m) { err.textContent = m; f.querySelector('[aria-invalid="true"]')?.focus(); return; }
    const o = { ref: `MC-${Date.now().toString(36).slice(-5).toUpperCase()}`, at: new Date().toISOString(), day, lines: c.lines, n: c.n, tot: c.tot, ship: c.ship,
      name: v('name'), email: v('email'), addr: `${v('street')} ${v('nr')}, ${v('zip').toUpperCase().replace(/^(\d{4})\s?/, '$1 ')} ${v('city')}`, card: f.gift.checked ? v('card') : '' };
    save([o, ...orders()]);
    $('[data-d-name]').textContent = o.name.split(' ')[0];
    $('[data-d-ref]').textContent = o.ref;
    const rows = [['Cookies', o.lines.map((l) => `${l.q}× ${l.n}`).join(', ')], ['Bakdag', nice(o.day)], ['Bezorging', `${nice(deliver(o.day))}, ${o.addr}`],
      ['Totaal', `${eur(o.tot)} (${o.ship ? `incl. ${eur(o.ship)} verzending` : 'gratis verzending'})`], ...(o.card ? [['Kaartje', `“${o.card}”`]] : [])];
    $('[data-d-sum]').replaceChildren(...rows.map(([k, val]) => { const d = document.createElement('div'); d.innerHTML = '<dt></dt><dd></dd>'; d.firstChild.textContent = k; d.lastChild.textContent = val; return d; }));
    grid.hidden = true; done.hidden = false; done.focus();
    done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    toast('Je bestelling is binnen. Wij gaan bakken!');
    renderInbox();
  });
  $('[data-again]').addEventListener('click', () => {
    ids.forEach((id) => { q[id] = 0; }); day = null; f.reset(); $('[data-gift]').hidden = true;
    done.hidden = true; grid.hidden = false; renderDays(); render(); $('#bestellen').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  function renderInbox() {
    const l = orders(), ul = $('[data-inbox]'), plan = $('[data-plan]');
    if (!l.length) return;
    ul.replaceChildren(...l.map((o) => { const li = document.createElement('li'); li.innerHTML = '<b></b><span></span><span></span>'; li.children[0].textContent = `${o.ref} · ${o.name} · ${eur(o.tot)}`; li.children[1].textContent = `${o.n} cookies: ${o.lines.map((x) => `${x.q}× ${x.n}`).join(', ')}`; li.children[2].textContent = `Bakdag ${nice(o.day, { weekday: 'short', day: 'numeric', month: 'short' })} · ${o.addr}${o.card ? ' · cadeau met kaartje' : ''}`; return li; }));
    const by = {};
    l.forEach((o) => { by[o.day] ??= {}; o.lines.forEach((x) => { by[o.day][x.n] = (by[o.day][x.n] || 0) + x.q; }); });
    plan.replaceChildren(...Object.keys(by).sort().map((s) => { const d = document.createElement('div'); const h = document.createElement('h4'); const tot = Object.values(by[s]).reduce((a, b) => a + b, 0); h.textContent = `Bakplanning ${nice(s, { weekday: 'long', day: 'numeric', month: 'short' })}: ${tot} cookies`; const u = document.createElement('ul'); u.replaceChildren(...Object.entries(by[s]).map(([n, k]) => Object.assign(document.createElement('li'), { textContent: `${k}× ${n}` }))); d.append(h, u); return d; }));
  }
  renderDays(); render(); renderInbox();
})();
