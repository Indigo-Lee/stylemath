// StyleMath engine: all the math. No DOM code in here.
// Units: everything internal is inches (lengths) and pounds (weight).

const FM = {};

// ------------------------------------------------------------------ color math
FM.hexToRgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
FM.rgbToHex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
FM.rgbToLab = ([r, g, b]) => {
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const R = lin(r), G = lin(g), B = lin(b);
  let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let Y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
  let Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  X = f(X); Y = f(Y); Z = f(Z);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
};
FM.hexToLab = h => FM.rgbToLab(FM.hexToRgb(h));
FM.chroma = ([, a, b]) => Math.hypot(a, b);
FM.hue = ([, a, b]) => { const h = Math.atan2(b, a) * 180 / Math.PI; return h < 0 ? h + 360 : h; };

// CIEDE2000 color difference
FM.deltaE = (l1, l2) => {
  const [L1, a1, b1] = l1, [L2, a2, b2] = l2, rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h = (b, a) => { if (!a && !b) return 0; const v = Math.atan2(b, a) / rad; return v < 0 ? v + 360 : v; };
  const h1p = h(b1, a1p), h2p = h(b2, a2p);
  const dLp = L2 - L1, dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(dhp * rad / 2);
  const Lbp = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2;
  let hbp = h1p + h2p;
  if (C1p * C2p) { hbp = Math.abs(h1p - h2p) > 180 ? (h1p + h2p + (h1p + h2p < 360 ? 360 : -360)) / 2 : (h1p + h2p) / 2; }
  const T = 1 - 0.17 * Math.cos((hbp - 30) * rad) + 0.24 * Math.cos(2 * hbp * rad) + 0.32 * Math.cos((3 * hbp + 6) * rad) - 0.2 * Math.cos((4 * hbp - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hbp - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7));
  const Sl = 1 + 0.015 * (Lbp - 50) ** 2 / Math.sqrt(20 + (Lbp - 50) ** 2);
  const Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
};

// Individual Typology Angle (dermatology skin-color classification)
FM.ita = lab => Math.atan2(lab[0] - 50, lab[2]) * 180 / Math.PI;
FM.itaCategory = ita =>
  ita > 55 ? ['Very light', 'I'] : ita > 41 ? ['Light', 'II'] : ita > 28 ? ['Intermediate', 'III'] :
  ita > 10 ? ['Tan', 'IV'] : ita > -30 ? ['Brown', 'V'] : ['Dark', 'VI'];

// k-means on Lab pixels -> dominant colors [{lab, hex, share}]
FM.kmeans = (pixels, k = 4, iters = 8) => {
  if (!pixels.length) return [];
  let cents = [];
  for (let i = 0; i < k; i++) cents.push(pixels[Math.floor((i + 0.5) * pixels.length / k)].lab.slice());
  let assign = new Array(pixels.length).fill(0);
  for (let it = 0; it < iters; it++) {
    const sums = cents.map(() => [0, 0, 0, 0]);
    pixels.forEach((p, i) => {
      let best = 0, bd = Infinity;
      cents.forEach((c, j) => { const d = (p.lab[0] - c[0]) ** 2 + (p.lab[1] - c[1]) ** 2 + (p.lab[2] - c[2]) ** 2; if (d < bd) { bd = d; best = j; } });
      assign[i] = best; const s = sums[best]; s[0] += p.lab[0]; s[1] += p.lab[1]; s[2] += p.lab[2]; s[3]++;
    });
    cents = cents.map((c, j) => sums[j][3] ? [sums[j][0] / sums[j][3], sums[j][1] / sums[j][3], sums[j][2] / sums[j][3]] : c);
  }
  const out = cents.map((lab, j) => {
    const members = pixels.filter((_, i) => assign[i] === j);
    const rgb = members.length ? [0, 1, 2].map(c => members.reduce((s, m) => s + m.rgb[c], 0) / members.length) : [0, 0, 0];
    return { lab, hex: FM.rgbToHex(rgb), share: members.length / pixels.length };
  });
  return out.filter(c => c.share > 0.04).sort((a, b) => b.share - a.share);
};

// Pick the garment colors out of a listing photo: center-weighted, background removed.
FM.garmentColors = (imgData, w, h) => {
  const px = [], border = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const i = (y * w + x) * 4, rgb = [imgData[i], imgData[i + 1], imgData[i + 2]];
    const edge = x < w * 0.08 || x > w * 0.92 || y < h * 0.06 || y > h * 0.94;
    if (edge) border.push(rgb);
    else if (x > w * 0.2 && x < w * 0.8 && y > h * 0.15 && y < h * 0.85) px.push({ rgb, lab: FM.rgbToLab(rgb) });
  }
  // estimate background as the mean border color; drop pixels close to it
  const bg = [0, 1, 2].map(c => border.reduce((s, p) => s + p[c], 0) / Math.max(1, border.length));
  const bgLab = FM.rgbToLab(bg);
  const fg = px.filter(p => FM.deltaE(p.lab, bgLab) > 10);
  return FM.kmeans(fg.length > 50 ? fg : px, 4);
};

