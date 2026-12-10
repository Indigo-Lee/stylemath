// Body map: tap a dot on the figure to enter that measurement. Filled dots get a check,
// and the figure's proportions follow the numbers you type.
// Also: "Detect your colors" — pins dropped on skin, hair and eyes from one selfie.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('figure');
  if (!svg) return;

  // typical adult measurements (inches / lb) — the figure's neutral shape
  const BASE = {
    men: { height: 70, weight: 170, chest: 39, waist: 32, pantWaist: 33, hips: 38, shoulders: 18, neck: 15, sleeve: 25, bicep: 12.5, wrist: 7, armSpan: 71, torso: 17, inseam: 31, thigh: 22, calf: 15, footLength: 10.5, shoe: 10 },
    women: { height: 64.5, weight: 140, chest: 35, waist: 28, pantWaist: 30, hips: 39, shoulders: 15.5, neck: 13, sleeve: 23, bicep: 11, wrist: 6.2, armSpan: 64.5, torso: 15.5, inseam: 29.5, thigh: 22, calf: 14, footLength: 9.5, shoe: 8 },
  };
  const ORDER = BODY_FIELDS.map(f => f[0]);
  const META = Object.fromEntries(BODY_FIELDS.map(([k, label, kind, hint]) => [k, { label, kind, hint }]));
  let sel = ORDER.find(k => !has(k)) || ORDER[0];

  function has(k) { const v = profile.body[k]; return v !== '' && v != null && !isNaN(v) && +v > 0; }
  const base = () => BASE[profile.body.masc === 'women' ? 'women' : 'men'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ratio of your measurement to typical, exaggerated a little so changes are visible
  function shapeParams() {
    const b = base(), B = profile.body;
    const h = has('height') ? +B.height : b.height;
    // without a girth, lean on weight-for-height to puff or slim the whole figure
    const bmiRatio = has('weight') ? clamp(Math.sqrt(+B.weight / (b.weight * (h / b.height) ** 2)), .8, 1.3) : 1;
    const girth = k => {
      const r = has(k) ? +B[k] / b[k] : bmiRatio;
      return clamp(1 + (r - 1) * 1.5, .7, 1.4);
    };
    const len = k => {
      if (!has(k)) return 1;
      const r = (+B[k] / h) / (b[k] / b.height); // length relative to your height
      return clamp(1 + (r - 1) * 1.6, .8, 1.25);
    };
    let arm = len('sleeve');
    if (has('armSpan')) arm = (arm + clamp(1 + ((+B.armSpan / h) / (b.armSpan / b.height) - 1) * 2.4, .8, 1.25)) / 2;
    return {
      H: clamp(h / b.height, .9, 1.08),
      neck: girth('neck'), shoulders: girth('shoulders'), chest: girth('chest'), waist: girth('waist'),
      pantWaist: girth('pantWaist'), hips: girth('hips'), thigh: girth('thigh'), calf: girth('calf'),
      bicep: girth('bicep'), wrist: girth('wrist'), foot: girth('footLength'),
      torso: len('torso'), inseam: len('inseam'), arm,
    };
  }

  // ---------- geometry ----------
  // A simple mannequin: one smooth torso shape, limbs as tapered capsules with round joints,
  // so shoulders, elbows and knees always connect cleanly whatever the numbers are.
  function geom(p) {
    const feet = 430, H = 404 * p.H, U = H / 400, top = feet - H;
    const fem = profile.body.masc === 'women';
    const headR = 19.5 * U, headCy = top + headR + 1 * U;
    const neckTop = headCy + headR * .72, shoulderY = top + 66 * U;
    const nw = (fem ? 7 : 9) * U * p.neck, sw = (fem ? 38 : 46) * U * p.shoulders;
    const chestY = shoulderY + 32 * U, cw = (fem ? 32 : 36) * U * p.chest;
    const waistY = shoulderY + 96 * U * p.torso, ww = (fem ? 26 : 29.5) * U * p.waist;
    const crotchY = feet - 166 * U * p.inseam;
    const pantY = Math.min(waistY + 14 * U, crotchY - 34 * U), pw = (fem ? 30 : 30) * U * p.pantWaist;
    const hipY = Math.max(pantY + 12 * U, crotchY - 20 * U), hw = (fem ? 35 : 31.5) * U * p.hips;

    // legs
    const thR = 15 * U * p.thigh, kneeR = 8.8 * U * (.6 + .4 * p.thigh), calfR = 9.4 * U * p.calf, ankR = 4.4 * U;
    const legX = Math.max(thR + 1.5 * U, hw - thR * 1.02);
    const kneeY = crotchY + (feet - crotchY) * .48, ankY = feet - 9 * U;
    const leg = s => ({
      hip: [s * legX, hipY + 6 * U], knee: [s * legX * .8, kneeY], calf: [s * legX * .76, kneeY + (ankY - kneeY) * .3], ank: [s * legX * .7, ankY],
    });

    // torso: right half top→bottom, mirrored for the left
    const half = [
      [nw, neckTop], [nw * 1.05, shoulderY - 10 * U], [nw * 2.1, shoulderY - 6 * U], [sw - 9 * U, shoulderY - 3 * U], [sw - .5 * U, shoulderY + 8 * U],
      [Math.max(cw, sw * .86), chestY + 4 * U], [ww, waistY], [(ww + hw) / 2 + 1 * U, (waistY + hipY) / 2], [hw, hipY], [hw * .9, crotchY - 4 * U], [legX * .35, crotchY + 2 * U],
    ];
    const loop = [...half, ...half.map(([x, y]) => [-x, y]).reverse()];

    // arms swing out just enough to clear the chest, waist and hips
    const bR = (fem ? 8.6 : 10.6) * U * p.bicep, eR = (fem ? 6.4 : 7.6) * U * (.55 + .45 * p.bicep), wR = (fem ? 4.2 : 5) * U * p.wrist;
    const jx = sw - 9 * U, jy = shoulderY + 10 * U, armLen = 166 * U * p.arm;
    const clear = (y, w) => Math.atan2(w + bR * .9 + 1 * U - jx, Math.max(1, y - jy));
    const ang = Math.max(.12, clear(chestY + 16 * U, Math.max(cw, sw * .86)), clear(waistY, ww), clear(hipY, hw) * .8);
    const arm = s => {
      const dx = Math.sin(ang) * s, dy = Math.cos(ang), J = [s * jx, jy];
      const at = t => [J[0] + dx * armLen * t, J[1] + dy * armLen * t];
      return { J, at, E: at(.47), W: at(.92), tip: at(1.08) };
    };
    return { U, top, feet, headR, headCy, neckTop, shoulderY, chestY, waistY, pantY, hipY, crotchY, kneeY, ankY, nw, sw, cw, ww, pw, hw,
      thR, kneeR, calfR, ankR, bR, eR, wR, legX, loop, legL: leg(-1), legR: leg(1), armL: arm(-1), armR: arm(1), footR: 6.5 * U * p.foot };
  }

  // closed Catmull-Rom spline → SVG path
  function smooth(pts, t = .5) {
    const n = pts.length, P = i => pts[(i + n) % n];
    let d = `M${P(0)[0].toFixed(1)} ${P(0)[1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      const c1 = [p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3], c2 = [p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3];
      d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + 'Z';
  }
  // tapered capsule between two round joints (drawn as quad + two circles, same fill = seamless)
  const f1 = v => v.toFixed(1);
  function capsule(a, ra, b, rb) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    return `<path class="fig" d="M${f1(a[0] + nx * ra)} ${f1(a[1] + ny * ra)}L${f1(b[0] + nx * rb)} ${f1(b[1] + ny * rb)}L${f1(b[0] - nx * rb)} ${f1(b[1] - ny * rb)}L${f1(a[0] - nx * ra)} ${f1(a[1] - ny * ra)}Z"/>`
      + `<circle class="fig" cx="${f1(a[0])}" cy="${f1(a[1])}" r="${f1(ra)}"/><circle class="fig" cx="${f1(b[0])}" cy="${f1(b[1])}" r="${f1(rb)}"/>`;
  }
  function figureMarkup(g) {
    const U = g.U, out = [];
    for (const lg of [g.legL, g.legR]) {
      out.push(capsule(lg.hip, g.thR, lg.knee, g.kneeR), capsule(lg.knee, g.kneeR, lg.calf, g.calfR), capsule(lg.calf, g.calfR, lg.ank, g.ankR));
      const s = Math.sign(lg.ank[0]);
      out.push(`<ellipse class="fig" cx="${f1(lg.ank[0] + s * 2 * U)}" cy="${f1(g.feet - 3 * U)}" rx="${f1(g.footR)}" ry="${f1(3.6 * U)}"/>`);
    }
    for (const a of [g.armL, g.armR]) {
      out.push(capsule(a.J, g.bR, a.E, g.eR), capsule(a.E, g.eR, a.W, g.wR), capsule(a.W, g.wR, a.tip, 3.6 * U));
    }
    out.push(`<path class="fig" d="${smooth(g.loop, .5)}"/>`);
    out.push(`<circle class="fig" cx="0" cy="${f1(g.headCy)}" r="${f1(g.headR)}"/>`);
    return out.join('');
  }

  // where each dot sits, and the guide drawn when it's selected
  function anchors(g) {
    const U = g.U, ell = (y, w) => ({ type: 'ring', y, w: w + 3 * U });
    const hx = g.armL.tip[0] - 12 * U;
    return {
      height: { at: [0, g.top + 4 * U], guide: { type: 'line', pts: [[hx, g.top], [hx, g.feet]] } },
      weight: { at: [0, g.feet + 10], guide: { type: 'line', pts: [[-g.legX - 14 * U, g.feet + 4], [g.legX + 14 * U, g.feet + 4]] } },
      neck: { at: [0, (g.neckTop + g.shoulderY) / 2 - 2 * U], guide: ell((g.neckTop + g.shoulderY) / 2 - 2 * U, g.nw) },
      shoulders: { at: [g.sw - 9 * U, g.shoulderY - 2 * U], guide: { type: 'line', pts: [[-g.sw + 1 * U, g.shoulderY - 1 * U], [g.sw - 1 * U, g.shoulderY - 1 * U]] } },
      chest: { at: [0, g.chestY + 2 * U], guide: ell(g.chestY + 2 * U, Math.max(g.cw, g.sw * .86)) },
      torso: { at: [-Math.max(g.cw, g.sw * .86) * .55, (g.chestY + g.waistY) / 2], guide: { type: 'line', pts: [[-g.nw * 1.6, g.shoulderY - 6 * U], [-g.ww * .6, g.waistY]] } },
      waist: { at: [0, g.waistY], guide: ell(g.waistY, g.ww) },
      pantWaist: { at: [0, g.pantY + 1 * U], guide: ell(g.pantY + 1 * U, g.pw) },
      hips: { at: [0, g.hipY + 4 * U], guide: ell(g.hipY + 4 * U, g.hw) },
      sleeve: { at: g.armL.at(.45), guide: { type: 'line', pts: [g.armL.J, g.armL.W] } },
      bicep: { at: g.armR.at(.2), guide: { type: 'ringAt', c: g.armR.at(.2), w: g.bR + 3 * U } },
      wrist: { at: g.armR.W, guide: { type: 'ringAt', c: g.armR.W, w: g.wR + 3 * U } },
      armSpan: { at: g.armL.tip, guide: { type: 'line', pts: [g.armL.tip, g.armL.J, g.armR.J, g.armR.tip] } },
      inseam: { at: [-g.legX * .5, (g.crotchY + g.kneeY) / 2 + 6 * U], guide: { type: 'line', pts: [[-1.5 * U, g.crotchY + 4 * U], [g.legL.ank[0] + g.ankR, g.ankY]] } },
      thigh: { at: [g.legX, g.hipY + 22 * U], guide: { type: 'ringAt', c: [g.legX, g.hipY + 22 * U], w: g.thR + 3 * U } },
      calf: { at: g.legR.calf, guide: { type: 'ringAt', c: g.legR.calf, w: g.calfR + 3 * U } },
      footLength: { at: [g.legL.ank[0] - 2 * U, g.feet - 3 * U], guide: { type: 'line', pts: [[g.legL.ank[0] - 2 * U - g.footR, g.feet + 3 * U], [g.legL.ank[0] - 2 * U + g.footR, g.feet + 3 * U]] } },
      shoe: { at: [g.legR.ank[0] + 2 * U, g.feet - 3 * U], guide: { type: 'glow' } },
    };
  }

  // ---------- render ----------
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  svg.innerHTML = '';
  svg.setAttribute('viewBox', '-6 0 252 448');
  const root = el('g', { transform: 'translate(120 0)' }, svg);
  const shape = el('g', {}, root);
  const guides = el('g', { class: 'fig-guide' }, root), dots = el('g', {}, root);

  let cur = null, target = shapeParams(), raf = 0;
  function draw(p) {
    const g = geom(p);
    shape.innerHTML = figureMarkup(g);
    const A = anchors(g);
    // guide for the selected measurement
    guides.innerHTML = '';
    const gd = A[sel].guide;
    if (gd.type === 'ring') el('ellipse', { cx: 0, cy: gd.y, rx: gd.w, ry: 4 * g.U }, guides);
    if (gd.type === 'ringAt') el('ellipse', { cx: gd.c[0], cy: gd.c[1], rx: gd.w, ry: 3.2 * g.U }, guides);
    if (gd.type === 'line') el('polyline', { points: gd.pts.map(q => q.join(',')).join(' ') }, guides);
    if (gd.type === 'glow') el('circle', { cx: A[sel].at[0], cy: A[sel].at[1], r: 13, class: 'glow' }, guides);
    // dots
    dots.innerHTML = '';
    for (const k of ORDER) {
      const [x, y] = A[k].at, done = has(k), on = k === sel;
      const d = el('g', { class: `dot${done ? ' done' : ''}${on ? ' on' : ''}`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, 'data-k': k, tabindex: 0, role: 'button', 'aria-label': `${META[k].label}${done ? ', filled in' : ''}` }, dots);
      el('circle', { r: 10, class: 'hit' }, d);
      if (on) el('circle', { r: 8.5, class: 'halo' }, d);
      el('circle', { r: done ? 5.8 : 4.2, class: 'pt' }, d);
      if (done) el('path', { d: 'M-2.6 0.2 L-0.8 2 L2.8 -1.9', class: 'tick' }, d);
    }
  }
  function animate() {
    cancelAnimationFrame(raf);
    const step = () => {
      let moving = false;
      for (const k in target) { const dv = target[k] - cur[k]; if (Math.abs(dv) > .001) { cur[k] += dv * .2; moving = true; } else cur[k] = target[k]; }
      draw(cur);
      if (moving) raf = requestAnimationFrame(step);
    };
    step();
  }

  // ---------- detail panel ----------
  const $id = id => document.getElementById(id);
  const input = $id('bmapInput');
  function fmtVal(k) {
    if (!has(k)) return '';
    const v = toDisplay(+profile.body[k], META[k].kind);
    return (+(+v).toFixed(1)).toString();
  }
  function renderDetail() {
    const m = META[sel], i = ORDER.indexOf(sel);
    $id('bmapLabel').textContent = m.label;
    $id('bmapHint').textContent = m.hint;
    $id('bmapUnit').textContent = unitOf(m.kind);
    $id('bmapPos').textContent = `${i + 1} of ${ORDER.length}`;
    if (document.activeElement !== input) input.value = fmtVal(sel);
    $id('bmapPrev').disabled = i === 0;
    $id('bmapNext').textContent = i === ORDER.length - 1 ? 'Done ✓' : 'Next →';
    const n = ORDER.filter(has).length;
    $id('bmapCount').textContent = `${n} of ${ORDER.length} measured`;
    $id('bmapChips').innerHTML = ORDER.map(k => `<button type="button" data-k="${k}" class="${has(k) ? 'done' : ''}${k === sel ? ' on' : ''}">${has(k) ? '✓ ' : ''}${META[k].label.replace(/ \(.*\)/, '')}${has(k) ? ` <b>${fmtVal(k)}</b>` : ''}</button>`).join('');
  }
  function select(k, focus) {
    sel = k; renderDetail(); input.value = fmtVal(k); draw(cur);
    if (focus) input.focus({ preventScroll: true });
  }
  function refresh() { target = shapeParams(); if (!cur) cur = { ...target }; renderDetail(); animate(); }
  window.bodyMapRefresh = refresh;

  input.addEventListener('input', () => {
    input.value = input.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
    const v = input.value === '' ? '' : fromDisplay(input.value, META[sel].kind);
    profile.body[sel] = v === '' || isNaN(v) ? '' : v;
    store.set('profile', profile);
    refresh();
  });
  const go = d => { const i = ORDER.indexOf(sel) + d; if (i >= 0 && i < ORDER.length) select(ORDER[i], true); };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(1); } });
  $id('bmapPrev').onclick = () => go(-1);
  $id('bmapNext').onclick = () => { const i = ORDER.indexOf(sel); if (i === ORDER.length - 1) { const nx = ORDER.find(k => !has(k)); if (nx) select(nx, true); } else go(1); };
  $id('bmapChips').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) select(b.dataset.k, true); });
  svg.addEventListener('click', e => { const d = e.target.closest('.dot'); if (d) select(d.dataset.k, true); });
  svg.addEventListener('keydown', e => { const d = e.target.closest('.dot'); if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(d.dataset.k, true); } });

  refresh();

  // ================= Detect your colors =================
  const stage = $id('cpStage'), cv = $id('selfieCanvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const pins = [...stage.querySelectorAll('.cp-pin')];
  const pos = { skin: [.5, .6], hair: [.5, .1], eye: [.42, .45] };
  let eyeR = 3; // iris radius in px: sampling that disc and dropping the darkest/brightest quarter leaves the iris

  function load(file) {
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 900 / Math.max(img.width, img.height));
      cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
      cx.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(img.src);
      $id('cpEmpty').hidden = true; stage.hidden = false; $id('cpAgain').hidden = false;
      const found = detect();
      $id('cpHint').textContent = found ? 'Picked from your photo. Drag a pin if one is off.' : "Couldn't find a face clearly. Drag the pins onto your skin, hair and eyes.";
      for (const k of ['skin', 'hair', 'eye']) apply(k);
    };
    img.src = URL.createObjectURL(file);
  }
  $id('selfie').onchange = e => load(e.target.files[0]);
  $id('selfie2').onchange = e => load(e.target.files[0]);

  function sample(fx, fy, r) {
    const x = Math.round(fx * cv.width), y = Math.round(fy * cv.height); r = r || Math.max(2, Math.round(cv.width / 120));
    const x0 = clamp(x - r, 0, cv.width - 1), y0 = clamp(y - r, 0, cv.height - 1);
    const d = cx.getImageData(x0, y0, Math.min(2 * r + 1, cv.width - x0), Math.min(2 * r + 1, cv.height - y0)).data;
    // median-ish: average the middle half by brightness, so a stray highlight or pupil doesn't skew it
    const px = []; for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
    px.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    const mid = px.slice(Math.floor(px.length * .25), Math.ceil(px.length * .75)) || px;
    return [0, 1, 2].map(c => mid.reduce((s, p) => s + p[c], 0) / mid.length);
  }
  function apply(k) {
    const [fx, fy] = pos[k], pin = pins.find(p => p.dataset.k === k);
    pin.style.left = fx * 100 + '%'; pin.style.top = fy * 100 + '%';
    const hex = FM.rgbToHex(sample(fx, fy, k === 'eye' ? eyeR : 0));
    pin.style.background = hex; $id(k).value = hex;
    $id(k).dispatchEvent(new Event('change', { bubbles: true }));
  }

  // skin = YCbCr skin-tone pixels; face box from where they cluster; hair just above it; eyes ~42% down the face
  function detect() {
    const W = cv.width, H = cv.height, d = cx.getImageData(0, 0, W, H).data, st = Math.max(1, Math.floor(W / 160));
    const isSkin = (r, g, b) => { const y = .299 * r + .587 * g + .114 * b, cb = 128 - .1687 * r - .3313 * g + .5 * b, cr = 128 + .5 * r - .4187 * g - .0813 * b; return y > 45 && cr > 135 && cr < 180 && cb > 80 && cb < 135 && r > g; };
    const cols = new Float32Array(W), rows = new Float32Array(H); let n = 0;
    for (let y = 0; y < H; y += st) for (let x = 0; x < W; x += st) { const i = (y * W + x) * 4; if (isSkin(d[i], d[i + 1], d[i + 2])) { cols[x]++; rows[y]++; n++; } }
    if (n < 30) { eyeR = Math.max(2, Math.round(W / 60)); pos.skin = [.5, .55]; pos.hair = [.5, .12]; pos.eye = [.42, .42]; return false; }
    // face box: the span of columns/rows holding most skin, trimmed of stray pixels (neck/hands)
    const span = (arr, len, frac) => { const max = Math.max(...arr); let a = 0, b = len - 1; while (a < len && arr[a] < max * frac) a++; while (b > a && arr[b] < max * frac) b--; return [a, b]; };
    const [fx0, fx1] = span(cols, W, .35);
    // rows: only count skin inside the face columns
    const rows2 = new Float32Array(H);
    for (let y = 0; y < H; y += st) for (let x = fx0; x <= fx1; x += st) { const i = (y * W + x) * 4; if (isSkin(d[i], d[i + 1], d[i + 2])) rows2[y]++; }
    let [fy0, fy1] = span(rows2, H, .3);
    const fw = fx1 - fx0; fy1 = Math.min(fy1, fy0 + fw * 1.45); // stop at the chin, not the neck
    const fh = fy1 - fy0;
    // skin: the cheek, avoiding the nose highlight
    pos.skin = [(fx0 + fw * .3) / W, (fy0 + fh * .62) / H];
    // eye: darkest spot in the left-eye zone
    let best = 1e9, ex = fx0 + fw * .32, ey = fy0 + fh * .42;
    for (let y = Math.round(fy0 + fh * .3); y < fy0 + fh * .52; y++) for (let x = Math.round(fx0 + fw * .18); x < fx0 + fw * .45; x++) {
      const i = (y * W + x) * 4, l = d[i] + d[i + 1] + d[i + 2]; if (l < best) { best = l; ex = x; ey = y; }
    }
    eyeR = Math.max(2, Math.round(fw * .045)); pos.eye = [ex / W, ey / H];
    // hair: just above the hairline (first non-skin row above the face), falling back to the top of the face
    let hy = fy0 - fh * .08;
    for (let y = Math.round(fy0 + fh * .1); y > 0; y--) { const i = (y * W + Math.round(fx0 + fw * .5)) * 4; if (!isSkin(d[i], d[i + 1], d[i + 2])) { hy = y - fh * .06; break; } }
    pos.hair = [(fx0 + fw * .5) / W, clamp(hy, 2, H - 2) / H];
    return true;
  }

  // drag pins to correct them
  pins.forEach(pin => {
    pin.addEventListener('pointerdown', e => {
      e.preventDefault(); pin.setPointerCapture(e.pointerId); pin.classList.add('drag');
      const move = ev => {
        const r = cv.getBoundingClientRect();
        pos[pin.dataset.k] = [clamp((ev.clientX - r.left) / r.width, 0, 1), clamp((ev.clientY - r.top) / r.height, 0, 1)];
        apply(pin.dataset.k);
      };
      const up = () => { pin.classList.remove('drag'); pin.removeEventListener('pointermove', move); pin.removeEventListener('pointerup', up); };
      pin.addEventListener('pointermove', move); pin.addEventListener('pointerup', up);
    });
  });
  // tapping the photo moves the nearest pin there
  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    const k = Object.keys(pos).sort((a, b) => Math.hypot(pos[a][0] - fx, pos[a][1] - fy) - Math.hypot(pos[b][0] - fx, pos[b][1] - fy))[0];
    pos[k] = [fx, fy]; apply(k);
  });
})();
