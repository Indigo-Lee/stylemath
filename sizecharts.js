// Official brand size charts: BODY measurements in inches, [min, max] per size.
// Collected Dec 2026 from each brand's own size guide (source URL per brand). Where a brand
// lists one number per size instead of a range, the range spans halfway to the next size.
// Secondhand pieces can be older cuts, so a seller's own measurements always win over these.
// one number per size -> ranges that meet halfway between neighbouring sizes
const PTS = o => { const e = Object.entries(o), out = {};
  e.forEach(([k, v], i) => { const lo = i ? (e[i - 1][1] + v) / 2 : v - (e[1][1] - v) / 2, hi = i < e.length - 1 ? (v + e[i + 1][1]) / 2 : v + (v - e[i - 1][1]) / 2; out[k] = [+lo.toFixed(1), +hi.toFixed(1)]; });
  return out; };

FM.BRAND_CHARTS = {
  // ---------- men's (and unisex) ----------
  carhartt: { source: 'https://www.carhartt.com/men-size-guide',
    men: { top: PTS({ XS: 32, S: 36, M: 40, L: 44, XL: 48, XXL: 52, '3XL': 56 }) },
    women: { top: PTS({ XS: 33, S: 35, M: 37, L: 40 }) } }, // women's: coats & parkas guide
  nike: { source: 'https://www.nike.com/size-fit/mens_tops_alpha',
    men: { top: { XXS: [28.1, 31.5], XS: [31.5, 35], S: [35, 37.5], M: [37.5, 41], L: [41, 44], XL: [44, 48.5], XXL: [48.5, 53.5], '3XL': [53.5, 58] } },
    women: { top: { XXS: [27.5, 29.5], XS: [29.5, 32.5], S: [32.5, 35.5], M: [35.5, 38], L: [38, 41], XL: [41, 44.5], XXL: [44.5, 48.5] } } },
  stussy: { source: 'https://www.stussy.com/pages/size-guide', unisex: true,
    men: { top: { XS: [38, 40], S: [42, 44], M: [44, 46], L: [46, 48], XL: [48, 50], XXL: [52, 54] },
      bottom: { XS: [26, 27], S: [28, 29], M: [30, 31], L: [32, 34], XL: [35, 36], XXL: [37, 38] } } },
  ralphlauren: { source: 'https://www.ralphlauren.com/size-guide/size-guide.html',
    men: { top: { XS: [31, 34], S: [35, 37], M: [38, 40], L: [42, 45], XL: [46, 48], XXL: [49, 52] } } },
  patagonia: { source: 'https://www.patagonia.com/guides/size-fit/mens/',
    men: { top: PTS({ XXS: 33, S: 37, M: 40, L: 44, XL: 47, XXL: 50, '3XL': 56 }) },
    women: { top: PTS({ XXS: 31.5, XS: 33, S: 35, M: 37, L: 39.5, XL: 43, XXL: 49 }) } }, // women's: XS/S/M/L from sizes 0–2, 4–6, 8–10, 12–14
  thenorthface: { source: 'https://www.thenorthface.com/en-us/help/size-charts',
    men: { top: { XS: [33, 35], S: [36, 38], M: [39, 41], L: [42, 44], XL: [45, 48], XXL: [49, 52], '3XL': [53, 56] } } },
  levis: { source: 'https://www.levi.com/US/en_US/info/sizeguide',
    men: { top: { XS: [32, 34], S: [35, 37], M: [38, 40], L: [41, 43], XL: [44, 46], XXL: [47, 49], '3XL': [50, 52] } },
    women: { top: PTS({ XXS: 31, XS: 33, S: 35, M: 37, L: 39.5, XL: 42.5, XXL: 45.5 }) } },
  adidas: { source: 'https://www.adidas.com/us/help/size_charts/men-shirts_tops',
    men: { top: { XS: [32.5, 34], S: [34.5, 36], M: [36.5, 39], L: [39.5, 42.5], XL: [43, 46.5], XXL: [47, 51], '3XL': [51.5, 56] } },
    women: { top: { XXS: [28.5, 29.5], XS: [30, 32], S: [32.5, 34.5], M: [35, 37], L: [37.5, 40], XL: [40.5, 43], XXL: [43.5, 46.5] } } },
  champion: { source: 'https://www.champion.com/pages/mens-clothing-size-guide',
    men: { top: { XS: [32, 36], S: [36, 38], M: [38, 41], L: [41, 45], XL: [45, 49], XXL: [49, 53] },
      bottom: { XS: [28, 30], S: [30, 32], M: [32, 35], L: [35, 39], XL: [39, 44], XXL: [44, 48] } } },
  dickies: { source: 'https://www.dickies.com/en-us/pages/mens-tops-size-chart',
    men: { top: { S: [34, 37], M: [38, 41], L: [42, 45], XL: [46, 49], XXL: [50, 53], '3XL': [54, 57] } } },
  arcteryx: { source: 'https://arcteryx.com/us/en/help/sizing/mens',
    men: { top: { XXS: [32, 34], XS: [34, 36], S: [36, 38.5], M: [38.5, 41.5], L: [41.5, 45], XL: [45, 49], XXL: [49, 53], '3XL': [53, 57] } } },
  tommy: { source: 'https://usa.tommy.com/en/size-guide-men.html',
    men: { top: { XS: [34.6, 36.2], S: [36.6, 38.1], M: [38.5, 40.1], L: [40.5, 42.5], XL: [42.9, 44.8], XXL: [45.2, 47.2], '3XL': [47.6, 49.6] } } },
  hoka: { source: 'https://www.hoka.com/en/us/sizing-information.html',
    men: { top: { M: [39, 41], L: [41, 44] } } },
  uniqlo: { source: 'https://www.uniqlo.com/ht_ssl/support/size/060176_size.html',
    men: { top: { S: [34.6, 37.8], M: [37.8, 40.9], L: [40.9, 43.7], XL: [43.7, 46.9] } } },
  underarmour: { source: 'https://www.underarmour.com/en-us/t/size-guide/mens-tops/',
    men: { top: { XS: [31, 34], S: [34, 37], M: [37, 41], L: [41, 44], XL: [44, 48], XXL: [48, 52], '3XL': [52, 56] } } },
  newbalance: { source: 'https://www.newbalance.com/sizechart-apparel.html',
    men: { top: { XS: [33, 35], S: [35, 38], M: [38, 41], L: [41, 44], XL: [44, 48], XXL: [48, 53], '3XL': [53, 57] } } },
  columbia: { source: 'https://www.columbia.com/sizefit',
    men: { top: { XS: [32, 35], S: [35, 38], M: [38, 41], L: [42, 45], XL: [46, 49], XXL: [50, 53] } } },
  jcrew: { source: 'https://www.jcrew.com/r/size-charts',
    men: { top: { XS: [32, 34], S: [35, 37], M: [38, 40], L: [41, 43], XL: [44, 46], XXL: [47, 49], '3XL': [50, 52] } } },
  lululemon: { source: 'https://shop.lululemon.com/help/size-guide/mens',
    men: { top: { XS: [35, 36], S: [37, 38], M: [39, 40], L: [41, 42], XL: [43, 45], XXL: [46, 48], '3XL': [50, 52] } } },
  gap: { source: 'https://www.gap.com/Asset_Archive/AllBrands/sizeChart/v3/division-chart.html?division=women',
    men: { bottom: { XS: [28, 29], S: [30, 31], M: [32, 34], L: [35, 37], XL: [38, 41], XXL: [42, 45] } },
    women: { top: { XXS: [30.25, 31.25], XS: [32, 33], L: [39, 40], XL: [42, 43.75], XXL: [45.75, 47.75] },
      bottom: { XXS: [23.5, 24.5], XS: [25.5, 26.5], L: [32, 33.5], XL: [35.5, 37.5], XXL: [39.5, 41.5] } } },
  oldnavy: { source: 'https://oldnavy.gap.com/Asset_Archive/AllBrands/sizeChart/v3/division-chart.html?division=men',
    men: { top: { XS: [36, 37], S: [38, 39], M: [40, 42], L: [44, 46], XL: [48, 50] } } },

  // ---------- women's ----------
  freepeople: { source: 'https://www.freepeople.com/help/size-chart/',
    women: { top: { XXS: [31, 32], XS: [33, 34], S: [35, 36], M: [37, 38], L: [39.5, 41], XL: [42, 43.5] },
      bottom: { XXS: [23, 24], XS: [25, 26], S: [27, 28], M: [29, 30], L: [31.5, 33], XL: [34, 35.5] } } },
  reformation: { source: 'https://www.thereformation.com/fitting-and-sizes.html',
    women: { top: PTS({ XS: 33, S: 35, M: 37, L: 39.5, XL: 41.5 }), bottom: PTS({ XS: 25, S: 27, M: 29, L: 31.5, XL: 33.5 }) } },
  zara: { source: 'https://www.zara.com/us/en/help-center/MySize', // older undated Zara guide
    women: { top: PTS({ XXS: 31.5, XS: 32.3, S: 33.9, M: 35.4, L: 37.8, XL: 40.2, XXL: 42.5 }) } },
  aritzia: { source: 'https://www.aritzia.com/us/en/size-guide', // converted from cm
    women: { top: { XS: [32, 33], S: [34, 35], M: [36, 37.5], L: [39, 40.5], XL: [42, 43.5], XXL: [44.5, 46] },
      bottom: { XS: [24, 25], S: [26, 27], M: [28, 29.5], L: [31, 32.5], XL: [34, 35.5], XXL: [36.5, 38] } } },
  hm: { source: 'https://www2.hm.com/content/hmonline/en_gb/customer-service/sizeguide/ladies.html', // converted from cm
    women: { top: { XS: [29.9, 31.5], S: [33.1, 34.6], M: [36.2, 37.8], L: [39.4, 40.9] } } },
};

