// Hero-side panel: the product video plus a tape measure that reads off each measurement
// and compares it to the visitor's own numbers once they've entered them.
(function () {
  const $ = s => document.querySelector(s);
  const list = $('#poloList'), call = $('#poloCall'), verdict = $('#poloVerdict'), fill = $('#tapeFill');
  if (!list) return;
  const TAPE_MAX = 32; // inches shown on the tape

  // ticks: every half inch, numbered every 4"
  $('.tape-ticks').innerHTML = Array.from({ length: TAPE_MAX * 2 + 1 }, (_, i) => {
    const inch = i / 2, x = inch / TAPE_MAX * 100, big = i % 2 === 0;
    return `<i style="left:${x}%;height:${big ? (inch % 4 === 0 ? 10 : 7) : 4}px"></i>` + (inch % 4 === 0 && inch ? `<b style="left:${x}%">${inch}</b>` : '');
  }).join('');

  const ctx = () => {
    let b = {}, body = {};
    try { b = FM.analyzeBody(bodyInches()); body = profile.body || {}; } catch (e) {}
    return { p2p: b.targetP2P || 0, len: b.targetLength || 0, shoulders: body.shoulders || 0 };
  };
  const STEPS = [
    { label: 'Chest', value: 24.5, unit: 'pit to pit', yours: c => c.p2p },
    { label: 'Shoulders', value: 22, unit: 'dropped, seam to seam', yours: c => c.shoulders },
    { label: 'Length', value: 28.5, unit: 'shoulder to hem', yours: c => c.len },
    { label: 'Sleeve', value: 9, unit: 'seam to cuff', yours: () => 0 },
    { label: 'Hem', value: 24, unit: 'flat across', yours: () => 0 },
  ];
  const fmt = v => (Math.round(v * 2) / 2).toFixed(1).replace('.0', '') + '″';
  const dot = d => d == null ? '' : d <= 1 ? 'good' : d <= 2 ? 'mid' : 'bad';

  function renderList(active, c) {
    list.innerHTML = STEPS.map((s, i) => {
      const y = s.yours(c), d = y ? Math.abs(s.value - y) : null;
      return `<li class="${i === active ? 'on' : i < active ? 'done' : ''}"><span>${s.label}</span><b>${i <= active ? fmt(s.value) : '—'}</b><small>${y ? 'you ' + fmt(y) : s.unit}</small><i class="${i <= active ? dot(d) : ''}"></i></li>`;
    }).join('');
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const onScreen = () => !document.hidden && $('#profile')?.classList.contains('on');
  async function wait(ms) { await sleep(ms); while (!onScreen()) await sleep(400); }

  async function run() {
    while (true) {
      const c = ctx();
      renderList(-1, c); verdict.classList.remove('show'); fill.style.width = '0%';
      await wait(900);
      for (let i = 0; i < STEPS.length; i++) {
        const s = STEPS[i], y = s.yours(c);
        fill.style.width = '0%'; await wait(350);
        fill.style.width = (s.value / TAPE_MAX * 100) + '%';
        fill.dataset.v = fmt(s.value);
        call.innerHTML = `<small>${s.label}</small><strong>${fmt(s.value)}</strong><em>${s.unit}${y ? ` · yours ${fmt(y)}` : ''}</em>`;
        call.classList.remove('show'); void call.offsetWidth; call.classList.add('show');
        renderList(i, c);
        await wait(2300);
      }
      const scored = STEPS.map(s => [s.value, s.yours(c)]).filter(([, y]) => y);
      const fit = scored.length ? Math.round(100 * scored.reduce((a, [v, y]) => a + Math.exp(-(((v - y) / 1.6) ** 2)), 0) / scored.length) : null;
      verdict.innerHTML = fit == null ? '<span>Add your measurements to see how it fits you</span>' : `<span>Fit for you</span><strong>${fit}</strong>`;
      call.classList.remove('show'); verdict.classList.add('show'); fill.style.width = '0%';
      await wait(3600);
    }
  }
  run();
})();
