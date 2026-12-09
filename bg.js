// StyleMath backdrop: a draped-fabric image rendered in code (no photos to download or license).
(function () {
  function fabric(w, h, seed) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    let s = seed || 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // big diagonal drapes + finer folds, each bent by a slow warp so they hang like cloth
    const folds = [];
    for (let i = 0; i < 9; i++) folds.push({ a: 0.9 / (1 + i * .45), k: (2.2 + i * 1.7 + rnd() * 1.5) * Math.PI / w, th: -1.05 + rnd() * .35 + (i % 3 === 0 ? .25 : 0), ph: rnd() * 6.28, wk: (1 + rnd() * 2) * Math.PI / h, wa: 18 + rnd() * 40 });
    const H = (px, py) => { let v = 0; for (const f of folds) { const u = px * Math.cos(f.th) + py * Math.sin(f.th) + Math.sin(py * f.wk + f.ph) * f.wa; v += f.a * Math.sin(u * f.k + f.ph); } return v; };
    const L = [ -0.55, -0.6, 0.58 ], ln = Math.hypot(...L); L[0] /= ln; L[1] /= ln; L[2] /= ln;
    const sh = [34, 20, 12], mid = [140, 92, 56], hi = [238, 205, 160];
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const e = 1.5, gx = (H(px + e, py) - H(px - e, py)) / (2 * e) * w * .055, gy = (H(px, py + e) - H(px, py - e)) / (2 * e) * w * .055;
      const n = Math.hypot(gx, gy, 1); let lit = (-gx * L[0] - gy * L[1] + L[2]) / n;
      const win = Math.max(0, 1 - Math.hypot(px / w - .82, py / h - .12) * 1.15); // warm window light, top right
      lit = Math.max(0, lit) * (.55 + .75 * win) + .04;
      const t = Math.min(1, lit), m = t < .5 ? t * 2 : (t - .5) * 2, A = t < .5 ? sh : mid, B = t < .5 ? mid : hi;
      const g = (rnd() - .5) * 10, i = (py * w + px) * 4;
      d[i] = A[0] + (B[0] - A[0]) * m + g; d[i + 1] = A[1] + (B[1] - A[1]) * m + g; d[i + 2] = A[2] + (B[2] - A[2]) * m + g; d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c.toDataURL('image/jpeg', .9);
  }
  const url = fabric(960, 600, 11);
  document.documentElement.style.setProperty('--fabric', `url(${url})`);
})();
