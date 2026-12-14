// Style deck: one card at a time, rate 1–5, it slides to the next. Rate as many or as few as you like.
// Vibes feed the taste model, patterns become love/hate, brands go into your love/avoid lists.
(function () {
  const card = document.getElementById('deckCard');
  if (!card) return;
  const q = profile.quiz;
  q.deck = q.deck || {};

  const vibes = Object.entries(FM.ARCHETYPES).map(([name, words]) => ({ id: 'v:' + name, kind: 'Vibe', name, sub: words.slice(0, 5).join(' · ') }));
  const pats = Object.keys(FM.PATTERNS).map(name => ({ id: 'p:' + name, kind: 'Pattern', name, sub: 'On tops, jackets and bottoms' }));
  const brands = POPULAR_BRANDS.map(name => ({ id: 'b:' + name, kind: 'Brand', name, sub: 'Secondhand pieces from this brand' }));
  // mix the kinds so it doesn't feel like three separate quizzes
  const CARDS = [];
  for (let i = 0; CARDS.length < vibes.length + pats.length + brands.length; i++) {
    if (vibes[i]) CARDS.push(vibes[i]);
    if (brands[i]) CARDS.push(brands[i]);
    if (i % 2 === 0 && pats[i / 2]) CARDS.push(pats[i / 2]);
    if (i > 100) break;
  }

  const list = id => ($('#' + id).value || '').split(',').map(s => s.trim()).filter(Boolean);
  const setList = (id, arr) => { $('#' + id).value = [...new Set(arr)].join(', '); };

  function apply(c, n) {
    q.deck[c.id] = n;
    if (c.kind === 'Vibe') q.archetypes[c.name] = n;
    if (c.kind === 'Pattern') q.patterns[c.name] = n <= 2 ? 'hate' : n >= 4 ? 'love' : '';
    if (c.kind === 'Brand') {
      const low = c.name.toLowerCase(), drop = a => a.filter(b => b.toLowerCase() !== low);
      let love = drop(list('brandsLove')), avoid = drop(list('brandsAvoid'));
      if (n >= 4) love.push(c.name); else if (n <= 1) avoid.push(c.name);
      setList('brandsLove', love); setList('brandsAvoid', avoid);
    }
    readForm(); // saves the whole profile, including the brand fields
    store.set('profile', profile);
  }

  let i = CARDS.findIndex(c => q.deck[c.id] == null); if (i < 0) i = 0;
  function render(dir) {
    const c = CARDS[i], v = q.deck[c.id];
    card.className = 'deck-card' + (dir ? ' in-' + dir : '');
    card.innerHTML = `
      <div class="deck-top"><small class="deck-kind">${c.kind}</small><small class="deck-idx">${String(i + 1).padStart(2, '0')} / ${CARDS.length}</small></div>
      <div class="deck-name">${c.name}</div>
      <div class="deck-sub">${c.sub}</div>
      <div class="deck-scale">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" class="${v === n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="deck-ends"><span>Not me</span><span>Very me</span></div>`;
    const rated = CARDS.filter(x => q.deck[x.id] != null).length;
    $('#deckCount').textContent = `${rated} of ${CARDS.length} rated`;
    $('#deckPrev').disabled = i === 0;
    void card.offsetWidth; card.classList.add('show');
  }
  const go = d => { i = (i + d + CARDS.length) % CARDS.length; render(d > 0 ? 'next' : 'prev'); };
  card.addEventListener('click', e => {
    const b = e.target.closest('[data-n]'); if (!b) return;
    apply(CARDS[i], +b.dataset.n);
    card.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b));
    setTimeout(() => go(1), 220); // brief beat so you see your pick land
  });
  $('#deckPrev').onclick = () => go(-1);
  $('#deckSkip').onclick = () => go(1);
  card.tabIndex = 0;
  card.addEventListener('keydown', e => {
    if (/^[1-5]$/.test(e.key)) card.querySelector(`[data-n="${e.key}"]`).click();
    if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1);
  });
  render();
})();
