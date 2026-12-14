// StyleMath UI. All state lives in localStorage on this device.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem('fm.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('fm.' + k, JSON.stringify(v)); } catch (e) { console.warn('storage full?', e); } },
};

const BODY_FIELDS = [
  ['height', 'Height', 'len', 'Barefoot, standing straight against a wall. Anywhere from 4′11″ to 7′5″'],
  ['weight', 'Weight', 'wt', 'Morning weight is most consistent. Anywhere from 80 to 400 lb'],
  ['chest', 'Chest / bust', 'len', 'Around the fullest part of your chest, tape under your armpits'],
  ['waist', 'Natural waist', 'len', 'Around your narrowest point, just above the belly button'],
  ['pantWaist', 'Pant waist', 'len', 'Around where your jeans actually sit'],
  ['hips', 'Hips / seat', 'len', 'Around the fullest part of your butt, feet together'],
  ['shoulders', 'Shoulder width', 'len', 'Straight across your back, from the bony tip of one shoulder to the other'],
  ['neck', 'Neck', 'len', 'Around the base of your neck, where a shirt collar sits'],
  ['sleeve', 'Sleeve length', 'len', 'From the shoulder tip, down your arm to the wrist bone'],
  ['bicep', 'Bicep', 'len', 'Around your upper arm at its fullest, arm relaxed'],
  ['wrist', 'Wrist', 'len', 'Around your wrist, just above the bone'],
  ['armSpan', 'Arm span', 'len', 'Arms straight out, fingertip to fingertip'],
  ['torso', 'Torso length', 'len', 'From the bump at the base of your neck down to your natural waist'],
  ['inseam', 'Inside leg (inseam)', 'len', 'Along the inside of your leg, crotch down to the ankle bone'],
  ['thigh', 'Top of leg (thigh)', 'len', 'Around the top of one leg, right below the crotch, where jeans feel tightest'],
  ['calf', 'Calf', 'len', 'Around the fullest part of your lower leg'],
  ['footLength', 'Foot length', 'len', 'Standing, heel to the tip of your longest toe'],
  ['shoe', 'Shoe size (US)', 'none', 'The size you usually buy in sneakers'],
];
const CAT_LABELS = { top: 'Tops', outer: 'Outerwear', bottom: 'Bottoms', shoes: 'Shoes', dress: 'Dresses', accessory: 'Accessories' };

let profile = store.get('profile', null) || {
  units: 'imperial', body: { masc: 'men' }, coloring: { skin: '#c69c7e', hair: '#3b2a20', eye: '#5a4030' },
  quiz: { archetypes: {}, patterns: {}, fitTop: 'regular', fitBottom: 'regular', colorTaste: 'balanced', budget: 60, categories: [] },
};
let items = store.get('items', []);
let ratings = store.get('ratings', {});
let model = new FM.Model(store.get('model', null));

// ------------------------------------------------------------------ tabs
function showTab(name) {
  $$('.tab').forEach(t => t.classList.toggle('on', t.id === name));
  const tabBtns = $$('#tabs button'), at = tabBtns.findIndex(b => b.dataset.tab === name);
  tabBtns.forEach((b, i) => { b.classList.toggle('on', i === at); b.classList.toggle('past', i < at); });
  if (name === 'numbers') renderNumbers();
  if (name === 'shop') renderShop();
  if (name === 'feed') renderFeed();
  window.scrollTo(0, 0);
}
$$('#tabs button').forEach(b => b.onclick = () => showTab(b.dataset.tab));
$$('[data-go]').forEach(b => b.onclick = () => showTab(b.dataset.go));
$('#toNext').onclick = () => showTab(items.length ? 'feed' : 'shop');
$('#searchDepop') && ($('#searchDepop').onclick = startDepopSearch);
$('#home').onclick = () => showTab('profile');

// ------------------------------------------------------------------ profile form
function unitOf(kind) { const metric = profile.units === 'metric'; return kind === 'len' ? (metric ? 'cm' : 'in') : kind === 'wt' ? (metric ? 'kg' : 'lb') : ''; }
function toDisplay(v, kind) { if (v == null || v === '') return ''; if (profile.units !== 'metric') return v; return kind === 'len' ? +(v * 2.54).toFixed(1) : kind === 'wt' ? +(v / 2.20462).toFixed(1) : v; }
function fromDisplay(v, kind) { if (v === '' || v == null) return ''; v = +v; if (profile.units !== 'metric') return v; return kind === 'len' ? v / 2.54 : kind === 'wt' ? v * 2.20462 : v; }

