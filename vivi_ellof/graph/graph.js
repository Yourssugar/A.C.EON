/* Граф памяти Архитектора: сцена изнутри (план: claude/vivi-graph-plan.md).
   Камера в центре облака из тысяч точек и нитей. Всё движение на видеокарте:
   точки и концы нитей дрейфуют одной и той же функцией, у каждой нити своя фаза жизни
   (гаснет и появляется) и свой импульс, бегущий вдоль неё.
   Граф разбит на куски по направлению и расстоянию: кусок вне кадра не рисуется.
   Ключевые точки (воспоминания) крупные, с картинкой-заглушкой; при наведении от них
   прорастают связи в далёкие части графа, клик открывает карточку воспоминания.

   mount({ lang }) */

import * as THREE from '../vendor/three-webgpu.min.js';

const T = THREE.TSL;
const { vec2, vec3, vec4, float, uniform, sin, fract, abs, smoothstep: smoothstepGPU, length, mix, time, uv,
  positionLocal, positionWorld, cameraPosition, attribute, instancedBufferAttribute, max } = T;
/* smoothstep с перевёрнутыми краями (a > b) в GLSL и WGSL не определён: на части видеокарт
   он возвращает мусор. Своя версия работает в обе стороны */
const smoothstep = (a, b, x) => { const A = T.float(a), t = T.clamp(T.float(x).sub(A).div(T.float(b).sub(A)), 0, 1); return t.mul(t).mul(T.float(3).sub(t.mul(2))); };

const TXT = {
  ru: { hint: 'веди курсор к краю, чтобы повернуться / esc: назад', enter: 'войти', closed: 'доступ закрыт', damaged: 'фрагмент повреждён',
    mem: 'ВОСПОМИНАНИЕ', back: 'назад' },
  en: { hint: 'move the cursor to the edge to turn / esc: back', enter: 'enter', closed: 'access denied', damaged: 'fragment damaged',
    mem: 'MEMORY', back: 'back' }
};

/* ключевые точки: первая открыта, остальные пока заглушки */
const KEYS = [
  { id: 'pendant', open: true, sector: 0, img: 'img/node_pendant.webp', label: { ru: 'Кулон', en: 'Pendant' },
    text: { ru: 'Детство. Возле дома, в траве. Кулон и записка, написанная взрослым почерком.', en: 'Childhood. Near the house, in the grass. A pendant and a note in grown-up handwriting.' } },
  { id: 'cat', sector: 0, label: { ru: 'Кот', en: 'Cat' }, text: { ru: '', en: '' } },
  { id: 'stranger', sector: 0, label: { ru: 'Чужие вещи', en: "Someone else's things" }, text: { ru: '', en: '' } },
  { id: 'modify', sector: 0, label: { ru: 'Модификация', en: 'Modification' }, text: { ru: '', en: '' } },
  { id: 'debate', sector: 1, label: { ru: 'Спор', en: 'The argument' }, text: { ru: '', en: '' } },
  { id: 'launch', sector: 2, label: { ru: 'Запуск', en: 'Launch' }, text: { ru: '', en: '' } },
  { id: 'worlds', sector: 3, label: { ru: 'Миры', en: 'Worlds' }, text: { ru: '', en: '' } },
  { id: 'anomaly', sector: 4, label: { ru: 'Аномалия', en: 'Anomaly' }, text: { ru: '', en: '' } }
];

/* области памяти Архитектора поделены по персонажам (решение автора 28.11):
   у него общие воспоминания с Виви, потому что её сознание скопировано в него */
