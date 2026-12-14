// Hero: tape-measure rings orbiting the STYLEMATH wordmark, plus the slowed shirt video.
(function () {
  // play the shirt at 70% speed (re-applied on load, since some browsers reset it)
  const video = document.querySelector('.hero-row .shot video');
  const slow = () => { if (video) { video.defaultPlaybackRate = .7; video.playbackRate = .7; } };
  slow(); video?.addEventListener('loadeddata', slow); video?.addEventListener('play', slow);

  // small gyroscope mark in the corner of the logo card: three thin measuring rings spinning in 3D
  const cv = document.getElementById('ringsMark');
  if (!cv) return;
  const g = cv.getContext('2d');
  const RINGS = [
    { c: '236,203,156', ax: 0, speed: .5 },
    { c: '214,168,114', ax: Math.PI / 3, speed: -.38 },
    { c: '191,141,91', ax: -Math.PI / 3, speed: .3 },
  ];
  let W = 0, dpr = 1;
  function resize() {
    const b = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    const px = Math.round(b.width * dpr);
    if (cv.width !== px || cv.height !== px) { cv.width = cv.height = px; }
    W = b.width;
  }
  // a ring is a unit circle; tilt it about Y by its spin, then about Z by its fixed axis, then lean the whole thing toward the viewer
  function pt(a, ring, t) {
    let x = Math.cos(a), y = Math.sin(a), z = 0;
    // each ring turns about its own vertical axis (gyroscope), then sits at its own angle, then the mark leans back a touch
    const sp = t * ring.speed * 2.2 + ring.ax * 2;
    let c = Math.cos(sp), s = Math.sin(sp); [x, z] = [x * c + z * s, -x * s + z * c];
    c = Math.cos(ring.ax); s = Math.sin(ring.ax); [x, y] = [x * c - y * s, x * s + y * c];
    c = Math.cos(.3); s = Math.sin(.3); [y, z] = [y * c - z * s, y * s + z * c];
    const R = W * .4, k = 4 / (4 - z);
    return { x: W / 2 + x * R * k, y: W / 2 + y * R * k, z };
  }
  const visible = () => !document.hidden && document.getElementById('profile')?.classList.contains('on');
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible()) return;
    resize();
    const t = now / 1000 * .65;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, W);
    g.lineCap = 'round';
    for (const ring of RINGS) {
      const N = 120;
      for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2, p = pt(a, ring, t), q = pt(a + Math.PI * 2 / N, ring, t);
        const depth = (p.z + 1) / 2; // 0 far, 1 near
        g.strokeStyle = `rgba(${ring.c},${.18 + depth * .82})`; g.lineWidth = .8 + depth * .9;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
        // measuring ticks every 1/24 turn, longer every quarter
        if (i % 5 === 0) {
          const big = i % 30 === 0, inner = pt(a, ring, t), len = big ? .16 : .08;
          const cx = W / 2, cy = W / 2, ix = inner.x + (cx - inner.x) * len, iy = inner.y + (cy - inner.y) * len;
          g.lineWidth = big ? 1.1 : .7; g.beginPath(); g.moveTo(inner.x, inner.y); g.lineTo(ix, iy); g.stroke();
        }
      }
    }
    // a bright bead riding each ring
    for (const ring of RINGS) {
      const b = pt(t * ring.speed * 3 + ring.ax * 3, ring, t), depth = (b.z + 1) / 2;
      g.fillStyle = `rgba(255,236,200,${.35 + depth * .65})`; g.beginPath(); g.arc(b.x, b.y, 1.1 + depth * 1.1, 0, Math.PI * 2); g.fill();
    }
    // faint fixed outer dial: fine ticks, slowly turning
    const cx = W / 2, R1 = W * .485, R2 = W * .455;
    g.strokeStyle = 'rgba(236,203,156,.28)'; g.lineWidth = .6;
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * Math.PI * 2 - t * .05, r2 = i % 6 === 0 ? R2 - W * .02 : R2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R1, cx + Math.sin(a) * R1); g.lineTo(cx + Math.cos(a) * r2, cx + Math.sin(a) * r2); g.stroke();
    }
    // small inner ring around the core
    g.strokeStyle = 'rgba(236,203,156,.55)'; g.lineWidth = .7;
    g.beginPath(); g.arc(cx, cx, W * .1, t * .8, t * .8 + Math.PI * 1.6); g.stroke();
    // glowing core
    const r = W * .05, grd = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, r * 4);
    grd.addColorStop(0, 'rgba(255,236,200,.95)'); grd.addColorStop(.25, 'rgba(236,203,156,.5)'); grd.addColorStop(1, 'rgba(236,203,156,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(W / 2, W / 2, r * 4, 0, Math.PI * 2); g.fill();
  }
  requestAnimationFrame(frame);
})();