function buildForm() {
  if ($('#archetypes')) $('#archetypes').innerHTML = Object.entries(FM.ARCHETYPES).map(([a, words]) =>
    `<div class="a">${a} <small>${words.slice(0, 4).join(', ')}…</small><div class="seg" data-arch="${a}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div></div>`).join('');
  if ($('#patterns')) $('#patterns').innerHTML = Object.keys(FM.PATTERNS).map(p =>
    `<div class="p">${p}<div class="seg" data-pat="${p}"><button type="button" data-v="hate">Hate</button><button type="button" data-v="">Fine</button><button type="button" data-v="love">Love</button></div></div>`).join('');
  $('#cats').innerHTML = Object.entries(CAT_LABELS).map(([k, l]) => `<label><input type="checkbox" data-cat="${k}"> ${l}</label>`).join('');
}

function fillForm() {
  $('#units').value = profile.units; $('#masc').value = profile.body.masc || 'men'; $('#build').value = profile.body.build || '';
  ['skin', 'hair', 'eye', 'jewelry', 'sun'].forEach(k => { if (profile.coloring[k] != null) $('#' + k).value = profile.coloring[k]; });
  const q = profile.quiz;
  $$('[data-arch]').forEach(s => s.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === +(q.archetypes[s.dataset.arch] ?? 3))));
  $$('[data-pat]').forEach(s => s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === (q.patterns[s.dataset.pat] || ''))));
  ['fitTop', 'fitBottom', 'colorTaste', 'budget', 'brandsLove', 'brandsAvoid'].forEach(k => { if (q[k] != null) $('#' + k).value = q[k]; });
  $('#stack').checked = !!q.stack; $('#cropped').checked = !!q.cropped;
  $$('[data-cat]').forEach(c => c.checked = (q.categories || []).includes(c.dataset.cat));
}

function readForm() {
  profile.body.masc = $('#masc').value; profile.body.build = $('#build').value;
  ['skin', 'hair', 'eye', 'jewelry', 'sun'].forEach(k => profile.coloring[k] = $('#' + k).value);
  // these questions were removed from the form; drop old answers so they stop steering results
  ['veins', 'fitz', 'seasonOverride'].forEach(k => delete profile.coloring[k]);
  const q = profile.quiz;
  ['fitTop', 'fitBottom', 'colorTaste', 'brandsLove', 'brandsAvoid'].forEach(k => q[k] = $('#' + k).value);
  q.budget = +$('#budget').value || 60;
  q.stack = $('#stack').checked; q.cropped = $('#cropped').checked;
  q.categories = $$('[data-cat]').filter(c => c.checked).map(c => c.dataset.cat);
  store.set('profile', profile);
}

document.addEventListener('click', e => {
  const b = e.target.closest('.seg button'); if (!b) return;
  const seg = b.parentElement;
  seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  if (seg.dataset.arch) profile.quiz.archetypes[seg.dataset.arch] = +b.dataset.v;
  if (seg.dataset.pat) profile.quiz.patterns[seg.dataset.pat] = b.dataset.v;
  store.set('profile', profile);
});
$('#profile').addEventListener('input', e => { if (e.target.id !== 'units') readForm(); });
$('#profile').addEventListener('change', e => { if (e.target.id !== 'units') readForm(); if (e.target.id === 'masc' || e.target.id === 'build') window.bodyMapRefresh?.(); });
$('#units').onchange = () => { readForm(); profile.units = $('#units').value; store.set('profile', profile); buildForm(); fillForm(); window.bodyMapRefresh?.(); };

