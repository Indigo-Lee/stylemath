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
      return clamp(1 + (r - 1) * 1.7, .6, 1.6);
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
  function geom(p) {
    const feet = 428, H = 400 * p.H, U = H / 400, top = feet - H;
    const headR = 23 * U, headCy = top + headR;
    const shoulderY = top + 70 * U, neckTop = headCy + headR - 6 * U;
    const nw = 8 * U * p.neck, sw = 44 * U * p.shoulders;
    const chestY = shoulderY + 30 * U, cw = 36 * U * p.chest;
    const waistY = shoulderY + 76 * U * p.torso, ww = 29 * U * p.waist;
    const crotchY = feet - 176 * U * p.inseam;
    const pantY = Math.min(waistY + 18 * U, crotchY - 34 * U), pw = 31 * U * p.pantWaist;
    const hipY = Math.max(pantY + 12 * U, crotchY - 18 * U), hw = 36 * U * p.hips;
    const tw = 28 * U * p.thigh, kneeY = crotchY + (feet - crotchY) * .47, calfY = kneeY + (feet - crotchY) * .17, ankY = feet - 12 * U;
    const legC = 2.5 * U + tw / 2; // leg centerline at the top
    const kw = 16 * U * (.5 + .5 * p.thigh), cfw = 19 * U * p.calf, aw = 8 * U;
    const kc = legC * .92, cc = legC * .86, ac = legC * .8;
    const torsoPts = s => [
      [s * nw, neckTop + 4 * U], [s * nw * 1.15, shoulderY - 8 * U], [s * sw, shoulderY + 2 * U], [s * Math.max(cw, sw * .92), chestY],
      [s * ww, waistY], [s * pw, pantY], [s * hw, hipY],
      [s * (legC + tw / 2), crotchY + 14 * U], [s * (kc + kw / 2), kneeY], [s * (cc + cfw / 2), calfY], [s * (ac + aw / 2), ankY],
      [s * (ac + aw / 2 + 2 * U), feet], [s * (ac - aw / 2 - 1 * U), feet],
      [s * (ac - aw / 2), ankY], [s * (cc - cfw / 2), calfY], [s * (kc - kw / 2), kneeY], [s * Math.max(2.5 * U, legC - tw / 2), crotchY + 14 * U],
    ];
    const R = torsoPts(1), L = torsoPts(-1).reverse();
    // walk: right side top→foot→inner leg, crotch, left inner leg→foot→left side top
    const loop = [...R, [0, crotchY + 2 * U], ...L];
    // arms hang slightly out from the shoulder
    const armLen = 172 * U * p.arm;
    // swing the arms out far enough to clear the chest and hips, however wide they get
    const clear = (y, w) => Math.atan2(w + 11 * U - (sw - 6 * U), Math.max(1, y - shoulderY));
    const ang = Math.max(.17, clear(chestY + 14 * U, Math.max(cw, sw * .92)), clear(waistY, ww), clear(hipY, hw) * .95);
    const arm = s => {
      const sx = s * (sw - 6 * U), sy = shoulderY + 6 * U, dx = Math.sin(ang) * s, dy = Math.cos(ang);
      const bw = 9 * U * p.bicep, ew = 6.5 * U * (.5 + .5 * p.bicep), wrw = 4.2 * U * p.wrist;
      const pts = (side) => [[0, 10 * U * Math.max(1, p.shoulders * .9)], [.22, bw], [.5, ew], [.88, wrw], [1, 5.5 * U], [1.12, 5 * U], [1.2, 2 * U]]
        .map(([t, w]) => [sx + dx * armLen * t + side * dy * w, sy + dy * armLen * t - side * dx * w]);
      const outer = pts(s > 0 ? 1 : -1), inner = pts(s > 0 ? -1 : 1).reverse();
      return { path: [...outer, ...inner], shoulder: [sx, sy], at: t => [sx + dx * armLen * t, sy + dy * armLen * t] };
    };
    return { U, top, feet, headR, headCy, neckTop, shoulderY, chestY, waistY, pantY, hipY, crotchY, kneeY, calfY, ankY, nw, sw, cw, ww, pw, hw, tw, legC, cfw, cc, ac, loop, armR: arm(1), armL: arm(-1) };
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

  // where each dot sits, and the guide drawn when it's selected
  function anchors(g) {
    const U = g.U, ell = (y, w) => ({ type: 'ring', y, w: w + 3 * U });
    const legR = g.legC, foot = g.feet - 4 * U;
    return {
      height: { at: [0, g.top + 3 * U], guide: { type: 'line', pts: [[g.armL.at(1.2)[0] - 14 * U, g.top], [g.armL.at(1.2)[0] - 14 * U, g.feet]] } },
      weight: { at: [-g.ww * .5, (g.chestY + g.waistY) / 2 + 6 * U], guide: { type: 'glow' } },
      neck: { at: [0, (g.neckTop + g.shoulderY) / 2 - 2 * U], guide: ell((g.neckTop + g.shoulderY) / 2 - 2 * U, g.nw) },
      shoulders: { at: [g.sw * .62, g.shoulderY + 1 * U], guide: { type: 'line', pts: [[-g.sw, g.shoulderY + 2 * U], [g.sw, g.shoulderY + 2 * U]] } },
      chest: { at: [0, g.chestY], guide: ell(g.chestY, Math.max(g.cw, g.sw * .92)) },
      waist: { at: [0, g.waistY], guide: ell(g.waistY, g.ww) },
      pantWaist: { at: [0, g.pantY + 2 * U], guide: ell(g.pantY + 2 * U, g.pw) },
      hips: { at: [g.hw * .5, g.hipY + 4 * U], guide: ell(g.hipY + 4 * U, g.hw) },
      torso: { at: [-g.cw * .5, (g.shoulderY + g.waistY) / 2 - 8 * U], guide: { type: 'line', pts: [[-g.nw * 1.6, g.shoulderY - 4 * U], [-g.cw * .5, g.waistY]], ticks: true } },
      sleeve: { at: g.armL.at(.5), guide: { type: 'line', pts: [g.armL.at(0), g.armL.at(1)], ticks: true } },
      bicep: { at: g.armR.at(.24), guide: { type: 'ringAt', c: g.armR.at(.24), w: 11 * U } },
      wrist: { at: g.armR.at(.9), guide: { type: 'ringAt', c: g.armR.at(.9), w: 7 * U } },
      armSpan: { at: g.armL.at(1.2), guide: { type: 'line', pts: [g.armL.at(1.2), g.armL.at(0), g.armR.at(0), g.armR.at(1.2)], ticks: true } },
      inseam: { at: [-(g.legC - g.tw / 2) - 4 * U, (g.crotchY + g.kneeY) / 2 + 14 * U], guide: { type: 'line', pts: [[-2 * U, g.crotchY + 6 * U], [-(g.ac - 4 * U), g.ankY]], ticks: true } },
      thigh: { at: [legR, g.crotchY + 18 * U], guide: { type: 'ringAt', c: [legR, g.crotchY + 18 * U], w: g.tw / 2 + 3 * U } },
      calf: { at: [g.cc, g.calfY], guide: { type: 'ringAt', c: [g.cc, g.calfY], w: g.cfw / 2 + 3 * U } },
      footLength: { at: [-g.ac - 3 * U, foot], guide: { type: 'line', pts: [[-g.ac - 12 * U, g.feet + 4 * U], [-g.ac + 8 * U, g.feet + 4 * U]] } },
      shoe: { at: [g.ac + 3 * U, foot], guide: { type: 'glow' } },
    };
  }

  // ---------- render ----------
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  svg.innerHTML = '';
  const root = el('g', { transform: 'translate(120 0)' }, svg);
  const shape = el('g', {}, root);
  const head = el('circle', { class: 'fig' }, shape), neckEl = el('path', { class: 'fig' }, shape);
  const torso = el('path', { class: 'fig' }, shape), armL = el('path', { class: 'fig arm' }, shape), armR = el('path', { class: 'fig arm' }, shape);
  const guides = el('g', { class: 'fig-guide' }, root), dots = el('g', {}, root);

  let cur = null, target = shapeParams(), raf = 0;
  function draw(p) {
    const g = geom(p);
    head.setAttribute('cx', 0); head.setAttribute('cy', g.headCy); head.setAttribute('r', g.headR);
    neckEl.setAttribute('d', `M${-g.nw} ${g.headCy}L${g.nw} ${g.headCy}L${g.nw * 1.15} ${g.shoulderY}L${-g.nw * 1.15} ${g.shoulderY}Z`);
    torso.setAttribute('d', smooth(g.loop, .55));
    armL.setAttribute('d', smooth(g.armL.path, .6)); armR.setAttribute('d', smooth(g.armR.path, .6));
    const A = anchors(g);
    // guide for the selected measurement
    guides.innerHTML = '';
    const gd = A[sel].guide;
    if (gd.type === 'ring') el('ellipse', { cx: 0, cy: gd.y, rx: gd.w, ry: 4 * g.U }, guides);
    if (gd.type === 'ringAt') el('ellipse', { cx: gd.c[0], cy: gd.c[1], rx: gd.w, ry: 3.2 * g.U }, guides);
    if (gd.type === 'line') el('polyline', { points: gd.pts.map(q => q.join(',')).join(' ') }, guides);
    if (gd.type === 'glow') el('circle', { cx: A[sel].at[0], cy: A[sel].at[1], r: 14, class: 'glow' }, guides);
    // dots
    dots.innerHTML = '';
    for (const k of ORDER) {
      const [x, y] = A[k].at, done = has(k), on = k === sel;
      const d = el('g', { class: `dot${done ? ' done' : ''}${on ? ' on' : ''}`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, 'data-k': k, tabindex: 0, role: 'button', 'aria-label': `${META[k].label}${done ? ', filled in' : ''}` }, dots);
      el('circle', { r: 11, class: 'hit' }, d);
      if (on) el('circle', { r: 9, class: 'halo' }, d);
      el('circle', { r: done ? 6.2 : 4.6, class: 'pt' }, d);
      if (done) el('path', { d: 'M-2.8 0.2 L-0.8 2.2 L3 -2', class: 'tick' }, d);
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
