// Vesna Beauty Institute: alle interactie, zonder bibliotheken.
// WebGL-reliëf van het VESNA-logo in de hero, 3D-lash-studio bij de prijzen,
// 3D-ring met werk, lightbox en de afspraak-aanvraag.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DATA = JSON.parse($('#vs-data')?.textContent || '{}');
  const S = DATA.sets || {};

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach((el) => io.observe(el));
  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  fontsReady.then(() => requestAnimationFrame(() => { $('.hero__title')?.classList.add('in'); $('.hero__copy')?.classList.add('in'); }));

  let mx = 0, my = 0, fontGen = 0;
  if (fine) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  const t0 = performance.now();

  // ── hero: VESNA in reliëf op papier (WebGL) ─────────────────────────────
  const hero = $('[data-hero]'), cv = $('[data-emboss]');
  let heroOn = true;
  const emboss = (() => {
    if (!cv) return null;
    const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) { cv.closest('.hero')?.classList.add('no-gl'); return null; }
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;
uniform sampler2D H;uniform vec2 R;uniform vec3 L;uniform float D,T;
float h(vec2 u){return texture2D(H,u).r;}
float n21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 uv=gl_FragCoord.xy/R;
  vec2 e=vec2(1.5/R.x,1.5/R.y);
  float c=h(uv);
  float dx=h(uv+vec2(e.x,0.))-h(uv-vec2(e.x,0.));
  float dy=h(uv+vec2(0.,e.y))-h(uv-vec2(0.,e.y));
  vec3 n=normalize(vec3(-dx*D*4.5,-dy*D*4.5,1.));
  vec3 l=normalize(L);
  float sh=1.;
  for(int i=1;i<9;i++){float k=float(i)*.0045;float s=h(uv+l.xy*vec2(R.y/R.x,1.)*k);sh=min(sh,1.-clamp((s-c)*D*1.6-k*4.,0.,1.)*.22);}
  float dif=dot(n,l);
  vec3 hv=normalize(l+vec3(0.,0.,1.));
  float sp=pow(max(dot(n,hv),0.),40.)*.22*D;
  float g=(n21(floor(gl_FragCoord.xy*.7))-.5)*.022+(n21(floor(gl_FragCoord.xy*.11)+3.)-.5)*.012;
  vec3 paper=vec3(.957,.941,.914)+g;
  vec2 q=uv-.5;float vig=1.-dot(q,q)*.28;
  vec3 col=paper*(.9+.12*dif)*sh*vig+sp*.7+vec3(.012,.008,0.)*c;
  gl_FragColor=vec4(col,1.);
}`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.closest('.hero')?.classList.add('no-gl'); return null; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const pa = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pa); gl.vertexAttribPointer(pa, 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(['H', 'R', 'L', 'D', 'T'].map((k) => [k, gl.getUniformLocation(pr, k)]));
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const hc = document.createElement('canvas');
    let size = '';
    // hoogtekaart: het logo, met zachte (blur via schaduw) en scherpe lagen
    const build = (W, H) => {
      hc.width = W; hc.height = H;
      const x = hc.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      const desk = W / H > 1.05;
      const cx = desk ? W * 0.7 : W * 0.5, cy = desk ? H * 0.47 : H * 0.25;
      const fs1 = Math.min(desk ? W * 0.115 : W * 0.21, H * 0.26);
      const layer = (blur, a, off = 4000) => {
        x.save(); x.globalCompositeOperation = 'lighter';
        x.shadowColor = `rgba(255,255,255,${a})`; x.shadowBlur = blur; x.shadowOffsetX = off; x.fillStyle = '#fff';
        x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        x.font = `400 ${fs1}px Cormorant, Georgia, serif`;
        if ('letterSpacing' in x) x.letterSpacing = `${fs1 * 0.06}px`;
        x.fillText('VESNA', cx - off, cy + fs1 * 0.33);
        if (blur > fs1 * 0.02) { x.restore(); return; }
        const fs2 = fs1 * 0.15;
        x.font = `400 ${fs2}px Jost, system-ui, sans-serif`;
        if ('letterSpacing' in x) x.letterSpacing = `${fs2 * 0.42}px`;
        x.fillText('BEAUTY INSTITUTE', cx - off + fs2 * 0.2, cy + fs1 * 0.33 + fs2 * 2.1);
        x.restore();
      };
      layer(fs1 * 0.05, 0.35); layer(fs1 * 0.012, 0.45); layer(0, 0.2, 0);
      // fijne lijn onder het logo
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = Math.max(1, fs1 * 0.012);
      x.beginPath(); x.moveTo(cx - fs1 * 0.45, cy + fs1 * 0.9); x.bezierCurveTo(cx - fs1 * 0.1, cy + fs1 * 0.8, cx + fs1 * 0.1, cy + fs1 * 0.98, cx + fs1 * 0.45, cy + fs1 * 0.86); x.stroke();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, hc);
    };
    let smx = 0, smy = 0, depth = 0;
    return (now) => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
      if (`${W}x${H}x${fontGen}` !== size) { size = `${W}x${H}x${fontGen}`; cv.width = W; cv.height = H; build(W, H); }
      const t = (now - t0) / 1000;
      const p = calm ? 0.5 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
      smx = lerp(smx, mx, 0.06); smy = lerp(smy, my, 0.06);
      depth = lerp(depth, calm ? 1 : 0.35 + ss(0, 1.4, t) * 0.4 + ss(0, 0.6, p) * 0.45, 0.08);
      const a = -2.4 + p * 2.6 + smx * 1.6 + (calm ? 0 : Math.sin(t * 0.35) * 0.15);
      gl.viewport(0, 0, W, H);
      gl.uniform1i(U.H, 0); gl.uniform2f(U.R, W, H); gl.uniform1f(U.D, depth); gl.uniform1f(U.T, t);
      gl.uniform3f(U.L, Math.cos(a) * 0.8, Math.sin(a) * 0.5 + 0.35 - smy * 0.6, 0.75);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  })();
  if (hero) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) kick(); }).observe(hero);

  // ── 3D-lash-studio: elke set als eigen stijl ────────────────────────────
  const lc = $('[data-lash3d]');
  const STY = {
    one: { n: 54, fan: 1, spread: 0.0, len: 1.0, cat: 0.15, spike: 0, w: 1.5, dark: 0.82, curl: 1.0 },
    light: { n: 58, fan: 3, spread: 0.09, len: 1.05, cat: 0.2, spike: 0, w: 1.0, dark: 0.85, curl: 1.05 },
    wispy: { n: 58, fan: 3, spread: 0.11, len: 1.02, cat: 0.25, spike: 1, w: 1.0, dark: 0.88, curl: 1.05 },
    lux: { n: 74, fan: 2, spread: 0.06, len: 1.12, cat: 0.25, spike: 0, w: 1.25, dark: 0.92, curl: 1.15 },
    mega: { n: 74, fan: 6, spread: 0.17, len: 1.16, cat: 0.2, spike: 0, w: 0.8, dark: 0.98, curl: 1.2 },
    custom: { n: 64, fan: 3, spread: 0.1, len: 1.08, cat: 0.75, spike: 0, w: 1.0, dark: 0.9, curl: 1.1 },
  };
  const cur = { ...STY.lux };
  let target = STY.lux, studioOn = false, lsmx = 0, lsmy = 0;
  const rnd = (i) => { const r = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return r - Math.floor(r); };
  function drawLash(now) {
    const ctx = lc.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const W = lc.clientWidth, H = lc.clientHeight;
    if (!W) return;
    if (lc.width !== Math.round(W * dpr)) { lc.width = Math.round(W * dpr); lc.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const t = (now - t0) / 1000;
    for (const k in cur) cur[k] = lerp(cur[k], target[k], calm ? 1 : 0.08);
    lsmx = lerp(lsmx, mx, 0.05); lsmy = lerp(lsmy, my, 0.05);
    const cx = W * 0.5, cy = H * 0.6, R = Math.min(W * 0.36, H * 0.5);
    const yaw = -0.3 + lsmx * 0.7 + (calm ? 0 : Math.sin(t * 0.5) * 0.12), pitch = 0.3 + lsmy * 0.3;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), F = 4.2;
    const proj = (x, y, z) => { const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw; const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; const k = F / (F - z2); return [cx + x1 * R * k, cy - y1 * R * k, z2]; };
    const lid = (u) => { const a = (u - 0.5) * 2.1; return [Math.sin(a) * 1.15, 0.3 * Math.cos(a * 0.9) - 0.12, Math.cos(a) * 0.55 - 0.3]; };
    const low = (u) => { const a = (u - 0.5) * 2.1; return [Math.sin(a) * 1.15, -0.3 * Math.cos(a * 0.9) + 0.02 - 0.12, Math.cos(a) * 0.55 - 0.3]; };
    // oog: wit, iris, onderlid
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const [x, y] = proj(...lid(i / 40)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    for (let i = 40; i >= 0; i--) { const [x, y] = proj(...low(i / 40)); ctx.lineTo(x, y); }
    ctx.closePath(); ctx.fillStyle = '#fbf9f6'; ctx.fill();
    ctx.save(); ctx.clip();
    const [ix, iy] = proj(0.05 + lsmx * 0.2, -0.05, 0.3), ir = R * 0.27;
    const gi = ctx.createRadialGradient(ix, iy, ir * 0.15, ix, iy, ir);
    gi.addColorStop(0, '#2a241e'); gi.addColorStop(0.3, '#6f6a52'); gi.addColorStop(0.85, '#8b8a6c'); gi.addColorStop(1, '#3f3a2e');
    ctx.fillStyle = gi; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16130f'; ctx.beginPath(); ctx.arc(ix, iy, ir * 0.38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(ix + ir * 0.3, iy - ir * 0.32, ir * 0.12, 0, Math.PI * 2); ctx.fill();
    const sh = ctx.createLinearGradient(0, cy - R * 0.5, 0, cy); sh.addColorStop(0, 'rgba(60,45,35,.35)'); sh.addColorStop(1, 'rgba(60,45,35,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.strokeStyle = 'rgba(42,38,34,.25)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const [x, y] = proj(...low(i / 40)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    // wimpers
    const N = Math.round(cur.n), strokes = [];
    for (let i = 0; i < N; i++) {
      const u = 0.04 + 0.92 * (i / (N - 1)), j = rnd(i);
      const [bx, by, bz] = lid(u);
      const base = (0.55 + 0.6 * Math.sin(Math.PI * Math.pow(u, 0.8 + cur.cat * 0.6))) * (0.9 + j * 0.2);
      const catL = 1 + cur.cat * (u - 0.45) * 1.1;
      const spike = cur.spike * (i % 4 === 0 ? 0.32 : -0.06);
      const L = base * cur.len * catL * (1 + spike);
      const ang = (u - 0.5) * 2.1;
      for (let f = 0; f < 6; f++) {
        const vis = clamp(cur.fan - f);
        if (vis <= 0.02) continue;
        const sp2 = (f - (Math.ceil(cur.fan) - 1) / 2) * cur.spread + (j - 0.5) * 0.05;
        const out = [Math.sin(ang + sp2) * 0.4, 0, Math.cos(ang + sp2)];
        const th0 = 0.6 + (j - 0.5) * 0.15 + sp2 * 0.5, k = 1.1 * cur.curl;
        const pts = []; let x = bx, y = by, z = bz;
        const seg = 8, step = L * 0.6 / seg;
        for (let s = 0; s <= seg; s++) {
          pts.push(proj(x, y, z));
          const th = th0 + k * (s / seg) * (s / seg);
          x += out[0] * Math.cos(th) * step; z += out[2] * Math.cos(th) * step; y += Math.sin(th) * step;
        }
        strokes.push({ pts, z: pts[0][2], w: cur.w * (cur.spike && i % 4 === 0 ? 1.5 : 1), a: vis });
      }
    }
    strokes.sort((a, b) => a.z - b.z);
    ctx.lineCap = 'round';
    for (const s of strokes) {
      for (let i = 1; i < s.pts.length; i++) {
        const f = 1 - i / s.pts.length;
        ctx.strokeStyle = `rgba(24,20,17,${(0.45 + 0.5 * f) * cur.dark * s.a})`;
        ctx.lineWidth = Math.max(0.35, s.w * (0.4 + f) * (R / 200));
        ctx.beginPath(); ctx.moveTo(s.pts[i - 1][0], s.pts[i - 1][1]); ctx.lineTo(s.pts[i][0], s.pts[i][1]); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#211d19'; ctx.lineWidth = Math.max(2, R / 55); ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const [x, y] = proj(...lid(i / 40)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  }
  if (lc) new IntersectionObserver(([e]) => { studioOn = e.isIntersecting; if (studioOn) kick(); }).observe(lc);

  // ── 3D-ring met werk ────────────────────────────────────────────────────
  const ringsec = $('[data-ringsec]'), ring = $('[data-ring]');
  let ringOn = false, rot = 0;
  if (ringsec) new IntersectionObserver(([e]) => { ringOn = e.isIntersecting; if (ringOn) kick(); }).observe(ringsec);
  const drawRing = (now) => {
    const r = ringsec.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const target2 = calm ? -15 : -p * 300 - 10 + mx * 12;
    rot = lerp(rot, target2, 0.1);
    ring.style.setProperty('--rot', `${rot.toFixed(2)}deg`);
    ring.style.setProperty('--tilt', `${(calm ? -6 : -6 + my * 6 + Math.sin((now - t0) / 2400) * 2).toFixed(2)}deg`);
  };

  // ── één animatielus ─────────────────────────────────────────────────────
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0;
    if (emboss && heroOn) emboss(now);
    if (lc && studioOn) drawLash(now);
    if (ring && ringOn) drawRing(now);
    if (!calm && (heroOn || studioOn || ringOn)) kick();
  }
  fontsReady.then(() => { fontGen++; kick(); });
  kick();
  addEventListener('resize', kick);
  addEventListener('scroll', () => { if (calm) kick(); }, { passive: true });

  // ── nav, dock, tilt ─────────────────────────────────────────────────────
  const nav = $('[data-nav]'), dock = $('[data-dock]'), req = $('#afspraak');
  const onScroll = () => {
    const y = scrollY, H = innerHeight;
    nav?.classList.toggle('is-scrolled', y > 40);
    if (dock && hero && req) { const r = req.getBoundingClientRect(); dock.classList.toggle('show', y > hero.offsetHeight - H * 0.5 && !(r.top < H && r.bottom > 0)); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fine && !calm) {
    $$('.tilt, [data-card]').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 8}deg) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -8}deg)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  // ── lightbox ────────────────────────────────────────────────────────────
  const lb = $('[data-lightbox]'), shots = $$('[data-zoom]');
  let li = 0;
  const show = () => { const b = shots[li], im = $('[data-lb-img]', lb); im.src = b.dataset.zoom; im.alt = b.dataset.label; $('[data-lb-cap]', lb).textContent = `${b.dataset.label} · ${li + 1} / ${shots.length}`; };
  const step = (d) => { li = (li + d + shots.length) % shots.length; show(); };
  shots.forEach((b, i) => b.addEventListener('click', () => { li = i; show(); lb.showModal(); }));
  if (lb) {
    $('[data-lb-close]', lb).onclick = () => lb.close();
    $('[data-lb-prev]', lb).onclick = () => step(-1);
    $('[data-lb-next]', lb).onclick = () => step(1);
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // ── prijzen ⇄ afspraak (gedeelde keuze) ─────────────────────────────────
  const toast = $('[data-toast]');
  const say = (m) => { if (!toast) return; toast.textContent = m; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2800); };
  const af = $('[data-form="afspraak"]');
  const state = { set: 'lux', mode: 'new' };
  const priceOf = () => `€${S[state.set][state.mode === 'new' ? 'a' : 'b']}`;
  const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const nice = (v) => { const d = new Date(`${v}T12:00`); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const sync = (from) => {
    $$('[data-set]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.set === state.set));
    $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === state.mode));
    $$('[data-p-new]').forEach((e) => { e.hidden = state.mode !== 'new'; });
    $$('[data-p-fill]').forEach((e) => { e.hidden = state.mode !== 'fill'; });
    const sn = $('[data-studio-name]'), spn = $('[data-studio-price]');
    if (sn) { sn.textContent = S[state.set].n; spn.textContent = priceOf(); }
    target = STY[S[state.set].s] || STY.lux; kick();
    if (af && from !== 'form') { af.elements.set.value = state.set; af.querySelector(`input[name=mode][value=${state.mode}]`).checked = true; }
    af && render();
  };
  $$('[data-set]').forEach((b) => b.addEventListener('click', () => { state.set = b.dataset.set; sync(); say(`${S[state.set].n} staat in je afspraak`); }));
  $$('[data-mode]').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; sync(); }));

  // ── afspraak ────────────────────────────────────────────────────────────
  let render = () => {};
  if (af) {
    const slotsEl = $('[data-slots]', af), card = $('[data-card]');
    let lastDate = '';
    const drawSlots = (v) => {
      if (v === lastDate) return; lastDate = v;
      if (!v || v === 'anders') { slotsEl.innerHTML = `<p class="fine">${v ? 'Tijd in overleg.' : 'Kies eerst een datum.'}</p>`; return; }
      const taken = DATA.taken[v] || [];
      slotsEl.innerHTML = DATA.slots.map((s) => `<label><input type="radio" name="time" value="${s}"${taken.includes(s) ? ' disabled' : ''}><span>${s}${taken.includes(s) ? ' <small>bezet</small>' : ''}</span></label>`).join('');
    };
    const msg = () => {
      const f = new FormData(af), dt = f.get('date');
      const when = !dt ? '(nog kiezen)' : dt === 'anders' ? `in overleg${f.get('other') ? `: ${f.get('other')}` : ''}` : `${nice(dt)}${f.get('time') ? ` om ${f.get('time')}` : ''} in Enschede`;
      const wk = { 2: '1–2 weken geleden', 3: '3 weken geleden', 4: 'langer dan 3 weken geleden' }[f.get('weeks')];
      return ['Hoi Vesna! Ik wil graag een afspraak aanvragen.',
        `• Set: ${S[state.set].n}, ${state.mode === 'new' ? 'nieuwe set' : 'bijvullen'} (${priceOf()})`,
        state.mode === 'fill' ? `• Laatste afspraak: ${wk}` : '',
        `• Datum: ${when}`,
        `Naam: ${f.get('name') || '-'} · ${f.get('phone') || '-'}`,
        f.get('rules') ? 'Ik ga akkoord met het afsprakenbeleid.' : '',
      ].filter(Boolean).join('\n');
    };
    render = () => {
      const f = new FormData(af), dt = f.get('date');
      drawSlots(dt);
      const fill = state.mode === 'fill';
      $('[data-weeks]', af).hidden = !fill;
      $('[data-weeks-hint]', af).hidden = !(fill && f.get('weeks') === '4');
      $('[data-other]', af).hidden = dt !== 'anders';
      $('[data-c-set]').textContent = S[state.set].n;
      $('[data-c-mode]').textContent = fill ? 'Bijvullen' : 'Nieuwe set';
      $('[data-c-when]').textContent = !dt ? 'Nog kiezen' : dt === 'anders' ? 'In overleg' : `${nice(dt).replace(/ \d{4}$/, '')}${f.get('time') ? `, ${f.get('time')}` : ''}`;
      $('[data-c-price]').textContent = priceOf();
      $('[data-preview]', af).textContent = msg();
    };
    af.addEventListener('change', (e) => {
      if (e.target.name === 'set') { state.set = e.target.value; sync('form'); }
      if (e.target.name === 'mode') { state.mode = e.target.value; sync('form'); }
      if (['set', 'mode', 'date', 'time'].includes(e.target.name) && card && !calm) { card.classList.remove('pulse'); void card.offsetWidth; card.classList.add('pulse'); }
      render();
    });
    af.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); render(); });
    af.addEventListener('submit', async (e) => {
      e.preventDefault();
      const el = af.elements, f = new FormData(af), err = $('[data-error]', af), probs = [];
      const chk = (ok, label, node) => { if (!ok) { node?.setAttribute?.('aria-invalid', 'true'); probs.push(label); } };
      chk(f.get('date'), 'een datum');
      if (f.get('date') && f.get('date') !== 'anders') chk(f.get('time'), 'een tijd');
      chk(el.name.value.trim(), 'je naam', el.name);
      chk(el.phone.value.replace(/\D/g, '').length >= 9, 'je telefoonnummer', el.phone);
      chk(el.rules.checked, 'akkoord met het afsprakenbeleid', el.rules);
      err.textContent = probs.length ? `Nog nodig: ${probs.join(', ')}.` : '';
      if (probs.length) return;
      const text = msg();
      if (af.dataset.wa) { open(`https://wa.me/${af.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); say('WhatsApp opent met je aanvraag'); return; }
      let copied = false;
      try { await navigator.clipboard.writeText(text); copied = true; } catch {}
      open(`https://ig.me/m/${af.dataset.ig}`, '_blank', 'noopener');
      say(copied ? 'Aanvraag gekopieerd. Plak hem in het Instagram-bericht en verstuur.' : 'Instagram opent. Kopieer je tekst hierboven en plak hem in het bericht.');
    });
  }
  if (S.lux) sync();
})();
