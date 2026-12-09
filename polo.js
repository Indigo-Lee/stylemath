// Hero-side visual: a polo spinning on a tilted axis while a tape measure wraps it.
import * as THREE from 'three';

const stage = document.getElementById('poloStage');
const canvas = document.getElementById('poloCanvas');
if (stage && canvas) init();

function init() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { stage.classList.add('no3d'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
  camera.position.set(0, .2, 7.3); camera.lookAt(0, .08, 0);

  scene.add(new THREE.HemisphereLight(0xffe9c8, 0x4a3220, 1.6));
  const key = new THREE.DirectionalLight(0xffd6a0, 2.6); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb4ff, 1.6); rim.position.set(-4, 2, -4); scene.add(rim);

  // ---------- the polo ----------
  const PROFILE = [[.98, -1.45], [.95, -1.0], [.92, -.4], [.96, .2], [1.0, .6], [.99, .92], [.86, 1.15], [.62, 1.32], [.37, 1.42]];
  const DEPTH = .62;
  const rAt = y => { // torso radius at height y (linear between profile points)
    if (y <= PROFILE[0][1]) return PROFILE[0][0];
    for (let i = 1; i < PROFILE.length; i++) { const [r1, y1] = PROFILE[i - 1], [r2, y2] = PROFILE[i]; if (y <= y2) return r1 + (r2 - r1) * (y - y1) / (y2 - y1); }
    return PROFILE.at(-1)[0];
  };

  const knit = (() => { // fine piqué texture for the fabric
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const d = x.createImageData(128, 128);
    for (let i = 0; i < 128 * 128; i++) { const px = i % 128, py = i / 128 | 0, v = 128 + 70 * Math.sin(px * 1.6) * Math.sin(py * 1.6) + (Math.random() - .5) * 60; d.data.set([v, v, v, 255], i * 4); }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); return t;
  })();
  const fabric = new THREE.MeshPhysicalMaterial({ color: 0x3a5797, roughness: .8, sheen: 1, sheenColor: new THREE.Color(0x8fa3d6), sheenRoughness: .45, bumpMap: knit, bumpScale: .6, side: THREE.DoubleSide });
  const rib = fabric.clone(); rib.color = new THREE.Color(0x456aad);

  const shirt = new THREE.Group();
  const curve = new THREE.SplineCurve(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(70), 96), fabric);
  torso.scale.z = DEPTH; shirt.add(torso);

  const sleeveLen = .72, sleeveR = [.4, .34];
  const sleeves = [1, -1].map(s => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(sleeveR[0], sleeveR[1], sleeveLen, 48, 1, true), fabric);
    m.position.y = -sleeveLen / 2; m.scale.z = .8; g.add(m);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(sleeveR[1], .035, 10, 48), rib);
    cuff.rotation.x = Math.PI / 2; cuff.position.y = -sleeveLen; cuff.scale.y = .8; g.add(cuff);
    g.position.set(s * .8, 1.06, 0); g.rotation.z = s * Math.PI * .27; shirt.add(g); return g;
  });

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.37, .39, .09, 48, 1, true), rib);
  collar.position.y = 1.46; collar.scale.z = .78; shirt.add(collar);
  const flap = new THREE.Mesh(new THREE.CylinderGeometry(.39, .66, .2, 48, 1, true, .42, Math.PI * 2 - .84), rib);
  flap.position.y = 1.38; flap.scale.z = .74; shirt.add(flap);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(.17, .52, .03), rib);
  placket.position.set(0, 1.12, .57); placket.rotation.x = -.42; shirt.add(placket);
  [1.25, 1.06].forEach(y => { const b = new THREE.Mesh(new THREE.SphereGeometry(.028, 12, 12), new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: .4 })); b.position.set(0, y, .6 + (1.25 - y) * .45); shirt.add(b); });

  const tilt = new THREE.Group(); tilt.rotation.set(.1, 0, .09); tilt.add(shirt); scene.add(tilt);

  // ---------- planetary orbits ----------
  const orbits = new THREE.Group(); scene.add(orbits);
  const orbitMat = new THREE.MeshBasicMaterial({ color: 0xfff0cf, transparent: true, opacity: .22 });
  const moons = [[2.15, 1.25, .25, .55], [2.6, 1.42, -.35, -.38]].map(([r, rx, rz, speed]) => {
    const o = new THREE.Group(); o.rotation.set(rx, 0, rz);
    o.add(new THREE.Mesh(new THREE.TorusGeometry(r, .005, 6, 160), orbitMat));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfff0cf }));
    o.add(moon); orbits.add(o); return { moon, r, speed };
  });

  // ---------- the tape measure ----------
  const INCHES = 60, WORLD_PER_INCH = 5.23 / 46; // chest ellipse circumference ≈ 46"
  const tapeTex = (() => {
    const W = 4096, H = 72, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#f1dfb2'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(120,80,30,.35)'; x.fillRect(0, 0, W, 3); x.fillRect(0, H - 3, W, 3);
    const per = W / INCHES; x.fillStyle = '#3a2614'; x.font = '600 24px Inter, Arial'; x.textAlign = 'center';
    for (let i = 0; i <= INCHES * 8; i++) {
      const px = i * per / 8, len = i % 8 === 0 ? 26 : i % 4 === 0 ? 17 : i % 2 === 0 ? 12 : 8;
      x.fillRect(px, 3, i % 8 === 0 ? 2.5 : 1.5, len);
      if (i % 8 === 0 && i) x.fillText(i / 8, px, H - 12);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();

  // a ribbon following pts, `side(i)` gives the width direction at each point
  function ribbon(pts, side, width, progress) {
    const n = Math.max(2, Math.round(pts.length * progress));
    const pos = [], uv = [], idx = []; let acc = 0;
    for (let i = 0; i < n; i++) {
      if (i) acc += pts[i].distanceTo(pts[i - 1]);
      const sd = side(i).clone().multiplyScalar(width / 2), a = pts[i].clone().add(sd), b = pts[i].clone().sub(sd);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      const u = acc / WORLD_PER_INCH / INCHES; uv.push(u, 1, u, 0);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0);
  const lift = .03;
  const ellipse = (y, t0, t1, steps) => { const r = rAt(y) + lift, out = []; for (let i = 0; i <= steps; i++) { const t = t0 + (t1 - t0) * i / steps; out.push(new THREE.Vector3(r * Math.sin(t), y, (r * DEPTH + lift * .5) * Math.cos(t))); } return out; };
  const frontLine = x => { const out = []; for (let y = 1.3; y >= -1.45; y -= .04) { const r = rAt(y); out.push(new THREE.Vector3(x, y, DEPTH * r * Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) + lift)); } return out; };
  const sleeveLine = () => { const g = sleeves[0], out = []; g.updateMatrix(); for (let i = 0; i <= 30; i++) { const t = i / 30, r = sleeveR[0] + (sleeveR[1] - sleeveR[0]) * t; out.push(new THREE.Vector3(r * 1.0 + lift, -t * sleeveLen, 0).applyMatrix4(g.matrix)); } return out; };
  const sleeveSide = (() => new THREE.Vector3(0, 0, 1))();

  // ---------- measurements ----------
  const ctx = () => {
    let b = {}, body = {};
    try { b = FM.analyzeBody(bodyInches()); body = profile.body || {}; } catch (e) {}
    return { p2p: b.targetP2P || 0, len: b.targetLength || 0, shoulders: body.shoulders || 0 };
  };
  const STEPS = [
    { key: 'chest', label: 'Chest', value: 23, unit: 'pit to pit', yours: c => c.p2p, pts: () => ellipse(.62, 0, Math.PI * 2, 140), side: () => UP, view: 0 },
    { key: 'shoulders', label: 'Shoulders', value: 18.5, unit: 'seam to seam', yours: c => c.shoulders, pts: () => ellipse(1.07, Math.PI * .58, Math.PI * 1.42, 60), side: () => UP, view: Math.PI },
    { key: 'length', label: 'Length', value: 30, unit: 'shoulder to hem', yours: c => c.len, pts: () => frontLine(.42), side: () => RIGHT, view: 0 },
    { key: 'sleeve', label: 'Sleeve', value: 9.5, unit: 'seam to cuff', yours: () => 0, pts: sleeveLine, side: () => sleeveSide, view: .5 },
    { key: 'hem', label: 'Hem', value: 22.5, unit: 'flat across', yours: () => 0, pts: () => ellipse(-1.36, 0, Math.PI * 2, 140), side: () => UP, view: 0 },
  ];

  const list = document.getElementById('poloList'), call = document.getElementById('poloCall'), verdict = document.getElementById('poloVerdict');
  const fmt = v => (Math.round(v * 2) / 2).toFixed(1).replace('.0', '') + '″';
  function renderList(active, c) {
    list.innerHTML = STEPS.map((s, i) => {
      const y = s.yours(c), d = y ? Math.abs(s.value - y) : null, cls = d == null ? '' : d <= 1 ? 'good' : d <= 2 ? 'mid' : 'bad';
      return `<li class="${i === active ? 'on' : i < active ? 'done' : ''}"><span>${s.label}</span><b>${i <= active ? fmt(s.value) : '—'}</b><small>${y ? 'you ' + fmt(y) : s.unit}</small><i class="${i <= active ? cls : ''}"></i></li>`;
    }).join('');
  }

  const tapes = [];
  const tapeMat = () => new THREE.MeshStandardMaterial({ map: tapeTex, roughness: .55, side: THREE.DoubleSide, transparent: true, opacity: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  let step = -1, stepT = 0, phase = 'idle', phaseT = 0, spin = 0, c = ctx();
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

  function nextStep() {
    step++;
    if (step >= STEPS.length) { phase = 'verdict'; phaseT = 0; showVerdict(); return; }
    const s = STEPS[step], pts = s.pts();
    const mesh = new THREE.Mesh(ribbon(pts, s.side, .13, .01), tapeMat()); shirt.add(mesh);
    tapes.forEach(t => t.mesh.material.opacity = .55);
    tapes.push({ mesh, pts, s }); phase = 'wrap'; phaseT = 0;
    const y = s.yours(c);
    call.innerHTML = `<small>${s.label}</small><strong>${fmt(s.value)}</strong><em>${s.unit}${y ? ` · yours ${fmt(y)}` : ''}</em>`;
    call.classList.remove('show'); void call.offsetWidth; call.classList.add('show');
    renderList(step, c);
  }
  function showVerdict() {
    const scored = STEPS.map(s => [s.value, s.yours(c)]).filter(([, y]) => y);
    const fit = scored.length ? Math.round(100 * scored.reduce((a, [v, y]) => a + Math.exp(-(((v - y) / 1.6) ** 2)), 0) / scored.length) : null;
    verdict.innerHTML = fit == null ? '<span>Add your measurements to see how this fits you</span>' : `<span>Fit for you</span><strong>${fit}</strong>`;
    verdict.classList.add('show'); call.classList.remove('show');
  }
  function reset() { tapes.splice(0).forEach(t => { shirt.remove(t.mesh); t.mesh.geometry.dispose(); }); step = -1; verdict.classList.remove('show'); c = ctx(); renderList(-1, c); }
  renderList(-1, c);

  // ---------- loop ----------
  let visible = true, last = performance.now();
  new IntersectionObserver(e => visible = e[0].isIntersecting).observe(stage);
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (canvas.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!visible || document.hidden || !document.getElementById('profile').classList.contains('on')) return;
    size();
    spin += dt * (phase === 'wrap' ? .28 : .42);
    shirt.rotation.y = spin;
    tilt.position.y = Math.sin(now / 1600) * .05;
    moons.forEach((m, i) => { const a = now / 1000 * m.speed + i * 2; m.moon.position.set(Math.cos(a) * m.r, Math.sin(a) * m.r, 0); });
    orbits.rotation.y = now / 9000;

    phaseT += dt;
    if (phase === 'idle' && phaseT > .8) nextStep();
    else if (phase === 'wrap') {
      const t = tapes.at(-1), p = ease(Math.min(1, phaseT / 1.8));
      t.mesh.geometry.dispose(); t.mesh.geometry = ribbon(t.pts, t.s.side, .13, Math.max(.02, p));
      if (phaseT > 3.4) nextStep();
    } else if (phase === 'verdict') {
      if (phaseT > 3.5) tapes.forEach(t => t.mesh.material.opacity = Math.max(0, 1 - (phaseT - 3.5) / .8) * .55);
      if (phaseT > 4.5) { reset(); phase = 'idle'; phaseT = 0; }
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
