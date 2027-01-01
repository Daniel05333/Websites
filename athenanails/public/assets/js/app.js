// Athena Nails: prijscalculator, Salonized-agenda op de pagina, galerijfilter, voor/na-schuif en policy NL/EN.
// De 3D-effecten lopen in CSS; met een muis kun je kaarten extra kantelen. Geen libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const D = JSON.parse($('#at-data')?.textContent || '{}');
  const eur = (p) => `€${p}`;

  const nav = $('[data-nav]');
  const onScroll = () => nav?.classList.toggle('is-scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  if (fine && !reduce) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointerenter', () => { el.style.animation = 'none'; });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `perspective(1200px) rotateX(${-y * 7}deg) rotateY(${x * 10}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.animation = ''; });
  });

  // galerij filteren op stijl
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $$('[data-gal] > li').forEach((li) => { li.hidden = b.dataset.filter !== 'all' && li.dataset.style !== b.dataset.filter; });
  }));

  // voor/na: loopt vanzelf (CSS), tot je zelf schuift
  const cmp = $('[data-cmp]'), cin = $('[data-cmp-in]');
  cin?.addEventListener('input', () => { cmp.classList.add('is-manual'); cmp.style.setProperty('--p', `${cin.value}%`); });

  // policy NL / EN
  const tabs = $$('.clip [role="tab"]');
  const show = (t, focus) => { tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $(`#${x.getAttribute('aria-controls')}`).toggleAttribute('data-hide', !on); }); if (focus) t.focus(); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); show(tabs[(i + k + tabs.length) % tabs.length], true); } });
  });

  // prijscalculator (Current rates)
  const f = $('[data-calc]');
  if (f && D.base) {
    const calc = () => {
      const b = D.base[f.querySelector('input[name="base"]:checked').value];
      $$('input[name="add"]', f).forEach((x) => { x.disabled = b.solo; if (b.solo) x.checked = false; });
      const ch = f.elements.charms; ch.disabled = b.solo; if (b.solo) ch.value = 0;
      const n = Math.max(0, Math.min(10, parseInt(ch.value, 10) || 0));
      const rows = [[`${b.g === 'Extra' ? '' : `${b.g}, `}${b.n}`, b.p]];
      $$('input[name="add"]:checked', f).forEach((x) => rows.push([D.add[x.value].n, D.add[x.value].p]));
      if (n) rows.push([`Charms/crystals/pearls × ${n}`, n * D.charm]);
      const sum = rows.reduce((a, [, p]) => a + p, 0);
      $('[data-t-list]').replaceChildren(...rows.map(([t, p], i) => { const li = document.createElement('li'); li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = t; li.lastChild.textContent = (i ? '+' : '') + eur(p); return li; }));
      $('[data-total]').textContent = b.art ? `± ${eur(sum)}` : eur(sum);
      const note = $('[data-t-note]'); note.hidden = !b.art; note.textContent = b.art ? `Art: ${D.noteArt}` : '';
      $('[data-a-pick]').textContent = b.g === 'Extra' ? b.n : `${b.g}, ${b.n}`;
    };
    f.addEventListener('input', calc); f.addEventListener('change', calc); calc();
  }

  // Salonized-agenda: pas laden na een klik (geen externe cookies vooraf)
  const open = $('[data-open-agenda]');
  open?.addEventListener('click', () => {
    const frame = $('[data-agenda]');
    const ifr = document.createElement('iframe');
    ifr.src = D.salonized; ifr.title = 'Online agenda van Athena Nails (Salonized)'; ifr.loading = 'eager'; ifr.allow = 'payment';
    const fallback = $('[data-agenda-link]').cloneNode(true); fallback.classList.add('agenda__alt');
    frame.classList.add('is-open'); frame.replaceChildren(ifr);
    frame.after(Object.assign(document.createElement('p'), { className: 'fine center agenda__fb' }));
    const p = $('.agenda__fb'); p.append('Laadt de agenda niet? '); const a = document.createElement('a'); a.href = D.salonized; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open hem in een nieuw tabblad'; p.append(a, '.');
    ifr.focus();
  });
})();