// ------------------------------------------------------------------ inspiration: photos + brands you already like
const POPULAR_BRANDS = ['Ralph Lauren', 'Carhartt', "Levi's", 'Stüssy', 'Patagonia', 'Nike', 'Arc\'teryx', 'The North Face', 'Dickies', 'Supreme', 'Polo Sport', 'Tommy Hilfiger', 'Champion', 'Adidas', 'Brandy Melville', 'Urban Outfitters', 'Reformation', 'Zara', 'Diesel', 'Ed Hardy', 'True Religion', 'Vivienne Westwood', 'Miu Miu', 'Free People'];
const brandList = () => ($('#brandsLove').value || '').split(',').map(s => s.trim()).filter(Boolean);
function renderBrandChips() {
  if (!$('#brandChips')) return;
  const have = brandList().map(b => b.toLowerCase());
  const all = [...new Set([...POPULAR_BRANDS, ...brandList()])];
  $('#brandChips').innerHTML = all.map(b => `<button type="button" class="${have.includes(b.toLowerCase()) ? 'on' : ''}" data-brand="${b.replace(/"/g, '&quot;')}">${b}</button>`).join('');
}
$('#brandChips')?.addEventListener('click', e => {
  const b = e.target.closest('[data-brand]'); if (!b) return;
  const name = b.dataset.brand, list = brandList(), i = list.findIndex(x => x.toLowerCase() === name.toLowerCase());
  if (i >= 0) list.splice(i, 1); else list.push(name);
  $('#brandsLove').value = list.join(', '); readForm(); renderBrandChips();
});
$('#brandsLove').addEventListener('change', renderBrandChips);

function mergeInspoColors(imgs) {
  // pool every photo's dominant colors, then merge near-duplicates (ΔE2000 < 10)
  const pool = imgs.flatMap(im => im.colors.map(c => ({ hex: c.hex, lab: FM.hexToLab(c.hex), share: c.share / imgs.length }))).sort((a, b) => b.share - a.share);
  const out = [];
  for (const c of pool) { const m = out.find(o => FM.deltaE(o.lab, c.lab) < 10); if (m) m.share += c.share; else out.push({ ...c }); }
  return out.sort((a, b) => b.share - a.share).slice(0, 10).map(({ hex, share }) => ({ hex, share: +share.toFixed(3) }));
}
function renderInspo() {
  const q = profile.quiz, imgs = q.inspoImgs || [];
  $('#inspoGrid').innerHTML = imgs.map((im, i) => `<figure><img src="${im.thumb}" alt=""><button type="button" data-rm="${i}" aria-label="Remove">×</button></figure>`).join('');
  $('#inspoPalette').innerHTML = (q.inspo || []).map(c => `<i title="${c.hex}" style="background:${c.hex}"></i>`).join('');
}
$('#inspoGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-rm]'); if (!b) return;
  const q = profile.quiz; q.inspoImgs.splice(+b.dataset.rm, 1); q.inspo = mergeInspoColors(q.inspoImgs);
  store.set('profile', profile); renderInspo();
});
$('#inspoFiles').onchange = async e => {
  const q = profile.quiz; q.inspoImgs = q.inspoImgs || [];
  for (const f of [...e.target.files].slice(0, 12)) {
    const img = await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = URL.createObjectURL(f); });
    if (!img) continue;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 96; g.drawImage(img, 0, 0, 96, 96);
    const colors = FM.garmentColors(g.getImageData(0, 0, 96, 96).data, 96, 96).map(x => ({ hex: x.hex, share: x.share }));
    const t = document.createElement('canvas'), s = 160 / Math.max(img.width, img.height);
    t.width = Math.round(img.width * s); t.height = Math.round(img.height * s); t.getContext('2d').drawImage(img, 0, 0, t.width, t.height);
    URL.revokeObjectURL(img.src);
    q.inspoImgs.push({ thumb: t.toDataURL('image/jpeg', .7), colors });
  }
  q.inspoImgs = q.inspoImgs.slice(-12); q.inspo = mergeInspoColors(q.inspoImgs);
  store.set('profile', profile); renderInspo(); e.target.value = '';
};

// ------------------------------------------------------------------ analysis
function bodyInches() { return { ...profile.body, fitTop: profile.quiz.fitTop, cropped: profile.quiz.cropped }; }
function context() {
  const body = FM.analyzeBody(bodyInches());
  const coloring = FM.analyzeColoring(profile.coloring);
  const prior = FM.priorWeights(profile.quiz, body);
  return { profile, body, coloring, model, prior };
}

