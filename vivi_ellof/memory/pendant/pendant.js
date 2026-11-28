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
    hint: 'курсор к краю: повернуться / зажми: идти / esc: назад'
  },
  en: {
    words: ['This is for you.', 'Be strong.', 'With love,', '"You"'],
    start: "What's that shining?",
    after: ['For me?', "I'm trying.", 'Someone loves me.'],
    blocked: 'Not yet.',
    cat: 'Kitty?..',
    end: ['Grown-up handwriting.', '"You"... who is that?', 'Must be Mom.'],
    hint: 'cursor to the edge: turn / hold: walk / esc: back'
  }
};

const WEATHER = {
  sun: { sky: ['#f6c48a', '#b86d4c', '#3a2a3a'], light: 0xffd2a0, amb: 0x6a4a3a, ground: '#5f6a34', air: 'dust' },
  rain: { sky: ['#9fb0bf', '#6d7e90', '#2c3440'], light: 0xcfe0ff, amb: 0x3a4656, ground: '#3f5236', air: 'drops' },
  autumn: { sky: ['#d9c49a', '#9a8a70', '#3c3630'], light: 0xffe6bf, amb: 0x4e4436, ground: '#6b6236', air: 'leaves' }
};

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

  /* небо-заглушка: градиент погоды (потом панорама Кодекса) */
  {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, W.sky[2]); g.addColorStop(0.45, W.sky[1]); g.addColorStop(0.52, W.sky[0]); g.addColorStop(1, W.sky[2]);
    x.fillStyle = g; x.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = t; scene.backgroundIntensity = 0.85;
  }
  scene.add(new THREE.HemisphereLight(W.light, W.amb, 1.4));
  const sunL = new THREE.DirectionalLight(W.light, 1.6); sunL.position.set(-8, 10, 6); scene.add(sunL);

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
    const tn = map ? T.texture(map, uv()) : null;
    const tx = tn ? tn.level(blurLod(positionWorld)) : null;
    m.userData.tex = tx;   /* смена картинки без пересборки шейдера: tex.value = другая текстура */
    const base = tx ? tx.rgb : vec3(...(o.col || [0.6, 0.6, 0.6]));
    m.colorNode = base;
    m.emissiveNode = base.mul(o.self || 0.25).add(vec3(warm.r, warm.g, warm.b).mul(edgeGlow(positionWorld).mul(1.5)));
    m.opacityNode = revealMask(positionWorld).mul(tx ? tx.a : float(1));
    return m;
  }
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  };
  const flat = (w, h, map, o) => {
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    return new THREE.Mesh(geo, mat(map, o));
  };
  /* вырезка всегда стоит лицом к игроку по вертикальной оси (как в лаборатории, но игрок ходит) */
  const facing = [];
  const billboard = (mesh) => { facing.push(mesh); return mesh; };

  /* ---------- мир (заглушки вместо рисунков Кодекса) ---------- */
  const solids = [];   /* препятствия: x, z, радиус */
  const world = new THREE.Group(); scene.add(world);
  {
    /* земля */
    const gt = canvasTex(512, 512, (x, w, h) => {
      x.fillStyle = W.ground; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) { x.fillStyle = 'rgba(' + (R() < 0.5 ? '20,40,10' : '120,140,60') + ',' + (0.15 + R() * 0.25) + ')'; x.fillRect(R() * w, R() * h, 2, 4 + R() * 6); }
    });
    gt.wrapS = gt.wrapT = THREE.RepeatWrapping;
    const gm = new THREE.MeshStandardNodeMaterial({ roughness: 1, alphaTest: 0.4 });
    const gtx = T.texture(gt, uv().mul(14)).level(blurLod(positionWorld));
    gm.colorNode = gtx.rgb; gm.emissiveNode = gtx.rgb.mul(0.15).add(vec3(warm.r, warm.g, warm.b).mul(edgeGlow(positionWorld)));
    gm.opacityNode = revealMask(positionWorld);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(REACH + 2, 96), gm); ground.rotation.x = -Math.PI / 2; world.add(ground);
    /* дорожка к крыльцу */
    const pt = canvasTex(128, 512, (x, w, h) => { x.fillStyle = '#9b8e78'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { x.fillStyle = 'rgba(60,50,40,.4)'; x.fillRect(0, y, w, 3); } });
    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 18), mat(pt)); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, PORCH.z + 9); world.add(path);

    /* дом и крыльцо */
    const houseT = canvasTex(1024, 1024, (x, w, h) => {
      x.fillStyle = ['#c9a27a', '#a8b0a0', '#d8c3a2'][visit % 3]; x.fillRect(0, 160, w, h);
      x.fillStyle = '#6a3e30'; x.beginPath(); x.moveTo(0, 170); x.lineTo(w / 2, 0); x.lineTo(w, 170); x.fill();
      x.fillStyle = '#5a3a28'; x.fillRect(440, 560, 150, 300);                       /* дверь */
      x.fillStyle = '#2c3440'; x.fillRect(150, 420, 200, 200); x.fillRect(680, 420, 200, 200);   /* окна */
      x.fillStyle = '#d9d2c4'; for (let i = 0; i < 4; i++) x.fillRect(360 - i * 30, 860 + i * 40, 310 + i * 60, 40);   /* ступени */
    });
    const house = flat(12, 12, houseT, { self: 0.3 }); house.position.set(0, 0, PORCH.z - 1.2); world.add(house);
    solids.push([0, PORCH.z - 1.2, 0, 'wall']);

    /* окно: мама, пусто или кот (кот только один раз за вход) */
    const winTex = (kind) => canvasTex(256, 256, (x, w, h) => {
      x.fillStyle = '#ffdca8'; x.fillRect(0, 0, w, h);
      if (kind === 'mom') { x.fillStyle = '#6a4a40'; x.beginPath(); x.arc(128, 100, 40, 0, 7); x.fill(); x.fillRect(80, 140, 96, 120); x.fillRect(160, 40, 22, 100); }
      if (kind === 'cat') { x.fillStyle = '#2a2420'; x.beginPath(); x.ellipse(128, 210, 60, 36, 0, 0, 7); x.fill(); x.beginPath(); x.arc(128, 160, 30, 0, 7); x.fill(); x.beginPath(); x.moveTo(104, 140); x.lineTo(110, 112); x.lineTo(122, 136); x.moveTo(134, 136); x.lineTo(146, 112); x.lineTo(152, 140); x.fill(); }
      x.strokeStyle = '#3a2a20'; x.lineWidth = 12; x.strokeRect(0, 0, w, h); x.beginPath(); x.moveTo(128, 0); x.lineTo(128, h); x.stroke();
    });
    const winT = { mom: winTex('mom'), empty: winTex('empty'), cat: winTex('cat') };
    const win = flat(2.3, 2.3, winT.mom, { self: 0.6 }); win.position.set(-3.07, 5.9 - 1.15, PORCH.z - 1.15); world.add(win);
    world.userData.win = win; world.userData.winT = winT;

    /* дерево, скамейка, забор, качели, песочница, бельё */
    const blob = (col, shape) => canvasTex(512, 512, (x, w, h) => {
      x.fillStyle = col;
      if (shape === 'tree') { x.fillStyle = '#4a3428'; x.fillRect(236, 300, 40, 212); x.fillStyle = col; for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(256 + (R() - 0.5) * 300, 200 + (R() - 0.5) * 220, 50 + R() * 50, 0, 7); x.fill(); } }
      else if (shape === 'bench') { x.fillRect(40, 300, 432, 40); x.fillRect(40, 220, 432, 30); x.fillRect(70, 340, 24, 120); x.fillRect(418, 340, 24, 120); }
      else if (shape === 'fence') { for (let i = 0; i < 8; i++) x.fillRect(20 + i * 62, 200, 34, 300); x.fillRect(0, 260, 512, 24); x.fillRect(0, 400, 512, 24); }
      else if (shape === 'swing') { x.fillRect(60, 40, 392, 20); x.fillRect(70, 40, 16, 460); x.fillRect(426, 40, 16, 460); x.fillRect(180, 60, 6, 300); x.fillRect(320, 60, 6, 220); x.fillRect(170, 340, 170, 18); }
      else if (shape === 'laundry') { x.fillRect(0, 60, 512, 6); x.fillStyle = '#f0ece4'; x.beginPath(); x.moveTo(60, 66); x.quadraticCurveTo(140, 300, 220, 66); x.fill(); x.fillStyle = '#c8d8e8'; x.beginPath(); x.moveTo(260, 66); x.quadraticCurveTo(370, 340, 460, 66); x.fill(); }
      else { x.beginPath(); x.arc(256, 256, 200, 0, 7); x.fill(); }
    });
    const put = (tex, w, h, x, z, r, o) => { const m = billboard(flat(w, h, tex, o)); m.position.set(x, 0, z); world.add(m); if (r) solids.push([x, z, r]); return m; };
    put(blob(wKey === 'autumn' ? '#c8952e' : '#4f7a38', 'tree'), 7, 8, -7.5, -3, 0.8);
    const bench = put(blob('#7a5236', 'bench'), 2.6, 2.6, 6.5, -1.5, 1.0);
    put(blob('#d8d2c2', 'fence'), 6, 3, -10, 5, 0); put(blob('#d8d2c2', 'fence'), 6, 3, 9, 6, 0);
    put(blob('#3a4a5a', 'swing'), 3.2, 3.2, 8.5, 5, 1.0);
    put(blob('#6a7a8a', 'laundry'), 5, 3.2, -6, 8.5, 0);

    /* игрушка на скамейке: меняется, когда зритель не смотрит */
    const toyCols = ['#c8844a', '#d23a3a', '#3a7ad2', '#e0c040'];
    const toyT = toyCols.map((c) => canvasTex(128, 128, (x) => { x.fillStyle = c; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.fill(); }));
    const toy = put(toyT[visit % 4], 0.55, 0.55, 6.5, -1.45, 0); toy.position.y = 1.0;
    world.userData.toy = toy; world.userData.toyT = toyT;

    /* сосед на середине шага за забором; пальто меняется, когда не смотришь */
    const coatT = ['#5a6a8a', '#8a4a3a', '#4a6a4a'].map((c) => canvasTex(256, 512, (x) => { x.fillStyle = '#d0b8a0'; x.beginPath(); x.arc(128, 60, 40, 0, 7); x.fill(); x.fillStyle = c; x.fillRect(78, 100, 100, 220); x.fillStyle = '#2a2a2a'; x.save(); x.translate(110, 320); x.rotate(0.35); x.fillRect(-14, 0, 28, 180); x.restore(); x.save(); x.translate(146, 320); x.rotate(-0.3); x.fillRect(-14, 0, 28, 180); x.restore(); }));
    const neighbor = put(coatT[visit % 3], 1.2, 2.4, 10, 4, 0);
    world.userData.neighbor = neighbor; world.userData.coatT = coatT;

    /* птица с раскрытыми крыльями */
    const bird = put(canvasTex(256, 128, (x) => { x.fillStyle = '#2a2a2a'; x.beginPath(); x.moveTo(0, 30); x.quadraticCurveTo(90, 90, 128, 64); x.quadraticCurveTo(166, 90, 256, 30); x.quadraticCurveTo(160, 70, 128, 80); x.quadraticCurveTo(96, 70, 0, 30); x.fill(); }), 1.0, 0.5, -2.5, 3, 0);
    bird.position.y = 4.2;
  }

  /* ---------- застывшее в воздухе: пылинки, капли или листья ---------- */
  {
    const n = coarse ? 350 : 900;
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < n; i++) pos.setXYZ(i, (R() - 0.5) * 34, 0.2 + R() * 5, (R() - 0.5) * 34 + PORCH.z / 2);
    const p0 = T.instancedBufferAttribute(pos);
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: W.air === 'leaves' ? THREE.NormalBlending : THREE.AdditiveBlending });
    m.positionNode = p0;
    const shape = W.air === 'drops' ? vec2(0.025, 0.09) : W.air === 'leaves' ? vec2(0.12, 0.08) : vec2(0.03, 0.03);
    m.scaleNode = vec3(shape.x, shape.y, 1);
    const col = W.air === 'drops' ? vec3(0.75, 0.85, 1.0) : W.air === 'leaves' ? vec3(0.85, 0.55, 0.15) : vec3(1.0, 0.85, 0.6);
    m.colorNode = col.mul(1.4);
    const r = length(uv().sub(0.5)).mul(2);
    m.opacityNode = smoothstep(1, 0.2, r).mul(revealMask(p0)).mul(W.air === 'leaves' ? 0.9 : 0.7);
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
  const pendPos = new THREE.Vector3(0.35, 0.12, PORCH.z + 1.3);
  const pend = (() => {
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pulse = sin(time.mul(2.4)).mul(0.25).add(1);
    m.colorNode = vec3(1, 0.85, 0.6).mul(T.texture(glint, uv()).rgb).mul(pulse.mul(2));
    m.opacityNode = T.texture(glint, uv()).a.mul(uPend);
    m.scaleNode = float(0.9).mul(pulse);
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
    const tx = T.texture(wordTex(s), uv());
    const shimmer = sin(time.mul(1.6).add(i * 2)).mul(0.15).add(1);
    m.colorNode = tx.rgb.mul(shimmer).add(vec3(0.5, 0.42, 0.3).mul(tx.a).mul(0.6));
    m.opacityNode = tx.a.mul(revealMask(vec3(...(i < 3 ? spots[i] : [pendPos.x, 0, pendPos.z]))));
    const sp = new THREE.Sprite(m);
    sp.scale.set(2.4, 0.6, 1);
    if (i < 3) sp.position.set(spots[i][0], spots[i][1], spots[i][2]);
    else sp.position.set(pendPos.x, 0.9, pendPos.z + 0.4);
    scene.add(sp);
    return { sp, got: false, fly: 0 };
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
  const hint = document.createElement('div'); hint.className = 'hint'; hint.textContent = L.hint; ui.appendChild(hint);
  const hands = document.createElement('div'); hands.className = 'hands'; ui.appendChild(hands);
  /* какие слова записки в этот раз плывут: одно или два */
  const blurred = new Set([(R() * 4) | 0, R() < 0.5 ? (R() * 4) | 0 : -1]);
  L.words.forEach((s, i) => { const e = document.createElement('span'); e.textContent = s; e.dataset.i = i; note.appendChild(e); });
  let thoughtQ = [], thoughtT = 0;
  const think = (s, dur) => { thoughtQ.push([s, dur || 2.8]); };

  /* ---------- управление: курсор к краю поворачивает, зажатая кнопка (или W / стрелка) идёт ---------- */
  const pl = new THREE.Vector3(0, 0, 2.5);
  let yaw = 0, pitch = -0.04, vyaw = 0, vpitch = 0, mx = innerWidth / 2, my = innerHeight / 2, has = false, walking = false;
  const keys = {};
  addEventListener('pointermove', (e) => { has = e.pointerType !== 'touch'; mx = e.clientX; my = e.clientY; });
  document.addEventListener('pointerleave', () => { has = false; });
  cv.addEventListener('pointerdown', (e) => { walking = true; if (e.pointerType === 'touch') { mx = e.clientX; my = e.clientY; has = true; } });
  addEventListener('pointerup', () => { walking = false; });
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
    facing.forEach((m) => { m.rotation.y = Math.atan2(pl.x - m.position.x, pl.z - m.position.z); });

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
      words.forEach((w) => { if (w.got) { w.fly = Math.min(1, w.fly + dt * 1.2); w.sp.position.lerp(cam.position.clone().add(new THREE.Vector3(0, -0.4, 0)), w.fly * 0.12); w.sp.scale.set(2.4 * (1 - w.fly), 0.6 * (1 - w.fly), 1); w.sp.visible = w.fly < 1; } });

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
        blurred.forEach((i) => { if (i >= 0) { const e = note.querySelector('[data-i="' + i + '"]'); e.classList.add('blur'); } });
        note.classList.add('full');
        hands.classList.add('on');
        L.end.forEach((s, i) => setTimeout(() => think(s, 2.6), 900 + i * 2900));
      }
      endT = pt;
      if (pt > 10.5) {
        const k = Math.min(1, (pt - 10.5) / 4.5);
        uReveal.value = REACH * (1 - k);
        if (k > 0.85) uPend.value = Math.max(0, 1 - (k - 0.85) / 0.15);
        note.style.opacity = String(1 - k); hands.style.opacity = String(1 - k);
        if (k >= 1 && !leaving) { leaving = true; document.body.classList.add('out'); setTimeout(leave, 1200); }
      }
    }
    uFocus.value = phase === 'end' ? 0.3 : 1;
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
    ud.win.material.userData.tex.value = ud.winT[kind];
  }
}
