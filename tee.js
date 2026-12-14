// Hero-side panel: product video with tape-measure rings orbiting the shirt,
// plus one quiet callout cycling through the garment's measurements.
(function () {
  const cv = document.getElementById('rings'), call = document.getElementById('poloCall');
  if (!cv) return;
  let g = cv.getContext('2d');

  // ---------- callout ----------
  const STEPS = [['Chest', 24.5, 'pit to pit'], ['Shoulders', 22, 'seam to seam'], ['Length', 28.5, 'shoulder to hem'], ['Sleeve', 9, 'seam to cuff'], ['Hem', 24, 'flat across']];
  const fmt = v => (Math.round(v * 2) / 2).toFixed(1).replace('.0', '') + '″';
  let step = 0;
  function showStep() {
    const [label, v, unit] = STEPS[step++ % STEPS.length];
    call.classList.remove('show');
    setTimeout(() => { call.innerHTML = `<small>${label}</small><strong>${fmt(v)}</strong><em>${unit}</em>`; call.classList.add('show'); }, 450);
  }
  showStep(); setInterval(() => { if (!document.hidden) showStep(); }, 3200);

  // ---------- rings ----------
  // each ring: a band of tape (radius r, height w) tilted in 3D, spinning about its own axis
  // one palette, sampled from the StyleMath fabric backdrop (bg.js): highlight, mid, shadow
  // three shades of the StyleMath fabric brown, light to deep
  const TAPE_MID = '140,92,56', TAPE_INK = '#22140c';
  const RINGS = [
    { c: '#eccb9c', y: .13, r: .42, w: .038, tiltX: .26, tiltZ: .14, speed: .35 },
    { c: '#d6a872', y: -.02, r: .45, w: .038, tiltX: .32, tiltZ: -.22, speed: -.26 },
    { c: '#bf8d5b', y: -.19, r: .43, w: .038, tiltX: .22, tiltZ: .3, speed: .2 },
  ];
  // anything nearer than this sits in front of the shirt; the rest is hidden wherever the shirt is
  const DEPTH = .12;
  const INCH = .028; // world units per inch along the tape (ring circumference ≈ 90–105")

  let W = 0, H = 0, dpr = 1;
  function resize() {
    const b = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    if (Math.round(b.width * dpr) !== cv.width || Math.round(b.height * dpr) !== cv.height) { cv.width = Math.round(b.width * dpr); cv.height = Math.round(b.height * dpr); }
    W = b.width; H = b.height;
  }

  // rotate a point about X then Z, then project with mild perspective
  function project(p, ring, rotX, rotZ) {
    let [x, y, z] = p;
    let c = Math.cos(rotX), s = Math.sin(rotX); [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(rotZ); s = Math.sin(rotZ); [x, y] = [x * c - y * s, x * s + y * c];
    y += ring.y;
    const S = Math.min(W, H * .85), f = 3.2, k = f / (f - z);
    return { x: W / 2 + x * S * k, y: H * .47 - y * S * k, z, k };
  }

  function drawRing(ring, t, pass) {
    const N = 160, spin = t * ring.speed, rotX = ring.tiltX + Math.sin(t * .4) * .05, rotZ = ring.tiltZ + Math.sin(t * .3 + ring.y * 9) * .08;
    const circ = 2 * Math.PI * ring.r, inches = circ / INCH;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2;
      // the band: circle in the XZ plane, height along Y (before tilt)
      const cx = ring.r * Math.cos(a), cz = ring.r * Math.sin(a);
      pts.push({ a, top: project([cx, ring.w / 2, cz], ring, rotX, rotZ), bot: project([cx, -ring.w / 2, cz], ring, rotX, rotZ), mid: project([cx, 0, cz], ring, rotX, rotZ) });
    }
    for (let i = 0; i < N; i++) {
      const p = pts[i], q = pts[i + 1], front = (p.mid.z + q.mid.z) / 2 > DEPTH;
      if (front !== (pass === 'front')) continue;
      // shade by how much the band faces the viewer
      const shade = .72 + .28 * Math.max(0, Math.cos(p.a + .6));
      g.beginPath(); g.moveTo(p.top.x, p.top.y); g.lineTo(q.top.x, q.top.y); g.lineTo(q.bot.x, q.bot.y); g.lineTo(p.bot.x, p.bot.y); g.closePath();
      g.fillStyle = ring.c; g.fill(); g.strokeStyle = ring.c; g.lineWidth = .6; g.stroke(); // stroke hides seams between segments
      if (shade < 1) { g.fillStyle = `rgba(${TAPE_MID},${(1 - shade) * .75})`; g.fill(); }
    }
    // edges, ticks and numbers ride along the tape as it spins
    g.lineWidth = .8;
    for (let i = 0; i < N; i++) {
      const p = pts[i], q = pts[i + 1], front = (p.mid.z + q.mid.z) / 2 > DEPTH;
      if (front !== (pass === 'front')) continue;
      g.strokeStyle = `rgba(${TAPE_MID},.9)`;
      g.beginPath(); g.moveTo(p.top.x, p.top.y); g.lineTo(q.top.x, q.top.y); g.moveTo(p.bot.x, p.bot.y); g.lineTo(q.bot.x, q.bot.y); g.stroke();
    }
    if (pass !== 'front') return;
    g.fillStyle = TAPE_INK; g.strokeStyle = TAPE_INK;
    const offset = (spin / (Math.PI * 2)) * inches;
    for (let n = Math.ceil(offset * 2) / 2; n < offset + inches; n += .5) {
      const a = ((n - offset) / inches) * Math.PI * 2, cx = ring.r * Math.cos(a), cz = ring.r * Math.sin(a);
      const m = project([cx, 0, cz], ring, rotX, rotZ); if (m.z <= DEPTH) continue;
      const whole = Math.abs(n - Math.round(n)) < .01, inch = ((Math.round(n) % 60) + 60) % 60 || 60;
      const len = whole ? (inch % 4 === 0 ? .55 : .38) : .22;
      const a1 = project([cx, ring.w / 2, cz], ring, rotX, rotZ), a2 = project([cx, ring.w / 2 - ring.w * len, cz], ring, rotX, rotZ);
      g.globalAlpha = Math.min(.85, (m.z - DEPTH) * 8);
      g.lineWidth = whole ? .9 : .6; g.beginPath(); g.moveTo(a1.x, a1.y); g.lineTo(a2.x, a2.y); g.stroke();
      if (whole && inch % 4 === 0) {
        const b = project([cx, -ring.w * .28, cz], ring, rotX, rotZ), nb = project([ring.r * Math.cos(a + .02), -ring.w * .28, ring.r * Math.sin(a + .02)], ring, rotX, rotZ);
        g.save(); g.translate(b.x, b.y); let ang = Math.atan2(nb.y - b.y, nb.x - b.x); if (ang > Math.PI / 2) ang -= Math.PI; else if (ang < -Math.PI / 2) ang += Math.PI; g.rotate(ang);
        g.font = `500 ${Math.max(6, 7 * b.k)}px 'Helvetica Neue', Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(inch, 0, 0); g.restore();
      }
    }
    g.globalAlpha = 1;
  }

  // ---------- shirt silhouette from the live video frame ----------
  const video = cv.parentElement.querySelector('video');
  // play the shirt at 70% speed (re-applied on load, since some browsers reset it)
  const slow = () => { if (video) { video.defaultPlaybackRate = .7; video.playbackRate = .7; } };
  slow(); video?.addEventListener('loadeddata', slow); video?.addEventListener('play', slow);
  const layer = document.createElement('canvas'), lg = layer.getContext('2d');
  const mc = document.createElement('canvas'), mx = mc.getContext('2d', { willReadFrequently: true });
  function shirtMask() {
    if (!video || video.readyState < 2) return false;
    const m = .3, mw = Math.max(1, Math.round(W * m)), mh = Math.max(1, Math.round(H * m));
    if (mc.width !== mw || mc.height !== mh) { mc.width = mw; mc.height = mh; }
    // reproduce the video's object-fit: cover placement inside the panel
    const cb = cv.getBoundingClientRect(), vb = video.getBoundingClientRect(), vw = video.videoWidth, vh = video.videoHeight;
    const sc = Math.max(vb.width / vw, vb.height / vh), dw = vw * sc, dh = vh * sc;
    const x0 = vb.left - cb.left + (vb.width - dw) * .5, y0 = vb.top - cb.top + (vb.height - dh) * .4;
    mx.clearRect(0, 0, mw, mh); mx.drawImage(video, x0 * m, y0 * m, dw * m, dh * m);
    const img = mx.getImageData(0, 0, mw, mh), d = img.data;
    const dark = new Uint8Array(mw * mh);
    for (let i = 0; i < mw * mh; i++) dark[i] = (.3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]) < 150 ? 1 : 0;
    // fill between the outermost dark pixels on each row (covers the light print inside the shirt), then grow by 1px
    const out = new Uint8Array(mw * mh);
    for (let y = 0; y < mh; y++) {
      let a = -1, b = -1, n = 0;
      for (let x = 0; x < mw; x++) if (dark[y * mw + x]) { if (a < 0) a = x; b = x; n++; }
      if (n >= 2) for (let x = Math.max(0, a - 1); x <= Math.min(mw - 1, b + 1); x++) out[y * mw + x] = 1;
    }
    // grow 2px at mask scale (~7px on screen) so the soft edge of the shirt fully covers the tape
    const R = 2, grown = new Uint8Array(mw * mh);
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
      if (!out[y * mw + x]) continue;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < mh && xx >= 0 && xx < mw) grown[yy * mw + xx] = 1; }
    }
    for (let i = 0; i < mw * mh; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 0; d[i * 4 + 3] = grown[i] ? 255 : 0; }
    mx.putImageData(img, 0, 0);
    return true;
  }

  const visible = () => !document.hidden && document.getElementById('profile')?.classList.contains('on');
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible()) return;
    resize();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const t = now / 1000 * .65; // slowed: rings drift at 65% speed
    // back halves go on their own layer, then the shirt's silhouette is cut out of it,
    // so the tape disappears behind the shirt instead of floating over it
    if (layer.width !== cv.width || layer.height !== cv.height) { layer.width = cv.width; layer.height = cv.height; }
    const main = g; g = lg;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    RINGS.forEach(r => drawRing(r, t, 'back'));
    g = main;
    if (shirtMask()) { lg.save(); lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'destination-out'; lg.imageSmoothingEnabled = true; lg.drawImage(mc, 0, 0, layer.width, layer.height); lg.restore(); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer, 0, 0); g.restore();
    RINGS.forEach(r => drawRing(r, t, 'front'));
  }
  requestAnimationFrame(frame);
})();
