// SY Cakes: alle interactie, zonder bibliotheken.
// 3D-taartdoos die opengaat tijdens het scrollen, creaties per categorie met
// vergrootweergave ("Zoiets wil ik"), voorwaarden en de bestelaanvraag.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  // ── taartdoos ───────────────────────────────────────────────────────────
  const hero = $('[data-hero]'), box = $('[data-box]'), sparkle = $('.sparkle');
  let mx = 0, lid = 0, rise = 0, ry = -30, heroOn = true, raf = 0;
  const t0 = performance.now();
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; });
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  function kick() { if (!raf && !calm) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const p = clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)), t = (now - t0) / 1000;
    const intro = ss(0.3, 1.4, t) * 0.12;
    lid = lerp(lid, Math.max(intro, ss(0.04, 0.42, p)), 0.1);
    rise = lerp(rise, ss(0.25, 0.7, p), 0.1);
    ry = lerp(ry, -30 + p * 50 + mx * 30 + Math.sin(t * 0.6) * 4, 0.06);
    box.style.setProperty('--open', lid.toFixed(4));
    box.style.setProperty('--rise', rise.toFixed(4));
    box.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    sparkle.style.setProperty('--rise', rise.toFixed(3));
    hero.style.setProperty('--hint', (1 - ss(0.02, 0.12, p)).toFixed(3));
    if (heroOn) kick();
  }
  if (box) kick();

  // ── scroll ──────────────────────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), req = $('#bestellen');
  const onScroll = () => {
    const y = scrollY, H = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && req) { const r = req.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - H * 0.5 && !(r.top < H && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 10}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -10}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  // ── creaties ────────────────────────────────────────────────────────────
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
  let list = [], li = 0, inspo = null;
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

  // ── bestelaanvraag ──────────────────────────────────────────────────────
  const form = $('[data-form]');
  if (!form) return;
  const TYPE = { taart: 'Taart', cupcakes: 'Cupcakes', cookies: 'Cookies', set: 'Cake set (taart + cupcakes)' };
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const nice = (v) => { if (!v) return ''; const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  form.elements.date.min = iso(today);
  const toast = $('[data-toast]');
  const say = (m) => { toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 3200); };
  const F = () => new FormData(form);
  const counted = (f) => ['cupcakes', 'cookies'].includes(f.get('type'));
  const msg = () => {
    const f = F();
    return [
      'Hoi SY Cakes! Ik wil graag een bestelaanvraag doen:',
      `• Wat: ${TYPE[f.get('type')]}`,
      `• Ophaaldatum: ${nice(f.get('date')) || '(nog kiezen)'}${f.get('time') ? `, rond ${f.get('time')}` : ''}`,
      counted(f) ? `• Aantal: ${f.get('pieces')} stuks` : `• Aantal personen: ${f.get('persons')}`,
      f.get('occasion') ? `• Gelegenheid: ${f.get('occasion')}` : '',
      `• Thema en kleuren: ${f.get('theme') || '-'}`,
      f.get('text') ? `• Tekst op de taart: ${f.get('text')}` : '',
      f.get('allergy') ? `• Allergieën: ${f.get('allergy')}` : '',
      inspo ? `• Inspiratie: “${inspo.label}” van jullie Instagram` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
    ].filter(Boolean).join('\n');
  };
  const render = () => {
    const f = F(), c = counted(f);
    $('[data-persons]', form).hidden = c; $('[data-pieces]', form).hidden = !c;
    form.elements.persons.required = !c;
    const d = f.get('date') ? new Date(`${f.get('date')}T12:00`) : null;
    const days = d ? Math.round((d - today) / 864e5) : null;
    $('[data-lead]', form).textContent = days !== null && days >= 0 && days < 14 ? `Let op: dat is over ${days} ${days === 1 ? 'dag' : 'dagen'}. SY Cakes stuurt normaal 2 weken vooraf een betaalverzoek. Ze laat je weten of het nog lukt.` : '';
    const rows = [['Wat', TYPE[f.get('type')]], ['Datum', nice(f.get('date')) || '–'], [c ? 'Aantal' : 'Personen', c ? `${f.get('pieces')} stuks` : f.get('persons')], ['Thema', f.get('theme') || '–']];
    $('[data-sum]').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${String(b).replace(/</g, '&lt;')}</dd></div>`).join('');
    const box = $('[data-inspo]');
    box.hidden = !inspo;
    box.innerHTML = inspo ? `<img src="${inspo.src}" alt=""><span>Inspiratie: ${inspo.label}</span><button type="button" data-inspo-rm>weghalen</button>` : '';
    $('[data-preview]', form).textContent = msg();
  };
  $('[data-inspo]').addEventListener('click', (e) => { if (e.target.closest('[data-inspo-rm]')) { inspo = null; render(); } });
  $('[data-lb-want]')?.addEventListener('click', () => {
    const b = list[li]; inspo = { src: b.dataset.zoom, label: b.dataset.label };
    const panel = b.closest('[data-panel]').dataset.panel;
    const t = { cupcakes: 'cupcakes', cookies: 'cookies', sets: 'set' }[panel] ?? (/cupcake/i.test(b.dataset.label) ? 'cupcakes' : 'taart');
    $(`input[name=type][value=${t}]`, form).checked = true;
    lb.close(); render();
    $('#bestellen').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    say(`“${b.dataset.label}” staat als inspiratie in je aanvraag`);
  });
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('change', render);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), el = form.elements, probs = [];
    const need = (input, label, ok = (v) => v.trim()) => { if (!ok(input.value)) { input.setAttribute('aria-invalid', 'true'); probs.push(label); } };
    need(el.date, 'ophaaldatum', (v) => v && new Date(`${v}T12:00`) >= today);
    if (!counted(F())) need(el.persons, 'aantal personen', (v) => Number(v) > 0);
    need(el.theme, 'thema');
    need(el.name, 'naam');
    need(el.phone, 'telefoon', (v) => v.replace(/\D/g, '').length >= 9);
    if (!el.terms.checked) { el.terms.setAttribute('aria-invalid', 'true'); probs.push('voorwaarden'); }
    if (probs.length) { err.textContent = `Vul nog in: ${probs.join(', ')}.`; form.querySelector('[aria-invalid=true]')?.focus(); return; }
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