// ------------------------------------------------------------------ color seasons
FM.SEASONS = {
  'Light Spring': { family: 'spring', desc: 'Light, warm and clear. Delicate warm colors.', colors: ['#FFCBA4', '#F88379', '#F9E076', '#98E8C1', '#7FDBD4', '#8FA8E8', '#FFF5DC', '#C9A66B', '#3B5BA5', '#F4A6A6', '#BDB5A6'] },
  'True Spring': { family: 'spring', desc: 'Warm, golden and lively.', colors: ['#FF7F50', '#FFC72C', '#6AB04C', '#30D5C8', '#FF8C42', '#C19A6B', '#FFFFF0', '#2C4A8C', '#E8442E', '#996515', '#9ACD32'] },
  'Bright Spring': { family: 'spring', desc: 'Clear, saturated and warm-leaning. High energy.', colors: ['#FF5A5F', '#E02D2D', '#FFE135', '#4CBB17', '#00C5CD', '#4169E1', '#FF3E9D', '#FFFFFF', '#1D3F8F', '#111111', '#FF8C00'] },
  'Light Summer': { family: 'summer', desc: 'Light, cool and soft. Airy pastels.', colors: ['#B0E0E6', '#C5B4E3', '#F4C2C2', '#AAF0D1', '#C9CED6', '#9FA8DA', '#E7A3B0', '#F7F5F2', '#4B5D82', '#8CC5C8'] },
  'True Summer': { family: 'summer', desc: 'Cool and gentle. Blue-based, medium depth.', colors: ['#C0687E', '#36456B', '#6E7F99', '#8E9AAF', '#4F7C82', '#9C8AC2', '#F3F3F0', '#8E4162', '#7FA7D6', '#5D6D8A'] },
  'Soft Summer': { family: 'summer', desc: 'Muted, cool-neutral and smoky.', colors: ['#C49A9A', '#A3829A', '#9CAF88', '#6A7FA0', '#A39887', '#6F9A9A', '#5A6370', '#7D6B7D', '#EDEAE4', '#5B7A99'] },
  'Soft Autumn': { family: 'autumn', desc: 'Muted, warm-neutral and earthy.', colors: ['#7A7A4A', '#9AA67B', '#C19A6B', '#C57B57', '#D99A82', '#4F8079', '#B5A46F', '#9E8873', '#6B7A4F', '#F1E6D0'] },
  'True Autumn': { family: 'autumn', desc: 'Warm, rich and earthy.', colors: ['#B7410E', '#D4A017', '#708238', '#CC5500', '#355E3B', '#2F6F6F', '#5C3317', '#C19A6B', '#9C4A3A', '#F3E5C0'] },
  'Deep Autumn': { family: 'autumn', desc: 'Deep, warm and intense.', colors: ['#4B2E1E', '#7B2D26', '#22472F', '#0F4C4C', '#C79A00', '#A0401A', '#4B5320', '#4B2A3A', '#B08850', '#2B1D14', '#111111'] },
  'Deep Winter': { family: 'winter', desc: 'Deep, cool and high contrast.', colors: ['#111111', '#FFFFFF', '#046307', '#9B111E', '#0F52BA', '#4B0082', '#36454F', '#F6D6E3', '#0B1F4B', '#800020'] },
  'True Winter': { family: 'winter', desc: 'Cool, crisp and bold.', colors: ['#D2042D', '#4169E1', '#009B77', '#E0218A', '#111111', '#FFFFFF', '#D6ECFF', '#333740', '#6A0DAD', '#000080'] },
  'Bright Winter': { family: 'winter', desc: 'Clear, cool and electric.', colors: ['#0066FF', '#FF1493', '#FFF44F', '#00A36C', '#E0115F', '#111111', '#FFFFFF', '#8F00FF', '#00CED1', '#0047AB'] },
};
FM.AVOID = {
  spring: ['#111111', '#4B4B4B', '#9E9AA8', '#5A5A6E'],
  summer: ['#FF8C00', '#D4A017', '#111111', '#CC5500'],
  autumn: ['#E0218A', '#D6ECFF', '#B0E0E6', '#C5B4E3'],
  winter: ['#CC7722', '#D4A017', '#C8AD7F', '#C19A6B'],
};
FM.NEUTRALS = ['#111111', '#FFFFFF', '#808080', '#1F2A44', '#C8AD7F', '#556B2F', '#F5F5DC', '#5C4033'];

// Word -> color for listing text (alt text like "Nike men's blue and navy jacket").
FM.COLOR_WORDS = {
  black: '#111111', white: '#F8F8F8', cream: '#F1E6D0', ivory: '#FFFFF0', beige: '#D9C7A7', tan: '#C8A27C', khaki: '#B5A46F',
  brown: '#6B4423', chocolate: '#4B2E1E', camel: '#C19A6B', grey: '#8E8E8E', gray: '#8E8E8E', charcoal: '#36454F', silver: '#C0C0C0',
  navy: '#1F2A44', blue: '#2F5DA8', 'light blue': '#9CC3E6', 'baby blue': '#A7C7E7', teal: '#2F7F7F', turquoise: '#30D5C8',
  green: '#3F7D3A', olive: '#708238', khakigreen: '#6B6B3A', sage: '#9CAF88', mint: '#98E8C1', 'forest green': '#22472F',
  red: '#C0392B', burgundy: '#800020', maroon: '#6B1E26', pink: '#F4A6B8', 'hot pink': '#FF3E9D', purple: '#6A4C93', lilac: '#C5B4E3',
  lavender: '#C5B4E3', orange: '#E67E22', rust: '#B7410E', yellow: '#F4D03F', mustard: '#D4A017', gold: '#C9A227', multicolor: null,
};