const fmtLen = v => profile.units === 'metric' ? (v * 2.54).toFixed(1) + ' cm' : v.toFixed(1) + '″';
function renderNumbers() {
  readForm();
  const { body, coloring } = context();
  const stat = (k, v, n = '') => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div>${n ? `<div class="n">${n}</div>` : ''}</div>`;
  const conv = v => typeof v === 'string' && v.endsWith('″') && profile.units === 'metric' ? fmtLen(parseFloat(v)) : v;
  const axis = (left, right, v) => `<div class="axis"><span>${left}</span><div class="bar"><b style="left:${(v + 1) * 50}%"></b></div><span>${right}</span></div>`;
  const sizes = [
    body.topSize && stat('Top size', body.topSize, 'from chest'),
    body.waistSize && stat('Pant size', `W${body.waistSize}${body.inseam ? ' L' + body.inseam : ''}`, body.bottomLetter ? `or ${body.bottomLetter}` : ''),
    body.shoe && stat('Shoe', 'US ' + body.shoe),
    body.shape && stat('Body shape', body.shape),
  ].filter(Boolean).join('');
  const hasBody = sizes || body.derived.length;
  $('#numbersOut').innerHTML = `
    <div class="card"><h2>Fit</h2>
      ${hasBody ? `<div class="stats">${sizes}${body.derived.map(([k, v, n]) => stat(k, conv(v), n)).join('')}</div>` : '<p class="hint">Add measurements on the first tab to see these.</p>'}
      ${body.notes.length ? `<h3>What that means</h3><ul class="notes">${body.notes.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}
    </div>
    <div class="card"><h2>Coloring</h2>
      <div class="stats">
        ${stat('Season', coloring.season, coloring.palette.desc)}
        ${stat('Undertone', coloring.undertone, `warmth score ${coloring.warmth.toFixed(2)}`)}
        ${stat('Contrast', coloring.contrastLevel, `ΔL* ${coloring.contrast.toFixed(0)} between skin, hair and eyes`)}
        ${stat('Skin ITA°', coloring.ita.toFixed(1) + '°', `${coloring.itaName} · Fitzpatrick ${coloring.fitzpatrick}`)}
        ${stat('Skin L*a*b*', coloring.skin.map(v => v.toFixed(0)).join(' / '), `hue angle ${coloring.skinHue.toFixed(0)}°`)}
      </div>
      <h3>Where you sit</h3>
      ${axis('Cool', 'Warm', coloring.warmth)}${axis('Light', 'Deep', coloring.depth)}${axis('Soft', 'Bright', coloring.clarity)}
      <h3>Your best colors</h3><div class="palette">${coloring.palette.colors.map(c => `<i style="background:${c}" title="${c}"></i>`).join('')}</div>
      <h3>Colors that work against you</h3><div class="palette avoid">${FM.AVOID[coloring.palette.family].map(c => `<i style="background:${c}" title="${c}"></i>`).join('')}</div>
      <p class="hint">ITA° is the dermatology measure of skin lightness. Season and undertone are fashion color theory: useful for ranking, not gospel.</p>
    </div>`;
}

// ------------------------------------------------------------------ shop
function renderShop() {
  readForm();
  const app = location.origin + location.pathname;
  fetch('bookmarklet.js').then(r => r.text()).then(src => {
    $('#bookmarklet').href = 'javascript:' + encodeURIComponent(src.replace('__APP__', app));
  });
  const plan = searchPlan();
  $('#searches').innerHTML = plan.queries.map(q => `<a target="_blank" rel="noopener" href="https://www.depop.com/search/?q=${encodeURIComponent(q)}">${q}</a>`).join('');
  $('#planInfo').textContent = `${plan.queries.length} searches · looking for ${plan.sizes.filter(Boolean).join(', ') || 'any size'}`;
  $('#importInfo').textContent = items.length ? `${items.length} listings saved, ${Object.keys(ratings).length} rated.` : 'Nothing imported yet.';
}
$('#bookmarklet').onclick = e => { e.preventDefault(); alert('Drag this button to your bookmarks bar, then click it while you are on a Depop page.'); };
$('#clearItems').onclick = () => { if (confirm('Remove all imported listings?')) { items = []; store.set('items', items); renderShop(); updateCount(); } };
$('#resetModel').onclick = () => { if (confirm('Forget everything learned from your likes and dislikes?')) { model = new FM.Model(); ratings = {}; store.set('model', model); store.set('ratings', ratings); renderShop(); } };

// ------------------------------------------------------------------ one-click Depop search
// The searches StyleMath runs for you: your top styles and loved brands, crossed with what you're shopping for.
function searchPlan() {
  const g = profile.body.masc === 'women' ? "women's" : profile.body.masc === 'men' ? "men's" : '';
  const q = profile.quiz, b = FM.analyzeBody(bodyInches());
  const vibes = Object.entries(q.archetypes || {}).filter(([, v]) => v >= 4).sort((a, b) => b[1] - a[1]).map(([a]) => a);
  const brands = (q.brandsLove || '').split(',').map(s => s.trim()).filter(Boolean);
  const cats = q.categories?.length ? q.categories : ['top', 'outer', 'bottom'];
  const catWord = { top: 'top', outer: 'jacket', bottom: b.waistSize ? `jeans ${b.waistSize}` : 'jeans', shoes: b.shoe ? `shoes ${b.shoe}` : 'shoes', dress: 'dress', accessory: 'accessories' };
  const out = [];
  brands.slice(0, 5).forEach((br, i) => out.push(`${g} ${br} ${catWord[cats[i % cats.length]]}`.trim()));
  for (const c of cats) for (const v of (vibes.length ? vibes.slice(0, 2) : ['vintage'])) out.push(`${g} ${FM.ARCHETYPES[v]?.[0] || v} ${catWord[c]}`.trim());
  const sizes = [b.topSize, b.bottomLetter, b.waistSize || '', b.shoe || ''].filter(Boolean).map(String);
  return { queries: [...new Set(out)].slice(0, 12), sizes };
}
let depopTab = null;
function startDepopSearch() {
  const plan = searchPlan();
  depopTab = window.open('https://www.depop.com/search/?q=' + encodeURIComponent(plan.queries[0] || 'vintage'), 'stylemath-depop');
  showTab('shop');
  $('#searchStatus').hidden = false;
  $('#searchStatus').textContent = 'Depop is open in a new tab. Click “StyleMath” in your bookmarks bar there. It runs every search and sends the results back here.';
}
addEventListener('message', e => {
  if (e.origin !== 'https://www.depop.com') return;
  if (e.data?.type === 'stylemath-hello') e.source.postMessage({ type: 'stylemath-plan', plan: searchPlan() }, e.origin);
  if (e.data?.type === 'stylemath-import' && e.data.data?.items) { $('#searchStatus').hidden = true; importPayload(e.data.data); }
});

// ------------------------------------------------------------------ import
function colorNamesFrom(text) {
  const t = text.toLowerCase(), found = [];
  Object.keys(FM.COLOR_WORDS).sort((a, b) => b.length - a.length).forEach(w => { if (new RegExp('\\b' + w + '\\b').test(t) && !found.some(f => f.includes(w))) found.push(w); });
  return found.filter(w => FM.COLOR_WORDS[w]);
}
function extractColors(item) {
  return new Promise(res => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96;
        const g = cv.getContext('2d'); g.drawImage(img, 0, 0, 96, 96);
        res(FM.garmentColors(g.getImageData(0, 0, 96, 96).data, 96, 96).map(c => ({ hex: c.hex, lab: c.lab, share: c.share })));
      } catch (e) { res([]); }
    };
    img.onerror = () => res([]);
    img.src = item.img.replace(/\/P\d+\.jpg$/, '/P5.jpg');
  });
}
async function importPayload(data) {
  const known = new Map(items.map(i => [i.url, i]));
  let added = 0;
  for (const raw of data.items || []) {
    const it = { ...(known.get(raw.url) || {}), ...raw };
    const text = [it.alt, it.title, it.description].join(' ');
    it.cat = FM.category(text);
    it.colorNames = colorNamesFrom([it.alt, it.title].join(' '));
    it.meas = FM.parseMeasurements([it.title, it.description].join(' '));
    it.facts = FM.listingFacts([it.alt, it.title, it.description].join(' '));
    delete it.feats;
    if (!known.has(it.url)) added++;
    known.set(it.url, it);
  }
  items = [...known.values()].slice(-600);
  store.set('items', items);
  updateCount(); showTab('feed');
  $('#feedHint').textContent = `Added ${added} new listings. Reading garment colors from the photos…`;
  const todo = items.filter(i => !i.colors);
  for (let i = 0; i < todo.length; i += 6) {
    await Promise.all(todo.slice(i, i + 6).map(async it => { it.colors = await extractColors(it); }));
    $('#feedHint').textContent = `Reading garment colors… ${Math.min(i + 6, todo.length)}/${todo.length}`;
  }
  store.set('items', items);
  $('#feedHint').textContent = '';
  renderFeed();
}

