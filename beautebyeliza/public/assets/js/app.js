// Beauté by Eliza: alle interactie, zonder bibliotheken. Werkt op beide pagina's.
// 3D-wimpers in de hero die tijdens het scrollen omhoog krullen (lash lift),
// voor/na, werk met filters, afspraak-aanvraag en trainings-aanmelding.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#be-data')?.textContent || '{}');

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  // ── 3D-wimpers ──────────────────────────────────────────────────────────
  const hero = $('[data-hero]'), cv = $('[data-lashes]');
  const N = 64;
  const LASH = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1), r = Math.sin(i * 12.9898) * 43758.5453;
    const j = r - Math.floor(r);
    return { t, len: (0.55 + 0.6 * Math.sin(Math.PI * Math.pow(t, 0.8))) * (0.85 + j * 0.3), tw: (j - 0.5) * 0.18, w: 1.4 + j * 1.2 };
  });
  let mx = 0, my = 0, smx = 0, smy = 0, lift = 0, heroOn = true, raf = 0;
  const t0 = performance.now();
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  function kick() { if (!raf && cv) raf = requestAnimationFrame(draw); }
  function draw(now) {
    raf = 0;
    const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const t = (now - t0) / 1000, p = calm ? 1 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
    smx = lerp(smx, mx, 0.05); smy = lerp(smy, my, 0.05);
    lift = lerp(lift, calm ? 1 : ss(0.02, 0.7, p) * 0.95 + ss(0, 1.6, t) * 0.05, 0.1);
    const desk = W >= 900;
    const cx = desk ? W * 0.72 : W * 0.5, cy = desk ? H * 0.5 : H * 0.3;
    const R = desk ? Math.min(W * 0.2, 300) : Math.min(W * 0.36, 170);
    const yaw = -0.35 + smx * 0.6 + Math.sin(t * 0.4) * 0.05, pitch = 0.25 + smy * 0.3 - lift * 0.12;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), F = 4.2;
    const proj = (x, y, z) => { // x rechts, y omhoog, z naar kijker
      const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
      const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const k = F / (F - z2);
      return [cx + x1 * R * k, cy - y1 * R * k, z2];
    };
    // ooglid (boog)
    const lid = (u) => { const a = (u - 0.5) * 2.1; return [Math.sin(a) * 1.15, 0.28 * Math.cos(a * 0.9) - 0.12, Math.cos(a) * 0.55 - 0.3]; };
    // zachte schaduw van het oog
    const g = ctx.createRadialGradient(cx, cy + R * 0.25, R * 0.1, cx, cy + R * 0.2, R * 1.5);
    g.addColorStop(0, 'rgba(120,100,80,.10)'); g.addColorStop(1, 'rgba(120,100,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.25, R * 1.5, R * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    // wimpers: achterste eerst
    const strokes = LASH.map((L) => {
      const [bx, by, bz] = lid(L.t);
      const out = [Math.sin((L.t - 0.5) * 2.1) * 0.35, 0, Math.cos((L.t - 0.5) * 2.1)];
      const th0 = lerp(-0.55, 0.65, lift) + L.tw, k = lerp(0.25, 1.35, lift);
      const pts = []; let x = bx, y = by, z = bz;
      const seg = 9, step = L.len * 0.62 / seg;
      for (let s = 0; s <= seg; s++) {
        pts.push(proj(x, y, z));
        const th = th0 + k * (s / seg) * (s / seg);
        x += out[0] * Math.cos(th) * step; z += out[2] * Math.cos(th) * step; y += Math.sin(th) * step;
      }
      return { pts, z: pts[0][2], w: L.w };
    }).sort((a, b) => a.z - b.z);
    ctx.lineCap = 'round';
    for (const s of strokes) {
      for (let i = 1; i < s.pts.length; i++) {
        const f = 1 - i / s.pts.length;
        ctx.strokeStyle = `rgba(27,25,22,${0.55 + 0.4 * f})`;
        ctx.lineWidth = Math.max(0.4, s.w * f * (R / 220));
        ctx.beginPath(); ctx.moveTo(s.pts[i - 1][0], s.pts[i - 1][1]); ctx.lineTo(s.pts[i][0], s.pts[i][1]); ctx.stroke();
      }
    }
    // lidlijn (liner)
    ctx.strokeStyle = '#1b1916'; ctx.lineWidth = Math.max(2, R / 60);
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const [x, y] = proj(...lid(i / 40)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    // gouden glinstering bij volledige lift
    if (lift > 0.85) {
      const [gx, gy] = proj(...lid(0.82)), a = (lift - 0.85) / 0.15;
      ctx.save(); ctx.translate(gx + R * 0.25, gy - R * 0.55); ctx.rotate(t * 0.6); ctx.fillStyle = `rgba(185,150,90,${a})`;
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? R * 0.02 : R * 0.08, an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); ctx.restore();
    }
    if (heroOn && !calm) kick();
  }
  if (cv) kick();
  addEventListener('resize', () => cv && kick());

  // ── scroll, tilt, 3D-stapel op trainingspagina ──────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), req = $('#afspraak'), stack = $('[data-stack]');
  const onScroll = () => {
    const y = scrollY, H = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && req) { const r = req.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - H * 0.5 && !(r.top < H && r.bottom > 0)); }
    if (stack && !calm) { const r = stack.getBoundingClientRect(), v = clamp((H - r.top) / (H + r.height)); stack.style.setProperty('--sx', `${lerp(20, 46, v).toFixed(1)}%`); stack.style.setProperty('--ry', `${lerp(-6, -22, v).toFixed(1)}deg`); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 7}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -7}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  // ── voor/na ─────────────────────────────────────────────────────────────
  $$('[data-ba]').forEach((f) => { const r = $('.ba__range', f); r.addEventListener('input', () => f.style.setProperty('--x', `${r.value}%`)); });

  // ── werk ────────────────────────────────────────────────────────────────
  const items = $$('[data-grid] li');
  $$('[data-f]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    items.forEach((li) => { li.hidden = b.dataset.f !== 'alle' && li.dataset.cat !== b.dataset.f; });
  }));
  const lb = $('[data-lightbox]');
  let list = [], li = 0;
  const show = () => { const b = list[li], im = $('[data-lb-img]', lb); im.src = b.dataset.zoom; im.alt = b.dataset.label; $('[data-lb-cap]', lb).textContent = `${b.dataset.label} · ${li + 1} / ${list.length}`; };
  const step = (d) => { li = (li + d + list.length) % list.length; show(); };
  $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => { list = items.filter((x) => !x.hidden).map((x) => $('[data-zoom]', x)); li = list.indexOf(b); show(); lb.showModal(); }));
  if (lb) {
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── gedeeld: versturen ──────────────────────────────────────────────────
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2800); };
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const nice = (v) => { if (!v) return ''; const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const send = async (form, text, what) => {
    if (form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say(`WhatsApp opent met je ${what}`); return; }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? `${what[0].toUpperCase() + what.slice(1)} gekopieerd. Plak hem in het Instagram-bericht en verstuur.` : 'Instagram opent. Kopieer je tekst hierboven en plak hem in het bericht.');
  };
  const need = (form, checks) => {
    const err = $('[data-error]', form), probs = [];
    checks.forEach(([ok, label, el]) => { if (!ok) { el?.setAttribute('aria-invalid', 'true'); probs.push(label); } });
    err.textContent = probs.length ? `Nog nodig: ${probs.join(', ')}.` : '';
    return !probs.length;
  };

  // ── afspraak ────────────────────────────────────────────────────────────
  const af = $('[data-form="afspraak"]');
  if (af) {
    const M = DATA.menu, chosen = new Set();
    const today = new Date(); af.elements.date.min = today.toISOString().slice(0, 10);
    const price = (id) => (M[id].p == null ? 'prijs volgt' : `€${M[id].p}`);
    const msg = () => {
      const f = new FormData(af);
      return ['Hoi Eliza! Ik wil graag een afspraak aanvragen bij Beauté by Eliza.',
        `• Behandeling: ${[...chosen].map((id) => M[id].n).join(', ') || '-'}`,
        f.get('occasion') ? `• Gelegenheid: ${f.get('occasion')}` : '',
        `• Datum: ${nice(f.get('date')) || '(nog kiezen)'}${f.get('time') ? `, klaar om ${f.get('time')}` : ''}`,
        `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
        f.get('rules') ? 'Ik ga akkoord met de aanbetaling en de regels. Hoe kan ik de aanbetaling doen?' : '',
      ].filter(Boolean).join('\n');
    };
    const render = () => {
      const ids = [...chosen];
      $$('[data-add]').forEach((b) => b.setAttribute('aria-pressed', chosen.has(b.dataset.add)));
      $('[data-ticket-list]').innerHTML = ids.map((id) => `<li><span>${M[id].n}</span><b>${price(id)}</b></li>`).join('');
      $('[data-ticket-empty]').hidden = ids.length > 0;
      $('[data-picked]', af).innerHTML = ids.map((id) => `<span class="pchip">${M[id].n}<button type="button" data-rm="${id}" aria-label="Verwijder ${M[id].n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></span>`).join('');
      $('[data-occasion]', af).hidden = !ids.some((id) => M[id].g === 'makeup');
      $('[data-preview]', af).textContent = msg();
    };
    const toggle = (id, on = !chosen.has(id)) => { if (on) chosen.add(id); else chosen.delete(id); render(); if (on) say(`${M[id].n} staat in je afspraak`); };
    $$('[data-add]').forEach((b) => b.addEventListener('click', () => toggle(b.dataset.add)));
    $('[data-quick]', af).addEventListener('change', (e) => { if (e.target.value) toggle(e.target.value, true); e.target.value = ''; });
    af.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) toggle(b.dataset.rm, false); });
    af.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
    af.addEventListener('change', render);
    af.addEventListener('submit', (e) => {
      e.preventDefault();
      const el = af.elements;
      if (!need(af, [[chosen.size, 'een behandeling'], [el.date.value, 'een datum', el.date], [el.name.value.trim(), 'je naam', el.name], [el.phone.value.replace(/\D/g, '').length >= 9, 'je telefoonnummer', el.phone], [el.rules.checked, 'akkoord met de aanbetaling', el.rules]])) return;
      send(af, msg(), 'aanvraag');
    });
    render();
  }

  // ── trainings-aanmelding ────────────────────────────────────────────────
  const tf = $('[data-form="training"]');
  if (tf) {
    const msg = () => {
      const f = new FormData(tf);
      return ['Hoi Eliza! Ik wil me graag aanmelden voor een make-up training.',
        `• Training: ${DATA.trainings[f.get('training')]}`,
        `• Mijn ervaring: ${f.get('level')}`,
        `• Voorkeur: ${f.get('when') || 'flexibel'}`,
        f.get('goal') ? `• Ik wil vooral leren: ${f.get('goal')}` : '',
        `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
      ].filter(Boolean).join('\n');
    };
    const render = () => { $('[data-preview]', tf).textContent = msg(); };
    $$('[data-pick-training]').forEach((b) => b.addEventListener('click', () => {
      $(`input[name=training][value="${b.dataset.pickTraining}"]`, tf).checked = true; render();
      $('#aanmelden').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
      tf.classList.remove('flash'); void tf.offsetWidth; tf.classList.add('flash');
    }));
    tf.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
    tf.addEventListener('change', render);
    tf.addEventListener('submit', (e) => {
      e.preventDefault();
      const el = tf.elements;
      if (!need(tf, [[el.name.value.trim(), 'je naam', el.name], [el.phone.value.replace(/\D/g, '').length >= 9, 'je telefoonnummer', el.phone]])) return;
      send(tf, msg(), 'aanmelding');
    });
    render();
  }
})();