FM.analyzeColoring = c => {
  const skin = FM.hexToLab(c.skin || '#C69C7E');
  const hair = FM.hexToLab(c.hair || '#3B2A20');
  const eye = FM.hexToLab(c.eye || '#5A4030');
  const clamp = v => Math.max(-1, Math.min(1, v));
  const ita = FM.ita(skin);
  const [itaName, fitz] = FM.itaCategory(ita);
  const skinHue = FM.hue(skin);
  // warmth: skin hue angle in Lab plus the classic undertone tests
  const ans = v => ({ cool: -1, warm: 1, neutral: 0 }[v] ?? 0);
  const hairWarm = clamp((FM.hue(hair) - 55) / 20) * Math.min(1, FM.chroma(hair) / 15);
  const parts = [
    [0.35, clamp((skinHue - 58) / 10)],
    [0.2, ans(c.veins)], [0.2, ans(c.jewelry)], [0.1, ans(c.sun)], [0.15, hairWarm],
  ];
  const warmth = parts.reduce((s, [w, v]) => s + w * v, 0);
  const avgL = 0.5 * skin[0] + 0.35 * hair[0] + 0.15 * eye[0];
  const depth = clamp((50 - avgL) / 18);              // + deep, - light
  const Ls = [skin[0], hair[0], eye[0]];
  const contrast = Math.max(...Ls) - Math.min(...Ls);
  const clarity = clamp(0.7 * (contrast - 35) / 25 + 0.3 * (FM.chroma(eye) - 12) / 12); // + bright, - soft
  let season;
  const ax = [['w', Math.abs(warmth)], ['d', Math.abs(depth)], ['c', Math.abs(clarity)]].sort((a, b) => b[1] - a[1])[0][0];
  if (c.seasonOverride) season = c.seasonOverride;
  else if (ax === 'w') season = warmth >= 0 ? (clarity - depth > 0 ? 'True Spring' : 'True Autumn') : (-depth - clarity > 0 ? 'True Summer' : 'True Winter');
  else if (ax === 'd') season = depth < 0 ? (warmth >= 0 ? 'Light Spring' : 'Light Summer') : (warmth >= 0 ? 'Deep Autumn' : 'Deep Winter');
  else season = clarity > 0 ? (warmth >= 0 ? 'Bright Spring' : 'Bright Winter') : (warmth >= 0 ? 'Soft Autumn' : 'Soft Summer');
  const undertone = warmth > 0.15 ? 'Warm' : warmth < -0.15 ? 'Cool' : 'Neutral';
  const contrastLevel = contrast > 50 ? 'High' : contrast > 30 ? 'Medium' : 'Low';
  return { skin, hair, eye, ita, itaName, fitzpatrick: c.fitz || fitz, skinHue, warmth, depth, clarity, contrast, contrastLevel, undertone, season, palette: FM.SEASONS[season] };
};

// ------------------------------------------------------------------ body math
// Standard US size charts (inches).
FM.CHARTS = {
  menTop: [['XS', 0, 34.9], ['S', 35, 37.9], ['M', 38, 40.9], ['L', 41, 43.9], ['XL', 44, 46.9], ['XXL', 47, 49.9], ['3XL', 50, 99]],
  womenTop: [['XXS', 0, 30.9], ['XS', 31, 32.9], ['S', 33, 34.9], ['M', 35, 36.9], ['L', 37, 39.4], ['XL', 39.5, 41.9], ['XXL', 42, 99]],
  menBottomLetter: [['XS', 0, 27.9], ['S', 28, 30.9], ['M', 31, 33.9], ['L', 34, 36.9], ['XL', 37, 39.9], ['XXL', 40, 99]],
  womenBottomLetter: [['XXS', 0, 23.9], ['XS', 24, 25.9], ['S', 26, 27.9], ['M', 28, 29.9], ['L', 30, 32.4], ['XL', 32.5, 35], ['XXL', 35.1, 99]],
};
FM.LETTERS = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
FM.WOMEN_NUM = { 0: 'XS', 2: 'XS', 4: 'S', 6: 'S', 8: 'M', 10: 'M', 12: 'L', 14: 'L', 16: 'XL', 18: 'XL', 20: 'XXL' };
FM.inChart = (chart, v) => (chart.find(([, lo, hi]) => v >= lo && v <= hi) || chart[chart.length - 1])[0];

FM.EASE = { slim: 3, regular: 5, relaxed: 7.5, oversized: 11 };   // garment chest minus body chest (in)