// ------------------------------------------------------------------ feed
const pct = v => Math.round(v * 100);
const barColor = v => v > 0.7 ? 'var(--good)' : v > 0.45 ? 'var(--mid)' : 'var(--bad)';
function scored() {
  const ctx = context();
  return items.filter(i => ratings[i.url] !== -1).map(i => ({ item: i, s: FM.scoreItem(i, ctx) }));
}
function renderFeed() {
  readForm();
  const cats = [...new Set(items.map(i => i.cat))];
  const fc = $('#fCat'), cur = fc.value;
  fc.innerHTML = '<option value="">All categories</option>' + cats.map(c => `<option value="${c}">${CAT_LABELS[c] || 'Other'}</option>`).join('');
  fc.value = cats.includes(cur) ? cur : '';
  if (!items.length) { $('#grid').innerHTML = `<div class="empty">No listings yet. Head to <b>3 · Shop</b> to pull some from Depop.</div>`; $('#feedHint').textContent = ''; return; }
  const sort = $('#fSort').value;
  let list = scored().filter(x => !fc.value || x.item.cat === fc.value);
  const key = { total: x => x.s.total, style: x => x.s.style, color: x => x.s.color.score, fit: x => x.s.fit.score, price: x => -(x.item.price || 999) }[sort];
  list.sort((a, b) => key(b) - key(a));
  if (!$('#feedHint').textContent.startsWith('Reading')) $('#feedHint').textContent = `${list.length} listings ranked · ${Object.values(ratings).filter(v => v === 1).length} liked. Every like or dislike retrains your style score.`;
  $('#grid').innerHTML = list.slice(0, 120).map(({ item: i, s }) => {
    const why = [...s.fit.why, ...s.color.why, ...s.price.why].slice(0, 4);
    const bars = [['Style', s.style], ['Color', s.color.score], ['Fit', s.fit.score], ['Price', s.price.score]]
      .map(([k, v]) => `<span>${k}</span><div class="b"><i style="width:${pct(v)}%;background:${barColor(v)}"></i></div><span>${pct(v)}</span>`).join('');
    const sw = (s.color.swatches || []).slice(0, 5).map(c => `<i style="background:${c}"></i>`).join('');
    const r = ratings[i.url];
    return `<article class="item ${r === 1 ? 'liked' : ''}" data-url="${encodeURIComponent(i.url)}">
      <div class="ph"><img loading="lazy" src="${i.img.replace(/\/P\d+\.jpg$/, '/P6.jpg')}" alt="${(i.alt || '').replace(/"/g, '')}"><span class="score">${pct(s.total)}</span></div>
      <div class="body">
        <div><div class="t">${i.brand || i.alt || 'Listing'}</div><div class="s">${[i.size, i.price ? (i.currency || '$') + i.price : '', CAT_LABELS[i.cat]].filter(Boolean).join(' · ')}</div></div>
        ${factsLine(i)}
        <div class="bars">${bars}</div>
        ${sw ? `<div class="dots">${sw}</div>` : ''}
        <ul class="why">${why.map(w => `<li>${w}</li>`).join('')}</ul>
        <div class="btns"><button data-r="-1">👎</button><button data-r="1" class="${r === 1 ? 'on' : ''}">👍</button><a href="${i.url}" target="_blank" rel="noopener">View ↗</a></div>
        ${(o => o ? `<a class="orig" href="${o.url}" target="_blank" rel="noopener">${o.site === "the web" ? "Find the original" : "Original on " + o.site} ↗</a>` : '')(FM.findOriginal?.(i))}
      </div></article>`;
  }).join('');
}
// what we know about the piece itself: real measurements, fabric, era, cut, origin, condition
function factsLine(i) {
  const m = i.meas || {}, f = i.facts || {}, out = [];
  if (m.p2p) out.push(`${m.p2p}″ pit-to-pit`); if (m.length) out.push(`${m.length}″ long`); if (m.waist) out.push(`${m.waist}″ waist`); if (m.inseam) out.push(`${m.inseam}″ inseam`);
  if (f.material) out.push(f.material); if (f.era) out.push(f.era); if (f.cut) out.push(f.cut); if (f.madeIn) out.push('Made in ' + f.madeIn);
  if (i.condition) out.push(i.condition.replace(/Condition$/, '').replace(/([a-z])([A-Z])/g, '$1 $2'));
  if (f.flaw) out.push(`⚠ mentions “${f.flaw}”`);
  const o = FM.findOriginal?.(i); if (o?.model) out.unshift(`Model: ${o.model}`);
  return out.length ? `<div class="facts">${out.map(x => `<span>${x}</span>`).join('')}</div>` : '';
}
function rate(url, v) {
  const it = items.find(i => i.url === url); if (!it) return;
  const ctx = context();
  ratings[url] = v;
  for (let k = 0; k < 3; k++) model.train(it.feats || FM.tokens(it), ctx.prior, v === 1 ? 1 : 0);
  store.set('ratings', ratings); store.set('model', model);
}
$('#grid').addEventListener('click', e => {
  const b = e.target.closest('[data-r]'); if (!b) return;
  rate(decodeURIComponent(b.closest('.item').dataset.url), +b.dataset.r);
  renderFeed();
});
$('#fCat').onchange = renderFeed; $('#fSort').onchange = renderFeed;
function updateCount() { $('#toNext').textContent = items.length ? `See my ${items.length} picks ↗` : 'Start searching ↗'; }

