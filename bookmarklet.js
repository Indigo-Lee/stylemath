(async () => {
  const APP = '__APP__', APP_ORIGIN = new URL(APP).origin;
  const PER_SEARCH = 70, MAX_ITEMS = 600, DETAIL_ITEMS = 80, DELAY = 250;
  if (!/depop\.com$/.test(location.hostname)) { alert('Open any Depop page first, then click this bookmark.'); return; }
  if (window.__stylemathRunning) return; window.__stylemathRunning = true;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;right:20px;bottom:20px;width:320px;background:#22180f;color:#fff0cf;border:1px solid rgba(255,240,207,.18);font:14px/1.4 -apple-system,Arial,sans-serif;border-radius:6px;padding:16px;box-shadow:0 10px 40px rgba(0,0,0,.4)';
  box.innerHTML = '<b>StyleMath</b><div id="fm-s" style="margin-top:6px;color:#c9b694">Starting…</div><div style="margin-top:10px;height:3px;background:rgba(255,240,207,.12)"><div id="fm-b" style="height:3px;width:0;background:#fff0cf;transition:width .3s"></div></div>';
  document.body.appendChild(box);
  const status = (t, p) => { box.querySelector('#fm-s').textContent = t; if (p != null) box.querySelector('#fm-b').style.width = Math.round(p * 100) + '%'; };

  // ---- the search plan comes from the StyleMath tab that opened this one
  const plan = await new Promise(res => {
    if (!window.opener) return res(null);
    const on = e => { if (e.origin === APP_ORIGIN && e.data?.type === 'stylemath-plan') { removeEventListener('message', on); res(e.data.plan); } };
    addEventListener('message', on);
    try { window.opener.postMessage({ type: 'stylemath-hello' }, APP_ORIGIN); } catch (e) { res(null); }
    setTimeout(() => res(null), 2500);
  });

  // ---- read listing cards out of any Depop page
  const collect = doc => {
    const seen = new Map();
    doc.querySelectorAll('a[href^="/products/"]').forEach(a => {
      const img = a.querySelector('img'); if (!img) return;
      const href = a.getAttribute('href').split('?')[0];
      if (seen.has(href) || href === '/products/create/') return;
      const lines = a.innerText.split('\n').map(s => s.trim()).filter(Boolean).filter(s => !/^boosted$/i.test(s));
      const prices = (a.innerText.match(/[$£€]\s?\d+(?:[.,]\d{2})?/g) || []).map(p => +p.replace(/[^\d.,]/g, '').replace(',', '.'));
      const nonPrice = lines.filter(l => !/[$£€]\s?\d/.test(l) && !/full price|price drop|% off|free (shipping|postage)|^sold$|^new$/i.test(l));
      const isSize = l => /^(xxs|xs|s|m|l|xl|xxl|\dxl|xxxl|one size|os|w?\d{1,2}(\.5)?(\s?[x\/]\s?l?\d{2})?|(us|uk|eu)\s?\d{1,2}(\.5)?)\b/i.test(l);
      const sizeLine = [...nonPrice].reverse().find(isSize) || '';
      seen.set(href, {
        url: 'https://www.depop.com' + href,
        img: img.src,
        alt: img.alt || '',
        brand: nonPrice[0] && nonPrice[0] !== sizeLine ? nonPrice[0] : '',
        size: sizeLine,
        price: prices.length ? Math.min(...prices) : 0,
        currency: (a.innerText.match(/[$£€]/) || ['$'])[0],
      });
    });
    return [...seen.values()];
  };

  // ---- run one search in a hidden same-site frame, scrolling to load more
  async function search(q) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:0;top:0;width:1300px;height:900px;opacity:.01;pointer-events:none;z-index:-1;border:0';
    f.src = '/search/?q=' + encodeURIComponent(q);
    document.body.appendChild(f);
    await new Promise(r => { f.onload = r; setTimeout(r, 12000); });
    let got = [];
    try {
      const d = f.contentDocument;
      for (let i = 0; i < 12; i++) { await sleep(400); got = collect(d); if (got.length) break; }
      for (let i = 0; i < 3 && got.length < PER_SEARCH; i++) {
        d.scrollingElement.scrollTop = d.scrollingElement.scrollHeight;
        f.contentWindow.dispatchEvent(new Event('scroll'));
        await sleep(1700); got = collect(d);
      }
    } catch (e) {}
    f.remove();
    return got.slice(0, PER_SEARCH).map(it => ({ ...it, query: q }));
  }

  let items = [];
  if (plan?.queries?.length) {
    const all = new Map();
    for (let i = 0; i < plan.queries.length; i++) {
      status(`Searching “${plan.queries[i]}” (${i + 1}/${plan.queries.length})…`, i / plan.queries.length * .6);
      for (const it of await search(plan.queries[i])) if (!all.has(it.url)) all.set(it.url, it);
      status(`Searching… ${all.size} listings so far`, (i + 1) / plan.queries.length * .6);
    }
    items = [...all.values()].slice(0, MAX_ITEMS);
  } else {
    // no plan: just this page, like before
    status('Collecting this page…', .1);
    items = collect(document);
    for (let i = 0; i < 6 && items.length < 80; i++) { window.scrollTo(0, document.body.scrollHeight); await sleep(1300); items = collect(document); status(`Found ${items.length} listings…`, .1 + i * .08); }
  }

  // ---- read descriptions (for real measurements), closest sizes first
  const want = new Set((plan?.sizes || []).map(s => String(s).toLowerCase()));
  const rank = it => want.has((it.size || '').toLowerCase().replace(/^w/, '').split(/\s|\//)[0]) ? 0 : 1;
  const order = items.map((it, i) => [rank(it), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]);
  const n = Math.min(DETAIL_ITEMS, items.length);
  for (let j = 0; j < n; j++) {
    const it = items[order[j]];
    status(`Reading descriptions for measurements ${j + 1}/${n}…`, .6 + j / n * .38);
    try {
      const html = await fetch(it.url, { credentials: 'include' }).then(r => r.text());
      const doc = new DOMParser().parseFromString(html, 'text/html');
      for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
        try { const x = JSON.parse(s.textContent); if (x['@type'] === 'Product') { it.title = x.name || ''; it.description = (x.description || '').slice(0, 700); it.condition = (x.offers?.itemCondition || '').split('/').pop(); } } catch (e) {}
      }
    } catch (e) {}
    await sleep(DELAY);
  }

  // ---- hand everything back
  const data = { src: 'depop', page: location.href, at: Date.now(), items };
  status(`Got ${items.length} listings. Sending to StyleMath…`, 1);
  window.__stylemathRunning = false;
  if (window.opener) {
    try { window.opener.postMessage({ type: 'stylemath-import', data }, APP_ORIGIN); status(`Sent ${items.length} listings to StyleMath. You can close this tab.`, 1); window.opener.focus?.(); setTimeout(() => box.remove(), 8000); return; } catch (e) {}
  }
  const btn = document.createElement('button');
  btn.textContent = 'Open in StyleMath →';
  btn.style.cssText = 'margin-top:12px;width:100%;padding:10px;border:0;border-radius:3px;background:#fff0cf;color:#2a1b10;font-weight:700;cursor:pointer';
  btn.onclick = () => { window.open(APP + '#import=' + encodeURIComponent(JSON.stringify(data)), 'fitmath'); box.remove(); };
  box.appendChild(btn);
})();