FM.analyzeBody = b => {
  const m = b.masc !== 'women';
  const H = +b.height || 0, Wt = +b.weight || 0, C = +b.chest || 0, Wa = +b.waist || 0, Hi = +b.hips || 0;
  const S = +b.shoulders || 0, In = +b.inseam || 0, PW = +b.pantWaist || Wa;
  const r = { derived: [], notes: [], keywords: {} };
  const add = (k, v, note) => r.derived.push([k, v, note || '']);
  if (H && Wt) add('BMI', (703 * Wt / H / H).toFixed(1), 'weight ÷ height², for reference only');
  if (Wa && Hi) add('Waist-to-hip ratio', (Wa / Hi).toFixed(2));
  if (Wa && H) add('Waist-to-height ratio', (Wa / H).toFixed(2));
  if (C && Wa) add('Chest–waist drop', (C - Wa).toFixed(1) + '″', 'bigger drop = more V-shaped');
  if (S && Wa) add('Shoulder-to-waist (Adonis) index', ((S * Math.PI) / Wa).toFixed(2), 'shoulder circumference est. ÷ waist; 1.618 is the "golden" number');
  if (In && H) add('Leg ratio (inseam ÷ height)', (In / H).toFixed(3), 'average is about 0.45');
  if (H && In) add('Torso + head length', (H - In).toFixed(1) + '″');
  if (b.armSpan && H) add('Ape index (arm span ÷ height)', (b.armSpan / H).toFixed(2));
  if (b.neck && C) add('Neck-to-chest ratio', (b.neck / C).toFixed(2));
  if (b.thigh && Hi) add('Thigh-to-hip ratio', (b.thigh / Hi).toFixed(2));
  if (b.bicep && b.wrist) add('Bicep-to-wrist ratio', (b.bicep / b.wrist).toFixed(2));
  if (b.calf && b.thigh) add('Calf-to-thigh ratio', (b.calf / b.thigh).toFixed(2));
  if (b.wrist && H) {
    // standard wrist-circumference frame size tables
    const w = +b.wrist; let f;
    if (m) f = w < 6.5 ? 'Small' : w <= 7.5 ? 'Medium' : 'Large';
    else if (H < 62) f = w < 5.5 ? 'Small' : w <= 5.75 ? 'Medium' : 'Large';
    else if (H <= 65) f = w < 6 ? 'Small' : w <= 6.25 ? 'Medium' : 'Large';
    else f = w < 6.25 ? 'Small' : w <= 6.5 ? 'Medium' : 'Large';
    add('Frame size', f, 'from wrist circumference and height');
    r.frame = f;
  }
  if (b.footLength) {
    const est = m ? 3 * b.footLength - 22 : 3 * b.footLength - 21;
    add('Shoe size from foot length', 'US ' + (Math.round(est * 2) / 2), m ? "men's (3 × foot − 22)" : "women's (3 × foot − 21)");
  }
  if (b.sleeve) add('Ideal sleeve', (+b.sleeve).toFixed(1) + '″', 'shoulder seam to wrist bone');

  // body shape
  let shape = '';
  if (m && C && Wa) {
    const drop = C - Wa;
    if (Hi && Hi > C + 2) shape = 'Triangle';
    else if (Wa > C) shape = 'Oval';
    else if (drop >= 10) shape = 'Inverted triangle';
    else if (drop >= 6) shape = 'Trapezoid';
    else shape = 'Rectangle';
  } else if (!m && C && Wa && Hi) {
    if (Math.abs(C - Hi) <= 2 && (C - Wa >= 9 || Hi - Wa >= 10)) shape = 'Hourglass';
    else if (Hi - C >= 3.6) shape = 'Pear (triangle)';
    else if (C - Hi >= 3.6) shape = 'Inverted triangle';
    else if (Wa / Hi > 0.85 && C - Wa < 9) shape = 'Apple (oval)';
    else shape = 'Rectangle';
  }
  r.shape = shape;

  // sizes
  const topChart = m ? FM.CHARTS.menTop : FM.CHARTS.womenTop;
  const botChart = m ? FM.CHARTS.menBottomLetter : FM.CHARTS.womenBottomLetter;
  r.topSize = C ? FM.inChart(topChart, C) : '';
  r.bottomLetter = PW ? FM.inChart(botChart, PW) : '';
  r.waistSize = PW ? Math.round(PW) : 0;
  r.inseam = In ? Math.round(In) : 0;
  // more muscle (or more mass) through the chest, shoulders and arms needs more room in a top
  const buildEase = { slim: -.5, average: 0, athletic: 1, muscular: 2, broad: 1.5 }[b.build] || 0;
  const ease = FM.EASE[b.fitTop || 'regular'] + buildEase;
  if (b.build) add('Build', b.build[0].toUpperCase() + b.build.slice(1), buildEase ? `${buildEase > 0 ? '+' : ''}${buildEase}″ of room added to tops` : '');
  r.targetP2P = C ? (C + ease) / 2 : 0;           // flat pit-to-pit in inches
  const baseLen = b.torso ? +b.torso + 11 : H ? H * 0.415 : 0;   // shirt length from high point of shoulder
  r.targetLength = baseLen ? baseLen + (b.fitTop === 'oversized' ? 1.5 : 0) + (b.cropped ? -3 : 0) : 0;
  r.shoe = b.shoe ? +b.shoe : (b.footLength ? Math.round((m ? 3 * b.footLength - 22 : 3 * b.footLength - 21) * 2) / 2 : 0);
  if (r.targetP2P) add('Ideal pit-to-pit', r.targetP2P.toFixed(1) + '″', `${b.fitTop || 'regular'} fit, measured flat`);
  if (r.targetLength) add('Ideal shirt length', r.targetLength.toFixed(1) + '″', 'from the top of the shoulder');

  // proportion rules -> keyword nudges (positive = more likely to flatter)
  const k = r.keywords, nudge = (words, v) => words.forEach(w => k[w] = (k[w] || 0) + v);
  const legR = In && H ? In / H : 0;
  if (legR && legR < 0.44) { r.notes.push('Shorter legs relative to height: higher rises and cropped or tucked tops balance you out.'); nudge(['high rise', 'high waisted', 'cropped', 'boxy'], 0.4); nudge(['longline', 'low rise', 'tunic'], -0.4); }
  if (legR > 0.48) { r.notes.push('Long legs: longer tops and low or mid rises work well.'); nudge(['longline', 'low rise', 'wide leg'], 0.3); }
  if (H && (m ? H < 67 : H < 62)) { r.notes.push('Shorter frame: avoid very long, oversized pieces that swallow you.'); nudge(['cropped', 'slim', 'straight'], 0.3); nudge(['longline', 'maxi', 'oversized'], -0.3); }
  if (H && (m ? H > 74 : H > 69)) { r.notes.push('Tall frame: look for "tall" or long-length pieces; regular lengths run short on you.'); nudge(['tall', 'long', 'longline', 'maxi'], 0.4); nudge(['cropped'], -0.3); }
  const shapeRules = {
    'Inverted triangle': [['straight leg', 'wide leg', 'baggy', 'cargo', 'relaxed', 'v neck'], ['shoulder pad', 'puff sleeve', 'skinny']],
    'Trapezoid': [['fitted', 'slim', 'tailored', 'straight leg'], []],
    'Rectangle': [['layered', 'structured', 'jacket', 'belted', 'textured'], []],
    'Oval': [['dark', 'vertical stripe', 'straight', 'structured', 'open'], ['tight', 'skinny', 'cropped', 'horizontal stripe']],
    'Triangle': [['structured', 'bomber', 'shoulder', 'straight leg', 'dark'], ['skinny', 'tapered']],
    'Hourglass': [['wrap', 'belted', 'fitted', 'bodycon', 'high waisted'], ['boxy', 'shapeless']],
    'Pear (triangle)': [['boat neck', 'puff sleeve', 'a-line', 'wide leg', 'structured'], ['skinny', 'cargo']],
    'Apple (oval)': [['v neck', 'empire', 'flowy', 'straight', 'open'], ['tight', 'belted', 'crop']],
  };
  if (shapeRules[shape]) { nudge(shapeRules[shape][0], 0.35); nudge(shapeRules[shape][1], -0.35); }
  return r;
};