// quick rater: asks about the listings the model is least sure about
let queue = [], qi = 0;
$('#quickRate').onclick = () => {
  if (!items.length) { showTab('shop'); return; }
  const ctx = context();
  queue = items.filter(i => ratings[i.url] == null)
    .map(i => ({ i, u: Math.abs(model.prob(i.feats || (i.feats = FM.tokens(i)), ctx.prior) - 0.5) }))
    .sort((a, b) => a.u - b.u).slice(0, 10).map(x => x.i);
  qi = 0;
  if (!queue.length) { alert('You have rated everything here. Pull more listings from Depop.'); return; }
  $('#rater').hidden = false; showRater();
};
function showRater() {
  if (qi >= queue.length) { closeRater(); return; }
  const it = queue[qi];
  $('#raterImg').src = it.img; $('#raterProg').textContent = `${qi + 1} of ${queue.length}`;
  $('#raterMeta').textContent = [it.brand, it.size, it.price ? (it.currency || '$') + it.price : ''].filter(Boolean).join(' · ');
}
function answer(v) { if (v) rate(queue[qi].url, v); qi++; showRater(); }
function closeRater() { $('#rater').hidden = true; renderFeed(); }
$('#rYes').onclick = () => answer(1); $('#rNo').onclick = () => answer(-1); $('#rSkip').onclick = () => answer(0);
$('#raterClose').onclick = closeRater;
document.addEventListener('keydown', e => {
  if ($('#rater').hidden) return;
  if (e.key === 'ArrowRight') answer(1); else if (e.key === 'ArrowLeft') answer(-1); else if (e.key === 'ArrowDown') answer(0); else if (e.key === 'Escape') closeRater();
});

// ------------------------------------------------------------------ boot
// re-derive parsed fields so parser improvements apply to listings saved earlier
items.forEach(it => {
  it.cat = FM.category([it.alt, it.title, it.description].join(' '));
  it.meas = FM.parseMeasurements([it.title, it.description].join(' '));
  it.facts = FM.listingFacts([it.alt, it.title, it.description].join(' '));
  if (/full price|price drop/i.test(it.size || '')) it.size = '';
  delete it.feats;
});
buildForm(); fillForm(); updateCount(); renderBrandChips(); renderInspo();
if (location.hash.startsWith('#import=')) {
  try {
    const data = JSON.parse(decodeURIComponent(location.hash.slice(8)));
    history.replaceState(null, '', location.pathname);
    importPayload(data);
  } catch (e) { console.error('Import failed', e); }
}

// numeric-only text fields (no spinner arrows in any browser)
document.addEventListener('input', e => { const el = e.target; if (el.matches?.('input[inputmode="decimal"]')) { const v = el.value.replace(/,/g, '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'); if (v !== el.value) el.value = v; } });