const SECTORS = [
  { name: 'vivi', col: [1.0, 0.62, 0.32], w: 1.2 },      /* Виви: тёплый янтарь */
  { name: 'him', col: [0.95, 0.45, 0.72], w: 1.0 },      /* человек, которого она любила: пыльная роза */
  { name: 'team', col: [0.3, 0.85, 0.9], w: 1.0 },       /* команда лаборатории: холодный бирюзовый */
  { name: 'architect', col: [0.62, 0.5, 1.0], w: 1.1 },  /* сам Архитектор: лиловый */
  { name: 'anomaly', col: [1.0, 0.22, 0.25], w: 0.35 },  /* аномалии: красный */
  { name: 'protocol', col: [0.8, 0.86, 0.95], w: 0.7 }   /* протокол: бледный, разбросан везде */
];

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export async function mount(opts) {
  const lang = (opts && opts.lang) === 'ru' ? 'ru' : 'en';
  const L = TXT[lang];
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = coarse && Math.min(screen.width, screen.height) < 820;

  const cv = document.getElementById('c');
  const renderer = new THREE.WebGPURenderer({ canvas: cv, antialias: true });
  await renderer.init();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.75));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x020306, 1);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 3000);

  /* ---------- данные графа ---------- */
  const R = rng(20261128);
  const N = small ? 4000 : 9000;
  const sc = SECTORS.map((s, i) => {
    /* центры секторов на сфере вокруг камеры */
    const phi = Math.acos(1 - 2 * (i + 0.5) / SECTORS.length), th = Math.PI * (1 + Math.sqrt(5)) * i;
    const d = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi) * 0.7, Math.sin(phi) * Math.sin(th)).normalize();
    return Object.assign({ dir: d, c: d.clone().multiplyScalar(62) }, s);
  });
  const wsum = sc.reduce((a, s) => a + s.w, 0);
  const gauss = () => { let u = 0; for (let i = 0; i < 4; i++) u += R(); return (u - 2) / 0.58; };
  const P = new Float32Array(N * 3), S = new Uint8Array(N), SZ = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let r = R() * wsum, k = 0; while (r > sc[k].w && k < sc.length - 1) { r -= sc[k].w; k++; }
    S[i] = k;
    let x, y, z;
    do {
      if (sc[k].name === 'protocol') {
        /* протокол: тонкая оболочка по всему графу */
        const v = new THREE.Vector3(gauss(), gauss(), gauss()).normalize().multiplyScalar(20 + R() * 110);
        x = v.x; y = v.y; z = v.z;
      } else {
        const s = 18 + R() * 14;
        x = sc[k].c.x + gauss() * s; y = sc[k].c.y + gauss() * s * 0.8; z = sc[k].c.z + gauss() * s;
      }
    } while (x * x + y * y + z * z < 36);
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
    SZ[i] = 0.07 + Math.pow(R(), 3) * 0.28;
  }
  /* узлы-центры: крупные, с десятками связей */
  const HUBS = [];
  for (let i = 0; i < (small ? 24 : 42); i++) { const h = (R() * N) | 0; HUBS.push(h); SZ[h] = 0.5 + R() * 0.45; }

  /* связи: соседи по сетке + центры + дальние между секторами */
  const cell = 10, grid = new Map();
  const key = (x, y, z) => ((Math.floor(x / cell) + 64) * 131 + (Math.floor(y / cell) + 64)) * 131 + (Math.floor(z / cell) + 64);
  for (let i = 0; i < N; i++) { const k = key(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  const near = (i, rad, max) => nearAt(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], rad, max, i);
  const nearAt = (x, y, z, rad, max, i) => {
    const out = [];
    const r = Math.ceil(rad / cell);
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
      const list = grid.get(key(x + a * cell, y + b * cell, z + c * cell)); if (!list) continue;
      for (const j of list) { if (j === i) continue; const dx = P[j * 3] - x, dy = P[j * 3 + 1] - y, dz = P[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < rad * rad) out.push([d, j]); }
    }
    out.sort((p, q) => p[0] - q[0]);
    return out.slice(0, max).map((p) => p[1]);
  };
  const E = [];
  for (let i = 0; i < N; i++) near(i, 9, 2 + (R() < 0.3 ? 1 : 0)).forEach((j) => { if (j > i || R() < 0.3) E.push(i, j); });
  HUBS.forEach((h) => near(h, 32, 30 + ((R() * 50) | 0)).forEach((j) => E.push(h, j)));
  /* редкие дальние связи между секторами, только по дальней оболочке: вблизи камеры они резали бы кадр */
  const far = (i) => P[i * 3] ** 2 + P[i * 3 + 1] ** 2 + P[i * 3 + 2] ** 2 > 70 * 70;
  for (let i = 0, n = 0; i < 4000 && n < (small ? 50 : 90); i++) { const a = (R() * N) | 0, b = (R() * N) | 0; if (far(a) && far(b)) { E.push(a, b); n++; } }
  const NE = E.length / 2;

  /* ---------- дрейф: одна функция для точек и концов нитей ---------- */
  /* ---------- общие часы и волны ----------
     uNow: секунды с начала, одни для шейдеров и JS (рождения, новые связи, молнии).
     Две волны: от точки удара расходится светящаяся сферическая оболочка. */
  const t0 = performance.now();
  const uNow = uniform(0);
  const W = [0, 1].map(() => ({ c: uniform(new THREE.Vector3(0, 0, 0)), t: uniform(-100), col: uniform(new THREE.Color(1, 1, 1)) }));
  const wave = (wp) => W.reduce((acc, w) => {
    const age = uNow.sub(w.t);
    const shell = smoothstep(5, 0, abs(length(wp.sub(w.c)).sub(age.mul(38))));
    return acc.add(w.col.mul(shell.mul(T.exp(age.mul(-0.55))).mul(age.greaterThan(0).select(float(1), float(0)))));
  }, vec3(0, 0, 0));
  let waveSlot = 0;
  const fireWave = (v, col) => { const w = W[waveSlot++ % 2]; w.c.value.copy(v); w.t.value = uNow.value; w.col.value.setRGB(col[0], col[1], col[2]); };

  const drift = (p) => vec3(
    sin(time.mul(0.13).add(p.y.mul(0.07)).add(p.z.mul(0.05))),
    sin(time.mul(0.11).add(p.z.mul(0.06)).add(p.x.mul(0.04))),
    sin(time.mul(0.09).add(p.x.mul(0.05)).add(p.y.mul(0.07)))
  ).mul(0.7);
  const dfade = (wp) => smoothstep(190, 25, length(wp.sub(cameraPosition)));

  /* куски: 8 направлений x 2 слоя по расстоянию */
  const chunkOf = (x, y, z) => ((x > 0) | ((y > 0) << 1) | ((z > 0) << 2)) + (x * x + y * y + z * z > 60 * 60 ? 8 : 0);

  /* ---------- точки ---------- */
  const dot = new THREE.CanvasTexture((() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.75)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
  })());
  const chunks = Array.from({ length: 16 }, () => []);
  for (let i = 0; i < N; i++) chunks[chunkOf(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])].push(i);
  chunks.forEach((ids) => {
    if (!ids.length) return;
    const n = ids.length;
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    const col = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    const box = new THREE.Box3();
    ids.forEach((id, k) => {
      pos.setXYZ(k, P[id * 3], P[id * 3 + 1], P[id * 3 + 2]);
      const c = sc[S[id]].col;
      col.setXYZW(k, c[0], c[1], c[2], SZ[id]);
      box.expandByPoint(new THREE.Vector3(P[id * 3], P[id * 3 + 1], P[id * 3 + 2]));
    });
    const p0 = instancedBufferAttribute(pos), c0 = instancedBufferAttribute(col);
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const wp = p0.add(drift(p0));
    m.positionNode = wp;
    /* мерцание: у каждой точки своя частота */
    const tw = sin(time.mul(c0.w.mul(9).add(0.6)).add(p0.x.mul(1.7))).mul(0.25).add(0.85);
    /* центры иногда вспыхивают */
    const flare = c0.w.greaterThan(0.45).select(T.pow(max(sin(time.mul(0.35).add(p0.y.mul(0.9))), 0), 40).mul(3), float(0));
    m.scaleNode = c0.w.mul(tw).mul(flare.mul(0.6).add(1));
    m.colorNode = vec3(c0.x, c0.y, c0.z).mul(float(1.6).add(flare)).add(wave(wp).mul(2.2));
    m.opacityNode = T.texture(dot, uv()).a.mul(dfade(wp));
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); geo.boundingSphere.radius += 2;
    const mesh = new THREE.Mesh(geo, m);
    mesh.count = n;
    scene.add(mesh);
  });

  /* ---------- нити ---------- */
  const echunks = Array.from({ length: 16 }, () => []);
  for (let e = 0; e < NE; e++) { const a = E[e * 2]; echunks[chunkOf(P[a * 3], P[a * 3 + 1], P[a * 3 + 2])].push(e); }
  echunks.forEach((ids) => {
    if (!ids.length) return;
    const n = ids.length;
    const pos = new Float32Array(n * 6), col = new Float32Array(n * 6), life = new Float32Array(n * 8), tt = new Float32Array(n * 2);
    ids.forEach((e, k) => {
      const a = E[e * 2], b = E[e * 2 + 1];
      const ca = sc[S[a]].col, cb = sc[S[b]].col;
      for (let q = 0; q < 3; q++) { pos[k * 6 + q] = P[a * 3 + q]; pos[k * 6 + 3 + q] = P[b * 3 + q]; col[k * 6 + q] = ca[q]; col[k * 6 + 3 + q] = cb[q]; }
      /* фаза жизни, скорость жизни, фаза импульса, скорость импульса (0: без импульса) */
      const ph = R() * 6.28, ls = 0.03 + R() * 0.12, ip = R(), is = R() < 0.35 ? 0.15 + R() * 0.5 : 0;
      for (let v = 0; v < 2; v++) life.set([ph, ls, ip, is], k * 8 + v * 4);
      tt[k * 2] = 0; tt[k * 2 + 1] = 1;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('ecol', new THREE.BufferAttribute(col, 3));
    g.setAttribute('elife', new THREE.BufferAttribute(life, 4));
    g.setAttribute('et', new THREE.BufferAttribute(tt, 1));
    const m = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    m.positionNode = positionLocal.add(drift(positionLocal));
    const lf = attribute('elife', 'vec4'), et = attribute('et', 'float');
    /* жизнь: связь медленно гаснет и появляется снова */
    const alive = smoothstep(-0.55, 0.25, sin(time.mul(lf.y).add(lf.x)));
    /* импульс: яркая точка бежит вдоль связи */
    const imp = smoothstep(0.07, 0.0, abs(fract(time.mul(lf.w).add(lf.z)).sub(et))).mul(lf.w.greaterThan(0).select(float(1), float(0)));
    const wv = wave(positionWorld);
    m.colorNode = attribute('ecol', 'vec3').mul(float(0.55).add(imp.mul(4))).add(wv.mul(1.6));
    m.opacityNode = alive.mul(float(0.22).add(imp.mul(0.8)).add(length(wv).mul(0.5))).mul(dfade(positionWorld));
    scene.add(new THREE.LineSegments(g, m));
  });

  /* ---------- фон от Кодекса: панорама 360, гигантские скопления, слой пыли ----------
     Панорама сначала малая (2K), потом в фоне подменяется на 4K (на ПК на 8K). */
  const lb = new THREE.ImageBitmapLoader(); lb.setOptions({ imageOrientation: 'flipY' });
  const loadT = (f) => new Promise((res, rej) => lb.load(new URL(f, import.meta.url).href, (bm) => {
    const t = new THREE.Texture(bm); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; res(t);
  }, undefined, rej));
  const sky = (t) => { t.mapping = THREE.EquirectangularReflectionMapping; const old = scene.background; scene.background = t; if (old && old.dispose) old.dispose(); };
  loadT('bg/sky_2k.webp').then((t) => {
    sky(t);
    return loadT(small ? 'bg/sky_4k.webp' : 'bg/sky_8k.webp');
  }).then(sky).catch((e) => console.warn('[graph] sky', e));
  scene.backgroundIntensity = 1.0;
  const farG = new THREE.Group(); scene.add(farG);
  ['amber', 'rose', 'teal', 'violet', 'white', 'red', 'violet', 'amber', 'teal'].forEach((n, i) => {
    loadT('bg/cluster_' + n + '.webp').then((t) => {
      const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const tx = T.texture(t, uv());
      m.colorNode = tx.rgb.mul(1.1); m.opacityNode = tx.a.mul(0.8);
      const sp = new THREE.Sprite(m);
      const d = new THREE.Vector3(gauss(), gauss() * 0.6, gauss()).normalize();
      sp.position.copy(d.multiplyScalar(300 + R() * 260));
      sp.scale.setScalar(220 + R() * 240);
      sp.material.rotation = R() * 6.28;
      farG.add(sp);
    }).catch(() => {});
  });
  /* пыль: сфера изнутри, текстура повторена, медленно вращается, поверх неё ближний граф дрейфует иначе */
  loadT('bg/dust.webp').then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const tx = T.texture(t, uv().mul(vec2(6, 3)));
    m.colorNode = tx.rgb; m.opacityNode = tx.a.mul(0.45);
    const dust = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), m);
    dust.userData.spin = true; farG.add(dust);
  }).catch(() => {});

  /* ---------- даль: граф продолжается бесконечно ----------
     За доступным куском памяти видны ещё слои: пыль из десятков тысяч точек в 1 пиксель,
     тонкие нити между ними и несколько гигантских скоплений очень далеко. Всё медленно
     смещается вместе с дрейфом, но в разы слабее, чем ближний граф (параллакс). */
  {
    const NF = small ? 14000 : 36000;
    const fp = new Float32Array(NF * 3), fc = new Float32Array(NF * 3);
    /* гигантские скопления: центр, радиус, цвет сектора */
    const giants = Array.from({ length: 9 }, () => {
      const d = new THREE.Vector3(gauss(), gauss() * 0.7, gauss()).normalize();
      return { c: d.multiplyScalar(500 + R() * 900), r: 60 + R() * 160, col: sc[(R() * 5) | 0].col };
    });
    for (let i = 0; i < NF; i++) {
      let x, y, z, c;
      if (R() < 0.45) {
        const g = giants[(R() * giants.length) | 0];
        const k = Math.pow(R(), 1.8) * g.r;
        const v = new THREE.Vector3(gauss(), gauss(), gauss()).normalize().multiplyScalar(k);
        x = g.c.x + v.x; y = g.c.y + v.y; z = g.c.z + v.z; c = g.col;
      } else {
        const v = new THREE.Vector3(gauss(), gauss() * 0.8, gauss()).normalize().multiplyScalar(170 + Math.pow(R(), 0.7) * 1300);
        x = v.x; y = v.y; z = v.z; c = sc[(R() * sc.length) | 0].col;
      }
      fp.set([x, y, z], i * 3);
      const b = 0.25 + R() * 0.75;
      fc.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    g.setAttribute('fcol', new THREE.BufferAttribute(fc, 3));
    const pm = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
    pm.positionNode = positionLocal.add(drift(positionLocal).mul(3));
    pm.colorNode = attribute('fcol', 'vec3').mul(sin(time.mul(0.7).add(positionLocal.x.mul(0.3))).mul(0.3).add(0.9));
    pm.opacityNode = float(0.85);
    const pts = new THREE.Points(g, pm); pts.frustumCulled = false; scene.add(pts);

    /* дальние нити: каждая точка к соседней по порядку внутри своего скопления */
    const NL = small ? 5000 : 12000;
    const lp = new Float32Array(NL * 6), lc = new Float32Array(NL * 6);
    for (let i = 0; i < NL; i++) {
      const a = (R() * NF) | 0;
      let best = -1, bd = 1e12;
      for (let t = 0; t < 24; t++) { const b = (R() * NF) | 0; const dx = fp[b * 3] - fp[a * 3], dy = fp[b * 3 + 1] - fp[a * 3 + 1], dz = fp[b * 3 + 2] - fp[a * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (b !== a && d < bd) { bd = d; best = b; } }
      if (bd > 140 * 140) best = a;
      lp.set([fp[a * 3], fp[a * 3 + 1], fp[a * 3 + 2], fp[best * 3], fp[best * 3 + 1], fp[best * 3 + 2]], i * 6);
      lc.set([fc[a * 3], fc[a * 3 + 1], fc[a * 3 + 2], fc[best * 3], fc[best * 3 + 1], fc[best * 3 + 2]], i * 6);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    lg.setAttribute('fcol', new THREE.BufferAttribute(lc, 3));
    const lm = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    lm.positionNode = positionLocal.add(drift(positionLocal).mul(3));
    lm.colorNode = attribute('fcol', 'vec3');
    lm.opacityNode = float(0.22);
    const fl = new THREE.LineSegments(lg, lm); fl.frustumCulled = false; scene.add(fl);
  }

  /* ---------- жизнь: рождения точек, новые и рвущиеся связи, молнии ----------
     Всё пулами фиксированного размера: JS пишет новую запись в следующий слот кольца,
     дальше анимацию ведёт шейдер по uNow. События чаще появляются там, куда смотрит камера. */
  const FX = (() => {
    const viewPoint = () => {
      /* случайная точка в поле зрения: направление взгляда +- 35 градусов, 12-90 метров */
      const d = look.clone().add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(1.1)).normalize();
      return d.multiplyScalar(12 + Math.pow(R(), 0.8) * 78).add(cam.position);
    };
    const nodeNear = (v, rad) => { const n = nearAt(v.x, v.y, v.z, rad, 1, -1); return n.length ? n[0] : -1; };
    const NP = (i) => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);

    /* рождения: вспышка, точка вырастает с перелётом, живёт, гаснет */
    const NB = 96;
    const bPos = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3);
    const bInf = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4).fill(-100), 4);   /* born, life, size, sector */
    const bCol = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3);
    bPos.setUsage(THREE.DynamicDrawUsage); bInf.setUsage(THREE.DynamicDrawUsage); bCol.setUsage(THREE.DynamicDrawUsage);
    {
      const p0 = instancedBufferAttribute(bPos), inf = instancedBufferAttribute(bInf), bc = instancedBufferAttribute(bCol);
      const age = uNow.sub(inf.x);
      const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const wp = p0.add(drift(p0));
      m.positionNode = wp;
      const pop = smoothstep(0, 0.25, age).mul(float(1).add(T.exp(age.mul(-6)).mul(2.5)));
      const out = smoothstep(inf.y, inf.y.sub(2), age);
      m.scaleNode = inf.z.mul(pop).mul(out).mul(age.greaterThan(0).select(float(1), float(0)));
      m.colorNode = bc.mul(float(1.8).add(T.exp(age.mul(-3)).mul(8)));
      m.opacityNode = T.texture(dot, uv()).a.mul(dfade(wp));
      const geo = new THREE.PlaneGeometry(1, 1); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2000);
      const mesh = new THREE.Mesh(geo, m); mesh.count = NB; scene.add(mesh);
    }
    let bi = 0;

    /* живые связи: растут от одного конца к другому, держатся, гаснут; или рвутся, отползая к концу */
    const ND = 700;
    const dPos = new THREE.BufferAttribute(new Float32Array(ND * 6), 3);
    const dCol = new THREE.BufferAttribute(new Float32Array(ND * 6), 3);
    const dInf = new THREE.BufferAttribute(new Float32Array(ND * 8).fill(-100), 4);   /* start, grow, life, mode */
    const dT = new THREE.BufferAttribute(new Float32Array(ND * 2), 1);
    for (let i = 0; i < ND; i++) dT.setX(i * 2 + 1, 1);
    [dPos, dCol, dInf].forEach((a) => a.setUsage(THREE.DynamicDrawUsage));
    {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', dPos); g.setAttribute('dcol', dCol); g.setAttribute('dinf', dInf); g.setAttribute('dt', dT);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2000);
      const m = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      m.positionNode = positionLocal.add(drift(positionLocal));
      const inf = attribute('dinf', 'vec4'), et = attribute('dt', 'float');
      const age = uNow.sub(inf.x);
      const pr = T.clamp(age.div(inf.y), 0, 1);
      const grow = inf.w.lessThan(0.5);
      /* растущая: видна часть до pr; рвущаяся: видна часть после pr (отползает к концу) */
      const vis = grow.select(et.lessThan(pr), et.greaterThan(pr)).select(float(1), float(0));
      const tip = smoothstep(0.07, 0, abs(et.sub(pr))).mul(pr.lessThan(1).select(float(1), float(0)));
      const fadeOut = grow.select(smoothstep(inf.z, inf.z.sub(1.5), age), float(1));
      const run = smoothstep(0.06, 0, abs(fract(age.mul(0.45)).sub(et))).mul(grow.select(float(1), float(0)));
      m.colorNode = attribute('dcol', 'vec3').mul(float(0.9).add(tip.mul(6)).add(run.mul(3)));
      m.opacityNode = vis.mul(fadeOut).mul(float(0.35).add(tip)).mul(age.greaterThan(0).select(float(1), float(0))).mul(dfade(positionWorld));
      scene.add(new THREE.LineSegments(g, m));
    }
    let di = 0;
    const link = (a, b, col, mode, grow, life) => {
      const k = di++ % ND;
      dPos.setXYZ(k * 2, a.x, a.y, a.z); dPos.setXYZ(k * 2 + 1, b.x, b.y, b.z);
      dCol.setXYZ(k * 2, col[0], col[1], col[2]); dCol.setXYZ(k * 2 + 1, col[0], col[1], col[2]);
      for (let v = 0; v < 2; v++) dInf.setXYZW(k * 2 + v, uNow.value, grow, life, mode);
      dPos.needsUpdate = dCol.needsUpdate = dInf.needsUpdate = true;
    };

    function birth() {
      const v = viewPoint();
      const n = nodeNear(v, 14); if (n < 0) return;
      const col = sc[S[n]].col;
      const p = NP(n).add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(5));
      const k = bi++ % NB;
      bPos.setXYZ(k, p.x, p.y, p.z);
      bInf.setXYZW(k, uNow.value, 8 + R() * 14, 0.18 + R() * 0.3, 0);
      bCol.setXYZ(k, col[0], col[1], col[2]);
      bPos.needsUpdate = bInf.needsUpdate = bCol.needsUpdate = true;
      /* новорождённая точка тянет связи к соседям */
      nearAt(p.x, p.y, p.z, 12, 2 + ((R() * 3) | 0), -1).forEach((j, q) => {
        setTimeout(() => link(p, NP(j), col, 0, 0.6 + R() * 0.8, 6 + R() * 10), 250 + q * 220);
      });
    }
    function rewire() {
      /* где-то в кадре одна связь рвётся, рядом появляется новая */
      const v = viewPoint();
      const n = nodeNear(v, 14); if (n < 0) return;
      const nb = near(n, 12, 4); if (nb.length < 2) return;
      const col = sc[S[n]].col;
      link(NP(n), NP(nb[0]), col, 1, 0.5 + R() * 0.6, 2);
      link(NP(n), NP(nb[nb.length - 1]), col, 0, 0.7 + R() * 0.9, 5 + R() * 12);
    }

    /* молнии: ломаная с ответвлениями между двумя узлами, мигает и гаснет за доли секунды */
    const NBolt = 4, BV = 160;
    const bolts = Array.from({ length: NBolt }, () => {
      const pos = new THREE.BufferAttribute(new Float32Array(BV * 3), 3); pos.setUsage(THREE.DynamicDrawUsage);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setDrawRange(0, 0);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2000);
      const uI = uniform(0), uC = uniform(new THREE.Color(1, 1, 1));
      const m = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      m.colorNode = uC.mul(uI.mul(5)); m.opacityNode = T.clamp(uI, 0, 1);
      const l = new THREE.LineSegments(g, m); scene.add(l);
      return { pos, g, uI, uC, t: -10 };
    });
    let boltI = 0;
    function jag(a, b, depth, out) {
      if (depth === 0) { out.push(a, b); return; }
      const mid = a.clone().lerp(b, 0.5);
      const len = a.distanceTo(b);
      mid.add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(len * 0.35));
      jag(a, mid, depth - 1, out); jag(mid, b, depth - 1, out);
      if (depth >= 3 && R() < 0.45) {
        const br = mid.clone().add(b.clone().sub(a).applyAxisAngle(new THREE.Vector3(R(), R(), R()).normalize(), 0.7).multiplyScalar(0.3 + R() * 0.3));
        jag(mid, br, depth - 2, out);
      }
    }
    function strike() {
      const v = viewPoint();
      const n = nodeNear(v, 16); if (n < 0) return;
      const a = NP(n);
      const far = nearAt(a.x, a.y, a.z, 30, 12, n); if (!far.length) return;
      const b = NP(far[far.length - 1]);
      const segs = []; jag(a, b, 5, segs);
      const bo = bolts[boltI++ % NBolt];
      const n2 = Math.min(segs.length, BV);
      for (let i = 0; i < n2; i++) bo.pos.setXYZ(i, segs[i].x, segs[i].y, segs[i].z);
      bo.pos.needsUpdate = true; bo.g.setDrawRange(0, n2);
      const col = sc[S[n]].col; bo.uC.value.setRGB(0.6 + col[0] * 0.4, 0.6 + col[1] * 0.4, 0.6 + col[2] * 0.4);
      bo.t = uNow.value;
      fireWave(b, col);
      if (R() < 0.6) setTimeout(birth, 120);
    }

    let tb = 0, tr = 0, ts = 1.5;
    return {
      strike, birth,
      update(dt) {
        tb -= dt; tr -= dt; ts -= dt;
        if (tb <= 0) { tb = 0.12 + R() * 0.3; birth(); }
        if (tr <= 0) { tr = 0.15 + R() * 0.35; rewire(); }
        if (ts <= 0) { ts = 1.0 + R() * 2.6; strike(); }
        bolts.forEach((bo) => {
          const a = uNow.value - bo.t;
          /* вспышка, провал, вторая вспышка, затухание */
          bo.uI.value = a < 0 ? 0 : a < 0.06 ? 1 : a < 0.11 ? 0.25 : a < 0.2 ? 0.9 : Math.max(0, 0.9 - (a - 0.2) * 3.2);
        });
      }
    };
  })();

  /* ---------- ключевые точки ---------- */
  const keyTex = (k) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const col = sc[k.sector].col.map((v) => Math.round(v * 255)).join(',');
    const g = x.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, 'rgba(' + col + ',.55)'); g.addColorStop(0.55, 'rgba(' + col + ',.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(' + col + ',.95)'; x.lineWidth = 4; x.beginPath(); x.arc(128, 128, 70, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 1.5; x.beginPath(); x.arc(128, 128, 84, 0, Math.PI * 2); x.stroke();
    /* заглушка картинки: силуэт кулона у открытой точки, знак замка у закрытых */
    x.fillStyle = 'rgba(255,255,255,.9)'; x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3;
    if (k.open) { x.beginPath(); x.moveTo(98, 92); x.quadraticCurveTo(128, 70, 158, 92); x.stroke(); x.beginPath(); x.moveTo(128, 110); x.lineTo(146, 132); x.lineTo(128, 160); x.lineTo(110, 132); x.closePath(); x.fill(); }
    else { x.strokeRect(108, 124, 40, 32); x.beginPath(); x.arc(128, 124, 14, Math.PI, 0); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    /* картинка Кодекса внутри кольца, когда загрузится */
    if (k.img) {
      const im = new Image();
      im.onload = () => {
        x.save(); x.beginPath(); x.arc(128, 128, 68, 0, Math.PI * 2); x.clip();
        x.clearRect(0, 0, 256, 256); x.drawImage(im, 128 - 76, 128 - 76, 152, 152); x.restore();
        x.strokeStyle = 'rgba(' + col + ',.95)'; x.lineWidth = 4; x.beginPath(); x.arc(128, 128, 70, 0, Math.PI * 2); x.stroke();
        t.needsUpdate = true;
      };
      im.src = new URL(k.img + '?v=20261128b', import.meta.url).href;
    }
    return t;
  };
  const keyObjs = KEYS.map((k, i) => {
    const s = sc[k.sector];
    /* в своём секторе, но ближе к камере, чтобы было видно */
    const d = s.dir.clone().add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.9)).normalize();
    const p = d.multiplyScalar(k.open ? 15 : 18 + R() * 12);
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const uHov = uniform(0);
    m.colorNode = T.texture(keyTex(k), uv()).rgb.mul(uHov.mul(0.35).add(0.9));
    m.opacityNode = T.texture(keyTex(k), uv()).a;
    m.scaleNode = float(k.open ? 3.0 : 2.3).mul(uHov.mul(0.25).add(1));
    const sp = new THREE.Sprite(m); sp.position.copy(p); scene.add(sp);
    /* куда разнесено воспоминание: 6 далёких узлов, к каждому путь через 2 промежуточных */
    const targets = [];
    while (targets.length < 6) { const j = (R() * N) | 0; const dx = P[j * 3] - p.x, dy = P[j * 3 + 1] - p.y, dz = P[j * 3 + 2] - p.z; if (dx * dx + dy * dy + dz * dz > 55 * 55) targets.push(j); }
    const segs = [], sts = [];
    const nearest = (v) => { let best = 0, bd = 1e9; for (let t = 0; t < 400; t++) { const j = (R() * N) | 0; const dx = P[j * 3] - v.x, dy = P[j * 3 + 1] - v.y, dz = P[j * 3 + 2] - v.z, dd = dx * dx + dy * dy + dz * dz; if (dd < bd) { bd = dd; best = j; } } return new THREE.Vector3(P[best * 3], P[best * 3 + 1], P[best * 3 + 2]); };
    targets.forEach((j) => {
      const end = new THREE.Vector3(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]);
      const pts = [p.clone(), nearest(p.clone().lerp(end, 0.33)), nearest(p.clone().lerp(end, 0.66)), end];
      for (let q = 0; q < 3; q++) { segs.push(pts[q], pts[q + 1]); sts.push(q / 3, (q + 1) / 3); }
    });
    const g = new THREE.BufferGeometry().setFromPoints(segs);
    g.setAttribute('st', new THREE.BufferAttribute(new Float32Array(sts), 1));
    const uGrow = uniform(0);
    const hm = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    hm.positionNode = positionLocal.add(drift(positionLocal));
    const st = attribute('st', 'float');
    const head = smoothstep(0.06, 0, abs(st.sub(uGrow)));
    const run = smoothstep(0.05, 0, abs(fract(time.mul(0.35)).sub(st)));
    hm.colorNode = vec3(...s.col).mul(float(1.2).add(head.mul(5)).add(run.mul(3)));
    hm.opacityNode = st.lessThan(uGrow).select(float(0.85), float(0)).mul(dfade(positionWorld).mul(0.6).add(0.4));
    const hl = new THREE.LineSegments(g, hm); hl.visible = false; scene.add(hl);
    /* вспышки на концах */
    const ends = targets.map((j) => {
      const em = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      em.colorNode = vec3(...s.col).mul(2.5);
      em.opacityNode = T.texture(dot, uv()).a;
      const e = new THREE.Sprite(em); e.position.set(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]); e.scale.setScalar(0.01); e.visible = false; scene.add(e);
      return e;
    });
    return { k, sp, uHov, hl, uGrow, ends, pos: p, hov: 0, grow: 0 };
  });

  /* ---------- свечение ---------- */
  const pipe = new THREE.RenderPipeline(renderer);
  const sp = T.pass(scene, cam);
  const col = sp.getTextureNode('output');
  pipe.outputNode = col.add(THREE.bloom(col, small ? 0.7 : 0.95, 0.55, 0.12));

  /* ---------- интерфейс ---------- */
  const ui = document.getElementById('ui');
  const label = document.createElement('div'); label.className = 'lb'; ui.appendChild(label);
  const card = document.createElement('div'); card.className = 'card'; ui.appendChild(card);
  const hint = document.createElement('div'); hint.className = 'hint'; hint.textContent = L.hint; ui.appendChild(hint);
  setTimeout(() => { hint.style.opacity = '0'; }, 7000);

  /* ---------- камера: как прицел в игре ----------
     Взгляд сам плавно поворачивается в сторону курсора: чем дальше курсор от центра, тем быстрее,
     у центра мёртвая зона. Скорость набирается и гасится с задержкой. На сенсорных экранах
     и для тех, кто привык, можно тянуть. Колесо: немного вперёд и назад. */
  let yaw = 0.6, pitch = 0.05, vyaw = 0, vpitch = 0, drag = false, lx = 0, ly = 0, mx = innerWidth / 2, my = innerHeight / 2, has = false, idle = 0;
  let zoom = 0, focus = null, focusK = 0, touch = false;
  const camPos = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3();
  let downAt = 0, downX = 0, downY = 0;
  let downHit = null;
  cv.addEventListener('pointerdown', (e) => {
    drag = true; touch = e.pointerType === 'touch'; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); downAt = performance.now(); downX = e.clientX; downY = e.clientY;
    /* что под курсором в момент нажатия (на телефоне до касания курсора нет вовсе) */
    mx = e.clientX; my = e.clientY; has = true; downHit = pick();
  });
  addEventListener('pointerup', (e) => {
    drag = false;
    if (performance.now() - downAt < 450 && Math.hypot(e.clientX - downX, e.clientY - downY) < 8) click(downHit);
    downHit = null;
    if (touch) has = false;
  });
  addEventListener('pointermove', (e) => {
    has = e.pointerType !== 'touch'; mx = e.clientX; my = e.clientY; idle = 0;
    if (drag) { yaw -= (e.clientX - lx) * 0.003; pitch -= (e.clientY - ly) * 0.0026; lx = e.clientX; ly = e.clientY; }
  });
  document.addEventListener('pointerleave', () => { has = false; });
  addEventListener('blur', () => { has = false; });
  addEventListener('wheel', (e) => { zoom = Math.max(-6, Math.min(16, zoom - e.deltaY * 0.015)); }, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (focus) unfocus(); else location.replace('../'); } });
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); });

  let hovered = null;
  function pick() {
    if (!has) return null;
    let best = null, bd = 1e9;
    keyObjs.forEach((o) => {
      tmp.copy(o.pos).project(cam);
      if (tmp.z > 1) return;
      const sx = (tmp.x + 1) / 2 * innerWidth, sy = (1 - tmp.y) / 2 * innerHeight;
      const r = Math.max(26, (o.k.open ? 3 : 2.3) * innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.distanceTo(o.pos)) * 0.35);
      const d = Math.hypot(sx - mx, sy - my);
      o.r = r;
      if (d < r && d < bd) { bd = d; best = o; }
    });
    return best;
  }
  function click(hit) {
    hit = hit || hovered;
    if (hit) openCard(hit);
    else if (focus) unfocus();
  }
  function openCard(o) {
    focus = o;
    card.innerHTML = '';
    const k = document.createElement('div'); k.className = 'k'; k.textContent = L.mem;
    const h = document.createElement('div'); h.className = 'h'; h.textContent = o.k.label[lang];
    card.append(k, h);
    if (o.k.img) { const im = new Image(); im.className = 'img'; im.src = new URL(o.k.img + '?v=20261128b', import.meta.url).href; card.appendChild(im); }
    if (o.k.open) {
      const t = document.createElement('div'); t.className = 't'; t.textContent = o.k.text[lang]; card.appendChild(t);
      const b = document.createElement('button'); b.textContent = L.enter;
      b.onclick = (e) => { e.stopPropagation(); location.href = '../memory/pendant/'; };
      card.appendChild(b);
    } else {
      const t = document.createElement('div'); t.className = 'x'; t.textContent = Math.random() < 0.5 ? L.closed : L.damaged; card.appendChild(t);
    }
    card.classList.add('on');
  }
  function unfocus() { focus = null; card.classList.remove('on'); }

  /* ---------- кадр ---------- */
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    uNow.value = (now - t0) / 1000;
    idle += dt;
    /* прицел: смещение курсора от центра задаёт скорость поворота, с мёртвой зоной и плавным разгоном */
    const dz = (v) => Math.sign(v) * Math.pow(Math.max(0, Math.abs(v) - 0.14) / 0.86, 1.5);
    let ty = 0, tp = 0;
    if (has && !drag && !focus) { ty = dz(mx / innerWidth * 2 - 1) * 0.75; tp = -dz(my / innerHeight * 2 - 1) * 0.5; }
    else if (!drag && !focus) ty = -0.015;   /* без курсора медленно поворачивается сам */
    vyaw += (ty - vyaw) * Math.min(1, dt * 1.8);
    vpitch += (tp - vpitch) * Math.min(1, dt * 1.8);
    yaw += vyaw * dt; pitch += vpitch * dt;
    pitch = Math.max(-1.3, Math.min(1.3, pitch));
    const Y = yaw, Pp = pitch;
    look.set(Math.sin(Y) * Math.cos(Pp), Math.sin(Pp), -Math.cos(Y) * Math.cos(Pp));
    /* к выбранному воспоминанию камера подлетает */
    focusK += ((focus ? 1 : 0) - focusK) * Math.min(1, dt * 1.6);
    camPos.copy(look).multiplyScalar(zoom);
    if (focus) {
      tmp.copy(focus.pos).sub(camPos).normalize();
      look.lerp(tmp, focusK * 0.9).normalize();
      camPos.lerp(focus.pos.clone().multiplyScalar(0.62), focusK);
    }
    cam.position.copy(camPos);
    cam.lookAt(tmp.copy(camPos).add(look));

    /* пока кнопка нажата, но мышь не сдвинулась, это ещё клик, а не перетаскивание: точку под курсором не теряем */
    hovered = drag && Math.hypot(mx - downX, my - downY) > 6 ? null : pick();
    cv.style.cursor = hovered ? 'pointer' : drag ? 'grabbing' : 'grab';
    keyObjs.forEach((o) => {
      const on = o === hovered || o === focus;
      o.hov += ((on ? 1 : 0) - o.hov) * Math.min(1, dt * 5);
      o.uHov.value = o.hov;
      o.grow += on ? dt * 0.6 : -dt * 1.5; o.grow = Math.max(0, Math.min(1.02, o.grow));
      o.uGrow.value = o.grow;
      o.hl.visible = o.grow > 0.001;
      o.ends.forEach((e) => { e.visible = o.grow > 0.95; e.scale.setScalar(0.9 + Math.sin(now / 200) * 0.3); });
    });
    if (hovered) {
      tmp.copy(hovered.pos).project(cam);
      label.style.transform = 'translate(' + ((tmp.x + 1) / 2 * innerWidth + Math.max(30, (hovered.r || 30) * 1.3)) + 'px,' + ((1 - tmp.y) / 2 * innerHeight - 10) + 'px)';
      label.textContent = hovered.k.label[lang];
      label.style.opacity = '1';
    } else label.style.opacity = '0';

    FX.update(dt);
    farG.rotation.y += dt * 0.004;
    if (scene.backgroundRotation) scene.backgroundRotation.y += dt * 0.0015;
    pipe.render();
  });

  /* вернулись из воспоминания: взгляд сразу на его точку */
  const from = new URLSearchParams(location.search).get('from');
  const fi = keyObjs.findIndex((o) => o.k.id === from);
  if (fi >= 0) { const d = keyObjs[fi].pos.clone().normalize(); yaw = Math.atan2(d.x, -d.z); pitch = Math.asin(d.y); }

  window.__graph = { N, NE, keys: keyObjs.length,
    keyScreen: (i) => { tmp.copy(keyObjs[i].pos).project(cam); return [(tmp.x + 1) / 2 * innerWidth, (1 - tmp.y) / 2 * innerHeight, tmp.z]; },
    face: (i) => { const d = keyObjs[i].pos.clone().normalize(); yaw = Math.atan2(d.x, -d.z); pitch = Math.asin(d.y); vyaw = vpitch = 0; },
    stop: () => { has = false; }, fx: FX };
}
