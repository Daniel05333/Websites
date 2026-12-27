// ONTÉ Clinics: opbouw per behandeling, prijslijst → bericht, filter + inspiratie, en een kant-en-klaar WhatsApp-bericht.
// De 3D-beweging loopt in CSS; hier komt alleen de muis-tilt bij.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const dataEl = $('#onte-data'); if (!dataEl) return;
  const D = JSON.parse(dataEl.textContent);
  const IT = D.items;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toastEl = $('[data-toast]'); let tt;
  const toast = (m) => { toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 3400); };

  // nav-rand bij scrollen, reveal
  const nav = $('[data-nav]');
  addEventListener('scroll', () => nav.classList.toggle('is-scrolled', scrollY > 8), { passive: true });
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  // muis-tilt bovenop de CSS-animatie
  if (!reduce && matchMedia('(pointer: fine)').matches) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointerenter', () => { el.style.animation = 'none'; });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `perspective(1400px) rotateX(${-y * 8}deg) rotateY(${x * 12}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.animation = ''; });
  });

  // behandelingen: opbouw tonen per keuze
  $$('[data-group]').forEach((g) => {
    const btns = $$('[data-show]', g), stack = $('[data-stack]', g), list = $('[data-layers]', g), plan = $('[data-plan]', g);
    btns.forEach((b) => b.addEventListener('click', () => {
      const t = IT[b.dataset.show];
      btns.forEach((x) => x.setAttribute('aria-pressed', x === b));
      stack.replaceChildren(...['base', ...t.ly].map((l, i) => Object.assign(document.createElement('span'), { className: `ly ly--${l}`, style: `--i:${i}` })));
      list.replaceChildren(...t.ly.map((l) => { const li = document.createElement('li'); li.append(Object.assign(document.createElement('b'), { textContent: D.layers[l][0] }), Object.assign(document.createElement('span'), { textContent: D.layers[l][1] })); return li; }));
      plan.dataset.plan = b.dataset.show;
    }));
  });

  // formulier
  const f = $('[data-form]'), msgEl = $('[data-msg]'), send = $('[data-send]'), err = $('[data-error]');
  const st = { days: [], photo: null };
  const fmt = (d, o) => d.toLocaleDateString('nl-NL', o);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const daysEl = $('[data-days]');
  const t0 = new Date(); t0.setHours(12, 0, 0, 0);
  daysEl.replaceChildren(...Array.from({ length: 14 }, (_, i) => {
    const d = new Date(t0); d.setDate(d.getDate() + i + 1);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'day'; b.dataset.date = iso(d); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<span>${fmt(d, { weekday: 'short' }).replace('.', '')}</span><b>${d.getDate()}</b><span>${fmt(d, { month: 'short' }).replace('.', '')}</span>`;
    return b;
  }));
  daysEl.addEventListener('click', (e) => {
    const b = e.target.closest('.day'); if (!b) return;
    const on = b.getAttribute('aria-pressed') !== 'true';
    if (on && st.days.length >= 3) { toast('Kies maximaal drie dagen.'); return; }
    b.setAttribute('aria-pressed', on);
    st.days = $$('.day[aria-pressed="true"]', daysEl).map((x) => x.dataset.date);
    render();
  });

  const nice = (s) => { const [y, m, d] = s.split('-').map(Number); return fmt(new Date(y, m - 1, d), { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''); };
  const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} of ${a[a.length - 1]}`);
  const message = () => {
    const t = f.t.value, x = $$('input[name="x"]:checked', f).map((i) => D.extras[i.value]), p = $$('input[name="p"]:checked', f).map((i) => i.value);
    const L = ['Hoi ONTÉ Clinics! Ik wil graag een afspraak maken.', ''];
    if (t) L.push(`Behandeling: ${IT[t].n} (€${IT[t].p})`);
    if (x.length) L.push(`Extra's: ${x.join(', ')} (vanaf €5, op aanvraag)`);
    if (st.days.length || p.length) L.push(`Voorkeur: ${[list(st.days.map(nice)), p.join('/')].filter(Boolean).join(', ')}`);
    if (st.photo) L.push(`Inspiratie: foto ${st.photo.slice(1)} op jullie site (${D.gallery[st.photo]})`);
    const name = f.name.value.trim(), note = f.note.value.trim();
    if (name) L.push(`Naam: ${name}`);
    if (note) L.push(`Opmerking: ${note}`);
    if (L.length > 2) L.push('', 'Welke tijd past?'); else L.pop();
    return L.join('\n');
  };
  const render = () => {
    const m = message();
    if (msgEl.textContent !== m) { msgEl.textContent = m; msgEl.classList.remove('is-new'); void msgEl.offsetWidth; msgEl.classList.add('is-new'); }
    send.href = `https://wa.me/${D.wa}?text=${encodeURIComponent(m)}`;
    const t = f.t.value, nx = $$('input[name="x"]:checked', f).length;
    $('[data-total]').textContent = t ? `€${IT[t].p}${nx ? ` + extra's v.a. €${5 * nx}` : ''}` : '—';
    err.textContent = '';
  };
  f.addEventListener('input', render);
  f.addEventListener('change', render);
  f.addEventListener('submit', (e) => e.preventDefault());

  const pick = (id, msg) => {
    const r = $(`input[name="t"][value="${id}"]`, f); r.checked = true; render();
    $('#afspraak').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    toast(msg || `${IT[id].n} staat in je bericht. Kies nog wanneer het je uitkomt.`);
  };
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.pick)));
  $$('[data-plan]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); pick(a.dataset.plan); }));
  $$('[data-extra]').forEach((b) => b.addEventListener('click', () => {
    $(`input[name="x"][value="${b.dataset.extra}"]`, f).checked = true; render();
    $('#afspraak').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); toast("Kies je extra's bij stap 2: minimal art, French line of nagelcorrectie.");
  }));

  send.addEventListener('click', (e) => {
    const name = f.name.value.trim();
    const m = !f.t.value ? 'Kies eerst een behandeling.' : !name ? 'Vul je naam in, dan weet ONTÉ wie er appt.' : '';
    f.name.setAttribute('aria-invalid', !name && !!f.t.value);
    if (m) { e.preventDefault(); err.textContent = m; (f.t.value ? f.name : $('input[name="t"]', f)).focus(); return; }
    toast('WhatsApp opent met je bericht. Druk daar op verzenden.');
  });
  $('[data-copy]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(message()); toast('Bericht gekopieerd.'); } catch { toast('Kopiëren lukt niet in deze browser.'); }
  });

  // resultaten: filter + inspiratie
  const items = $$('.gal__i');
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    items.forEach((i) => { i.hidden = b.dataset.filter !== 'all' && i.dataset.f !== b.dataset.filter; });
  }));
  const lb = $('[data-lb]'), lbImg = $('[data-lb-img]');
  let cur;
  $$('[data-photo]').forEach((b) => b.addEventListener('click', () => {
    cur = b.dataset.photo; const im = $('img', b);
    lbImg.src = im.currentSrc || im.src; lbImg.alt = D.gallery[cur]; $('[data-lb-n]').textContent = cur.slice(1); $('[data-lb-t]').textContent = D.gallery[cur];
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  }));
  const close = () => (lb.close ? lb.close() : lb.removeAttribute('open'));
  $('[data-lb-close]').addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  const insp = $('[data-insp]'), hint = $('[data-insp-hint]');
  const setPhoto = (id) => {
    st.photo = id; insp.hidden = !id; hint.hidden = !!id;
    if (id) { const src = $(`[data-photo="${id}"] img`); $('[data-insp-img]').src = src.currentSrc || src.src; $('[data-insp-t]').textContent = `foto ${id.slice(1)}, ${D.gallery[id]}`; }
    render();
  };
  $('[data-lb-use]').addEventListener('click', () => { close(); setPhoto(cur); $('#afspraak').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); toast(`Foto ${cur.slice(1)} gaat mee als inspiratie.`); });
  $('[data-insp-x]').addEventListener('click', () => setPhoto(null));

  render();
})();
