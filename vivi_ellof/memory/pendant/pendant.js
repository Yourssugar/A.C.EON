/* Воспоминание «Кулон» (канон: claude/vivi-ellof-canon.md; задание Кодексу: claude/codex-vivi-pendant-brief.md).
   Каркас сцены: вся механика работает, вместо рисунков Кодекса пока простые формы и надписи.
   Когда придут рисунки, меняется только наполнение в buildWorld().

   1. Сборка: из точек сначала блеск у крыльца, мир проявляется кругом от крыльца наружу,
      до краёв не доходит: дальше двор переходит в точки и нити.
   2. Камера на высоте ребёнка, всё застыло. «Что там блестит?» К крыльцу не подойти, пока не собраны слова.
   3. Слова записки застыли в воздухе по двору; подойти к слову, оно летит к записке, мысль девочки.
      Пока зритель не смотрит, мелочи меняются (игрушка на скамейке, пальто соседа). Кот в окне
      виден один раз и больше не появляется. Чем дальше от кулона, тем размытее.
   4. У кулона последнее слово «Ты», записка складывается (часть слов плывёт), руки поднимают кулон, мысли.
   5. Распад от краёв к центру, кулон последним, возврат в граф.
   Каждый вход другая погода (солнце, дождь, осень), другие мелочи, другие размытые слова.

   mount({ lang }) */

import * as THREE from '../../vendor/three-webgpu.min.js';

const T = THREE.TSL;
const { vec2, vec3, float, uniform, sin, abs, smoothstep: smoothstepGPU, length, uv, time, positionWorld, hash, floor, mix, step } = T;
/* smoothstep с перевёрнутыми краями (a > b) в GLSL и WGSL не определён: на части видеокарт
   он возвращает мусор. Своя версия работает в обе стороны */
const smoothstep = (a, b, x) => { const A = T.float(a), t = T.clamp(T.float(x).sub(A).div(T.float(b).sub(A)), 0, 1); return t.mul(t).mul(T.float(3).sub(t.mul(2))); };

const TXT = {
  ru: {
    words: ['Это тебе.', 'Будь сильной.', 'С любовью,', '«Ты»'],
    start: 'Что там блестит?',
    after: ['Мне?', 'Я стараюсь.', 'Кто-то меня любит.'],
    blocked: 'Ещё рано.',
    cat: 'Котик?..',
    end: ['Почерк взрослый.', '«Ты»... это кто?', 'Наверное, мама.'],
    hint: 'курсор к краю: повернуться / зажми: идти / esc: назад',
    hintTouch: 'веди пальцем: смотреть / держи палец: идти'
  },
  en: {
    words: ['This is for you.', 'Be strong.', 'With love,', '"You"'],
    start: "What's that shining?",
    after: ['For me?', "I'm trying.", 'Someone loves me.'],
    blocked: 'Not yet.',
    cat: 'Kitty?..',
    end: ['Grown-up handwriting.', '"You"... who is that?', 'Must be Mom.'],
    hint: 'cursor to the edge: turn / hold: walk / esc: back',
    hintTouch: 'drag: look around / hold a finger: walk'
  }
};

const WEATHER = {
  sun: { light: 0xffd2a0, amb: 0x6a4a3a, tint: [1.04, 0.97, 0.88], haze: [0.55, 0.42, 0.3], air: 'dust' },
  rain: { light: 0xcfe0ff, amb: 0x3a4656, tint: [0.8, 0.86, 0.96], haze: [0.34, 0.38, 0.42], air: 'drops' },
  autumn: { light: 0xffe6bf, amb: 0x4e4436, tint: [0.97, 0.9, 0.8], haze: [0.45, 0.4, 0.33], air: 'leaves' }
};
/* рисунки Кодекса (claude/codex-vivi-pendant-brief.md), ужатые под сцену: art/ */
const ART = new URL('./art/', import.meta.url);
const ART_V = '20261128b';