// ------------------------------------------------------------------ style
FM.ARCHETYPES = {
  'Streetwear': ['supreme', 'stussy', 'bape', 'jordan', 'graphic', 'hoodie', 'palace', 'essentials', 'fear of god', 'cargo', 'puffer', 'kith', 'off white'],
  'Vintage 90s': ['vintage', '90s', 'single stitch', 'faded', 'retro', 'band tee', 'harley', 'starter', 'tour'],
  'Y2K': ['y2k', '2000s', 'baby tee', 'low rise', 'juicy', 'ed hardy', 'true religion', 'rhinestone', 'butterfly', 'von dutch'],
  'Workwear': ['carhartt', 'dickies', 'chore', 'double knee', 'canvas', 'duck', 'work jacket', 'wrangler', "levi's", 'levis', 'detroit'],
  'Gorpcore': ["arc'teryx", 'arcteryx', 'patagonia', 'north face', 'salomon', 'fleece', 'gore-tex', 'hiking', 'outdoor', 'columbia', 'quarter zip'],
  'Minimal': ['cos', 'uniqlo', 'plain', 'basic', 'essential', 'monochrome', 'neutral', 'clean', 'everlane', 'arket', 'blank'],
  'Preppy': ['ralph lauren', 'polo', 'tommy hilfiger', 'lacoste', 'oxford', 'cable knit', 'varsity', 'brooks brothers', 'j.crew', 'rugby'],
  'Grunge': ['flannel', 'plaid', 'ripped', 'distressed', 'doc martens', 'combat boots', 'black denim', 'nirvana', 'thermal'],
  'Archive / Opium': ['rick owens', 'balenciaga', 'techwear', 'leather', 'flared', 'chrome hearts', 'gothic', 'opium', 'archive', 'margiela', 'raf simons', 'yohji'],
  'Skate': ['vans', 'thrasher', 'baggy', 'carpenter', 'skate', 'polar', 'dime', 'huf', 'element'],
  'Sporty': ['nike', 'adidas', 'track', 'jersey', 'windbreaker', 'athletic', 'football', 'basketball', 'tracksuit', 'umbro'],
  'Western': ['western', 'cowboy', 'pearl snap', 'suede', 'fringe', 'bolo', 'rodeo'],
  'Old money': ['cashmere', 'wool', 'linen', 'loro piana', 'knit', 'loafers', 'tailored', 'trench', 'merino', 'blazer'],
  'Boho / indie': ['floral', 'crochet', 'boho', 'cottagecore', 'prairie', 'embroidered', 'peasant', 'paisley'],
};
FM.PATTERNS = { Graphics: ['graphic', 'print', 'logo'], Stripes: ['stripe', 'striped'], Plaid: ['plaid', 'flannel', 'check'], Florals: ['floral', 'flower'], Camo: ['camo', 'camouflage'], 'Big logos': ['logo', 'spell out', 'spellout', 'big logo'] };
FM.FIT_WORDS = {
  slim: ['slim', 'skinny', 'fitted', 'tight'], regular: ['regular', 'classic', 'straight'],
  relaxed: ['relaxed', 'loose', 'straight', 'wide'], oversized: ['oversized', 'baggy', 'boxy', 'wide leg', 'loose'],
};

FM.CATEGORIES = {
  top: ['shirt', 't-shirt', 'tee', 'top', 'blouse', 'polo', 'tank', 'jersey', 'sweater', 'jumper', 'cardigan', 'hoodie', 'sweatshirt', 'knit', 'crewneck', 'button', 'flannel', 'fleece', 'quarter zip'],
  outer: ['jacket', 'coat', 'puffer', 'windbreaker', 'blazer', 'parka', 'vest', 'gilet', 'bomber', 'trench', 'anorak'],
  bottom: ['jeans', 'pants', 'trousers', 'shorts', 'cargo', 'joggers', 'sweatpants', 'skirt', 'chinos', 'denim'],
  shoes: ['shoes', 'sneakers', 'trainers', 'boots', 'loafers', 'sandals', 'heels', 'slides', 'dunks', 'jordans'],
  dress: ['dress', 'jumpsuit', 'romper'],
  accessory: ['hat', 'cap', 'beanie', 'bag', 'belt', 'scarf', 'sunglasses', 'necklace', 'ring', 'jewelry', 'wallet'],
};
FM.category = text => {
  const t = ' ' + text.toLowerCase() + ' ';
  for (const [cat, words] of Object.entries(FM.CATEGORIES)) if (words.some(w => t.includes(' ' + w) || t.includes(w + ' '))) return cat;
  return 'other';
};

