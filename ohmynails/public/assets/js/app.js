// Oh My Nails: filter op resultaten en een afspraakbouwer die een kant-en-klaar WhatsApp-bericht opent.
// De 3D-effecten lopen in CSS; met een muis kun je kaarten extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#om-data')?.textContent || '{}');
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

  // ---------- resultaten filteren ----------
  const fBtns = $$('[data-filter]');
  const setF = (b, focus) => {
    fBtns.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    $$('.wki').forEach((li) => { li.classList.toggle('is-out', b.dataset.filter !== 'all' && li.dataset.tag !== b.dataset.filter); li.classList.add('in'); });
    if (focus) b.focus();
  };
  fBtns.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0;
    b.addEventListener('click', () => setF(b));
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setF(fBtns[(i + d + fBtns.length) % fBtns.length], true); } });
  });

  // ---------- afspraak samenstellen -> WhatsApp ----------
  const f = $('[data-book]');
  if (!f || !DATA.items) return;
  const eur = (p) => `€${p},-`;
  const bubble = $('[data-bubble]'), total = $('[data-total]'), totalS = $('[data-total-s]'), err = $('[data-error]'), dateIn = $('[data-date]'), vsOut = $('[data-vs-out]');
  const pad = (n) => String(n).padStart(2, '0');
  const t0 = new Date(); dateIn.min = `${t0.getFullYear()}-${pad(t0.getMonth() + 1)}-${pad(t0.getDate())}`;
  const state = () => {
    const treat = f.treat.value, extras = $$('input[name="extra"]:checked', f).map((i) => i.value), vs = +f.versiering.value;
    const t = DATA.items[treat];
    const xs = extras.map((x) => ({ n: DATA.items[x].n, p: DATA.items[x].p }));
    if (vs) xs.push({ n: `Versiering ${vs} ${vs === 1 ? 'nagel' : 'nagels'}`, p: vs * DATA.items.versiering.p });
    const sum = (t ? t.p : 0) + xs.reduce((a, x) => a + x.p, 0);
    const day = f.asap.checked ? 'zo snel mogelijk' : f.date.value ? new Date(`${f.date.value}T12:00`).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) : 'in overleg';
    const part = f.part.value === 'Maakt niet uit' ? '' : f.part.value.toLowerCase();
    return { treat, t, xs, sum, day, part, name: f.name.value.trim(), note: f.note.value.trim(), first: f.first.checked };
  };
  const message = (s) => [
    'Hoi Oh My Nails! Ik wil graag een afspraak maken.', '',
    `Behandeling: ${s.t ? `${s.t.n} (${eur(s.t.p)})` : '…'}`,
    s.xs.length ? `Extra's: ${s.xs.map((x) => `${x.n} (+${eur(x.p)})`).join(', ')}` : null,
    s.t ? `Totaal: ${eur(s.sum)}` : null,
    `Voorkeur: ${s.day}${s.part ? `, ${s.part}` : ''}`,
    `Naam: ${s.name || '…'}`,
    s.note ? `Opmerking: ${s.note}` : null,
    s.first ? 'Ik kom voor het eerst.' : null,
  ].filter((x) => x !== null).join('\n');
  const render = () => {
    const s = state();
    bubble.textContent = message(s);
    total.textContent = eur(s.sum);
    totalS.textContent = s.t ? [s.t.n, ...s.xs.map((x) => x.n)].join(' + ') : 'Kies een behandeling';
    dateIn.disabled = f.asap.checked;
    if (!reduce) { bubble.classList.remove('is-pop'); void bubble.offsetWidth; bubble.classList.add('is-pop'); }
  };
  const setVs = (n) => { n = Math.max(0, Math.min(20, n)); f.versiering.value = n; vsOut.textContent = n; $('[data-vs="-1"]').disabled = !n; $('[data-vs="1"]').disabled = n >= 20; render(); };
  $$('[data-vs]').forEach((b) => b.addEventListener('click', () => setVs(+f.versiering.value + +b.dataset.vs)));
  f.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); err.textContent = ''; render(); });
  f.addEventListener('change', render);
  $$('[data-plan]').forEach((a) => a.addEventListener('click', () => {
    const r = f.querySelector(`input[name="treat"][value="${a.dataset.plan}"]`); if (r) { r.checked = true; render(); toast(`${DATA.items[a.dataset.plan].n} staat klaar in je afspraak.`); }
  }));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = state();
    if (!s.t) { err.textContent = 'Kies eerst je behandeling.'; f.querySelector('input[name="treat"]').focus(); return; }
    if (!s.name) { err.textContent = 'Vul je naam in, dan weet Oh My Nails wie er komt.'; f.name.setAttribute('aria-invalid', 'true'); f.name.focus(); return; }
    const url = `https://wa.me/${DATA.wa}?text=${encodeURIComponent(message(s))}`;
    window.open(url, '_blank', 'noopener');
    toast('WhatsApp opent met je bericht. Alleen nog op verzenden tikken.');
  });
  setVs(0);
})();