// "Polo by Ralph Lauren" -> ralphlauren, "Stüssy" -> stussy. Carhartt WIP is cut differently, so it's left out.
FM.brandKey = brand => {
  const b = (brand || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (!b || /carhartt\s*wip/.test(b)) return '';
  const rules = [[/ralph\s*lauren|^polo\b/, 'ralphlauren'], [/north\s*face/, 'thenorthface'], [/arc.?teryx/, 'arcteryx'], [/levi/, 'levis'],
    [/tommy/, 'tommy'], [/stussy/, 'stussy'], [/carhartt/, 'carhartt'], [/nike/, 'nike'], [/adidas/, 'adidas'], [/champion/, 'champion'],
    [/dickies/, 'dickies'], [/patagonia/, 'patagonia'], [/hoka/, 'hoka'], [/uniqlo/, 'uniqlo'], [/under\s*armou?r/, 'underarmour'],
    [/new\s*balance/, 'newbalance'], [/columbia/, 'columbia'], [/j\.?\s*crew/, 'jcrew'], [/lululemon/, 'lululemon'], [/old\s*navy/, 'oldnavy'],
    [/^gap\b|\bgap\s*(kids|1969)?$/, 'gap'], [/free\s*people/, 'freepeople'], [/reformation/, 'reformation'], [/^zara\b/, 'zara'],
    [/aritzia|wilfred|babaton|tna\b/, 'aritzia'], [/^h\s*&\s*m\b|^h&m|^hm$/, 'hm']];
  return (rules.find(([re]) => re.test(b)) || [])[1] || '';
};

// Which of this brand's sizes your body falls in. Between two sizes -> the larger one (what most brands advise).
FM.brandSize = (brand, gender, part, inches) => {
  const c = FM.BRAND_CHARTS[FM.brandKey(brand)]; if (!c || !inches) return null;
  const g = c[gender]?.[part] ? gender : c.unisex ? 'men' : null;
  const chart = g && c[g][part]; if (!chart) return null;
  const rows = Object.entries(chart).sort((a, b) => a[1][0] - b[1][0]);
  // outside the chart (e.g. a partial chart) -> don't guess, fall back to the generic size
  if (inches < rows[0][1][0] - 1.5 || inches > rows[rows.length - 1][1][1] + 1.5) return null;
  let hit = rows.find(([, [lo, hi]]) => inches >= lo && inches <= hi);
  if (!hit) {
    // between two sizes: take the larger, unless the chart has a hole there (missing sizes) -> don't guess
    const i = rows.findIndex(([, [lo]]) => inches < lo);
    if (i <= 0) hit = rows[i < 0 ? rows.length - 1 : 0];
    else if (rows[i][1][0] - rows[i - 1][1][1] > 2.5) return null;
    else hit = rows[i];
  }
  return { size: hit[0], range: hit[1], source: c.source };
};

// ---------- original product lookup ----------
// Brand sites can't be read from here (browsers block cross-site reads, and brands block bots),
// so we identify the exact model from the listing and link straight to it on the brand's own site.
FM.BRAND_SITES = {
  carhartt: 'carhartt.com', nike: 'nike.com', stussy: 'stussy.com', ralphlauren: 'ralphlauren.com', patagonia: 'patagonia.com',
  thenorthface: 'thenorthface.com', levis: 'levi.com', adidas: 'adidas.com', champion: 'champion.com', dickies: 'dickies.com',
  arcteryx: 'arcteryx.com', tommy: 'usa.tommy.com', hoka: 'hoka.com', uniqlo: 'uniqlo.com', underarmour: 'underarmour.com',
  newbalance: 'newbalance.com', columbia: 'columbia.com', jcrew: 'jcrew.com', lululemon: 'lululemon.com', gap: 'gap.com',
  oldnavy: 'oldnavy.gap.com', freepeople: 'freepeople.com', reformation: 'thereformation.com', zara: 'zara.com', aritzia: 'aritzia.com', hm: 'hm.com',
};
// style numbers and well-known model names, per brand
FM.MODEL_PATTERNS = {
  carhartt: [/\b([jkabc]\d{2,3})\b/, /\b(detroit|active|santa fe|chore|michigan|arctic|sandstone|duck|double knee|carpenter)\b(?:\s+(jacket|coat|jac|pants?|vest))?/],
  levis: [/\b((?:50[1-9]|51\d|55\d|56\d|70\d)(?:\s?(?:xx|ct|t))?)\b/, /\b(type (?:i|ii|iii|1|2|3)|trucker|sherpa)\b(?:\s+jacket)?/],
  nike: [/\b([a-z]{2}\d{4}-\d{3}|\d{6}-\d{3})\b/, /\b(tech fleece|acg|windrunner|club fleece|dri-fit|air force 1|dunk|air max \d+|vomero|pegasus|cortez|blazer)\b/],
  patagonia: [/\b(2\d{4})\b/, /\b(retro-?x|synchilla|snap-?t|better sweater|baggies|nano puff|torrentshell|down sweater|r1|r2|isthmus|stand up)\b/],
  thenorthface: [/\b(nf0a[a-z0-9]{3,5})\b/, /\b(nuptse|denali|mountain jacket|himalayan|thermoball|venture|apex|gotham|mcmurdo)\b/],
  arcteryx: [/\b(beta|alpha|atom|gamma|zeta|cerium|squamish|covert|kyanite)\b(?:\s+(lt|ar|sv|sl|fl|mx|hoody|jacket))?/],
  stussy: [/\b(8 ball|stock logo|world tour|dice|basic stussy|beach pant|big ol)\b/],
  ralphlauren: [/\b(polo bear|big pony|custom fit|classic fit|slim fit|rrl|polo sport|cable[- ]knit|oxford)\b/],
  adidas: [/\b([a-z]{2}\d{4})\b/, /\b(firebird|beckenbauer|sst|samba|gazelle|superstar|campus|track (?:jacket|top|pants))\b/],
  dickies: [/\b(874|873|852|85283|1574|work shirt|eisenhower)\b/],
  champion: [/\b(reverse weave)\b/],
  columbia: [/\b(bugaboo|steens|pfg|interchange|whirlibird)\b/],
  lululemon: [/\b(abc|align|define|scuba|wunder ?under|metal vent|pace breaker)\b/],
};
FM.findOriginal = item => {
  const key = FM.brandKey(item.brand || ''), site = FM.BRAND_SITES[key];
  if (!item.brand || /^(other|unbranded|vintage|handmade|custom)$/i.test(item.brand.trim())) return null;
  const t = [item.title, item.alt, item.description].filter(Boolean).join(' ').toLowerCase();
  let model = '';
  for (const re of FM.MODEL_PATTERNS[key] || []) { const m = t.match(re); if (m) { model = m[0].trim(); break; } }
  // no model found: fall back to the listing title (minus size/price noise)
  const name = model || (item.title || item.alt || '').replace(/\b(size|sz)\s*\w+|\$\d+|vintage|y2k|\d+s\b/gi, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!name) return null;
  const brandName = name.toLowerCase().includes((item.brand || '').trim().toLowerCase()) ? '' : (item.brand || '').trim();
  return { model: model ? model.toUpperCase() : '', url: `https://www.google.com/search?q=${encodeURIComponent(`${site ? 'site:' + site + ' ' : ''}${brandName ? brandName + ' ' : ''}${name}`)}`, site: site || 'the web' };
};
