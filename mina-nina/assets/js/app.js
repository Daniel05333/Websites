// Mina Nina Design: alle interactie, zonder bibliotheken.
// 3D-trapboog die uit elkaar schuift tijdens het scrollen (met wisselende decoratie
// in de boog), decoraties per gelegenheid, items, draaiende wereldbol en offerte.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#mn-data')?.textContent || '{}');

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  // ── trapboog ────────────────────────────────────────────────────────────
  const hero = $('[data-hero]'), wall = $('[data-wall]'), slides = $$('[data-slide]');
  let mx = 0, my = 0, sp = 14, ry = -24, rx = 4, heroOn = true, raf = 0, cur = 0;
  const t0 = performance.now();
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  function kick() { if (!raf && !calm) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const p = clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)), t = (now - t0) / 1000;
    const intro = ss(0, 1.6, t);
    sp = lerp(sp, 4 + intro * 14 + ss(0, 0.8, p) * 40, 0.08);
    ry = lerp(ry, -26 + p * 40 + mx * 18 + Math.sin(t * 0.5) * 3, 0.06);
    rx = lerp(rx, 4 + my * -8, 0.06);
    wall.style.setProperty('--sp', `${sp.toFixed(1)}px`);
    wall.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    wall.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    const k = Math.min(slides.length - 1, Math.floor(p * slides.length * 0.999));
    if (k !== cur) { slides[cur].classList.remove('on'); slides[k].classList.add('on'); cur = k; }
    if (heroOn) kick();
  }
  if (wall) kick();

  // ── scroll ──────────────────────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), req = $('#offerte'), globe = $('[data-globe]');
  const onScroll = () => {
    const y = scrollY, H = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && req) { const r = req.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - H * 0.5 && !(r.top < H && r.bottom > 0)); }
    if (globe && !calm) {
      const r = globe.getBoundingClientRect(), v = clamp((H - r.top) / (H + r.height));
      $('.globe__ball', globe).style.setProperty('--spin', `${(v * 260).toFixed(1)}deg`);
      $('.parcel', globe)?.style.setProperty('--fly', `${(ss(0.2, 0.75, v) * 100).toFixed(1)}%`);
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 9}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -9}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  // ── decoraties ──────────────────────────────────────────────────────────
  const tabs = $$('[data-tab]');
  const pick = (t, focus) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    $$('[data-panel]').forEach((p) => { const on = p.dataset.panel === t.dataset.tab; p.hidden = !on; p.classList.remove('is-in'); if (on && !calm) { void p.offsetWidth; p.classList.add('is-in'); } });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } });
  });
  const lb = $('[data-lightbox]');
  let list = [], li = 0;
  const show = () => { const b = list[li], im = $('[data-lb-img]', lb); im.src = b.dataset.zoom; im.alt = b.dataset.label; $('[data-lb-cap]', lb).textContent = `${b.dataset.label} · ${li + 1} / ${list.length}`; };
  const step = (d) => { li = (li + d + list.length) % list.length; show(); };
  $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => { list = $$('[data-zoom]', b.closest('[data-panel]')); li = list.indexOf(b); show(); lb.showModal(); }));
  if (lb) {
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── offerte ─────────────────────────────────────────────────────────────
  const form = $('[data-form]');
  if (!form) return;
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const nice = (v) => { if (!v) return ''; const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  form.elements.date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const toast = $('[data-toast]');
  const say = (m) => { toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 3000); };
  const msg = () => {
    const f = new FormData(form), items = f.getAll('items').map((i) => DATA.items[i]);
    return [
      'Hoi Mina Nina Design! Ik wil graag een offerte aanvragen:',
      `• Gelegenheid: ${DATA.occ[f.get('occ')]}`,
      `• Datum: ${nice(f.get('date')) || '(nog kiezen)'}`,
      `• Wat ik zoek: ${items.join(', ') || '(nog kiezen)'}`,
      `• Levering: ${f.get('deliver')}`,
      `• ${f.get('deliver') === 'Verzenden' ? 'Verzendadres/land' : 'Locatie'}: ${f.get('place') || '-'}`,
      f.get('guests') ? `• Aantal gasten: ${f.get('guests')}` : '',
      f.get('theme') ? `• Kleuren of thema: ${f.get('theme')}` : '',
      f.get('names') ? `• Namen op de items: ${f.get('names')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
    ].filter(Boolean).join('\n');
  };
  const render = () => {
    const f = new FormData(form), items = f.getAll('items');
    $$('[data-add]').forEach((b) => b.setAttribute('aria-pressed', items.includes(b.dataset.add)));
    $('[data-where-lbl]', form).textContent = f.get('deliver') === 'Verzenden' ? 'Verzendadres of land' : 'Locatie of zaal';
    const rows = [['Gelegenheid', DATA.occ[f.get('occ')]], ['Datum', nice(f.get('date')) || '–'], ['Items', items.length ? items.map((i) => DATA.items[i]).join(', ') : '–'], ['Levering', f.get('deliver')]];
    $('[data-sum]').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('[data-preview]', form).textContent = msg();
  };
  const flash = () => { form.classList.remove('flash'); void form.offsetWidth; form.classList.add('flash'); };
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const box = $(`input[name=items][value="${b.dataset.add}"]`, form); box.checked = !box.checked; render();
    if (box.checked) say(`${DATA.items[b.dataset.add]} staat in je aanvraag`);
  }));
  $$('[data-occ]').forEach((a) => a.addEventListener('click', () => { $(`input[name=occ][value="${a.dataset.occ}"]`, form).checked = true; render(); flash(); }));
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('change', render);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), el = form.elements, probs = [];
    const need = (input, label, ok = (v) => v.trim()) => { if (!ok(input.value)) { input.setAttribute('aria-invalid', 'true'); probs.push(label); } };
    if (!form.querySelectorAll('input[name=items]:checked').length) probs.push('wat je zoekt');
    need(el.date, 'datum', (v) => v && new Date(`${v}T12:00`) >= today);
    need(el.place, 'locatie');
    need(el.name, 'naam');
    need(el.phone, 'telefoon', (v) => v.replace(/\D/g, '').length >= 9);
    if (probs.length) { err.textContent = `Vul nog in: ${probs.join(', ')}.`; return; }
    err.textContent = '';
    const text = msg();
    if (form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say('WhatsApp opent met je aanvraag'); return; }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? 'Aanvraag gekopieerd. Plak hem in het Instagram-bericht en verstuur.' : 'Instagram opent. Kopieer je aanvraag hierboven en plak hem in het bericht.');
  });
  render();
})();
