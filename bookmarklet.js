(async () => {
  const APP = '__APP__';
  const MAX_ITEMS = 80, DETAIL_ITEMS = 40, DELAY = 300;
  if (!/depop\.com$/.test(location.hostname)) { alert('Open a Depop search, category or shop page first, then click this bookmark.'); return; }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;right:20px;bottom:20px;width:300px;background:#22180f;color:#fff0cf;border:1px solid rgba(255,240,207,.18);font:14px/1.4 -apple-system,Arial,sans-serif;border-radius:6px;padding:16px;box-shadow:0 10px 40px rgba(0,0,0,.4)';
  box.innerHTML = '<b>StyleMath</b><div id="fm-s" style="margin-top:6px;color:#c9b694">Collecting listings…</div>';
  document.body.appendChild(box);
  const status = t => box.querySelector('#fm-s').textContent = t;

  const collect = () => {
    const seen = new Map();
    document.querySelectorAll('a[href^="/products/"]').forEach(a => {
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

  let items = collect();
  for (let i = 0; i < 6 && items.length < MAX_ITEMS; i++) {
    window.scrollTo(0, document.body.scrollHeight); await sleep(1300);
    items = collect(); status(`Found ${items.length} listings…`);
  }
  items = items.slice(0, MAX_ITEMS);

  for (let i = 0; i < Math.min(DETAIL_ITEMS, items.length); i++) {
    status(`Reading descriptions ${i + 1}/${Math.min(DETAIL_ITEMS, items.length)} (for measurements)…`);
    try {
      const html = await fetch(items[i].url, { credentials: 'include' }).then(r => r.text());
      const doc = new DOMParser().parseFromString(html, 'text/html');
      for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
        try { const j = JSON.parse(s.textContent); if (j['@type'] === 'Product') { items[i].title = j.name || ''; items[i].description = (j.description || '').slice(0, 700); items[i].condition = (j.offers?.itemCondition || '').split('/').pop(); } } catch (e) {}
      }
    } catch (e) {}
    await sleep(DELAY);
  }

  const payload = encodeURIComponent(JSON.stringify({ src: 'depop', page: location.href, at: Date.now(), items }));
  const target = APP + '#import=' + payload;
  status(`Got ${items.length} listings.`);
  const btn = document.createElement('button');
  btn.textContent = 'Open in StyleMath →';
  btn.style.cssText = 'margin-top:12px;width:100%;padding:10px;border:0;border-radius:3px;background:#fff0cf;color:#2a1b10;font-weight:700;cursor:pointer';
  btn.onclick = () => { window.open(target, 'fitmath'); box.remove(); };
  box.appendChild(btn);
})();
