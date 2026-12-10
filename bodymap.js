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
  // A classic flat silhouette (head, collar, square shoulders, arms ending at the hips, straight legs),
  // drawn in a 120×260 design grid and scaled up. Each measurement nudges its part of the outline.
  function geom(p) {
    const fem = profile.body.masc === 'women';
    const k = 1.66 * p.H, y0 = 444 - 250 * k, U = k / 1.66;
    const T = ([x, y]) => [x * k, y0 + y * k];
    const soft = v => 1 + (v - 1) * .8; // keep the silhouette's character even at the extremes

    const sh = 36 * soft(p.shoulders) * (fem ? .9 : 1);           // shoulder tip
    const cw = 26 * soft(p.chest);                                 // armpit / chest
    const wy = 58 + 46 * p.torso, ww = 24.5 * soft(p.waist) * (fem ? .94 : 1);
    const hy = Math.max(wy + 18, 128 - (104 - wy) * .3), hw = 24 * soft(p.hips) * (fem ? 1.08 : 1);
    const py = (wy + hy) / 2, pw = clamp(24.25 * soft(p.pantWaist), Math.min(ww, hw) * .98, Math.max(ww, hw) * 1.02); // stays between waist and hips
    const cy = 250 - 100 * p.inseam;                               // crotch
    const thY = cy + 14, thO = Math.max(hw, 25.3 * soft(p.thigh));
    const caY = cy + (250 - cy) * .65, caO = 26.6 * (1 + (soft(p.calf) - 1) * .7);
    const fo = 28 * (1 + (p.foot - 1) * .5), fi = 6;
    const neck = 15 * (1 + (p.neck - 1) * .6);
    // arms: hang from the shoulder tip to about hip height; pushed out if the chest gets wider
    const push = Math.max(0, Math.max(cw, ww * 1.08, hw * 1.04) - 26), hy2 = 58 + 62 * p.arm;
    const ho = sh + 8 + push, hi = ho - 10 * (1 + (p.wrist - 1) * .6);
    const biY = 80, biO = sh + push + (ho - sh - push) * ((biY - 58) / (hy2 - 58)) + 4 * (soft(p.bicep) - 1);
    const right = [[neck, 46], [sh, 58], [biO, biY], [ho, hy2], [hi, hy2 + 2], [cw, 74], [ww, wy], [pw, py], [hw, hy], [thO, thY], [caO, caY], [fo, 250], [fi, 250], [0, cy]];
    const left = right.slice(0, -1).map(([x, y]) => [-x, y]).reverse();
    const outline = [...right, ...left].map(T);
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const armR = { J: T([sh, 58]), at: t => T(lerp([sh - 4, 62], [(ho + hi) / 2, hy2], t)), tip: T([(ho + hi) / 2, hy2 + 1]) };
    const armL = { J: T([-sh, 58]), at: t => T(lerp([-(sh - 4), 62], [-(ho + hi) / 2, hy2], t)), tip: T([-(ho + hi) / 2, hy2 + 1]) };
    return {
      U, k, T, outline, head: { c: T([0, 24]), r: 15 * k }, collar: { l: T([-neck, 46]), c: T([0, 52]), r: T([neck, 46]) },
      top: y0 + 9 * k, feet: y0 + 250 * k, sh, cw, ww, pw, hw, wy, py, hy, cy, thY, thO, caY, caO, fo, neck, armL, armR, hy2,
    };
  }

  const f1 = v => v.toFixed(1);
  function figureMarkup(g) {
    const o = g.outline, c = g.collar;
    // collar is a gentle curve between the two neck points, the rest straight lines
    let d = `M${f1(o[0][0])} ${f1(o[0][1])}`;
    for (let i = 1; i < o.length; i++) d += `L${f1(o[i][0])} ${f1(o[i][1])}`;
    d += `L${f1(c.l[0])} ${f1(c.l[1])}Q${f1(c.c[0])} ${f1(c.c[1])} ${f1(c.r[0])} ${f1(c.r[1])}Z`;
    return `<path class="fig" d="${d}"/><circle class="fig" cx="${f1(g.head.c[0])}" cy="${f1(g.head.c[1])}" r="${f1(g.head.r)}"/>`;
  }

  // where each dot sits, and the guide drawn when it's selected
  function anchors(g) {
    const T = g.T, k = g.k, U = g.U;
    const ring = (y, w) => ({ type: 'ring', y: T([0, y])[1], w: w * k + 3 });
    const ringAt = (pt, w) => ({ type: 'ringAt', c: T(pt), w: w * k + 3 });
    const hx = -(g.sh + 24) * k;
    return {
      height: { at: T([0, 11]), guide: { type: 'line', pts: [[hx, g.top], [hx, g.feet]] } },
      weight: { at: T([0, 259]), guide: { type: 'line', pts: [T([-34, 255]), T([34, 255])] } },
      neck: { at: T([0, 43]), guide: ring(43, g.neck * .75) },
      shoulders: { at: T([g.sh * .62, 55]), guide: { type: 'line', pts: [T([-g.sh, 56]), T([g.sh, 56])] } },
      chest: { at: T([0, 78]), guide: ring(78, g.cw) },
      torso: { at: T([-g.cw * .55, (62 + g.wy) / 2 + 2]), guide: { type: 'line', pts: [T([-g.neck * .9, 50]), T([-g.ww * .55, g.wy])] } },
      waist: { at: T([0, g.wy]), guide: ring(g.wy, g.ww) },
      pantWaist: { at: T([0, g.py]), guide: ring(g.py, g.pw) },
      hips: { at: T([0, g.hy]), guide: ring(g.hy, g.hw) },
      sleeve: { at: g.armL.at(.5), guide: { type: 'line', pts: [g.armL.J, g.armL.tip] } },
      bicep: { at: g.armR.at(.28), guide: { type: 'ringAt', c: g.armR.at(.28), w: 7 * k } },
      wrist: { at: g.armR.at(.86), guide: { type: 'ringAt', c: g.armR.at(.86), w: 6 * k } },
      armSpan: { at: g.armL.tip, guide: { type: 'line', pts: [g.armL.tip, g.armL.J, g.armR.J, g.armR.tip] } },
      inseam: { at: T([-6, g.cy + (250 - g.cy) * .42]), guide: { type: 'line', pts: [T([-1, g.cy + 2]), T([-6, 248])] } },
      thigh: { at: T([g.thO * .52, g.thY]), guide: ringAt([g.thO * .52, g.thY], g.thO * .5) },
      calf: { at: T([g.caO * .6, g.caY]), guide: ringAt([g.caO * .6, g.caY], g.caO * .42) },
      footLength: { at: T([-(g.fo + 6) / 2, 245]), guide: { type: 'line', pts: [T([-g.fo, 253]), T([-6, 253])] } },
      shoe: { at: T([(g.fo + 6) / 2, 245]), guide: { type: 'glow' } },
    };
  }

  // ---------- render ----------
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  svg.innerHTML = '';
  svg.setAttribute('viewBox', '-6 0 252 470');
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
