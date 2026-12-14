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

  const HMIN = 59, HMAX = 89; // height range in inches: 4'11" to 7'5"
  const LIMITS = { height: [HMIN, HMAX], weight: [80, 400] };
  function has(k) { const v = profile.body[k]; return v !== '' && v != null && !isNaN(v) && +v > 0; }
  const base = () => BASE[profile.body.masc === 'women' ? 'women' : 'men'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ratio of your measurement to typical, exaggerated a little so changes are visible
  function shapeParams() {
    const b = base(), B = profile.body;
    const h = has('height') ? +B.height : b.height;
    // without a girth, lean on weight-for-height to puff or slim the whole figure
    const bmiRatio = has('weight') ? clamp(Math.sqrt(+B.weight / (b.weight * (h / b.height) ** 2)), .8, 1.3) : 1;
    // build fills in girths you haven't measured: muscle goes to shoulders, chest, arms, neck and legs
    const UPPER = ['shoulders', 'chest', 'bicep', 'neck'], LEGS = ['thigh', 'calf'];
    const bm = k => ({
      slim: .93,
      athletic: UPPER.includes(k) ? 1.05 : LEGS.includes(k) ? 1.03 : 1,
      muscular: UPPER.includes(k) ? 1.12 : LEGS.includes(k) ? 1.07 : k === 'waist' || k === 'pantWaist' ? 1.01 : 1,
      broad: k === 'waist' || k === 'pantWaist' ? 1.12 : 1.07,
    }[B.build] || 1);
    const girth = k => {
      const r = has(k) ? +B[k] / b[k] : bmiRatio * bm(k);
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
      // 7'5" fills the frame; shorter people get visibly shorter (softened a little so 4'11" still reads clearly)
      H: 1.07 * (clamp(h, HMIN, HMAX) / HMAX) ** .8,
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

  // where each dot sits, and the guide drawn when it's selected.
  // Dots sit on the side their label lives on, so the leader lines never cross the body.
  function anchors(g) {
    const T = g.T, k = g.k;
    const ring = (y, w) => ({ type: 'ring', y: T([0, y])[1], w: w * k + 3 });
    const ringAt = (pt, w) => ({ type: 'ringAt', c: T(pt), w: w * k + 3 });
    const hx = -(g.sh + 24) * k;
    return {
      height: { at: T([-4, 12]), guide: { type: 'line', pts: [[hx, g.top], [hx, g.feet]] } },
      neck: { at: T([-g.neck * .45, 43]), guide: ring(43, g.neck * .75) },
      chest: { at: T([-g.cw * .42, 78]), guide: ring(78, g.cw) },
      torso: { at: T([-g.cw * .6, (62 + g.wy) / 2 + 4]), guide: { type: 'line', pts: [T([-g.neck * .9, 50]), T([-g.ww * .6, g.wy])] } },
      sleeve: { at: g.armL.at(.5), guide: { type: 'line', pts: [g.armL.J, g.armL.tip] } },
      armSpan: { at: g.armL.tip, guide: { type: 'line', pts: [g.armL.tip, g.armL.J, g.armR.J, g.armR.tip] } },
      inseam: { at: T([-6, g.cy + (250 - g.cy) * .42]), guide: { type: 'line', pts: [T([-1, g.cy + 2]), T([-6, 248])] } },
      footLength: { at: T([-(g.fo + 6) / 2, 245]), guide: { type: 'line', pts: [T([-g.fo, 253]), T([-6, 253])] } },
      weight: { at: T([-3, 259]), guide: { type: 'line', pts: [T([-34, 255]), T([34, 255])] } },
      shoulders: { at: T([g.sh * .62, 55]), guide: { type: 'line', pts: [T([-g.sh, 56]), T([g.sh, 56])] } },
      bicep: { at: g.armR.at(.28), guide: { type: 'ringAt', c: g.armR.at(.28), w: 7 * k } },
      waist: { at: T([g.ww * .45, g.wy]), guide: ring(g.wy, g.ww) },
      wrist: { at: g.armR.at(.86), guide: { type: 'ringAt', c: g.armR.at(.86), w: 6 * k } },
      pantWaist: { at: T([g.pw * .45, g.py]), guide: ring(g.py, g.pw) },
      hips: { at: T([g.hw * .45, g.hy]), guide: ring(g.hy, g.hw) },
      thigh: { at: T([g.thO * .52, g.thY]), guide: ringAt([g.thO * .52, g.thY], g.thO * .5) },
      calf: { at: T([g.caO * .6, g.caY]), guide: ringAt([g.caO * .6, g.caY], g.caO * .42) },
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
    guides.innerHTML = '';
    const gd = A[sel].guide;
    if (gd.type === 'ring') el('ellipse', { cx: 0, cy: gd.y, rx: gd.w, ry: 4 * g.U }, guides);
    if (gd.type === 'ringAt') el('ellipse', { cx: gd.c[0], cy: gd.c[1], rx: gd.w, ry: 3.2 * g.U }, guides);
    if (gd.type === 'line') el('polyline', { points: gd.pts.map(q => q.join(',')).join(' ') }, guides);
    if (gd.type === 'glow') el('circle', { cx: A[sel].at[0], cy: A[sel].at[1], r: 13, class: 'glow' }, guides);
    dots.innerHTML = '';
    for (const k of ORDER) {
      const [x, y] = A[k].at, done = has(k), on = k === sel;
      const d = el('g', { class: `dot${done ? ' done' : ''}${on ? ' on' : ''}`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, 'data-k': k }, dots);
      el('circle', { r: 9, class: 'hit' }, d);
      if (on) el('circle', { r: 7.5, class: 'halo' }, d);
      el('circle', { r: done ? 4.8 : 3.4, class: 'pt' }, d);
      if (done) el('path', { d: 'M-2.2 0.1 L-0.7 1.6 L2.3 -1.6', class: 'tick' }, d);
    }
    leaders();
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

  // ---------- side rows (2K-style) ----------
  const $id = id => document.getElementById(id);
  const LEFT = ['height', 'neck', 'chest', 'torso', 'sleeve', 'armSpan', 'inseam', 'footLength', 'weight'];
  const RIGHT = ['shoulders', 'bicep', 'waist', 'wrist', 'pantWaist', 'hips', 'thigh', 'calf', 'shoe'];
  const SHORT = { height: 'Height', weight: 'Weight', chest: 'Chest', waist: 'Waist', pantWaist: 'Pant waist', hips: 'Hips', shoulders: 'Shoulders', neck: 'Neck', sleeve: 'Sleeve', bicep: 'Bicep', wrist: 'Wrist', armSpan: 'Arm span', torso: 'Torso', inseam: 'Inseam', thigh: 'Thigh', calf: 'Calf', footLength: 'Foot', shoe: 'Shoe size' };
  const TAB = [...LEFT, ...RIGHT]; // Enter walks down the left column, then the right
  // height in imperial is entered as feet + inches (two boxes); everything else is one box
  const feet = k => k === 'height' && profile.units !== 'metric';
  function fmtVal(k, part) {
    if (!has(k)) return '';
    if (part) { const t = Math.round(+profile.body[k] * 2) / 2, f = Math.floor(t / 12); return part === 'ft' ? String(f) : String(+(t - f * 12).toFixed(1)); }
    const v = toDisplay(+profile.body[k], META[k].kind);
    return (+(+v).toFixed(1)).toString();
  }
  const box = (k, part, ph) => `<input type="text" inputmode="decimal" autocomplete="off" data-k="${k}"${part ? ` data-part="${part}"` : ''} aria-label="${META[k].label}${part ? (part === 'ft' ? ' (feet)' : ' (inches)') : ''}" placeholder="${ph}">`;
  const rowHTML = k => `<div class="bm-row${feet(k) ? ' ftin' : ''}" data-k="${k}"><span class="bm-l"><i class="bm-ck">✓</i>${SHORT[k]}</span><span class="bm-v">${feet(k)
    ? `${box(k, 'ft', '—').replace('decimal"', 'numeric"')}<em>ft</em>${box(k, 'in', '—')}<em>in</em>`
    : `${box(k, '', '—')}<em>${unitOf(META[k].kind)}</em>`}</span></div>`;
  function buildRows() {
    $id('bmapLeft').innerHTML = LEFT.map(rowHTML).join('');
    $id('bmapRight').innerHTML = RIGHT.map(rowHTML).join('');
    document.querySelectorAll('.bm-row input').forEach(i => { i.value = fmtVal(i.dataset.k, i.dataset.part); });
  }
  function renderRows() {
    document.querySelectorAll('.bm-row').forEach(r => {
      const k = r.dataset.k, ins = [...r.querySelectorAll('input')];
      r.classList.toggle('on', k === sel); r.classList.toggle('done', has(k));
      if (!ins.includes(document.activeElement)) ins.forEach(i => { i.value = fmtVal(k, i.dataset.part); });
    });
    $id('bmapLabel').textContent = META[sel].label;
    $id('bmapHint').textContent = META[sel].hint;
    $id('bmapCount').textContent = `${ORDER.filter(has).length} of ${ORDER.length} measured`;
  }
  // leader lines: from each row's inner edge, a short level run, then straight to its dot
  const leads = $id('bmapLeads'), wrap = svg.closest('.bmap');
  function leaders() {
    if (!leads || getComputedStyle(leads).display === 'none') return;
    const W = wrap.getBoundingClientRect();
    const dotY = k => { const d = dots.querySelector(`[data-k="${k}"] .pt`); if (!d) return 0; const b = d.getBoundingClientRect(); return b.top + b.height / 2; };
    // line each row up with its dot, then nudge apart only as much as needed so nothing overlaps
    for (const [id, keys] of [['bmapLeft', LEFT], ['bmapRight', RIGHT]]) {
      const col = $id(id), cb = col.getBoundingClientRect(), H = cb.height, gap = 6;
      const rows = keys.map(k => ({ k, el: col.querySelector(`.bm-row[data-k="${k}"]`), y: dotY(k) - cb.top })).filter(r => r.el).sort((a, b) => a.y - b.y);
      const h = rows[0] ? rows[0].el.offsetHeight : 36;
      let prev = -Infinity;
      rows.forEach(r => { r.top = Math.max(r.y - h / 2, prev + gap, 0); prev = r.top + h; });
      let next = H + gap;
      for (let i = rows.length - 1; i >= 0; i--) { rows[i].top = Math.min(rows[i].top, next - gap - h); next = rows[i].top; }
      rows.forEach(r => { r.el.style.top = Math.max(0, r.top).toFixed(1) + 'px'; });
    }
    leads.setAttribute('viewBox', `0 0 ${W.width} ${W.height}`);
    let out = '';
    document.querySelectorAll('.bm-row').forEach(r => {
      const k = r.dataset.k, d = dots.querySelector(`[data-k="${k}"] .pt`); if (!d) return;
      const rb = r.getBoundingClientRect(), db = d.getBoundingClientRect(), left = LEFT.includes(k);
      const x0 = (left ? rb.right : rb.left) - W.left, y0 = rb.top + rb.height / 2 - W.top;
      const dx = db.left + db.width / 2 - W.left, dy = db.top + db.height / 2 - W.top;
      // run level from the row, then a short final angle onto the dot
      const xb = dx + (left ? -16 : 16);
      const cls = k === sel ? 'on' : has(k) ? 'done' : '';
      out += `<polyline class="${cls}" points="${x0.toFixed(1)},${y0.toFixed(1)} ${xb.toFixed(1)},${y0.toFixed(1)} ${dx.toFixed(1)},${dy.toFixed(1)}"/>`
        + `<circle class="cap ${cls}${has(k) ? ' filled' : ''}" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${has(k) ? 4.6 : 3.4}"/>`
        + (has(k) ? `<path class="cap-tick" transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)})" d="M-2.2 0.1 L-0.7 1.6 L2.3 -1.6"/>` : '');
    });
    leads.innerHTML = out;
  }
  function select(k, focus) {
    sel = k; renderRows(); draw(cur);
    if (focus) { const i = document.querySelector(`.bm-row input[data-k="${k}"]`); i.focus({ preventScroll: true }); i.select(); }
  }
  function refresh(rebuild) { target = shapeParams(); if (!cur) cur = { ...target }; if (rebuild) buildRows(); renderRows(); animate(); }
  window.bodyMapRefresh = () => refresh(true);

  wrap.addEventListener('input', e => {
    const i = e.target.closest('.bm-row input'); if (!i) return;
    const k = i.dataset.k;
    i.value = i.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
    // feet: one digit, then jump to inches. inches: 0–11 (12 would be the next foot)
    if (i.dataset.part === 'ft') { i.value = i.value.replace(/\D/g, '').slice(-1); if (i.value) { const n = i.closest('.bm-row').querySelector('[data-part="in"]'); n.focus(); n.select(); } }
    if (i.dataset.part === 'in') { i.value = i.value.slice(0, 4); if (+i.value > 11) i.value = '11'; }
    let v;
    if (i.dataset.part) {
      const row = i.closest('.bm-row'), ft = row.querySelector('[data-part="ft"]').value, inch = row.querySelector('[data-part="in"]').value;
      const tot = (+ft || 0) * 12 + (+inch || 0); v = tot > 0 ? tot : '';
    } else v = i.value === '' ? '' : fromDisplay(i.value, META[k].kind);
    profile.body[k] = v === '' || isNaN(v) ? '' : v;
    store.set('profile', profile);
    sel = k; refresh();
  });
  wrap.addEventListener('focusout', e => {
    // once you leave the row, snap into range: height 4'11"–7'5", weight 80–400 lb (stored in inches / pounds)
    const row = e.target.closest('.bm-row'); if (!row || row.contains(e.relatedTarget)) return;
    const k = row.dataset.k, lim = LIMITS[k]; if (!lim || !has(k)) return;
    const v = +profile.body[k], c = clamp(v, lim[0], lim[1]);
    if (c !== v) { profile.body[k] = c; store.set('profile', profile); refresh(); }
  });
  wrap.addEventListener('focusin', e => { const i = e.target.closest('.bm-row input'); if (i && i.dataset.k !== sel) select(i.dataset.k); });
  wrap.addEventListener('keydown', e => {
    const i = e.target.closest('.bm-row input'); if (!i || e.key !== 'Enter') return;
    e.preventDefault();
    if (i.dataset.part === 'ft') { const n = i.closest('.bm-row').querySelector('[data-part="in"]'); n.focus(); n.select(); return; }
    const n = TAB[TAB.indexOf(i.dataset.k) + 1]; if (n) select(n, true); else i.blur();
  });
  wrap.addEventListener('click', e => {
    const r = e.target.closest('.bm-row'); if (r && !e.target.closest('input')) return select(r.dataset.k, true);
    const d = e.target.closest('.dot'); if (d) select(d.dataset.k, true);
  });
  new ResizeObserver(() => leaders()).observe(wrap); // also catches the tab becoming visible
  if (document.fonts) document.fonts.ready.then(leaders);

  refresh(true);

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