const PORCH = new THREE.Vector3(0, 0, -12);
const EYE = 1.1;          /* рост ребёнка */
const REACH = 23;         /* докуда проявляется мир; игрок ходит в 15 м от крыльца, край дальше */

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export async function mount(opts) {
  const lang = (opts && opts.lang) === 'ru' ? 'ru' : 'en';
  const L = TXT[lang];
  const coarse = matchMedia('(pointer: coarse)').matches;

  /* каждый вход по-своему: погода, мелочи, какие слова плывут */
  let mem = {}; try { mem = JSON.parse(localStorage.getItem('aceon:vivi') || '{}'); } catch (e) {}
  const visit = (mem.pendant || 0) + 1;
  mem.pendant = visit; try { localStorage.setItem('aceon:vivi', JSON.stringify(mem)); } catch (e) {}
  const R = rng(Date.now() & 0xffffff);
  const wKey = ['sun', 'rain', 'autumn'][(visit - 1) % 3];
  const W = WEATHER[wKey];

  const cv = document.getElementById('c');
  const renderer = new THREE.WebGPURenderer({ canvas: cv, antialias: true });
  await renderer.init();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.25 : 1.75));
  renderer.setSize(innerWidth, innerHeight, false);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.05, 600);

  /* ---------- рисунки: только то, что нужно для этой погоды и языка ---------- */
  const tl = new THREE.TextureLoader();
  const A = {};
  const need = {
    pano: 'pano_' + wKey + (coarse ? '_m' : ''), grass: 'ground_grass', path: 'ground_path', house: 'house',
    mom: 'window_mom', cat: 'window_cat', tree: 'tree', bench: 'bench', fence: 'fence_1', fence2: 'fence_2', swing: 'swing',
    sandbox: 'sandbox', bicycle: 'bicycle', laundry: 'laundry', mailbox: 'mailbox', bird: 'bird',
    nb1: 'neighbor_1', nb2: 'neighbor_2', toy0: 'toy_0', toy1: 'toy_1', toy2: 'toy_2', toy3: 'toy_3',
    air: 'air_' + W.air, pgrass: 'pendant_grass',
    w0: 'word_' + lang + '_1', w1: 'word_' + lang + '_2', w2: 'word_' + lang + '_3', w3: 'word_' + lang + '_4'
  };
  await Promise.all(Object.keys(need).map((k) => tl.loadAsync(new URL(need[k] + '.webp?v=' + ART_V, ART).href)
    .then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; A[k] = t; })
    .catch((e) => { console.warn('[pendant] art', need[k], e); A[k] = null; })));
  if (A.grass) { A.grass.wrapS = A.grass.wrapT = THREE.RepeatWrapping; }
  if (A.path) { A.path.wrapS = A.path.wrapT = THREE.RepeatWrapping; }
  /* картинки для записки и рук (HTML поверх сцены) */
  const artUrl = (n) => new URL(n + '.webp?v=' + ART_V, ART).href;

  scene.add(new THREE.HemisphereLight(W.light, W.amb, 1.4));
  const sunL = new THREE.DirectionalLight(W.light, 1.6); sunL.position.set(-8, 10, 6); scene.add(sunL);

  /* небо: панорама погоды на большой сфере. У Кодекса горизонт чуть ниже середины, поэтому сдвиг;
     ниже горизонта не земля, а дымка: дальний мир не собран */
  const uSky = uniform(0);
  if (A.pano) {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
    const u = uv();
    const c = T.texture(A.pano, vec2(u.x, T.clamp(u.y.sub(0.072), 0.002, 0.998))).rgb;
    const haze = vec3(...W.haze);
    m.colorNode = mix(c, haze, smoothstep(0.5, 0.42, u.y)).mul(uSky);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 64, 32), m); sky.renderOrder = -1; scene.add(sky);
  }
  scene.background = new THREE.Color(0x140d08);

  /* ---------- проявление: общий радиус от крыльца ---------- */
  const uReveal = uniform(0);      /* радиус проявленного мира */
  const uFocus = uniform(1);       /* 1: мир размыт вдали от кулона */
  const uPend = uniform(1);        /* видимость самого кулона */
  /* у каждой поверхности: видна, если её точка ближе радиуса (с рваным краем); у края искрит */
  const DBG = new URLSearchParams(location.search).get('dbg');
  const revealMask = (wp) => {
    if (DBG === '1') return float(1);
    const d = length(wp.sub(vec3(PORCH.x, 0, PORCH.z)));
    const n = hash(floor(wp.mul(5)).dot(vec3(1, 57, 113))).mul(2.2);
    return float(1).sub(smoothstep(-0.2, 0.2, d.add(n).sub(uReveal)));
  };
  const edgeGlow = (wp) => {
    const d = length(wp.sub(vec3(PORCH.x, 0, PORCH.z)));
    return smoothstep(0.9, 0, abs(d.add(hash(floor(wp.mul(5)).dot(vec3(1, 57, 113))).mul(2.2)).sub(uReveal))).mul(0.45);
  };
  const blurLod0 = (wp) => T.clamp(length(wp.sub(vec3(PORCH.x, 0, PORCH.z))).sub(5).div(4), 0, 4.5).mul(uFocus);
  const blurLod = (wp) => DBG === '2' ? float(0) : blurLod0(wp);
  const warm = new THREE.Color(W.light);

  function mat(map, o) {
    o = o || {};
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.4 });
    const tn = map ? T.texture(map, o.rep ? uv().mul(vec2(o.rep[0], o.rep[1])) : uv()) : null;
    const tx = tn ? tn.level(blurLod(positionWorld)) : null;
    m.userData.tex = tx;   /* смена картинки без пересборки шейдера: tex.value = другая текстура */
    const base = (tx ? tx.rgb : vec3(...(o.col || [0.6, 0.6, 0.6]))).mul(vec3(...W.tint));
    /* рисунки уже освещены художником: свет сцены только слегка, основное своё */
    m.colorNode = base.mul(0.45);
    m.emissiveNode = base.mul(o.self || 0.62).add(vec3(warm.r, warm.g, warm.b).mul(edgeGlow(positionWorld).mul(0.8)));
    m.opacityNode = revealMask(positionWorld).mul(tx ? tx.a : float(1));
    return m;
  }
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  };
  const flat = (w, h, map, o) => {
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - ((o && o.sink) || 0) * h, 0);
    return new THREE.Mesh(geo, mat(map, o));
  };
  /* вырезка всегда стоит лицом к игроку по вертикальной оси (как в лаборатории, но игрок ходит) */
  const facing = [];
  const billboard = (mesh) => { facing.push(mesh); return mesh; };
  const aspect = (t, fb) => (t && t.image ? t.image.width / t.image.height : fb || 1);

  /* ---------- мир ---------- */
  const solids = [];   /* препятствия: x, z, радиус (или граница: 'wall' по z, 'xmax' / 'xmin' по x) */
  const world = new THREE.Group(); scene.add(world);
  const pendPos = new THREE.Vector3(0.35, 0.12, PORCH.z + 1.3);
  {
    /* земля */
    const gm = new THREE.MeshStandardNodeMaterial({ roughness: 1, alphaTest: 0.4 });
    const gtx = A.grass ? T.texture(A.grass, uv().mul(13)).level(blurLod(positionWorld)) : null;
    const gcol = (gtx ? gtx.rgb : vec3(0.36, 0.42, 0.22)).mul(vec3(...W.tint));
    gm.colorNode = gcol.mul(0.5); gm.emissiveNode = gcol.mul(0.5).add(vec3(warm.r, warm.g, warm.b).mul(edgeGlow(positionWorld)));
    gm.opacityNode = revealMask(positionWorld);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(REACH + 2, 96), gm); ground.rotation.x = -Math.PI / 2; world.add(ground);
    /* дорожка к крыльцу */
    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 13), mat(A.path, { col: [0.6, 0.55, 0.47], rep: [1, 7.6] }));
    path.rotation.x = -Math.PI / 2; path.position.set(pendPos.x, 0.012, PORCH.z + 7.6); world.add(path);

    /* дом: квадратный лист S x S, низ стены на 1002/1024 высоты, ступени крыльца на 283 px правее середины.
       Ставим так, чтобы ступени пришлись на кулон */
    const S = 7.6, px = S / 1024;
    const house = new THREE.Mesh(new THREE.PlaneGeometry(S, S).translate(0, S / 2 - 22 * px, 0), mat(A.house, { col: [0.8, 0.7, 0.6] }));
    house.position.set(pendPos.x - 283 * px, 0, PORCH.z - 1.2); world.add(house);
    solids.push([0, PORCH.z - 1.2, 0, 'wall']);

    /* окно первого этажа: мама, пусто (окно самого дома) или кот (кот один раз за вход) */
    const win = new THREE.Mesh(new THREE.PlaneGeometry(228 * px, 268 * px), mat(A.mom, { col: [0.9, 0.8, 0.6] }));
    win.position.set(house.position.x - 74 * px, (1002 - 664) * px, house.position.z + 0.03); world.add(win);
    world.userData.win = win; world.userData.winT = { mom: A.mom, cat: A.cat };

    const put = (tex, h, x, z, r, o) => {
      o = o || {};
      const m = flat(h * aspect(tex, o.ar), h, tex, o);
      if (o.flip) m.scale.x = -1;
      if (o.fixed === undefined) billboard(m); else m.rotation.y = o.fixed;
      m.position.set(x, o.y || 0, z); world.add(m); if (r) solids.push([x, z, r]); return m;
    };
    /* каждый вход мелочи немного другие */
    put(A.tree, 7.0, -7.5 + (R() - 0.5), -3 + (R() - 0.5), 0.6, { sink: 0.02 });
    const bench = put(A.bench, 1.36, 6.5, -1.5, 0.9, { sink: 0.03 });
    put(A.swing, 2.4, 7.6, 4.6, 0.9, { sink: 0.07 });
    put(A.sandbox, 1.2, 3.9 + R() * 0.8, 1.0 + R() * 0.8, 0.9, { sink: 0.05 });
    if (R() < 0.75) put(A.bicycle, 1.0, -4.9, PORCH.z + 0.6, 0.5, { flip: R() < 0.5, sink: 0.04 });
    put(A.laundry, 3.1, -6.5, 5.2, 0, { sink: 0.02 });
    put(A.mailbox, 1.3, 9.4, 1.6, 0.3, { sink: 0.02 });
    /* забор: со стороны улицы и слева, неподвижные куски лицом во двор */
    const fh = 1.15, fw = fh * aspect(A.fence, 1.575);
    for (let i = 0; i < 9; i++) put(A.fence, fh, 10.6, PORCH.z + 2.2 + i * fw * 0.98, 0, { fixed: -Math.PI / 2, flip: i % 2 === 1 });
    for (let i = 0; i < 6; i++) put(A.fence, fh, -10.6, PORCH.z + 3.2 + i * fw * 0.98, 0, { fixed: Math.PI / 2, flip: i % 2 === 1 });
    put(A.fence2, fh * 1.04, 10.3, PORCH.z + 1.0, 0, { fixed: -Math.PI / 4 });
    solids.push([10.1, 0, 0, 'xmax'], [-10.1, 0, 0, 'xmin']);

    /* игрушка на скамейке: меняется, когда зритель не смотрит; чуть ближе к зрителю, чем скамейка */
    const toyT = [A.toy0, A.toy1, A.toy2, A.toy3];
    const toy = put(toyT[visit % 4], 0.42, 6.5, -1.5, 0, { y: 0.47, sink: 0.12 });
    toy.userData.front = { base: new THREE.Vector3(6.5, 0.47, -1.5), d: 0.28 };
    world.userData.toy = toy; world.userData.toyT = toyT;

    /* сосед на середине шага за забором, на улице; пальто меняется, когда не смотришь */
    const coatT = [A.nb1, A.nb2];
    const neighbor = put(coatT[visit % 2], 1.82, 12.4, -1.0 + (R() - 0.5) * 3, 0, { sink: 0.02 });
    world.userData.neighbor = neighbor; world.userData.coatT = coatT;

    /* птица с раскрытыми крыльями */
    const bird = put(A.bird, 0.42, -2.0, -4.5, 0, { y: 3.4 + R() * 0.5 });

    /* кулон в траве у нижней ступеньки */
    put(A.pgrass, 0.75, pendPos.x, pendPos.z + 0.2, 0, { sink: 0.08 });
  }

  /* ---------- застывшее в воздухе: пылинки, капли или листья ---------- */
  {
    const n = coarse ? 350 : 900;
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < n; i++) pos.setXYZ(i, (R() - 0.5) * 34, 0.2 + R() * 5, (R() - 0.5) * 34 + PORCH.z / 2);
    const p0 = T.instancedBufferAttribute(pos);
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: W.air === 'dust' ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.positionNode = p0;
    /* лист 4 x 4: у каждой частицы своя клетка и свой размер */
    const hid = hash(p0.x.mul(12.9).add(p0.z.mul(78.2)).add(p0.y.mul(3.1)));
    const cell = floor(hid.mul(16));
    const sz = W.air === 'drops' ? 0.12 : W.air === 'leaves' ? 0.2 : 0.07;
    m.scaleNode = float(sz).mul(hash(hid.mul(31.7)).mul(0.7).add(0.65));
    m.rotationNode = hash(hid.mul(7.3)).mul(6.283);
    if (A.air) {
      const cu = vec2(T.mod(cell, 4), floor(cell.div(4)));
      const tt = T.texture(A.air, vec2(cu.x.add(uv().x), float(3).sub(cu.y).add(uv().y)).div(4));
      m.colorNode = tt.rgb.mul(vec3(...W.tint)).mul(W.air === 'dust' ? 2.2 : W.air === 'drops' ? 1.7 : 1.15);
      m.opacityNode = tt.a.mul(revealMask(p0)).mul(W.air === 'dust' ? 0.9 : 0.95);
    } else {
      m.colorNode = vec3(1.0, 0.85, 0.6);
      m.opacityNode = smoothstep(1, 0.2, length(uv().sub(0.5)).mul(2)).mul(revealMask(p0)).mul(0.7);
    }
    const geo = new THREE.PlaneGeometry(1, 1); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
    const mesh = new THREE.Mesh(geo, m); mesh.count = n; scene.add(mesh);
  }

  /* ---------- край памяти: дальше мир не собран, точки и нити как в графе ---------- */
  {
    const n = coarse ? 1500 : 3500;
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    const P = [];
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, d = REACH - 2 + Math.pow(R(), 0.6) * 40;
      const v = [PORCH.x + Math.cos(a) * d, Math.pow(R(), 1.6) * 14, PORCH.z + Math.sin(a) * d];
      P.push(v); pos.setXYZ(i, v[0], v[1], v[2]);
    }
    const p0 = T.instancedBufferAttribute(pos);
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    m.positionNode = p0.add(vec3(sin(time.mul(0.2).add(p0.y)), sin(time.mul(0.17).add(p0.x)), sin(time.mul(0.15).add(p0.z))).mul(0.3));
    m.scaleNode = float(0.09);
    m.colorNode = vec3(1.0, 0.68, 0.38).mul(1.6);
    m.opacityNode = smoothstep(1, 0.2, length(uv().sub(0.5)).mul(2)).mul(T.clamp(uReveal.div(8), 0, 1));
    const geo = new THREE.PlaneGeometry(1, 1); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 200);
    const mesh = new THREE.Mesh(geo, m); mesh.count = n; scene.add(mesh);
    const lp = [];
    for (let i = 0; i < n * 0.8; i++) { const a = P[(R() * n) | 0], b = P[(R() * n) | 0]; if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < 36) lp.push(...a, ...b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lp), 3));
    const lm = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    lm.colorNode = vec3(1.0, 0.62, 0.32); lm.opacityNode = float(0.25).mul(T.clamp(uReveal.div(8), 0, 1));
    scene.add(new THREE.LineSegments(g, lm));
  }

  /* ---------- кулон и слова ---------- */
  const glint = canvasTex(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,230,180,.8)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(64, 4); x.lineTo(64, 124); x.moveTo(4, 64); x.lineTo(124, 64); x.stroke();
  });
  const pend = (() => {
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pulse = sin(time.mul(2.4)).mul(0.25).add(1);
    m.colorNode = vec3(1, 0.85, 0.6).mul(T.texture(glint, uv()).rgb).mul(pulse.mul(1.3));
    m.opacityNode = T.texture(glint, uv()).a.mul(uPend);
    m.scaleNode = float(0.5).mul(pulse);
    const s = new THREE.Sprite(m); s.position.copy(pendPos); scene.add(s); return s;
  })();

  /* преграда у крыльца: кольцо несобранной памяти, редеет с каждым словом */
  const uBar = uniform(1);
  {
    const n = 260;
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, r = 4.3 + R() * 0.5; pos.setXYZ(i, pendPos.x + Math.cos(a) * r, R() * 2.4, pendPos.z + Math.sin(a) * r); }
    const p0 = T.instancedBufferAttribute(pos);
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    m.positionNode = p0.add(vec3(sin(time.mul(0.8).add(p0.y.mul(3))), sin(time.mul(0.6).add(p0.x)), sin(time.mul(0.7).add(p0.z))).mul(0.12));
    m.scaleNode = float(0.07);
    m.colorNode = vec3(1.0, 0.75, 0.45).mul(1.8);
    /* каждая точка исчезает на своём пороге: собрано 1 слово, ушла треть */
    m.opacityNode = smoothstep(1, 0.2, length(uv().sub(0.5)).mul(2)).mul(step(hash(p0.x.mul(13).add(p0.z.mul(7))), uBar)).mul(revealMask(p0));
    const geo = new THREE.PlaneGeometry(1, 1); geo.boundingSphere = new THREE.Sphere(pendPos, 8);
    const mesh = new THREE.Mesh(geo, m); mesh.count = n; scene.add(mesh);
  }

  /* три слова в разных местах двора (из шести мест, каждый вход по-другому), четвёртое у кулона */
  const spots = [[-9, 1.6, -4], [8, 1.4, -6], [-5, 1.9, 0], [6, 1.5, -1], [-11, 1.3, -10], [4, 2.1, -1.5], [-2.5, 1.7, 1.5]].sort(() => R() - 0.5);
  const wordTex = (s) => canvasTex(1024, 256, (x, w, h) => {
    x.font = 'italic 92px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = 'rgba(255,220,160,.9)'; x.shadowBlur = 24;
    x.fillStyle = '#20304a'; x.fillText(s, w / 2, h / 2);
    x.shadowBlur = 0; x.fillStyle = '#2a4a8a'; x.fillText(s, w / 2, h / 2);
  });
  const words = L.words.map((s, i) => {
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false });
    const wt = A['w' + i] || wordTex(s);
    const tx = T.texture(wt, uv());
    const shimmer = sin(time.mul(1.6).add(i * 2)).mul(0.15).add(1);
    m.colorNode = tx.rgb.mul(shimmer).add(vec3(0.5, 0.42, 0.3).mul(tx.a).mul(0.6));
    m.opacityNode = tx.a.mul(revealMask(vec3(...(i < 3 ? spots[i] : [pendPos.x, 0, pendPos.z]))));
    const sp = new THREE.Sprite(m);
    const war = A['w' + i] ? aspect(A['w' + i], 4) : 4;
    const ww = i === 3 ? 1.1 : 2.2;
    sp.scale.set(ww, ww / war, 1);
    if (i < 3) sp.position.set(spots[i][0], spots[i][1], spots[i][2]);
    else sp.position.set(pendPos.x, 0.9, pendPos.z + 0.4);
    scene.add(sp);
    return { sp, got: false, fly: 0, s0: sp.scale.clone() };
  });

  /* ---------- свечение и конвейер ---------- */
  const pipe = new THREE.RenderPipeline(renderer);
  const sp = T.pass(scene, cam);
  const col = sp.getTextureNode('output');
  /* детская память: края кадра плывут и теплеют */
  const vig = length(T.screenUV.sub(0.5)).mul(1.6);
  const edge = smoothstep(0.55, 1.05, vig);
  pipe.outputNode = mix(col.add(THREE.bloom(col, 0.6, 0.6, 0.6)), vec3(1.0, 0.82, 0.62).mul(0.35), edge.mul(0.55));

  /* ---------- интерфейс ---------- */
  const ui = document.getElementById('ui');
  const thought = document.createElement('div'); thought.className = 'th'; ui.appendChild(thought);
  const note = document.createElement('div'); note.className = 'note'; ui.appendChild(note);
  const hint = document.createElement('div'); hint.className = 'hint'; hint.textContent = coarse ? L.hintTouch : L.hint; ui.appendChild(hint);
  /* конец: руки с запиской (слова кладём на бумагу), потом руки с кулоном */
  const hands = document.createElement('div'); hands.className = 'hands'; ui.appendChild(hands);
  const hNote = new Image(); hNote.className = 'hn'; hNote.src = artUrl('hands_note'); hands.appendChild(hNote);
  const paper = document.createElement('div'); paper.className = 'paper'; hands.appendChild(paper);
  const hPend = new Image(); hPend.className = 'hp'; hPend.src = artUrl('hands_pendant'); hands.appendChild(hPend);
  /* какие слова записки в этот раз плывут: одно или два */
  const blurred = new Set([(R() * 4) | 0, R() < 0.5 ? (R() * 4) | 0 : -1]);
  L.words.forEach((s, i) => {
    const e = document.createElement('span'); e.dataset.i = i;
    const im = new Image(); im.alt = s; im.src = artUrl('word_' + lang + '_' + (i + 1)); e.appendChild(im); note.appendChild(e);
    const pe = document.createElement('div'); pe.className = 'pw' + (i === 3 ? ' you' : ''); pe.dataset.i = i;
    const pi = new Image(); pi.alt = s; pi.src = im.src; pe.appendChild(pi); paper.appendChild(pe);
  });
  let thoughtQ = [], thoughtT = 0;
  const think = (s, dur) => { thoughtQ.push([s, dur || 2.8]); };

  /* ---------- управление: курсор к краю поворачивает, зажатая кнопка (или W / стрелка) идёт ---------- */
  const pl = new THREE.Vector3(0, 0, 2.5);
  let yaw = 0, pitch = -0.04, vyaw = 0, vpitch = 0, mx = innerWidth / 2, my = innerHeight / 2, has = false, walking = false;
  const keys = {};
  /* мышь: курсор к краю поворачивает, зажатая кнопка идёт.
     палец: ведёшь, и взгляд поворачивается за пальцем; держишь на месте, и девочка идёт */
  let tch = null;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') { has = true; mx = e.clientX; my = e.clientY; return; }
    if (!tch || e.pointerId !== tch.id) return;
    const dx = e.clientX - tch.x, dy = e.clientY - tch.y;
    tch.x = e.clientX; tch.y = e.clientY; tch.moved += Math.abs(dx) + Math.abs(dy);
    if (Math.abs(dx) + Math.abs(dy) > 1.5) tch.still = 0;
    if (phase !== 'end') { yaw += dx * 0.0045; pitch = Math.max(-0.9, Math.min(0.7, pitch - dy * 0.0035)); }
  });
  document.addEventListener('pointerleave', () => { has = false; });
  cv.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') { tch = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, still: 0 }; has = false; return; }
    walking = true;
  });
  addEventListener('pointerup', (e) => { if (tch && e.pointerId === tch.id) tch = null; walking = false; });
  addEventListener('pointercancel', (e) => { if (tch && e.pointerId === tch.id) tch = null; walking = false; });
  addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; if (e.key === 'Escape') leave(); });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); });
  function leave() { location.replace('../../graph/?from=pendant'); }

  /* ---------- сюжет ---------- */
  let phase = 'build', pt = 0, got = 0, blockedSaid = 0, catSeen = 0, toySwapT = 0, endT = 0;
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
  const inView = (o, margin) => { const s = new THREE.Sphere(o.getWorldPosition(new THREE.Vector3()), margin || 0.5); return frustum.intersectsSphere(s); };

  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    pt += dt;
    if (tch) { tch.still += dt; walking = tch.still > 0.3; }

    /* поворот как прицел (тот же, что в графе) */
    const dz = (v) => Math.sign(v) * Math.pow(Math.max(0, Math.abs(v) - 0.16) / 0.84, 1.5);
    const ty = has && phase !== 'end' ? dz(mx / innerWidth * 2 - 1) * 0.9 : 0;
    const tp = has && phase !== 'end' ? -dz(my / innerHeight * 2 - 1) * 0.5 : 0;
    vyaw += (ty - vyaw) * Math.min(1, dt * 2.2); vpitch += (tp - vpitch) * Math.min(1, dt * 2.2);
    yaw += vyaw * dt; pitch = Math.max(-0.9, Math.min(0.7, pitch + vpitch * dt));
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, -Math.cos(yaw));

    /* шаг ребёнка: не быстро, препятствия обходит по кругу, к крыльцу не пускает, пока не собраны слова */
    if (phase === 'play' && (walking || keys.w || keys.arrowup)) {
      const next = pl.clone().addScaledVector(fwd, dt * 1.7);
      if (keys.s || keys.arrowdown) next.copy(pl).addScaledVector(fwd, -dt * 1.2);
      solids.forEach(([x, z, r, kind]) => {
        if (kind === 'wall') { next.z = Math.max(next.z, z + 0.9); return; }
        if (kind === 'xmax') { next.x = Math.min(next.x, x); return; }
        if (kind === 'xmin') { next.x = Math.max(next.x, x); return; }
        const dx = next.x - x, dz2 = next.z - z, d = Math.hypot(dx, dz2);
        if (d < r + 0.35) { next.x = x + dx / d * (r + 0.35); next.z = z + dz2 / d * (r + 0.35); }
      });
      const fromC = Math.hypot(next.x - PORCH.x, next.z - PORCH.z);
      if (fromC > 15) { const k = 15 / fromC; next.x = PORCH.x + (next.x - PORCH.x) * k; next.z = PORCH.z + (next.z - PORCH.z) * k; }
      const toPend = Math.hypot(next.x - pendPos.x, next.z - pendPos.z);
      if (got < 3 && toPend < 4.5) {
        const k = 4.5 / toPend; next.x = pendPos.x + (next.x - pendPos.x) * k; next.z = pendPos.z + (next.z - pendPos.z) * k;
        if (pt - blockedSaid > 6) { blockedSaid = pt; think(L.blocked, 2); }
      }
      pl.copy(next);
    }
    const bob = phase === 'play' && (walking || keys.w) ? Math.sin(now / 160) * 0.025 : 0;
    cam.position.set(pl.x, EYE + bob, pl.z);
    cam.lookAt(cam.position.clone().add(new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))));
    cam.updateMatrixWorld();
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
    facing.forEach((m) => {
      const f = m.userData.front;
      if (f) { const dx = pl.x - f.base.x, dz3 = pl.z - f.base.z, dd = Math.hypot(dx, dz3) || 1; m.position.set(f.base.x + dx / dd * f.d, f.base.y, f.base.z + dz3 / dd * f.d); }
      m.rotation.y = Math.atan2(pl.x - m.position.x, pl.z - m.position.z);
    });

    /* фазы */
    if (phase === 'build') {
      uReveal.value = Math.min(REACH, Math.pow(pt / 6, 1.4) * REACH);
      if (pt > 1.5 && !thoughtQ.length && thought.dataset.s !== 'start') { thought.dataset.s = 'start'; think(L.start, 3.5); }
      if (pt > 6.5) { phase = 'play'; pt = 0; hint.style.opacity = '0.8'; setTimeout(() => { hint.style.opacity = '0'; }, 9000); }
    } else if (phase === 'play') {
      /* слова: подойти ближе 1,7 м */
      words.forEach((w, i) => {
        if (w.got) return;
        if (i === 3 && got < 3) return;
        const d = Math.hypot(pl.x - w.sp.position.x, pl.z - w.sp.position.z);
        if (d < (i === 3 ? 2.2 : 1.7)) {
          w.got = true; got++;
          const e = note.querySelector('[data-i="' + i + '"]'); e.classList.add('on');
          note.classList.add('show');
          if (i < 3) think(L.after[i], 2.6);
          if (i === 3) { phase = 'end'; pt = 0; }
        }
      });

      /* мелочи меняются, пока не смотришь */
      const ud = world.userData;
      toySwapT -= dt;
      if (toySwapT <= 0 && !inView(ud.toy, 0.6)) { toySwapT = 4 + R() * 4; const i = (R() * ud.toyT.length) | 0; ud.toy.material.userData.tex.value = ud.toyT[i]; }
      if (!inView(ud.neighbor, 1.2) && R() < dt * 0.3) { const i = (R() * ud.coatT.length) | 0; ud.neighbor.material.userData.tex.value = ud.coatT[i]; }
      /* кот в окне: один раз, когда окно уходит из кадра, кот появляется; посмотришь снова, его там уже нет */
      if (catSeen === 0 && pt > 12 && !inView(ud.win, 1.5)) { catSeen = 1; swapWin('cat'); }
      else if (catSeen === 1 && inView(ud.win, 1.5)) { catSeen = 2; think(L.cat, 2.2); }
      else if (catSeen === 2 && !inView(ud.win, 1.5)) { catSeen = 3; swapWin('mom'); }
    } else if (phase === 'end') {
      /* записка складывается, руки поднимают кулон, мысли, потом распад от краёв к центру */
      if (pt < 0.1) {
        blurred.forEach((i) => { if (i >= 0) paper.querySelector('[data-i="' + i + '"]').classList.add('blur'); });
        note.classList.remove('show'); note.style.opacity = '0';
        hands.classList.add('on'); document.body.classList.add('end');
        setTimeout(() => hands.classList.add('pend'), 6200);
        L.end.forEach((s, i) => setTimeout(() => think(s, 2.6), 1200 + i * 2900));
      }
      endT = pt;
      if (pt > 10.5) {
        const k = Math.min(1, (pt - 10.5) / 4.5);
        uReveal.value = REACH * (1 - k);
        if (k > 0.85) uPend.value = Math.max(0, 1 - (k - 0.85) / 0.15);
        hands.style.opacity = String(1 - k);
        if (k >= 1 && !leaving) { leaving = true; document.body.classList.add('out'); setTimeout(leave, 1200); }
      }
    }
    /* собранное слово летит к зрителю и тает (и в конце тоже, иначе последнее застынет перед глазами) */
    words.forEach((w) => { if (w.got) { w.fly = Math.min(1, w.fly + dt * 1.2); w.sp.position.lerp(cam.position.clone().add(new THREE.Vector3(0, -0.4, 0)), w.fly * 0.12); w.sp.scale.copy(w.s0).multiplyScalar(1 - w.fly); w.sp.visible = w.fly < 1; } });
    uFocus.value = phase === 'end' ? 0.3 : 1;
    uSky.value = Math.min(1, uReveal.value / 14);
    uBar.value += ((1 - Math.min(got, 3) / 3) - uBar.value) * Math.min(1, dt * 1.5);

    /* мысли по очереди */
    thoughtT -= dt;
    if (thoughtT <= 0) {
      if (thoughtQ.length) { const [s, d] = thoughtQ.shift(); thought.textContent = s; thought.classList.add('on'); thoughtT = d; }
      else thought.classList.remove('on');
    }

    pipe.render();
  });
  let leaving = false;
  window.__pend = { tp: (x, z) => pl.set(x, 0, z), look: (y, p) => { yaw = y; pitch = p || 0; }, skip: () => { phase = 'play'; pt = 20; uReveal.value = REACH; },
    get phase() { return phase; }, get got() { return got; }, words: () => words.map((w) => [w.sp.position.x, w.sp.position.z, w.got]) };
  function swapWin(kind) {
    const ud = world.userData;
    if (kind === 'empty' || !ud.winT[kind]) { ud.win.visible = false; return; }
    ud.win.visible = true; ud.win.material.userData.tex.value = ud.winT[kind];
  }
}
