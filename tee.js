// Hero: tape-measure rings orbiting the STYLEMATH wordmark, plus the slowed shirt video.
(function () {
  // play the shirt at 70% speed (re-applied on load, since some browsers reset it)
  const video = document.querySelector('.hero-row .shot video');
  const slow = () => { if (video) { video.defaultPlaybackRate = .7; video.playbackRate = .7; } };
  slow(); video?.addEventListener('loadeddata', slow); video?.addEventListener('play', slow);

  const back = document.getElementById('ringsBack'), front = document.getElementById('ringsFront');
  const logo = document.querySelector('.logo-wrap .logo');
  if (!back || !front || !logo) return;
  const gb = back.getContext('2d'), gf = front.getContext('2d');

  // three shades of the StyleMath fabric brown, light to deep
  const TAPE_MID = '140,92,56', TAPE_INK = '#22140c';
  // each ring: a band of tape (unit radius, height w) seen from slightly above, spinning about its own axis
  const RINGS = [
    { c: '#eccb9c', tiltX: .15, tiltZ: .07, w: .07, speed: .22, dy: -.02 },
    { c: '#d6a872', tiltX: .2, tiltZ: -.09, w: .07, speed: -.16, dy: .02 },
    { c: '#bf8d5b', tiltX: .11, tiltZ: .02, w: .07, speed: .12, dy: 0 },
  ];
  const INCH = .1; // world units per inch along the tape (≈ 63″ around)

  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, S = 0;
  function resize() {
    const b = back.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [back, front]) if (Math.round(b.width * dpr) !== c.width || Math.round(b.height * dpr) !== c.height) { c.width = Math.round(b.width * dpr); c.height = Math.round(b.height * dpr); }
    W = b.width; H = b.height;
    const l = logo.getBoundingClientRect();
    cx = l.left - b.left + l.width / 2; cy = l.top - b.top + l.height / 2;
    S = Math.min(W * .47, l.width * .6);
  }

  // rotate a point about X then Z, then project with mild perspective
  function project(p, ring, rotX, rotZ) {
    let [x, y, z] = p;
    let c = Math.cos(rotX), s = Math.sin(rotX); [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(rotZ); s = Math.sin(rotZ); [x, y] = [x * c - y * s, x * s + y * c];
    const f = 4, k = f / (f - z);
    return { x: cx + x * S * k, y: cy + (ring.dy - y) * S * k, z, k };
  }

  function drawRing(g, ring, t, pass) {
    const N = 180, spin = t * ring.speed, rotX = ring.tiltX + Math.sin(t * .4 + ring.speed * 9) * .03, rotZ = ring.tiltZ + Math.sin(t * .3 + ring.dy * 40) * .04;
    const inches = 2 * Math.PI / INCH, isFront = z => z > 0;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      pts.push({ a, top: project([x, ring.w / 2, z], ring, rotX, rotZ), bot: project([x, -ring.w / 2, z], ring, rotX, rotZ), mid: project([x, 0, z], ring, rotX, rotZ) });
    }
    for (let i = 0; i < N; i++) {
      const p = pts[i], q = pts[i + 1];
      if (isFront((p.mid.z + q.mid.z) / 2) !== (pass === 'front')) continue;
      const shade = .72 + .28 * Math.max(0, Math.cos(p.a + .6));
      g.beginPath(); g.moveTo(p.top.x, p.top.y); g.lineTo(q.top.x, q.top.y); g.lineTo(q.bot.x, q.bot.y); g.lineTo(p.bot.x, p.bot.y); g.closePath();
      g.fillStyle = ring.c; g.fill(); g.strokeStyle = ring.c; g.lineWidth = .6; g.stroke();
      if (shade < 1) { g.fillStyle = `rgba(${TAPE_MID},${(1 - shade) * .75})`; g.fill(); }
      g.strokeStyle = `rgba(${TAPE_MID},.9)`; g.lineWidth = .8;
      g.beginPath(); g.moveTo(p.top.x, p.top.y); g.lineTo(q.top.x, q.top.y); g.moveTo(p.bot.x, p.bot.y); g.lineTo(q.bot.x, q.bot.y); g.stroke();
    }
    if (pass !== 'front') return;
    // ticks and numbers ride along the visible side of the tape as it spins
    g.fillStyle = TAPE_INK; g.strokeStyle = TAPE_INK;
    const offset = (spin / (Math.PI * 2)) * inches;
    for (let n = Math.ceil(offset * 2) / 2; n < offset + inches; n += .5) {
      const a = ((n - offset) / inches) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      const m = project([x, 0, z], ring, rotX, rotZ); if (m.z <= 0) continue;
      const whole = Math.abs(n - Math.round(n)) < .01, inch = ((Math.round(n) % 60) + 60) % 60 || 60;
      const len = whole ? (inch % 4 === 0 ? .5 : .34) : .2;
      const a1 = project([x, ring.w / 2, z], ring, rotX, rotZ), a2 = project([x, ring.w / 2 - ring.w * len, z], ring, rotX, rotZ);
      g.globalAlpha = Math.min(.85, m.z * 4);
      g.lineWidth = whole ? .9 : .6; g.beginPath(); g.moveTo(a1.x, a1.y); g.lineTo(a2.x, a2.y); g.stroke();
      if (whole && inch % 4 === 0) {
        const b = project([x, -ring.w * .22, z], ring, rotX, rotZ), nb = project([Math.cos(a + .02), -ring.w * .22, Math.sin(a + .02)], ring, rotX, rotZ);
        g.save(); g.translate(b.x, b.y); let ang = Math.atan2(nb.y - b.y, nb.x - b.x); if (ang > Math.PI / 2) ang -= Math.PI; else if (ang < -Math.PI / 2) ang += Math.PI; g.rotate(ang);
        g.font = `600 ${Math.max(6, 7.5 * b.k)}px Archivo, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(inch, 0, 0); g.restore();
      }
    }
    g.globalAlpha = 1;
  }

  const visible = () => !document.hidden && document.getElementById('profile')?.classList.contains('on');
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible()) return;
    resize();
    const t = now / 1000 * .65;
    for (const g of [gb, gf]) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); }
    // back halves sit behind the wordmark, front halves pass over it
    RINGS.forEach(r => drawRing(gb, r, t, 'back'));
    RINGS.forEach(r => drawRing(gf, r, t, 'front'));
  }
  requestAnimationFrame(frame);
})();
