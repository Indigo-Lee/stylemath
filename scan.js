// Hero-side animation: walks through what the ranker actually does to each listing,
// using the visitor's own numbers when they've entered them.
(function () {
  const $ = s => document.querySelector(s);
  if (!$('#scLog')) return;

  const SHAPES = {
    tee: '<path d="M30 20 L42 15 Q50 23 58 15 L70 20 L87 34 L77 45 L70 39 L70 88 L30 88 L30 39 L23 45 L13 34 Z"/>',
    jacket: '<path d="M32 15 L44 10 Q50 17 56 10 L68 15 L80 25 L88 80 L78 82 L72 42 L72 90 L28 90 L28 42 L22 82 L12 80 L20 25 Z"/><path d="M50 17 V90" stroke="rgba(0,0,0,.35)" stroke-width="1.5" fill="none"/>',
    knit: '<path d="M32 15 L44 11 Q50 18 56 11 L68 15 L80 25 L87 80 L78 82 L72 42 L72 88 L28 88 L28 42 L22 82 L13 80 L20 25 Z"/><path d="M28 82 H72 M30 30 V80 M38 30 V80 M46 30 V80 M54 30 V80 M62 30 V80 M70 30 V80" stroke="rgba(0,0,0,.18)" stroke-width="1.2" fill="none"/>',
    pants: '<path d="M30 9 H70 L77 93 H58 L50 37 L42 93 H23 Z"/><path d="M30 15 H70" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/>',
  };
  const PTS = { tee: [[42, 45], [58, 60], [50, 78]], jacket: [[38, 40], [62, 55], [45, 75]], knit: [[40, 45], [60, 62], [50, 30]], pants: [[40, 30], [62, 60], [36, 75]] };
  const LISTINGS = [
    { t: 'Carhartt Detroit jacket', shape: 'jacket', kind: 'top', size: 'L', price: 48, color: '#8a5a2b', p2p: 24, len: 27.5, quote: 'pit to pit 24in', style: .82 },
    { t: "Vintage Levi's 501", shape: 'pants', kind: 'bottom', size: 'W32 L32', price: 38, color: '#3d5a80', waist: 16, inseam: 31, quote: 'waist 16" flat', style: .78 },
    { t: 'Ralph Lauren cable knit', shape: 'knit', kind: 'top', size: 'L', price: 55, color: '#2f4a3a', p2p: 23, len: 27, quote: 'ptp 23 inches', style: .74 },
    { t: 'Patagonia Synchilla fleece', shape: 'jacket', kind: 'top', size: 'M', price: 42, color: '#cbb894', p2p: 21.5, len: 26, quote: 'chest 21.5"', style: .69 },
    { t: 'Stüssy graphic tee', shape: 'tee', kind: 'top', size: 'XL', price: 30, color: '#1d1d1f', p2p: 24.4, len: 29.5, quote: 'p2p 62cm', style: .63 },
    { t: 'Dickies 874 work pants', shape: 'pants', kind: 'bottom', size: 'W33', price: 26, color: '#6b5b3e', waist: 16.5, inseam: 30, quote: 'waist 16.5 across', style: .71 },
    { t: "Arc'teryx Beta shell", shape: 'jacket', kind: 'top', size: 'L', price: 145, color: '#b3392a', p2p: 23.5, len: 29, quote: 'armpit to armpit 23.5', style: .8 },
    { t: 'Ralph Lauren oxford shirt', shape: 'tee', kind: 'top', size: 'L', price: 28, color: '#a9c1de', p2p: 23, len: 31, quote: 'chest 23 length 31', style: .76 },
    { t: 'Nike ACG fleece pants', shape: 'pants', kind: 'bottom', size: 'M', price: 34, color: '#4b4f3a', waist: 15, inseam: 29.5, quote: 'inseam 29.5', style: .58 },
  ];

  function ctx() {
    let b = {}, col = null, budget = 60;
    try { b = FM.analyzeBody(bodyInches()); } catch (e) {}
    try { col = FM.analyzeColoring(profile.coloring); } catch (e) {}
    try { budget = profile.quiz.budget || 60; } catch (e) {}
    return {
      p2p: b.targetP2P || 22.5, len: b.targetLength || 28.5, waist: b.waistSize || 32, inseam: b.inseam || 32, size: b.topSize || 'L',
      season: col ? col.season : 'Deep Autumn', palette: (col && col.palette ? col.palette.colors : FM.SEASONS['Deep Autumn'].colors), budget,
    };
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const visible = () => !document.hidden && $('#profile') && $('#profile').classList.contains('on');
  async function wait(ms) { await sleep(ms); while (!visible()) await sleep(400); }
  const log = $('#scLog'), rank = $('#scRank'), ph = $('#scPh'), scoreEl = $('#scScore');
  function line(html, cls) { const li = document.createElement('li'); if (cls) li.className = cls; li.innerHTML = html; log.appendChild(li); while (log.children.length > 12) log.firstChild.remove(); }
  const gauss = (d, s) => Math.exp(-((d / s) ** 2));
  const tick = ok => ok ? '<span class="ok">✓</span>' : '<span class="no">✗</span>';

  let n = 0, best = [], i = 0;
  async function run() {
    while (true) {
      const c = ctx(), it = LISTINGS[i++ % LISTINGS.length];
      n += 3 + Math.floor(Math.random() * 7);
      if (n > 80) { n = 4; best = []; rank.innerHTML = ''; }
      $('#scN').textContent = n; $('#scBar').style.width = (n / 80 * 100) + '%';
      log.innerHTML = ''; scoreEl.classList.remove('show');
      ph.innerHTML = `<svg viewBox="0 0 100 100" fill="${it.color}">${SHAPES[it.shape]}</svg>`; ph.classList.add('scanning');
      $('#scT').textContent = it.t; $('#scS').textContent = `size ${it.size} · $${it.price}`;
      await wait(500);

      line('Reading the listing description', 'h'); await wait(600);
      let fit;
      if (it.kind === 'top') {
        line(`found "<b>${it.quote}</b>" → ${it.p2p.toFixed(1)}″ flat`); await wait(450);
        const d1 = Math.abs(it.p2p - c.p2p), d2 = Math.abs(it.len - c.len);
        line(`pit to pit ${it.p2p.toFixed(1)}″ vs your ideal ${c.p2p.toFixed(1)}″ · Δ${d1.toFixed(1)} ${tick(d1 <= 1.2)}`); await wait(450);
        line(`length ${it.len.toFixed(1)}″ vs your ideal ${c.len.toFixed(1)}″ · Δ${d2.toFixed(1)} ${tick(d2 <= 1.5)}`); await wait(450);
        fit = .65 * gauss(d1, 1.4) + .35 * gauss(d2, 2);
      } else {
        const w = it.waist * 2, d1 = Math.abs(w - c.waist), d2 = Math.abs(it.inseam - c.inseam);
        line(`found "<b>${it.quote}</b>" → waist ${w}″ around`); await wait(450);
        line(`waist ${w}″ vs your ${c.waist}″ · Δ${d1.toFixed(1)} ${tick(d1 <= 1.5)}`); await wait(450);
        line(`inseam ${it.inseam}″ vs your ${c.inseam}″ · Δ${d2.toFixed(1)} ${tick(d2 <= 1.5)}`); await wait(450);
        fit = .6 * gauss(d1, 1.6) + .4 * gauss(d2, 1.8);
      }

      line('Sampling colors from the photo', 'h');
      for (const [x, y] of PTS[it.shape]) { const p = document.createElement('span'); p.className = 'pt'; p.style.left = x + '%'; p.style.top = y + '%'; p.style.background = it.color; ph.appendChild(p); await wait(220); }
      const lab = FM.hexToLab(it.color);
      let dE = 1e9, near = c.palette[0];
      for (const h of c.palette) { const d = FM.deltaE(lab, FM.hexToLab(h)); if (d < dE) { dE = d; near = h; } }
      const color = Math.max(0, Math.min(1, 1 - (dE - 6) / 34));
      line(`<span class="sw" style="background:${it.color}"></span>${it.color} vs <span class="sw" style="background:${near}"></span>your ${c.season}`); await wait(450);
      line(`ΔE2000 ${dE.toFixed(1)} ${tick(dE < 20)}`); await wait(450);
      ph.classList.remove('scanning');

      line('Checking style and price', 'h'); await wait(450);
      const price = it.price <= c.budget ? 1 : Math.max(0, 1 - (it.price - c.budget) / c.budget);
      line(`taste match ${it.style.toFixed(2)} · $${it.price} vs your $${c.budget} max ${tick(price === 1)}`); await wait(500);

      const score = Math.round(100 * (.4 * it.style + .25 * color + .25 * fit + .1 * price));
      line(`score <b>${score}</b> = 40% style · 25% color · 25% fit · 10% price`, 'h');
      scoreEl.textContent = score; scoreEl.classList.add('show');

      best = best.filter(b => b.t !== it.t).concat({ t: it.t, s: score }).sort((a, b) => b.s - a.s).slice(0, 4);
      rank.innerHTML = best.map(b => `<li><span>${b.t}</span><b>${b.s}</b></li>`).join('');
      await wait(1700);
    }
  }
  run();
})();
