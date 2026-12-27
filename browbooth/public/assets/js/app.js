// The Brow Booth: all interaction, no libraries.
// Hero: flowing pink satin (WebGL) with a brow-mapping sketch on top. While you scroll it goes through
// her three services: shaping (mapping + outline), tint (hairs get colour), henna (hairs and skin).
// Highlights row, services → booking, 3D photo ring + lightbox, booking with WhatsApp.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#tb-data')?.textContent || '{}');

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  let mx = 0, my = 0, smx = 0, smy = 0;
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

  // ── hero: satin (WebGL) ─────────────────────────────────────────────────
  const hero = $('[data-hero]'), sat = $('[data-satin]'), cv = $('[data-brow]'), steps = $('[data-steps]');
  let gl = null, prog = null, U = {};
  try { gl = sat?.getContext('webgl', { antialias: false, alpha: false }); } catch { gl = null; }
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform float p;
float h(vec2 q){
  q+=vec2(sin(q.y*1.3+t*.2)*.35,sin(q.x*1.1-t*.17)*.25);
  return sin(q.x*1.6+q.y*.9+t*.3)*.55+sin(q.x*-.8+q.y*2.3-t*.23)*.35+sin((q.x+q.y)*3.7+t*.41)*.07;
}
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  vec2 q=(uv-.5)*vec2(r.x/r.y,1.)*2.2+vec2(p*1.6,p*.7);
  float e=.01;float c=h(q);
  vec3 n=normalize(vec3(c-h(q+vec2(e,0.)),c-h(q+vec2(0.,e)),e*1.5));
  vec3 L=normalize(vec3(m.x*1.4-.2,-m.y*1.4+.55,1.));
  float d=max(dot(n,L),0.);
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float nh=max(dot(n,H),0.);
  float s=pow(nh,70.)*.75+pow(nh,9.)*.2;
  vec3 col=mix(vec3(.84,.64,.67),vec3(.96,.85,.86),smoothstep(.15,1.,d))+s*vec3(1.,.98,.97);
  col=mix(col,vec3(.99,.95,.94),.14+.1*uv.y);
  gl_FragColor=vec4(col,1.);
}`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) gl = null;
    else {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ['r', 't', 'm', 'p'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });
    }
  }
  if (!gl) hero?.classList.add('no-gl');

  // ── hero: brow mapping sketch (2D) ──────────────────────────────────────
  const ctx = cv?.getContext('2d');
  let W = 0, H = 0, dpr = 1, heroOn = true, p = 0;
  const size = () => {
    if (!cv) return;
    dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    if (gl) { const k = Math.min(dpr, 1.5) * 0.5; sat.width = Math.round(W * k); sat.height = Math.round(H * k); gl.viewport(0, 0, sat.width, sat.height); }
  };
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // brow centre line: cubic bezier from head (S) over the arch to the tail (T), in units of s
  const B = [[-0.2, -0.1], [-0.04, -0.21], [0.18, -0.27], [0.37, -0.15]];
  const bez = (u, i) => { const v = 1 - u; return v * v * v * B[0][i] + 3 * v * v * u * B[1][i] + 3 * v * u * u * B[2][i] + u * u * u * B[3][i]; };
  const dbez = (u, i) => { const v = 1 - u; return 3 * v * v * (B[1][i] - B[0][i]) + 6 * v * u * (B[2][i] - B[1][i]) + 3 * u * u * (B[3][i] - B[2][i]); };
  const thick = (u) => lerp(0.085, 0.018, Math.pow(u, 1.25)) * (u < 0.06 ? 0.75 + u * 4 : 1);
  const frame = (u) => { const x = bez(u, 0), y = bez(u, 1), dx = dbez(u, 0), dy = dbez(u, 1), l = Math.hypot(dx, dy); return { x, y, tx: dx / l, ty: dy / l, nx: dy / l, ny: -dx / l, w: thick(u) }; };
  const HAIRS = Array.from({ length: 340 }, (_, i) => ({ u: Math.pow(rnd(i), 0.92), v: rnd(i + 500) * 2 - 1, k: rnd(i + 900), o: rnd(i + 1300) }));
  const browPath = (c, s) => {
    c.beginPath();
    for (let i = 0; i <= 40; i++) { const f = frame(i / 40); c[i ? 'lineTo' : 'moveTo']((f.x + f.nx * f.w / 2) * s, (f.y + f.ny * f.w / 2) * s); }
    for (let i = 40; i >= 0; i--) { const f = frame(i / 40); c.lineTo((f.x - f.nx * f.w / 2) * s, (f.y - f.ny * f.w / 2) * s); }
    c.closePath();
  };
  const EYE = { a: [-0.17, 0.12], b: [0.29, 0.09], iris: [0.05, 0.115] };
  const NOSE = [-0.27, 0.58];
  const drawBrow = (now) => {
    const t = now / 1000, mob = W < 900;
    const s = mob ? Math.min(W * 0.95, H * 0.6) : Math.min(W * 0.52, H * 1.05);
    const cx = (mob ? W * 0.46 : W * 0.66) + smx * 18, cy = (mob ? H * 0.28 : H * 0.44) + smy * 12;
    const c = ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    c.translate(cx, cy);
    const map = ss(0.02, 0.26, p), mapOut = 1 - ss(0.62, 0.8, p), hairs = ss(0.3, 0.6, p), henna = ss(0.62, 0.88, p);
    const stage = p < 0.3 ? 1 : p < 0.62 ? 2 : 3;
    // eye (line art)
    const blink = calm ? 0 : Math.max(0, Math.sin(t * 0.9) - 0.985) * 66;
    const lid = (k) => { c.beginPath(); c.moveTo(EYE.a[0] * s, EYE.a[1] * s); c.bezierCurveTo(-0.06 * s, (0.0 + k) * s, 0.17 * s, (-0.01 + k) * s, EYE.b[0] * s, EYE.b[1] * s); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.save();
    lid(blink * 0.14); c.bezierCurveTo(0.17 * s, 0.2 * s, -0.04 * s, 0.23 * s, EYE.a[0] * s, EYE.a[1] * s); c.closePath();
    c.fillStyle = 'rgba(255,252,250,.55)'; c.fill(); c.clip();
    const ig = c.createRadialGradient(EYE.iris[0] * s, EYE.iris[1] * s, 0, EYE.iris[0] * s, EYE.iris[1] * s, 0.07 * s);
    ig.addColorStop(0, '#3a2620'); ig.addColorStop(0.35, '#6b4a3a'); ig.addColorStop(1, '#3d2a22');
    c.fillStyle = ig; c.beginPath(); c.arc(EYE.iris[0] * s, EYE.iris[1] * s, 0.068 * s, 0, 7); c.fill();
    c.fillStyle = '#1e1310'; c.beginPath(); c.arc(EYE.iris[0] * s, EYE.iris[1] * s, 0.028 * s, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc((EYE.iris[0] + 0.02) * s, (EYE.iris[1] - 0.025) * s, 0.012 * s, 0, 7); c.fill();
    c.restore();
    c.strokeStyle = '#6f5049'; c.lineWidth = Math.max(1.4, s * 0.005);
    lid(blink * 0.14); c.stroke();
    c.lineWidth = Math.max(1, s * 0.003); c.strokeStyle = 'rgba(111,80,73,.6)';
    c.beginPath(); c.moveTo(EYE.b[0] * s, EYE.b[1] * s); c.bezierCurveTo(0.17 * s, 0.2 * s, -0.04 * s, 0.23 * s, EYE.a[0] * s, EYE.a[1] * s); c.stroke();
    c.beginPath(); c.moveTo(-0.12 * s, 0.04 * s); c.bezierCurveTo(0.0 * s, -0.06 * s, 0.2 * s, -0.06 * s, 0.31 * s, 0.03 * s); c.stroke(); // crease
    c.strokeStyle = '#3b2620';
    for (let i = 0; i < 19; i++) {
      const u = 0.14 + i / 18 * 0.84, x = lerp(EYE.a[0], EYE.b[0], u), y = lerp(EYE.a[1], EYE.b[1], u) - Math.sin(u * Math.PI) * 0.1 + blink * 0.1;
      const L = (0.022 + 0.026 * Math.sin(u * Math.PI * 0.85) + rnd(i + 40) * 0.008) * (1 - blink * 4), dir = lerp(-0.6, 1.5, u);
      c.lineWidth = Math.max(0.8, s * (0.0022 + rnd(i) * 0.0012));
      c.beginPath(); c.moveTo(x * s, y * s); c.quadraticCurveTo((x + dir * L * 0.15) * s, (y - L * 0.85) * s, (x + dir * L * 0.75 + 0.006) * s, (y - L * 0.95) * s); c.stroke();
    }
    // nose side
    c.strokeStyle = 'rgba(111,80,73,.5)'; c.lineWidth = Math.max(1, s * 0.003);
    c.beginPath(); c.moveTo(-0.24 * s, 0.2 * s); c.bezierCurveTo(-0.27 * s, 0.38 * s, -0.31 * s, 0.5 * s, -0.25 * s, 0.6 * s); c.stroke();
    // henna: stains the skin under the hairs
    if (henna > 0.01) { browPath(c, s); c.fillStyle = `rgba(74,44,34,${0.62 * henna})`; c.filter = `blur(${Math.max(0.5, s * 0.003)}px)`; c.fill(); c.filter = 'none'; }
    // mapping
    if (map * mapOut > 0.01) {
      c.save(); c.globalAlpha = mapOut;
      const tgt = [[B[0][0], B[0][1]], [0.16, -0.255], [B[3][0], B[3][1]]];
      c.strokeStyle = '#a17a43'; c.lineWidth = Math.max(1, s * 0.0032); c.setLineDash([s * 0.012, s * 0.01]);
      tgt.forEach(([x, y], i) => {
        const q = ss(i * 0.18, 0.6 + i * 0.18, map), ex = NOSE[0] + (x - NOSE[0]) * 1.12, ey = NOSE[1] + (y - NOSE[1]) * 1.12;
        c.beginPath(); c.moveTo(NOSE[0] * s, NOSE[1] * s); c.lineTo(lerp(NOSE[0], ex, q) * s, lerp(NOSE[1], ey, q) * s); c.stroke();
        if (q > 0.95) { c.setLineDash([]); c.fillStyle = '#a17a43'; c.beginPath(); c.arc(x * s, y * s, Math.max(3, s * 0.011), 0, 7); c.fill(); c.setLineDash([s * 0.012, s * 0.01]); }
      });
      c.setLineDash([s * 0.006, s * 0.008]); c.lineWidth = Math.max(1, s * 0.0028); c.strokeStyle = 'rgba(161,122,67,.9)';
      const o = ss(0.5, 1, map);
      if (o > 0) { c.save(); c.beginPath(); c.rect(-s, -s, (B[0][0] + 0.03 + (B[3][0] - B[0][0] + 0.1) * o) * s + s, 2 * s); c.clip(); browPath(c, s); c.stroke(); c.restore(); }
      c.setLineDash([]);
      c.fillStyle = '#7d5a24'; c.font = `500 ${Math.max(11, s * 0.026)}px Jost, sans-serif`; c.textAlign = 'center';
      if (map > 0.9) [['start', B[0][0] - 0.02, B[0][1] - 0.06], ['boog', 0.16, -0.31], ['staart', B[3][0] + 0.06, B[3][1] - 0.04]].forEach(([l, x, y]) => c.fillText(l, x * s, y * s));
      c.restore();
    }
    // hairs: tint gives colour to every hair, head points up, body follows the arch
    if (hairs > 0.01) {
      const n = Math.floor(HAIRS.length * hairs), col = henna > 0 ? `rgba(${Math.round(lerp(92, 52, henna))},${Math.round(lerp(62, 33, henna))},${Math.round(lerp(50, 27, henna))},.92)` : 'rgba(92,62,50,.88)';
      c.strokeStyle = col; c.lineWidth = Math.max(0.9, s * 0.0028);
      for (let i = 0; i < n; i++) {
        const h = HAIRS[i], f = frame(h.u), bx = (f.x + f.nx * f.w / 2 * h.v * 0.92) * s, by = (f.y + f.ny * f.w / 2 * h.v * 0.92) * s;
        const up = h.u < 0.16 ? 1 - h.u / 0.16 : 0, lean = 0.35 + (h.v + 1) * 0.12;
        let dx = lerp(f.tx + f.nx * lean, -0.2, up), dy = lerp(f.ty + f.ny * lean, -1, up); const l = Math.hypot(dx, dy); dx /= l; dy /= l;
        const len = s * (0.03 + h.k * 0.022) * (1 - h.u * 0.35);
        c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + dx * len * 0.6 + f.tx * len * 0.15, by + dy * len * 0.6 + f.ty * len * 0.15, bx + dx * len + f.tx * len * 0.3, by + dy * len + f.ty * len * 0.3); c.stroke();
      }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    cv.dataset.stage = stage; cv.dataset.hairs = hairs.toFixed(2); cv.dataset.henna = henna.toFixed(2);
    $$('li', steps).forEach((li) => li.classList.toggle('on', +li.dataset.step === stage));
  };
  const drawSatin = (now) => {
    if (!gl) return;
    gl.uniform2f(U.r, sat.width, sat.height); gl.uniform1f(U.t, calm ? 4 : now / 1000); gl.uniform2f(U.m, smx, smy); gl.uniform1f(U.p, p);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  if (cv) { size(); addEventListener('resize', () => { size(); kick(); }); }
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);

  // ── 3D photo ring ───────────────────────────────────────────────────────
  const wk = $('[data-wk]'), ring = $('[data-ring]'), ringIn = $('[data-ring-in]'), items = $$('li', ringIn || document.createElement('ul'));
  const N = items.length, STEP = 360 / Math.max(1, N);
  let ringOn = false, hold = 0, hover = false, rot = 0, rotS = 0, drift = 0, front = 0, dragX = null, dragged = false, R = 0;
  const ringSize = () => { if (!ring) return; const w = items[0]?.offsetWidth || 200; R = Math.round((w + 18) * N / (2 * Math.PI)); ring.style.setProperty('--R', `${R}px`); };
  const scrollTerm = () => { if (!wk || calm) return 0; const r = wk.getBoundingClientRect(); return -(1 - (r.top + r.height) / (innerHeight + r.height)) * 140; };
  const drawRing = (dt) => {
    if (!calm && dragX == null && !hover && performance.now() > hold) drift -= dt * 0.004;
    rotS = lerp(rotS, rot, calm ? 1 : 0.12);
    const a = scrollTerm() + rotS + drift;
    ringIn.style.transform = `translateZ(${-R}px) rotateY(${a}deg)`;
    const f = ((Math.round(-a / STEP) % N) + N) % N;
    if (f !== front || !ring.dataset.front) { front = f; ring.dataset.front = f; items.forEach((li, i) => li.classList.toggle('is-front', i === f)); }
  };
  if (ring) {
    ring.classList.add('is-3d'); ringSize(); addEventListener('resize', ringSize);
    new IntersectionObserver(([e]) => { ringOn = e.isIntersecting; if (ringOn) kick(); }).observe(ring);
    ring.addEventListener('pointerdown', (e) => { dragX = e.clientX; dragged = false; hold = performance.now() + 6000; });
    ring.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    ring.addEventListener('pointerleave', () => { hover = false; });
    addEventListener('pointermove', (e) => { if (dragX == null) return; const d = e.clientX - dragX; if (Math.abs(d) > 4) dragged = true; rot += d * 0.25; rotS = rot; dragX = e.clientX; });
    addEventListener('pointerup', () => { dragX = null; });
    $('[data-ring-prev]').onclick = () => { rot += STEP; hold = performance.now() + 6000; kick(); };
    $('[data-ring-next]').onclick = () => { rot -= STEP; hold = performance.now() + 6000; kick(); };
    items.forEach((li, i) => $('button', li).addEventListener('focus', () => { hold = performance.now() + 6000; rot = -i * STEP - scrollTerm() - drift; kick(); }));
  }
  const lb = $('[data-lightbox]');
  let at = 0;
  const show = () => { const btn = $('button', items[at]), im = $('[data-lb-img]', lb); im.src = btn.dataset.zoom; im.alt = $('img', btn).alt; $('[data-lb-cap]', lb).textContent = `${at + 1} / ${N}`; };
  const step = (d) => { at = (at + d + N) % N; show(); };
  if (lb && N) {
    items.forEach((li, i) => $('button', li).addEventListener('click', (e) => { if (dragged) { e.preventDefault(); dragged = false; return; } at = i; show(); lb.showModal(); }));
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── one rAF loop ────────────────────────────────────────────────────────
  let raf = 0, last = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0; const dt = Math.min(50, now - (last || now)); last = now;
    smx = lerp(smx, mx, 0.06); smy = lerp(smy, my, 0.06);
    if (cv && heroOn) { p = calm ? 1 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)); drawSatin(now); drawBrow(calm ? 0 : now); }
    if (ring && ringOn) drawRing(dt);
    if (!calm && (heroOn || ringOn)) kick();
    else if (calm && Math.abs(rotS - rot) > 0.1) kick();
  }
  kick();
  if (calm) addEventListener('scroll', kick, { passive: true });

  // ── nav, dock, tilt, toast ──────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), bk = $('#boeken');
  const onScroll = () => {
    const y = scrollY, Hh = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && bk) { const r = bk.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - Hh * 0.5 && !(r.top < Hh && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(1100px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 6}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -6}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 3000); };

  // ── booking ─────────────────────────────────────────────────────────────
  const form = $('[data-form="boek"]');
  if (!form) return;
  const el = form.elements;
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (v) => { const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const full = new Set(DATA.full), closed = new Set(DATA.closed);
  const today = new Date(); today.setHours(12, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1, 12);
  const grid = $('[data-cal-grid]'), status = $('[data-cal-status]');
  // VOORBEELD: een paar tijden per dag zijn bezet, elke keer dezelfde
  const taken = (v) => { let h = 7; for (const ch of v) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return DATA.slots.filter((_, i) => ((h >> (i * 3)) & 7) < 3); };
  const state = (dt) => { const v = iso(dt); if (dt < today) return 'past'; if (closed.has(dt.getDay())) return 'closed'; if (full.has(v) || taken(v).length >= DATA.slots.length) return 'full'; return 'free'; };
  const drawCal = () => {
    $('[data-cal-title]').textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    $('[data-cal-prev]').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1, 12);
    const first = (new Date(view.getFullYear(), view.getMonth(), 1).getDay() + 6) % 7;
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let h = '';
    for (let i = 0; i < first; i++) h += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const dt = new Date(view.getFullYear(), view.getMonth(), d, 12), v = iso(dt), s = state(dt);
      h += `<button type="button" class="day is-${s}${v === el.date.value ? ' is-pick' : ''}" data-day="${v}"${s === 'past' || s === 'closed' ? ' disabled' : ''} aria-label="${nice(v)}, ${{ past: 'voorbij', closed: 'gesloten', full: 'volgeboekt', free: 'tijden vrij' }[s]}" aria-pressed="${v === el.date.value}">${d}</button>`;
    }
    grid.innerHTML = h;
  };
  const drawSlots = () => {
    const v = el.date.value, box = $('[data-slots]');
    if (!v) { box.innerHTML = '<p class="fine">Kies eerst een dag.</p>'; return; }
    const tk = taken(v);
    box.innerHTML = DATA.slots.map((s) => `<label><input type="radio" name="time" value="${s}"${tk.includes(s) ? ' disabled' : ''}><span>${s}${tk.includes(s) ? '<small>bezet</small>' : ''}</span></label>`).join('');
  };
  const pickDate = (v) => {
    if (state(new Date(`${v}T12:00`)) === 'full') { status.className = 'cal__status is-full'; status.textContent = `${nice(v)} is helaas volgeboekt. Kies een andere dag.`; return; }
    el.date.value = v;
    status.className = 'cal__status is-free';
    status.textContent = `${nice(v)}: er zijn nog tijden vrij. Kies je tijd.`;
    $('[data-picked]').textContent = nice(v); $('[data-picked]').classList.add('is-set');
    drawCal(); drawSlots(); render();
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (b) pickDate(b.dataset.day); });
  $('[data-cal-prev]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1, 12); drawCal(); });
  $('[data-cal-next]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1, 12); drawCal(); });

  const msg = () => {
    const f = new FormData(form), T = DATA.t[f.get('treat')];
    return ['Hoi The Brow Booth! Ik wil graag een afspraak maken.',
      `• Behandeling: ${T.n} (${T.min})`,
      `• Dag: ${f.get('date') ? `${nice(f.get('date'))}${f.get('time') ? ` om ${f.get('time')}` : ''}` : '(nog kiezen)'}`,
      f.get('first') ? '• Dit is mijn eerste afspraak bij jou' : '',
      f.get('notes') ? `• Wensen: ${f.get('notes')}` : '',
      `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
    ].filter(Boolean).join('\n');
  };
  const render = () => {
    const f = new FormData(form), T = DATA.t[f.get('treat')];
    $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === f.get('treat')));
    $('[data-t-what]').textContent = T.n;
    $('[data-t-when]').textContent = f.get('date') ? `${nice(f.get('date'))}${f.get('time') ? ` · ${f.get('time')}` : ''}` : 'Nog geen dag';
    $('[data-t-dur]').textContent = T.min.replace(' minuten', ' min');
    $('[data-preview]', form).textContent = msg();
  };
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    const r = $(`input[name=treat][value="${b.dataset.pick}"]`, form); if (r) r.checked = true; render();
    say(`${DATA.t[b.dataset.pick].n} staat in je afspraak`);
    bk.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  }));
  form.addEventListener('change', render);
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('[data-error]', form), probs = [], f = new FormData(form);
    if (!f.get('date')) probs.push('een dag');
    else if (!f.get('time')) probs.push('een tijd');
    if (!el.name.value.trim()) { el.name.setAttribute('aria-invalid', 'true'); probs.push('je naam'); }
    if (el.phone.value.replace(/\D/g, '').length < 10) { el.phone.setAttribute('aria-invalid', 'true'); probs.push('je telefoonnummer'); }
    err.textContent = probs.length ? `Nog nodig: ${probs.join(', ')}.` : '';
    if (probs.length) return;
    const text = msg();
    if (e.submitter?.dataset.via !== 'ig' && form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say('WhatsApp opent met je afspraak'); return; }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    open(`https://ig.me/m/${form.dataset.ig}`, '_blank', 'noopener');
    say(copied ? 'Afspraak gekopieerd. Plak hem in de Instagram-chat en verstuur.' : 'Instagram opent. Kopieer je bericht hierboven en plak het in de chat.');
  });
  drawCal(); render();
})();
