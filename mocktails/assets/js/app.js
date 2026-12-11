// Mocktails & treats: all interaction, no libraries.
// Hero: a 3D coupe glass fills with a bordeaux mocktail as you scroll, gets raspberries, then clinks with a second glass.
// Price lists → request, rental picks, setups per occasion (3D coverflow + lightbox), and the date request.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#mt-data')?.textContent || '{}');
  const eur = (n) => `€${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}`;

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  let mx = 0, my = 0, smx = 0, smy = 0;
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

  // ── hero: 3D coupe ──────────────────────────────────────────────────────
  const hero = $('[data-hero]'), cv = $('[data-coupe]'), cheers = $('[data-cheers]');
  const ctx = cv?.getContext('2d');
  let W = 0, H = 0, dpr = 1, heroOn = true, p = 0;
  const size = () => { if (!cv) return; dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const SPARK = Array.from({ length: 46 }, (_, i) => ({ x: rnd(i), y: rnd(i + 99), r: 0.6 + rnd(i + 7) * 1.8, v: 0.2 + rnd(i + 3) }));
  const berry = (c, x, y, r) => {
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#e0485f'); g.addColorStop(0.6, '#a8182f'); g.addColorStop(1, '#5e0a18');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)';
    for (let i = 0; i < 7; i++) { const a = i * 0.9, d = r * 0.55; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * 0.16, 0, 7); c.fill(); }
  };
  const glass = (c, x, y, s, ang, L, g, t, seed) => {
    const k = 0.25 + smy * 0.08, rx = 0.3 * s, ry = rx * k, bh = 0.19 * s, stem = 0.3 * s, brx = 0.16 * s, bry = brx * k;
    c.save(); c.translate(x, y); c.rotate(ang);
    // shadow + foot
    c.save(); c.translate(0, bh + stem); c.fillStyle = 'rgba(70,10,22,.16)'; c.filter = 'blur(10px)';
    c.beginPath(); c.ellipse(s * 0.04, bry * 0.8, brx * 1.3, bry * 1.2, 0, 0, 7); c.fill(); c.restore();
    const fg = c.createLinearGradient(-brx, 0, brx, 0);
    fg.addColorStop(0, 'rgba(255,255,255,.55)'); fg.addColorStop(0.5, 'rgba(230,214,210,.7)'); fg.addColorStop(1, 'rgba(255,255,255,.4)');
    c.fillStyle = fg; c.strokeStyle = 'rgba(120,60,70,.35)'; c.lineWidth = 1;
    c.beginPath(); c.ellipse(0, bh + stem, brx, bry, 0, 0, 7); c.fill(); c.stroke();
    // stem
    const sg = c.createLinearGradient(-s * 0.016, 0, s * 0.016, 0);
    sg.addColorStop(0, 'rgba(160,120,120,.5)'); sg.addColorStop(0.45, 'rgba(255,255,255,.95)'); sg.addColorStop(1, 'rgba(150,110,110,.45)');
    c.fillStyle = sg;
    c.beginPath(); c.moveTo(-s * 0.022, bh - 2); c.quadraticCurveTo(-s * 0.008, bh + stem * 0.4, -s * 0.011, bh + stem - bry * 0.3); c.lineTo(s * 0.011, bh + stem - bry * 0.3); c.quadraticCurveTo(s * 0.008, bh + stem * 0.4, s * 0.022, bh - 2); c.closePath(); c.fill();
    // bowl glass
    const bowl = () => { c.beginPath(); c.ellipse(0, 0, rx, bh, 0, 0, Math.PI); c.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2); c.closePath(); };
    bowl();
    const gg = c.createRadialGradient(-rx * 0.3, bh * 0.1, 0, 0, 0, rx * 1.1);
    gg.addColorStop(0, 'rgba(255,255,255,.55)'); gg.addColorStop(1, 'rgba(225,205,205,.35)');
    c.fillStyle = gg; c.fill();
    // liquid
    if (L > 0.01) {
      const ys = bh * (1 - L) * 0.98, rs = rx * Math.sqrt(1 - (ys / bh) ** 2) * 0.97;
      c.save(); c.beginPath(); c.ellipse(0, 0, rx * 0.97, bh * 0.97, 0, 0, Math.PI); c.closePath(); c.clip();
      const lg = c.createLinearGradient(0, ys, 0, bh);
      lg.addColorStop(0, '#8c1a2e'); lg.addColorStop(1, '#4e0815');
      c.fillStyle = lg; c.fillRect(-rx, ys, rx * 2, bh - ys + 2);
      // bubbles
      for (let i = 0; i < 16; i++) {
        const u = (rnd(i + seed) + t * (0.12 + rnd(i + 40) * 0.18)) % 1, by = lerp(bh * 0.95, ys, u);
        const w = rx * Math.sqrt(Math.max(0, 1 - (by / bh) ** 2)) * 0.8;
        c.fillStyle = `rgba(255,214,220,${0.5 * (1 - u)})`; c.beginPath(); c.arc((rnd(i + 70 + seed) - 0.5) * 2 * w, by, 1 + rnd(i) * 2.2, 0, 7); c.fill();
      }
      c.restore();
      const sfc = c.createLinearGradient(-rs, 0, rs, 0);
      sfc.addColorStop(0, '#b43248'); sfc.addColorStop(0.5, '#c94a5e'); sfc.addColorStop(1, '#962338');
      c.fillStyle = sfc; c.beginPath(); c.ellipse(0, ys, rs, rs * k, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,230,232,.35)'; c.beginPath(); c.ellipse(-rs * 0.35, ys - rs * k * 0.25, rs * 0.32, rs * k * 0.22, -0.2, 0, 7); c.fill();
    }
    // garnish: raspberries on a gold pick, dropping in
    if (g > 0.01) {
      const dy = (1 - g) * -s * 0.8, ys = bh * (1 - L);
      c.save(); c.globalAlpha = clamp(g * 1.6); c.translate(0, dy);
      c.strokeStyle = '#c9a15c'; c.lineWidth = Math.max(1.5, s * 0.008); c.lineCap = 'round';
      c.beginPath(); c.moveTo(rx * 0.62, -s * 0.24); c.lineTo(-rx * 0.15, ys - 2); c.stroke();
      c.fillStyle = '#e2c27f'; c.beginPath(); c.arc(rx * 0.62, -s * 0.24, s * 0.013, 0, 7); c.fill();
      [[0.48, -0.17], [0.3, -0.1], [0.12, -0.03]].forEach(([a, b]) => berry(c, rx * a, s * b, s * 0.042));
      // mint
      c.fillStyle = '#5f7f4a';
      c.beginPath(); c.ellipse(-rx * 0.55, -ry * 0.6, s * 0.05, s * 0.022, -0.5, 0, 7); c.fill();
      c.fillStyle = '#7c9a5f'; c.beginPath(); c.ellipse(-rx * 0.4, -ry * 0.9, s * 0.042, s * 0.018, 0.4, 0, 7); c.fill();
      c.restore();
    }
    // front glass shine + gold rim
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = s * 0.01; c.lineCap = 'round';
    c.beginPath(); c.ellipse(0, 0, rx * 0.86, bh * 0.82, 0, Math.PI * 0.62, Math.PI * 0.86); c.stroke();
    c.strokeStyle = 'rgba(120,60,70,.28)'; c.lineWidth = 1; bowl(); c.stroke();
    const rg = c.createLinearGradient(-rx, 0, rx, 0);
    rg.addColorStop(0, '#9a7134'); rg.addColorStop(0.3, '#f1d79c'); rg.addColorStop(0.6, '#b88a45'); rg.addColorStop(1, '#e8c98a');
    c.strokeStyle = rg; c.lineWidth = Math.max(2, s * 0.012);
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.stroke();
    c.restore();
  };
  const draw = (now) => {
    const t = now / 1000, mob = W < 900;
    const s = mob ? Math.min(W * 0.74, H * 0.42) : Math.min(W * 0.34, H * 0.78);
    const cx = (mob ? W * 0.5 : W * 0.72) + smx * 20, cy = mob ? H * 0.1 + s * 0.3 : H * 0.36;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    SPARK.forEach((d, i) => {
      const y = ((d.y - t * 0.01 * d.v - p * 0.2) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(184,146,90,${0.25 + 0.35 * Math.sin(t * d.v * 2 + i) ** 2})`;
      ctx.beginPath(); ctx.arc(d.x * W, y * H, d.r, 0, 7); ctx.fill();
    });
    const fill = ss(0.02, 0.34, p), L = lerp(0.06, 0.74, fill), g = ss(0.3, 0.52, p), c = ss(0.56, 0.86, p);
    // the pour
    if (fill > 0.02 && fill < 0.98) {
      const ys = cy + 0.19 * s * (1 - L), w = s * 0.018 * Math.sin(fill * Math.PI);
      const pg = ctx.createLinearGradient(0, 0, 0, ys);
      pg.addColorStop(0, 'rgba(140,26,46,0)'); pg.addColorStop(0.3, '#8c1a2e'); pg.addColorStop(1, '#6e1023');
      ctx.fillStyle = pg; ctx.beginPath();
      ctx.moveTo(cx - w, 0); ctx.quadraticCurveTo(cx - w * 0.6 + Math.sin(t * 6) * 2, ys * 0.6, cx - w * 0.4, ys);
      ctx.lineTo(cx + w * 0.4, ys); ctx.quadraticCurveTo(cx + w * 0.6 + Math.sin(t * 6) * 2, ys * 0.6, cx + w, 0); ctx.fill();
    }
    const gap = 0.29 * s, bob = calm ? 0 : Math.sin(t * 1.2) * s * 0.01;
    const xa = cx - gap * c, xb = lerp(W + s * 0.8, cx + gap, c), tilt = 0.17 * c + smx * 0.05;
    if (c > 0.01) glass(ctx, xb, cy - bob, s, -tilt + Math.sin(c * Math.PI) * 0.08, 0.7, 1, t, 50);
    glass(ctx, xa, cy + bob, s, tilt, L, g, t, 0);
    if (c > 0.97) { // clink sparkle
      ctx.save(); ctx.translate(cx, cy - 0.3 * s * 0.25); ctx.fillStyle = '#d9b46e';
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + t, r = s * (0.06 + 0.02 * Math.sin(t * 3 + i)); ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.7 - s * 0.04, 2, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    cv.dataset.fill = L.toFixed(2); cv.dataset.clink = String(c > 0.95);
    if (cheers) { cheers.style.opacity = ss(0.84, 0.95, p); cheers.style.left = `${cx}px`; cheers.style.top = `${cy + s * 0.64}px`; }
  };
  if (cv) { size(); addEventListener('resize', () => { size(); kick(); }); }
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0;
    if (cv && heroOn) {
      smx = lerp(smx, mx, 0.08); smy = lerp(smy, my, 0.08);
      p = calm ? 1 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
      draw(calm ? 0 : now);
    }
    if (!calm && heroOn) kick();
  }
  kick();
  if (calm) addEventListener('scroll', kick, { passive: true });

  // ── nav, dock, tilt, toast ──────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), rq = $('#aanvraag');
  const onScroll = () => {
    const y = scrollY, Hh = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && rq) { const r = rq.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - Hh * 0.5 && !(r.top < Hh && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(1000px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 7}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -7}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 3000); };
  const goReq = () => rq?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });

  // ── price lists ─────────────────────────────────────────────────────────
  const cupList = $('#cup-h')?.closest('.plist'), cakeList = $('#cake-h')?.closest('.plist');
  const cupVal = () => { const n = +$('input[name=cups]:checked', cupList).value, fill = $('input[name=cupfill]', cupList).checked; return { n, fill, sum: DATA.cups[n] + (fill ? n * DATA.cupFill : 0) }; };
  const cakeVal = () => {
    const n = +$('input[name=layers]:checked', cakeList).value, paper = $('input[name=paper]', cakeList).checked, jam = $('input[name=jam]', cakeList).checked;
    return { n, paper, jam, sum: DATA.cakes[n] + (paper ? DATA.paper : 0) + (jam ? DATA.jam * (n - 1) : 0) };
  };
  const cupText = (v) => `${v.n} cupcakes${v.fill ? ' met speciale vulling' : ''}`;
  const cakeText = (v) => `taart met ${v.n} lagen${v.paper ? ' + eetbaar papier deco' : ''}${v.jam ? ' + fruit marmelade vulling' : ''}`;
  const boxSvg = '<svg viewBox="0 0 64 48"><rect x="2" y="8" width="60" height="38" rx="4" fill="#fffaf6" stroke="#b8925a"/><path d="M2 8 10 2h44l8 6" fill="none" stroke="#b8925a"/>' + Array.from({ length: 12 }, (_, i) => `<circle cx="${10 + (i % 4) * 14.6}" cy="${17 + Math.floor(i / 4) * 11}" r="4.6" fill="${i % 3 ? '#f3d6dc' : '#7a1426'}"/>`).join('') + '</svg>';
  const drawCups = () => {
    if (!cupList) return;
    const v = cupVal(); $('[data-cup-sum]').textContent = eur(v.sum);
    const box = $('[data-boxes]'), want = v.n / 12;
    while (box.children.length < want) { const s = document.createElement('span'); s.innerHTML = boxSvg; box.append(s); requestAnimationFrame(() => s.classList.add('on')); }
    while (box.children.length > want) box.lastElementChild.remove();
  };
  const cake = $('[data-cake]');
  const drawCake = () => {
    if (!cakeList) return;
    const v = cakeVal(); $('[data-cake-sum]').textContent = eur(v.sum);
    const cx = 110, base = 186, rx = 78, ry = 19, lh = v.n > 4 ? 19 : 24, h = v.n * lh + 12, top = base - h;
    let o = `<ellipse cx="${cx}" cy="${base + 6}" rx="${rx + 18}" ry="${ry + 5}" fill="#efe2dc"/><ellipse cx="${cx}" cy="${base + 6}" rx="${rx + 18}" ry="${ry + 5}" fill="none" stroke="#b8925a"/>`;
    o += `<path d="M${cx - rx} ${top} V${base} A${rx} ${ry} 0 0 0 ${cx + rx} ${base} V${top}Z" fill="#fffaf7" stroke="#d8c3bf"/>`;
    // cut face shows the layers
    const x0 = cx + 6, x1 = cx + rx - 8;
    o += `<clipPath id="cut"><path d="M${x0} ${top + ry * 0.95} L${x1} ${top + ry * 0.55} L${x1} ${base + ry * 0.55} L${x0} ${base + ry * 0.95}Z"/></clipPath><g clip-path="url(#cut)"><rect x="${x0}" y="${top}" width="${x1 - x0}" height="${h + ry * 2}" fill="#fbf3ea"/>`;
    for (let i = 0; i < v.n; i++) {
      const y = base + ry * 0.75 - 6 - (i + 1) * lh;
      o += `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${lh - 5}" fill="#e7bd84"/>`;
      if (i < v.n - 1) o += `<rect x="${x0}" y="${y - 5}" width="${x1 - x0}" height="5" fill="${v.jam ? '#9b1b33' : '#fffaf7'}"/>`;
    }
    o += `</g><path d="M${x0} ${top + ry * 0.95} L${x1} ${top + ry * 0.55} L${x1} ${base + ry * 0.55} L${x0} ${base + ry * 0.95}Z" fill="none" stroke="#b8925a" stroke-width="1"/>`;
    o += `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="#fffdfb" stroke="#d8c3bf"/>`;
    if (v.paper) o += `<ellipse cx="${cx - 8}" cy="${top}" rx="${rx * 0.52}" ry="${ry * 0.52}" fill="#f6dfe3" stroke="#b8925a"/><text x="${cx - 8}" y="${top + 4}" text-anchor="middle" font-family="Pinyon Script, cursive" font-size="15" fill="#5c0f1d">Mabrouk</text>`;
    for (let i = 0; i < 14; i++) { const a = Math.PI * (i / 13); o += `<circle cx="${cx + Math.cos(a) * (rx - 3)}" cy="${top + Math.sin(a) * (ry - 1) }" r="3.2" fill="${i % 2 ? '#d9b46e' : '#7a1426'}"/>`; }
    o += `<path d="M${cx - rx} ${base - 4} A${rx} ${ry} 0 0 0 ${cx + rx} ${base - 4}" fill="none" stroke="#d9b46e" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>`;
    cake.innerHTML = o; cake.dataset.layers = v.n;
    cake.parentElement.classList.remove('pop'); void cake.parentElement.offsetWidth; cake.parentElement.classList.add('pop');
  };
  cupList?.addEventListener('change', drawCups); cakeList?.addEventListener('change', drawCake);
  drawCups(); drawCake();

  // ── setups: 3D coverflow + lightbox ─────────────────────────────────────
  const su = $('[data-su]'), cards = $('[data-cards]'), lb = $('[data-lightbox]');
  let shown = [], at = 0;
  const layout = () => {
    shown.forEach((li, i) => {
      const n = shown.length, o = ((i - at + n + (n >> 1)) % n) - (n >> 1), a = Math.abs(o);
      li.style.setProperty('--o', o); li.style.setProperty('--a', a);
      li.style.zIndex = 20 - a; li.classList.toggle('is-c', !o); li.classList.toggle('is-far', a > 2);
      $('button', li).tabIndex = o ? -1 : 0;
    });
    $('[data-count]').textContent = `${at + 1} / ${shown.length}`;
  };
  const setOcc = (id) => {
    su.dataset.occ = id;
    $$('[data-occ-btn]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.occBtn === id));
    $('[data-occ-txt]').textContent = DATA.occ[id].t;
    shown = [];
    $$('li', cards).forEach((li) => { const on = li.dataset.cat === id; li.hidden = !on; li.classList.remove('is-c'); if (on) shown.push(li); });
    at = 0; layout();
  };
  const go = (d) => { at = (at + d + shown.length) % shown.length; layout(); };
  if (su) {
    $$('[data-occ-btn]').forEach((b) => b.addEventListener('click', () => setOcc(b.dataset.occBtn)));
    $('[data-prev]', su).onclick = () => go(-1);
    $('[data-next]', su).onclick = () => go(1);
    let sx = null;
    cards.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    cards.addEventListener('pointerup', (e) => { if (sx != null && Math.abs(e.clientX - sx) > 40) { go(e.clientX < sx ? 1 : -1); cards.dataset.swiped = '1'; setTimeout(() => delete cards.dataset.swiped, 50); } sx = null; });
    const show = () => { const btn = $('button', shown[at]), im = $('[data-lb-img]', lb); im.src = btn.dataset.zoom; im.alt = btn.dataset.label; $('[data-lb-cap]', lb).textContent = `${btn.dataset.label} · ${at + 1} / ${shown.length}`; };
    const step = (d) => { go(d); show(); };
    $$('li', cards).forEach((li) => $('button', li).addEventListener('click', () => {
      if (cards.dataset.swiped) return;
      const i = shown.indexOf(li);
      if (i !== at) { at = i; layout(); return; }
      show(); lb.showModal();
    }));
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    su.addEventListener('keydown', (e) => { if (e.target.closest('[data-cards]') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { go(e.key === 'ArrowLeft' ? -1 : 1); $('button', shown[at]).focus(); } });
    setOcc('henna');
  }

  // ── request ─────────────────────────────────────────────────────────────
  const form = $('[data-form="aanvraag"]');
  if (!form) return;
  const el = form.elements;
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (v) => { const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const busy = new Set(DATA.busy);
  const today = new Date(); today.setHours(12, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1, 12);
  const grid = $('[data-cal-grid]'), status = $('[data-cal-status]');
  const state = (dt) => (dt <= today ? 'past' : busy.has(iso(dt)) ? 'busy' : 'free');
  const drawCal = () => {
    $('[data-cal-title]').textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    $('[data-cal-prev]').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1, 12);
    const first = (new Date(view.getFullYear(), view.getMonth(), 1).getDay() + 6) % 7;
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let h = '';
    for (let i = 0; i < first; i++) h += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const dt = new Date(view.getFullYear(), view.getMonth(), d, 12), v = iso(dt), s = state(dt);
      h += `<button type="button" class="day is-${s}${v === el.date.value ? ' is-pick' : ''}" data-day="${v}"${s === 'past' ? ' disabled' : ''} aria-label="${nice(v)}, ${{ past: 'voorbij', busy: 'al geboekt', free: 'vrij' }[s]}" aria-pressed="${v === el.date.value}">${d}</button>`;
    }
    grid.innerHTML = h;
  };
  const pickDate = (v) => {
    if (busy.has(v)) { status.className = 'cal__status is-busy'; status.textContent = `${nice(v)} is al geboekt. Kies een andere datum, of vraag naar de mogelijkheden.`; return; }
    el.date.value = v;
    status.className = 'cal__status is-free';
    status.textContent = `${nice(v)} is nog vrij! Vul je aanvraag in.`;
    $('[data-picked]').textContent = nice(v); $('[data-picked]').classList.add('is-set');
    drawCal(); render();
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (b) pickDate(b.dataset.day); });
  $('[data-cal-prev]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1, 12); drawCal(); });
  $('[data-cal-next]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1, 12); drawCal(); });

  const picks = { cups: null, cake: null };
  const rent = () => $$('[data-rent]:checked').map((x) => DATA.rent[x.value]);
  const wants = () => $$('input[name=want]:checked', form).map((x) => x.value);
  const setWant = (id, on) => { const c = $(`input[name=want][value="${id}"]`, form); if (c) c.checked = on; };
  const syncAdd = () => { const w = wants(); $$('[data-add]').forEach((b) => b.setAttribute('aria-pressed', w.includes(b.dataset.add))); };
  const known = () => (picks.cups?.sum || 0) + (picks.cake?.sum || 0);
  const msg = () => {
    const f = new FormData(form), w = wants();
    const tables = w.filter((x) => x === 'mocktail' || x === 'sweets').map((x) => DATA.offer[x]);
    return ['Hoi Mocktails & treats! Ik wil graag een aanvraag doen.',
      `• Datum: ${f.get('date') ? nice(f.get('date')) : '(nog kiezen)'}`,
      f.get('occ') || f.get('guests') ? `• Gelegenheid: ${[f.get('occ'), f.get('guests') && `±${f.get('guests')} gasten`].filter(Boolean).join(' · ')}` : '',
      f.get('place') ? `• Locatie: ${f.get('place')}` : '',
      tables.length ? `• Graag: ${tables.join(' + ')}` : '',
      w.includes('cakes') ? (picks.cups || picks.cake ? [picks.cups && `• Cupcakes: ${cupText(picks.cups)} (vanaf ${eur(picks.cups.sum)})`, picks.cake && `• Taart: ${cakeText(picks.cake)} (vanaf ${eur(picks.cake.sum)})`].filter(Boolean).join('\n') : '• Cakes / cupcakes: graag advies') : '',
      w.includes('verhuur') ? `• Verhuur: ${rent().join(', ') || 'graag de mogelijkheden'}` : '',
      f.get('notes') ? `• Wensen: ${f.get('notes')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
    ].filter(Boolean).join('\n');
  };
  const render = () => {
    const f = new FormData(form), w = wants();
    if (!w.includes('cakes')) { picks.cups = picks.cake = null; }
    syncAdd();
    $('[data-lines]').innerHTML = [picks.cups && ['cups', `Cupcakes: ${cupText(picks.cups)}`, picks.cups.sum], picks.cake && ['cake', `Taart: ${cakeText(picks.cake)}`, picks.cake.sum]]
      .filter(Boolean).map(([id, t, s]) => `<p class="line"><span>${t}</span><b>vanaf ${eur(s)}</b><button type="button" data-drop="${id}" aria-label="Verwijder ${id === 'cups' ? 'cupcakes' : 'taart'}">×</button></p>`).join('');
    const names = w.map((x) => DATA.offer[x]);
    $('[data-s-what]').textContent = names.length ? names.join(' + ') : 'Nog niets gekozen';
    $('[data-s-when]').textContent = f.get('date') ? nice(f.get('date')) : 'Nog geen datum';
    const k = known(), custom = w.some((x) => x !== 'cakes');
    $('[data-s-total]').textContent = k ? `vanaf ${eur(k)}${custom ? ' + op maat' : ''}` : names.length ? 'op maat' : '';
    $('[data-preview]', form).textContent = msg();
  };
  $('[data-lines]').addEventListener('click', (e) => { const b = e.target.closest('[data-drop]'); if (b) { picks[b.dataset.drop] = null; if (!picks.cups && !picks.cake) setWant('cakes', false); render(); } });
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    setWant(b.dataset.add, on); render();
    say(on ? `${DATA.offer[b.dataset.add]} staat in je aanvraag` : `${DATA.offer[b.dataset.add]} uit je aanvraag gehaald`);
  }));
  $$('[data-take]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.take;
    picks[id] = id === 'cups' ? cupVal() : cakeVal();
    setWant('cakes', true); render();
    say(`${id === 'cups' ? 'Cupcakes' : 'Taart'} staat in je aanvraag (vanaf ${eur(picks[id].sum)})`);
    goReq();
  }));
  $$('[data-rent]').forEach((c) => c.addEventListener('change', () => { if (rent().length) setWant('verhuur', true); render(); }));
  form.addEventListener('change', render);
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), probs = [], f = new FormData(form);
    if (!f.get('date')) probs.push('een datum');
    if (!wants().length) probs.push('wat je wilt (tafel, cakes of verhuur)');
    if (!el.name.value.trim()) { el.name.setAttribute('aria-invalid', 'true'); probs.push('je naam'); }
    if (el.phone.value.replace(/\D/g, '').length < 10) { el.phone.setAttribute('aria-invalid', 'true'); probs.push('je telefoonnummer'); }
    err.textContent = probs.length ? `Nog nodig: ${probs.join(', ')}.` : '';
    if (probs.length) return;
    const text = msg(), via = e.submitter?.dataset.via || 'mail';
    if (via === 'mail') {
      open(`mailto:${form.dataset.mail}?subject=${encodeURIComponent(`Aanvraag ${f.get('occ') || 'tafel'} · ${nice(f.get('date'))}`)}&body=${encodeURIComponent(text)}`, '_self');
      say('Je mail-app opent met je aanvraag'); return;
    }
    if (form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say('WhatsApp opent met je aanvraag'); return; }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? 'Aanvraag gekopieerd. Plak hem in de Instagram-chat en verstuur.' : 'Instagram opent. Kopieer je bericht hierboven en plak het in de chat.');
  });
  drawCal(); render();
})();