FM.tokens = item => {
  const text = [item.brand, item.alt, item.title, item.description].filter(Boolean).join(' ').toLowerCase();
  const words = text.replace(/[^a-z0-9#'\- ]/g, ' ').split(/\s+/).filter(w => w.length > 1 && w.length < 25);
  const feats = new Set(words.map(w => 'w:' + w));
  for (let i = 0; i < words.length - 1; i++) feats.add('w:' + words[i] + ' ' + words[i + 1]);
  if (item.brand) feats.add('brand:' + item.brand.toLowerCase());
  feats.add('cat:' + item.cat);
  (item.colorNames || []).forEach(c => feats.add('color:' + c));
  const p = item.price || 0;
  feats.add('price:' + (p < 20 ? 'lt20' : p < 40 ? '20-40' : p < 80 ? '40-80' : p < 150 ? '80-150' : '150+'));
  return [...feats];
};
FM.textOf = item => [item.brand, item.alt, item.title, item.description].filter(Boolean).join(' ').toLowerCase();

// Prior weights from the quiz, as a map feature -> weight.
FM.priorWeights = (quiz, body) => {
  const w = {};
  const put = (word, v) => { const key = 'w:' + word.toLowerCase(); w[key] = (w[key] || 0) + v; };
  for (const [arch, words] of Object.entries(FM.ARCHETYPES)) {
    const r = +(quiz.archetypes?.[arch] ?? 3);
    words.forEach(x => put(x, (r - 3) * 0.45));
  }
  for (const [pat, words] of Object.entries(FM.PATTERNS)) {
    const v = quiz.patterns?.[pat]; if (!v) continue;
    words.forEach(x => put(x, v === 'love' ? 0.6 : v === 'hate' ? -0.8 : 0));
  }
  ['fitTop', 'fitBottom'].forEach(f => (FM.FIT_WORDS[quiz[f]] || []).forEach(x => put(x, 0.35)));
  (quiz.brandsLove || '').split(',').map(s => s.trim()).filter(Boolean).forEach(b => { w['brand:' + b.toLowerCase()] = 1.2; put(b, 0.6); });
  (quiz.brandsAvoid || '').split(',').map(s => s.trim()).filter(Boolean).forEach(b => { w['brand:' + b.toLowerCase()] = -2; put(b, -1); });
  Object.entries(body.keywords || {}).forEach(([k, v]) => put(k, v));
  return w;
};

// Online logistic regression on sparse binary features.
FM.Model = class {
  constructor(state) { this.w = state?.w || {}; this.b = state?.b || 0; }
  raw(feats, prior) { let s = this.b; for (const f of feats) s += (this.w[f] || 0) + (prior[f] || 0); return s / Math.sqrt(Math.max(4, feats.length) / 4); }
  prob(feats, prior) { return 1 / (1 + Math.exp(-this.raw(feats, prior))); }
  train(feats, prior, y, lr = 0.35, l2 = 0.002) {
    const p = this.prob(feats, prior), g = (y - p);
    const scale = 1 / Math.sqrt(Math.max(4, feats.length) / 4);
    for (const f of feats) this.w[f] = (this.w[f] || 0) * (1 - l2) + lr * g * scale;
    this.b += lr * g * 0.2;
  }
  toJSON() { return { w: this.w, b: this.b }; }
};

// ------------------------------------------------------------------ listing parsing
FM.parseMeasurements = text => {
  // normalize shorthand first so "p2p" can't be read as the number 2
  const t = (text || '').toLowerCase().replace(/\b(p2p|ptp|pit-to-pit|armpit to armpit)\b/g, 'pit to pit'), out = {};
  const num = '(\\d{1,3}(?:\\.\\d)?)\\s*(cm|in\\b|inch|inches|")?';
  const grab = (re, key) => { const m = t.match(new RegExp(re + '[^\\d\\n]{0,28}?' + num)); if (m) out[key] = { v: +m[1], unit: m[2] || '' }; };
  grab('(?:pit to pit|chest)', 'p2p');
  grab('(?:(?<!sleeve )length|top to bottom|collar to hem|shoulder to hem)', 'length');
  grab('(?:sleeve length|sleeve)', 'sleeve');
  grab('(?:waist)', 'waist');
  grab('(?:inseam|inside leg)', 'inseam');
  grab('(?:rise)', 'rise');
  // normalize to inches
  const cmIfOver = { p2p: 40, length: 45, sleeve: 45, waist: 50, inseam: 40, rise: 20 };
  for (const k in out) {
    let { v, unit } = out[k];
    // unitless chest 33–46 is almost always a full circumference in inches, not cm
    if (k === 'p2p' && !unit && v > 32 && v <= 46) { out[k] = +(v / 2).toFixed(1); continue; }
    if (unit === 'cm' || (!unit && v > cmIfOver[k])) v = v / 2.54;
    out[k] = +v.toFixed(1);
  }
  if (out.p2p && out.p2p > 30) out.p2p = +(out.p2p / 2).toFixed(1);   // full chest circumference given
  if (out.p2p && out.p2p < 12) delete out.p2p;                         // nonsense
  if (out.waist && out.waist < 20) out.waist *= 2;   // flat-lay waist measurement
  return out;
};

// Everything else a listing tells us about the piece: fabric, era, cut, origin.
FM.listingFacts = text => {
  const t = (text || '').toLowerCase(), f = {};
  const pct = [...t.matchAll(/(\d{1,3})\s*%\s*(organic cotton|cotton|wool|merino|cashmere|polyester|nylon|linen|silk|viscose|rayon|acrylic|elastane|spandex|lyocell|tencel|modal|leather|hemp)/g)].map(m => `${m[1]}% ${m[2]}`);
  const words = ['cashmere', 'merino', 'wool', 'linen', 'silk', 'leather', 'suede', 'denim', 'corduroy', 'fleece', 'flannel', 'cotton', 'nylon', 'polyester', 'gore-tex', 'canvas', 'duck canvas', 'mesh', 'velvet', 'satin', 'knit'];
  f.material = pct.length ? pct.slice(0, 3).join(', ') : words.filter(w => new RegExp('\\b' + w + '\\b').test(t)).slice(0, 2).join(', ');
  const era = t.match(/\b(y2k|[5-9]0s|00s|20[01]\d|19[5-9]\d)\b/);
  f.era = era ? era[1].toUpperCase().replace(/^(\d0)S$/, "'$1s") : /\bvintage\b/.test(t) ? 'Vintage' : '';
  f.cut = ['oversized', 'boxy', 'cropped', 'baggy', 'relaxed', 'slim', 'skinny', 'straight leg', 'wide leg', 'regular fit', 'tall'].find(w => t.includes(w)) || '';
  const made = t.match(/made in (the )?(usa|u\.s\.a|america|italy|japan|portugal|uk|england|canada|france|korea|china|bangladesh|vietnam|india|turkey|mexico)/);
  f.madeIn = made ? made[2].toUpperCase().replace('U.S.A', 'USA').replace('AMERICA', 'USA') : '';
  const flaw = t.match(/\b(stain|hole|tear|rip|fading|faded|pilling|bobbling|distressed|missing button)\w*/);
  f.flaw = flaw ? flaw[0] : '';
  return f;
};

FM.parseSize = (label, cat) => {
  const s = (label || '').toUpperCase().trim();
  if (!s) return null;
  if (/ONE SIZE|OS\b/.test(s)) return { kind: 'onesize' };
  let m = s.match(/\b(XXS|XS|S|M|L|XL|XXL|2XL|3XL|XXXL)\b/);
  if (m) return { kind: 'letter', v: m[1].replace('2XL', 'XXL').replace('XXXL', '3XL') };
  m = s.match(/W\s?(\d{2})(?:\s?[X\/L]\s?L?(\d{2}))?/) || s.match(/\b(\d{2})\s?[X\/]\s?(\d{2})\b/);
  if (m) return { kind: 'waist', v: +m[1], inseam: m[2] ? +m[2] : 0 };
  m = s.match(/\b(US|UK|EU)\s?(\d{1,2}(?:\.5)?)\b/);
  if (m) return { kind: cat === 'shoes' ? 'shoe' : 'num', sys: m[1], v: +m[2] };
  m = s.match(/\b(\d{1,2}(?:\.5)?)\b/);
  if (m) { const v = +m[1]; if (cat === 'shoes') return { kind: 'shoe', sys: v > 30 ? 'EU' : 'US', v }; if (cat === 'bottom' && v >= 24) return { kind: 'waist', v }; return { kind: 'num', sys: 'US', v }; }
  return null;
};

// ------------------------------------------------------------------ scoring
FM.fitScore = (item, body, profile) => {
  const why = [];
  const cat = item.cat, size = FM.parseSize(item.size, cat), meas = item.meas || {};
  const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
  const letterDist = (a, b) => Math.abs(FM.LETTERS.indexOf(a) - FM.LETTERS.indexOf(b));
  let score = 0.55, known = false;

  if ((cat === 'top' || cat === 'outer' || cat === 'dress') && body.targetP2P && meas.p2p) {
    const target = body.targetP2P + (cat === 'outer' ? 1 : 0);
    score = gauss(meas.p2p - target, 1.3); known = true;
    why.push(`pit-to-pit ${meas.p2p}″ vs your ideal ${target.toFixed(1)}″`);
    if (meas.length && body.targetLength) { const l = gauss(meas.length - body.targetLength, 1.6); score = 0.7 * score + 0.3 * l; why.push(`length ${meas.length}″ vs ideal ${body.targetLength.toFixed(1)}″`); }
  } else if (cat === 'bottom' && body.waistSize && (meas.waist || size?.kind === 'waist')) {
    const w = meas.waist || size.v; score = gauss(w - body.waistSize, 1.1); known = true;
    why.push(`waist ${w}″ vs your ${body.waistSize}″`);
    const ins = meas.inseam || size?.inseam;
    if (ins && body.inseam) { score = 0.65 * score + 0.35 * gauss(ins - body.inseam - (profile.quiz.stack ? 1.5 : 0), 1.3); why.push(`inseam ${ins}″ vs your ${body.inseam}″`); }
  } else if (size?.kind === 'letter') {
    let mine = cat === 'bottom' ? body.bottomLetter : body.topSize;
    // use the brand's own size chart when we have it: a Nike L and a Stüssy L are different shirts
    const B = profile.body, bodyIn = cat === 'bottom' ? +(B.pantWaist || B.waist) : +B.chest;
    const brandFit = FM.brandSize?.(item.brand || item.title, B.masc === 'women' ? 'women' : 'men', cat === 'bottom' ? 'bottom' : 'top', bodyIn);
    if (brandFit) mine = brandFit.size;
    if (mine) {
      let d = letterDist(size.v, mine);
      const fit = cat === 'bottom' ? profile.quiz.fitBottom : profile.quiz.fitTop;
      if (fit === 'oversized' && FM.LETTERS.indexOf(size.v) === FM.LETTERS.indexOf(mine) + 1) d = 0;
      score = [1, 0.5, 0.12][Math.min(d, 2)]; known = true;
      why.push(brandFit
        ? `${item.brand} ${size.v}; by ${item.brand}'s chart you're a ${mine} (${brandFit.range[0]}–${brandFit.range[1]}″ ${cat === 'bottom' ? 'waist' : 'chest'})${fit === 'oversized' ? ', sizing up for oversized' : ''}`
        : `size ${size.v} vs your ${mine}${fit === 'oversized' ? ' (sizing up for oversized)' : ''}`);
    }
  } else if (size?.kind === 'shoe' && body.shoe) {
    let v = size.v, sys = size.sys || 'US';
    const mens = profile.body.masc !== 'women';
    if (sys === 'UK') v = v + (mens ? 1 : 2);
    if (sys === 'EU') v = (v - 31.3) / 1.27 + (mens ? 0 : 1.5);
    score = gauss(v - body.shoe, 0.45); known = true; why.push(`shoe ≈ US ${v.toFixed(1)} vs your ${body.shoe}`);
  } else if (size?.kind === 'onesize' || cat === 'accessory') { score = 0.8; known = true; why.push('one size / accessory'); }
  else if (size?.kind === 'num' && body.topSize && profile.body.masc === 'women') {
    const v = size.sys === 'UK' ? size.v - 4 : size.v;
    const l = FM.WOMEN_NUM[Math.round(v / 2) * 2];
    if (l) { score = [1, 0.5, 0.12][Math.min(letterDist(l, cat === 'bottom' ? body.bottomLetter : body.topSize), 2)]; known = true; why.push(`size ${size.sys} ${size.v} ≈ ${l}`); }
  }
  if (!known) why.push('size unclear');
  return { score, why };
};

FM.colorScore = (item, coloring, quiz) => {
  const cols = item.colors?.length ? item.colors : (item.colorNames || []).map(n => FM.COLOR_WORDS[n]).filter(Boolean).map(hex => ({ hex, lab: FM.hexToLab(hex), share: 1 }));
  if (!cols.length) return { score: 0.5, why: ['no color info'], swatches: [] };
  const pal = coloring.palette.colors.map(FM.hexToLab);
  const avoid = FM.AVOID[coloring.palette.family].map(FM.hexToLab);
  const neutrals = FM.NEUTRALS.map(FM.hexToLab);
  let s = 0, tot = 0, bestName = '';
  const totalShare = cols.reduce((a, c) => a + c.share, 0);
  for (const c of cols) {
    const dPal = Math.min(...pal.map(p => FM.deltaE(c.lab, p)));
    const dAvoid = Math.min(...avoid.map(p => FM.deltaE(c.lab, p)));
    const dNeutral = Math.min(...neutrals.map(p => FM.deltaE(c.lab, p)));
    let v = 1 / (1 + Math.pow(dPal / 14, 2));
    if (dAvoid < 10) v *= 0.55;
    if (quiz.colorTaste === 'neutral' && dNeutral < 12) v = Math.max(v, 0.75);
    if (quiz.colorTaste === 'bold' && FM.chroma(c.lab) > 40) v = Math.min(1, v + 0.15);
    if (quiz.colorTaste === 'neutral' && FM.chroma(c.lab) > 45) v *= 0.8;
    s += v * c.share; tot += c.share;
  }
  let score = s / tot;
  // match garment contrast to personal contrast
  if (cols.length > 1) {
    const Ls = cols.map(c => c.lab[0]); const gc = Math.max(...Ls) - Math.min(...Ls);
    const fitC = 1 - Math.min(1, Math.abs(gc - coloring.contrast) / 60);
    score = 0.85 * score + 0.15 * fitC;
  }
  const why = [`${Math.round(score * 100)}% match to your ${coloring.season} palette`];
  // colors from the user's own inspiration photos pull the score toward what they already wear
  if (quiz.inspo?.length) {
    const ins = quiz.inspo.map(c => ({ lab: FM.hexToLab(c.hex), w: c.share }));
    let m = 0;
    for (const c of cols) m += c.share * Math.max(...ins.map(i => 1 / (1 + (FM.deltaE(c.lab, i.lab) / 12) ** 2) * (0.6 + 0.4 * Math.min(1, i.w * 4))));
    m /= totalShare;
    score = 0.6 * score + 0.4 * m;
    if (m > 0.6) why.push('looks like the photos you uploaded');
  }
  return { score, why, swatches: cols.map(c => c.hex), totalShare };
};

FM.priceScore = (item, quiz) => {
  const max = +quiz.budget || 60, p = item.price || 0;
  if (!p) return { score: 0.6, why: [] };
  if (p > max) return { score: Math.max(0, 1 - (p - max) / max) * 0.4, why: [`$${p} is over your $${max} budget`] };
  return { score: 0.75 + 0.25 * (1 - p / max), why: [`$${p} within budget`] };
};

FM.WEIGHTS = { style: 0.4, color: 0.25, fit: 0.25, price: 0.1 };

FM.scoreItem = (item, ctx) => {
  const { profile, body, coloring, model, prior } = ctx;
  const feats = item.feats || (item.feats = FM.tokens(item));
  const style = model.prob(feats, prior);
  const fit = FM.fitScore(item, body, profile);
  const color = FM.colorScore(item, coloring, profile.quiz);
  const price = FM.priceScore(item, profile.quiz);
  let total = FM.WEIGHTS.style * style + FM.WEIGHTS.color * color.score + FM.WEIGHTS.fit * fit.score + FM.WEIGHTS.price * price.score;
  // hard filters
  const t = FM.textOf(item);
  const g = profile.body.masc;
  if (g === 'men' && /\bwomen'?s\b/.test(t) && !/unisex/.test(t)) total *= 0.6;
  if (g === 'women' && /\bmen'?s\b/.test(t) && !/women|unisex/.test(t)) total *= 0.75;
  if (profile.quiz.categories?.length && !profile.quiz.categories.includes(item.cat) && item.cat !== 'other') total *= 0.7;
  return { total, style, fit, color, price };
};

if (typeof module !== 'undefined') module.exports = FM;
