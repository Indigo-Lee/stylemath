// Official brand size charts: BODY measurements in inches, [min, max] per size.
// Collected Dec 2026 from each brand's own size guide (source URL per brand). Where a brand
// lists one number per size instead of a range, the range spans halfway to the next size.
// Secondhand pieces can be older cuts, so a seller's own measurements always win over these.
FM.BRAND_CHARTS = {
  carhartt: { source: 'https://www.carhartt.com/men-size-guide',
    men: { top: { XS: [30, 34], S: [34, 38], M: [38, 42], L: [42, 46], XL: [46, 50], XXL: [50, 54], '3XL': [54, 58] } } },
  nike: { source: 'https://www.nike.com/size-fit/mens_tops_alpha',
    men: { top: { XXS: [28.1, 31.5], XS: [31.5, 35], S: [35, 37.5], M: [37.5, 41], L: [41, 44], XL: [44, 48.5], XXL: [48.5, 53.5], '3XL': [53.5, 58] } },
    women: { top: { XXS: [27.5, 29.5], XS: [29.5, 32.5], S: [32.5, 35.5], M: [35.5, 38], L: [38, 41], XL: [41, 44.5], XXL: [44.5, 48.5] } } },
  stussy: { source: 'https://www.stussy.com/pages/size-guide', unisex: true,
    men: { top: { XS: [38, 40], S: [42, 44], M: [44, 46], L: [46, 48], XL: [48, 50], XXL: [52, 54] },
      bottom: { XS: [26, 27], S: [28, 29], M: [30, 31], L: [32, 34], XL: [35, 36], XXL: [37, 38] } } },
  ralphlauren: { source: 'https://www.ralphlauren.com/size-guide/size-guide.html',
    men: { top: { XS: [31, 34], S: [35, 37], M: [38, 40], L: [42, 45], XL: [46, 48], XXL: [49, 52] } } },
  patagonia: { source: 'https://www.patagonia.com/guides/size-fit/mens/',
    men: { top: { XXS: [31.5, 35], S: [35, 38.5], M: [38.5, 42], L: [42, 45.5], XL: [45.5, 48.5], XXL: [48.5, 53], '3XL': [53, 58] } } },
  thenorthface: { source: 'https://www.thenorthface.com/en-us/help/size-charts',
    men: { top: { XS: [33, 35], S: [36, 38], M: [39, 41], L: [42, 44], XL: [45, 48], XXL: [49, 52], '3XL': [53, 56] } } },
  levis: { source: 'https://www.levi.com/US/en_US/info/sizeguide',
    men: { top: { XS: [32, 34], S: [35, 37], M: [38, 40], L: [41, 43], XL: [44, 46], XXL: [47, 49], '3XL': [50, 52] } } },
  adidas: { source: 'https://www.adidas.com/us/help/size_charts/men-shirts_tops',
    men: { top: { XS: [32.5, 34], S: [34.5, 36], M: [36.5, 39], L: [39.5, 42.5], XL: [43, 46.5], XXL: [47, 51], '3XL': [51.5, 56] } } },
  champion: { source: 'https://www.champion.com/pages/mens-clothing-size-guide',
    men: { top: { XS: [32, 36], S: [36, 38], M: [38, 41], L: [41, 45], XL: [45, 49], XXL: [49, 53] } } },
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
};

// "Polo by Ralph Lauren" -> ralphlauren, "Stüssy" -> stussy. Carhartt WIP is cut differently, so it's left out.
FM.brandKey = brand => {
  const b = (brand || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (!b || /carhartt\s*wip/.test(b)) return '';
  const rules = [[/ralph\s*lauren|^polo\b/, 'ralphlauren'], [/north\s*face/, 'thenorthface'], [/arc.?teryx/, 'arcteryx'], [/levi/, 'levis'],
    [/tommy/, 'tommy'], [/stussy/, 'stussy'], [/carhartt/, 'carhartt'], [/nike/, 'nike'], [/adidas/, 'adidas'], [/champion/, 'champion'],
    [/dickies/, 'dickies'], [/patagonia/, 'patagonia'], [/hoka/, 'hoka'], [/uniqlo/, 'uniqlo']];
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
  const hit = rows.find(([, [lo, hi]]) => inches >= lo && inches <= hi) || rows.find(([, [lo]]) => inches < lo) || rows[rows.length - 1];
  return { size: hit[0], range: hit[1], source: c.source };
};
