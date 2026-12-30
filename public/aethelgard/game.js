// AETHELGARD — Lục Địa Bị Phong Ấn (FPV Action RPG, Three.js r170, zero-bundler)
(async () => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const PI = Math.PI, S = Math.sin, C = Math.cos;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const angDiff = (a, b) => {
    let d = (a - b) % (2 * PI);
    if (d > PI) d -= 2 * PI;
    if (d < -PI) d += 2 * PI;
    return d;
  };

  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
  } catch (err) {
    $('ta').textContent = 'Không tải được Three.js r170 từ CDN. Kiểm tra kết nối mạng rồi tải lại trang.';
    $('loi').textContent = String(err);
    return;
  }

  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const dist2D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

  // Scratch vectors/math objects (Zero-GC render loop)
  const _v1 = V(), _v2 = V(), _v3 = V(), _v4 = V(), _dir = V();
  const _ray = new THREE.Raycaster();
  const _dum = new THREE.Object3D();
  const _col = new THREE.Color();

  // ================= SOFTWARE WEBGL GUARD & RENDERER =================
  const isSoftwareGl = (() => {
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const gpu = String(probe.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  })();

  const gl = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: /thu|capture/i.test(location.search),
  });
  gl.domElement.id = 'gl-canvas';
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.08;
  gl.shadowMap.enabled = !isSoftwareGl;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.prepend(gl.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(62, 1, 0.08, 280);
  cam.rotation.order = 'YXZ';
  scene.add(cam);

  const resize = () => {
    gl.setPixelRatio(isSoftwareGl ? 1 : Math.min(devicePixelRatio, 1.75));
    gl.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / Math.max(1, innerHeight);
    cam.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  gl.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    hint('Ngữ cảnh WebGL tạm mất, đang khôi phục...', 3);
  });

  // 3-Point Warm/Cool Lighting Rig
  const hemi = new THREE.HemisphereLight(0xc8dcf8, 0x26323c, 1.2);
  const sun = new THREE.DirectionalLight(0xffe6c4, 2.0);
  sun.castShadow = !isSoftwareGl;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 85 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  const rimLight = new THREE.DirectionalLight(0x7cc8ff, 0.65);
  rimLight.position.set(-14, 12, -16);
  scene.add(hemi, sun, sun.target, rimLight);

  // ================= MATERIAL & GEOMETRY HELPERS =================
  const mats = new Map(), geos = new Map();
  const mat = (c, o = {}) => {
    const k = `${c}_${o.r ?? 0.78}_${o.m ?? 0}_${o.e ?? 0}_${o.g ?? 1}_${o.op ?? 1}_${o.ds ? 1 : 0}`;
    if (!mats.has(k)) {
      mats.set(k, new THREE.MeshStandardMaterial({
        color: c,
        roughness: o.r ?? 0.78,
        metalness: o.m ?? 0,
        emissive: o.e ?? 0,
        emissiveIntensity: o.g ?? 1,
        transparent: (o.op ?? 1) < 1,
        opacity: o.op ?? 1,
        side: o.ds ? THREE.DoubleSide : THREE.FrontSide,
      }));
    }
    return mats.get(k);
  };
  const geo = (k, fn) => {
    if (!geos.has(k)) geos.set(k, fn());
    return geos.get(k);
  };
  const glowMat = (c, op = 1) => new THREE.MeshBasicMaterial({
    color: c,
    transparent: true,
    opacity: op,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    toneMapped: false,
  });
  const mesh = (g, m, p, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = !isSoftwareGl;
    o.receiveShadow = !isSoftwareGl;
    o.position.set(x, y, z);
    if (p) p.add(o);
    return o;
  };
  const box = (p, w, h, d, c, x = 0, y = 0, z = 0, o) =>
    mesh(geo(`b_${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), c.isMaterial ? c : mat(c, o), p, x, y, z);
  const ball = (p, r, c, x = 0, y = 0, z = 0, o) =>
    mesh(geo(`s_${r}`, () => new THREE.SphereGeometry(r, 14, 10)), c.isMaterial ? c : mat(c, o), p, x, y, z);
  const cone = (p, r, h, n, c, x = 0, y = 0, z = 0, o) =>
    mesh(geo(`c_${r}_${h}_${n}`, () => new THREE.ConeGeometry(r, h, n)), c.isMaterial ? c : mat(c, o), p, x, y, z);
  const cyl = (p, a, b, h, n, c, x = 0, y = 0, z = 0, o) =>
    mesh(geo(`y_${a}_${b}_${h}_${n}`, () => new THREE.CylinderGeometry(a, b, h, n)), c.isMaterial ? c : mat(c, o), p, x, y, z);
  const grp = (p, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (p) p.add(g);
    return g;
  };

  // Procedural Anime Rune Circle Texture
  function makeRuneTexture(hexColor) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = hexColor;
    ctx.fillStyle = hexColor;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(128, 128, 112, 0, PI * 2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(128, 128, 92, 0, PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(128, 128, 46, 0, PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a1 = (i / 6) * PI * 2;
      const a2 = ((i + 2) / 6) * PI * 2;
      ctx.beginPath();
      ctx.moveTo(128 + C(a1) * 92, 128 + S(a1) * 92);
      ctx.lineTo(128 + C(a2) * 92, 128 + S(a2) * 92);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128 + C(a1) * 102, 128 + S(a1) * 102, 5, 0, PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Contact Shadow Disc Texture
  const shadowDiscMat = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.65, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.72 });
  })();

  // ================= POOLED PARTICLES & TRANSIENT FX =================
  const NP = 760;
  const pm = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    NP
  );
  pm.frustumCulled = false;
  scene.add(pm);
  const parts = Array.from({ length: NP }, () => ({ l: 0, L: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 9, s: 0.1 }));
  _dum.scale.setScalar(0);
  _dum.updateMatrix();
  for (let i = 0; i < NP; i++) {
    pm.setColorAt(i, _col.set(0xffffff));
    pm.setMatrixAt(i, _dum.matrix);
  }
  let pi = 0;

  function burst(p, n, c, o = {}) {
    for (let i = 0; i < n; i++) {
      const q = parts[pi];
      const a = rand(0, 2 * PI), e = rand(-0.35, 1.35), v = (o.v ?? 5) * rand(0.35, 1);
      q.x = p.x + rand(-1, 1) * (o.r ?? 0.12);
      q.y = (p.y || 0) + rand(-1, 1) * (o.r ?? 0.12);
      q.z = p.z + rand(-1, 1) * (o.r ?? 0.12);
      q.vx = C(a) * C(e) * v + (o.dx ?? 0);
      q.vy = S(e) * v + (o.up ?? 0);
      q.vz = S(a) * C(e) * v + (o.dz ?? 0);
      q.g = o.g ?? 9;
      q.l = q.L = (o.l ?? 0.55) * rand(0.55, 1.25);
      q.s = (o.s ?? 0.1) * rand(0.55, 1.35);
      pm.setColorAt(pi, _col.set(Array.isArray(c) ? pick(c) : c));
      pi = (pi + 1) % NP;
    }
    pm.instanceColor.needsUpdate = true;
  }

  let fxs = [];
  function fx(m, life, fn, own = true) {
    scene.add(m);
    const entry = { m, t: 0, dt: 0, life, fn, own };
    fxs.push(entry);
    return entry;
  }
  function dropFx(f) {
    scene.remove(f.m);
    if (f.own) {
      f.m.traverse((o) => {
        if (o.isMesh) {
          if (o.geometry && !geos.has(o.geometry)) o.geometry.dispose();
          if (o.material && !mats.has(o.material)) o.material.dispose();
        }
      });
    }
  }

  function slashArc(p, yaw, c, r = 2.6, tilt = 0, dir = 1, y = 1.2) {
    const g = grp(null, p.x, (p.y || 0) + y, p.z);
    g.rotation.y = yaw;
    const q = grp(g);
    q.rotation.z = tilt;
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.56, r, 24, 1, PI * 1.5 - 1.2, 2.4), glowMat(c, 0.92));
    m.rotation.x = -PI / 2;
    q.add(m);
    fx(g, 0.22, (_, k) => {
      q.rotation.y = dir * (0.55 - k * 1.15);
      m.material.opacity = 0.92 * (1 - k);
    });
  }

  function ringFx(p, c, r0, r1, life, y = 0.12, w = 0.55) {
    const m = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.1, 1 - (w / Math.max(r1, 1)) * 1.6), 1, 44), glowMat(c, 0.9));
    m.rotation.x = -PI / 2;
    m.position.set(p.x, y, p.z);
    return fx(m, life, (_, k) => {
      m.scale.setScalar(lerp(r0, r1, k));
      m.material.opacity = 0.9 * (1 - k * k);
    });
  }

  // Real Magic Floor Tile Telegraph ONLY for explicit arcane hazards (Morgana / Vaelor sky pillars)
  function magicTileWarn(x, z, r, dur, c = 0xb04aff) {
    const g = grp(null, x, 0.04, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.82, r, 32), glowMat(c, 0.72));
    ring.rotation.x = -PI / 2;
    const inner = new THREE.Mesh(new THREE.CircleGeometry(r, 28), glowMat(c, 0.22));
    inner.rotation.x = -PI / 2;
    g.add(ring, inner);
    return fx(g, dur, (f, k) => {
      inner.scale.setScalar(Math.max(0.05, k));
      ring.rotation.z = f.t * 2.4;
      ring.material.opacity = 0.5 + 0.35 * S(f.t * 18);
    });
  }

  // ================= AUDIO ENGINE (PRESERVES 100% window.AM_THANH + NEW SYNTHS) =================
  let ac = null, out = null, musOut = null, nbuf = null, muted = false;
  const bufs = {};
  const loops = new Set();

  async function audioOn() {
    if (ac) {
      if (ac.state === 'suspended') await ac.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ac = new Ctx();
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.ratio.value = 8;
    lim.connect(ac.destination);
    out = ac.createGain();
    out.gain.value = 0.85;
    out.connect(lim);
    musOut = ac.createGain();
    musOut.gain.value = muted ? 0 : 0.44;
    musOut.connect(lim);

    nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    await Promise.all(
      Object.entries(window.AM_THANH || {}).map(async ([k, b64]) => {
        try {
          const bin = atob(b64);
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          bufs[k] = await ac.decodeAudioData(u8.buffer);
        } catch {
          // Graceful fallback if single clip fails decoding
        }
      })
    );
  }

  function panner(pos) {
    const n = ac.createPanner();
    n.panningModel = 'HRTF';
    n.distanceModel = 'inverse';
    n.refDistance = 4.5;
    n.rolloffFactor = 0.75;
    n.positionX.value = pos.x;
    n.positionY.value = pos.y ?? 1.2;
    n.positionZ.value = pos.z;
    n.connect(out);
    return n;
  }

  function play(name, o = {}) {
    G.heard[name] = (G.heard[name] || 0) + 1;
    if (!ac || !bufs[name] || G.silent) return { stop() {} };
    const s = ac.createBufferSource();
    const g = ac.createGain();
    s.buffer = bufs[name];
    s.loop = !!o.loop;
    s.playbackRate.value = o.rate ?? 1;
    g.gain.value = o.vol ?? 1;
    s.connect(g);
    g.connect(o.pos ? panner(o.pos) : out);
    s.start(0, o.from ?? 0);
    const h = {
      stop(fade = 0.25) {
        try {
          g.gain.setTargetAtTime(0, ac.currentTime, fade / 3);
          s.stop(ac.currentTime + fade + 0.1);
        } catch {}
        loops.delete(h);
      },
    };
    if (o.loop) loops.add(h);
    return h;
  }

  function tone(f0, f1, d, v, type = 'sine', at = 0, dst = out) {
    if (!ac || G.silent || !dst) return;
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g);
    g.connect(dst);
    o.start(t);
    o.stop(t + d + 0.02);
  }

  function hiss(f, d, v, q = 1, at = 0, f1 = f, dst = out) {
    if (!ac || G.silent || !nbuf || !dst) return;
    const t = ac.currentTime + at;
    const s = ac.createBufferSource();
    const b = ac.createBiquadFilter();
    const g = ac.createGain();
    s.buffer = nbuf;
    b.type = 'bandpass';
    b.Q.value = q;
    b.frequency.setValueAtTime(Math.max(40, f), t);
    b.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d);
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(v, t + d * 0.22);
    g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    s.connect(b);
    b.connect(g);
    g.connect(dst);
    s.start(t, Math.random() * 0.5);
    s.stop(t + d + 0.02);
  }

  const SND = {
    swing: (i) => hiss(850 + i * 240, 0.17, 0.48, 1.2, 0, 2700),
    slashWave: () => { hiss(1400, 0.28, 0.65, 1.4, 0, 3800); tone(640, 220, 0.24, 0.25, 'sawtooth'); },
    hit: (weak) => {
      tone(weak ? 310 : 190, weak ? 95 : 60, 0.13, 0.55, 'triangle');
      hiss(weak ? 3600 : 2200, 0.08, 0.6, 0.9);
      if (weak) tone(1180, 1760, 0.18, 0.18, 'sine');
    },
    armorClink: () => { tone(920, 540, 0.1, 0.24, 'square'); hiss(4200, 0.06, 0.35, 1.5); },
    hurt: () => { tone(135, 42, 0.26, 0.8, 'triangle'); hiss(580, 0.17, 0.6, 0.7); },
    dash: () => hiss(540, 0.24, 0.45, 0.9, 0, 2100),
    jump: (wind) => tone(wind ? 260 : 180, wind ? 680 : 340, 0.18, 0.22, 'sine'),
    parry: () => {
      for (const f of [1661, 2489, 3729, 4978]) tone(f, f * 0.992, 0.55, 0.17, 'triangle');
      hiss(5400, 0.09, 0.75, 0.9);
    },
    guard: () => tone(440, 390, 0.08, 0.16, 'square'),
    heal: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.32, 0.14, 'sine', i * 0.07)),
    bowDraw: () => hiss(420, 0.18, 0.18, 2.2, 0, 680),
    bowShoot: (p) => { tone(240 + p * 180, 95, 0.14, 0.34, 'triangle'); hiss(1800, 0.12, 0.42, 1.4, 0, 700); },
    arrowRain: () => { tone(720, 1420, 0.35, 0.22, 'sine'); hiss(2400, 0.45, 0.45, 1.2, 0.1, 1100); },
    fire: () => { hiss(320, 0.48, 0.65, 0.7, 0, 980); tone(160, 70, 0.35, 0.28, 'sawtooth'); },
    fireWall: () => { hiss(220, 0.7, 0.72, 0.5, 0, 620); tone(110, 52, 0.55, 0.35, 'sawtooth'); },
    wind: () => hiss(620, 0.55, 0.65, 0.9, 0, 2600),
    earthRaise: () => { tone(95, 36, 0.42, 0.75, 'triangle'); hiss(320, 0.34, 0.55, 0.6, 0, 140); },
    earthBreak: () => { tone(120, 32, 0.36, 0.72, 'square'); hiss(900, 0.26, 0.65, 0.7, 0, 280); },
    bolt: () => { hiss(3800, 0.18, 0.85, 0.5, 0, 620); tone(1800, 140, 0.22, 0.42, 'sawtooth'); },
    interrupt: () => { tone(880, 1760, 0.15, 0.28, 'square'); tone(1320, 2640, 0.24, 0.24, 'triangle', 0.06); },
    mysticOn: () => { tone(920, 320, 0.45, 0.32, 'sine'); tone(1380, 680, 0.5, 0.18, 'triangle', 0.04); },
    mysticOff: () => tone(360, 620, 0.22, 0.16, 'sine'),
    torch: () => hiss(520, 0.16, 0.35, 0.9, 0, 1100),
    trapSnap: () => { tone(260, 70, 0.16, 0.65, 'square'); hiss(2100, 0.12, 0.55, 1.0); },
    splash: () => hiss(980, 0.09, 0.22, 0.8, 0, 420),
    step: () => hiss(260, 0.05, 0.1, 1.0),
    oniBreak: () => { tone(140, 34, 0.65, 0.85, 'sawtooth'); hiss(1800, 0.45, 0.7, 0.5, 0, 320); },
    orb: () => tone(300, 900, 0.3, 0.14, 'sine'),
    light: () => tone(1400, 2600, 0.16, 0.1, 'sine'),
  };

  // Adaptive music sequencer per region
  const MUS = [
    [94, 43, [0, 3, 5, 6]],
    [82, 38, [0, 1, 5, 7]],
    [98, 40, [0, 3, 6, 7]],
    [106, 44, [0, 1, 4, 8]],
    [118, 43, [0, 5, 7, 10]],
    [126, 41, [0, 3, 7, 8]],
  ];
  let mst = 0, mnx = 0;
  function tickMusic() {
    if (!ac || G.silent || muted) return;
    if (mnx < ac.currentTime) mnx = ac.currentTime + 0.06;
    while (mnx < ac.currentTime + 0.18) {
      const [bpm, root, sc] = MUS[G.stage] || MUS[0];
      const at = mnx - ac.currentTime;
      const i = mst % 16;
      const bar = ((mst / 16) | 0) % 4;
      const hz = (m) => 440 * 2 ** ((m - 69) / 12);
      const hot = G.mode === 'play' || G.mode === 'clash';
      const n = root + sc[[0, 0, 2, 1][bar]];
      if (hot) {
        if (i % 8 === 0 || i === 10) tone(118, 40, 0.15, 0.45, 'sine', at, musOut);
        if (i % 8 === 4) hiss(1450, 0.11, 0.2, 0.6, at, 860, musOut);
        if (i % 2 === 0) hiss(7600, 0.03, 0.06, 1, at, 7600, musOut);
        if ([0, 3, 6, 8, 11, 14].includes(i)) tone(hz(n), hz(n), 0.18, 0.15, 'sawtooth', at, musOut);
        if (bar % 2 && [0, 6, 12].includes(i)) {
          const mel = hz(root + 24 + sc[((i / 6) + bar) % 4]);
          tone(mel, mel, 0.36, 0.055, 'square', at, musOut);
        }
      }
      if (i === 0) {
        for (const k of [12, 19, 24]) tone(hz(n + k), hz(n + k), 2.2, 0.04, 'triangle', at, musOut);
      }
      mst++;
      mnx += 60 / bpm / 4;
    }
  }

  // ================= NEXUS STUDY BRIDGE & GAME STATE =================
  const DEFAULT_CFG = {
    maxHp: 120,
    maxStamina: 100,
    maxMana: 100,
    atk: 26,
    matk: 30,
    int: 36,
    perception: 35,
    unlockedStages: 6,
    timeLimitSec: 0,
    runes: [],
    holySwordUnlocked: false,
    legacyRelicCount: 0,
    devPreview: false,
    goldenAura: false,
    initialStage: null,
  };

  const G = (window.GAME = {
    mode: 'menu', // 'menu' | 'play' | 'clash' | 'end'
    stage: 0,
    selectedStage: 0,
    time: 0,
    stageTime: 0,
    total: 0,
    deaths: 0,
    parries: 0,
    weakspotHits: 0,
    interrupts: 0,
    damageTaken: 0,
    freeze: 0,
    shake: 0,
    silent: false,
    heard: {},
    enemies: [],
    pillars: [],
    earthPillars: [],
    fireWalls: [],
    traps: [],
    mounds: [],
    poisonClouds: [],
    projs: [],
    orbs: [],
    solidMeshes: [],
    R: 22,
    unlocked: 5,
    cfg: { ...DEFAULT_CFG },
    timeLeft: 0,
    wind: V(0.6, 0, -0.35),
    mouseSens: 1.0,
    showDot: false,
    mysticT: 0,
    mysticCd: 0,
    mudAlpha: 0,
    poisonAlpha: 0,
    parryFlash: 0,
    ashAlpha: 0,
    invertT: 0,
    comfortMode: false,
    gravScale: 1.0,
    noWalls: false,
    platforms: [],
    spatialTears: [],
    sunDir: null,
    malakorMagicStreak: 0,
    malakorGuardStreak: 0,
    vaelorLastType: '',
    vaelorStreak: 0,
    vaelorImmune: {},
    timeStopDip: 0,
    dirWarn: { left: 0, right: 0, back: 0 },
    pops: [],
    god: false,
  });

  try {
    const saved = localStorage.getItem('aethelgard-fpv-progress');
    if (saved) G.unlocked = clamp(+saved, 1, 5);
  } catch {}

  function emitNexus(event, payload = {}) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'NEXUS_EVENT', event, payload }, '*');
      }
    } catch {}
  }

  function applyNexusConfig(raw = {}) {
    const c = { ...DEFAULT_CFG, ...raw };
    c.maxHp = Math.max(80, Number(c.maxHp) || 120);
    c.maxStamina = Math.max(80, Number(c.maxStamina) || 100);
    c.maxMana = Math.max(80, Number(c.maxMana) || 100);
    c.atk = Math.max(12, Number(c.atk) || 26);
    c.matk = Math.max(14, Number(c.matk) || 30);
    c.int = Math.max(10, Number(c.int) || 36);
    c.perception = Math.max(10, Number(c.perception) || 35);
    c.unlockedStages = clamp(Number(c.unlockedStages) || 6, 1, 6);
    c.timeLimitSec = Math.max(0, Number(c.timeLimitSec) || 0);
    c.runes = Array.isArray(c.runes) ? c.runes : [];
    c.holySwordUnlocked = Boolean(c.holySwordUnlocked || c.devPreview);
    c.legacyRelicCount = Math.max(0, Number(c.legacyRelicCount) || 0);
    G.cfg = c;
    G.unlocked = Math.max(G.unlocked, c.unlockedStages - 1);
    if (c.devPreview) G.unlocked = 5;
    if (G.timeLeft <= 0 && c.timeLimitSec > 0) G.timeLeft = c.timeLimitSec;
    updateSwordAppearance();
    updateNexusSummary();
    if (typeof c.initialStage === 'number' && G.mode === 'menu') {
      G.selectedStage = clamp(c.initialStage, 0, 5);
    }
  }

  window.addEventListener('message', (ev) => {
    const data = ev.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'NEXUS_CONFIG') {
      applyNexusConfig(data.payload || data);
      if (G.mode === 'menu') refreshMenuRegions();
    }
  });

  function hasRune(id) {
    return G.cfg.runes.includes(id);
  }

  function updateNexusSummary() {
    const c = G.cfg;
    const runeTxt = c.runes.length ? c.runes.join(', ') : 'Chưa kích hoạt';
    $('nexus-summary').textContent =
      `HP ${Math.round(c.maxHp)} · ST ${Math.round(c.maxStamina)} · MP ${Math.round(c.maxMana)} · ATK ${Math.round(c.atk)} · MATK ${Math.round(c.matk)} · Nhãn Quan ${Math.round(c.perception)} · Di Sản HK1: ${c.legacyRelicCount} · Cổ Ngữ: ${runeTxt}`;
  }

  // ================= PLAYER STATE (100% FPV) =================
  const P = (G.player = {
    pos: V(0, 0, 12),
    vy: 0,
    onGround: true,
    yaw: PI,
    pitch: 0,
    roll: 0,
    hp: 120,
    st: 100,
    mp: 100,
    spirit: 0,
    stRest: 0,
    mpRest: 0,
    pot: 3,
    weapon: 'sword', // 'sword' | 'bow' | 'staff'
    element: 0, // 0 Fire, 1 Wind, 2 Earth, 3 Lightning
    act: 'idle', // 'idle' | 'attack' | 'parry' | 'dash' | 'heal' | 'cast' | 'dead'
    t: 0,
    combo: 0,
    comboReset: 0,
    hitDone: false,
    inv: 0,
    froze: 0,
    rootT: 0,
    windBuffT: 0,
    inSwamp: false,
    torchOn: false,
    fireRevealT: 0,
    exposed: false,
    dashDir: V(),
    dashSide: 0,
    kb: V(),
    walkDist: 0,
    stepIdx: 0,
    bowDrawing: false,
    bowCharge: 0,
    bowZoom: false,
    rainCd: 0,
    eHolding: false,
    eHoldT: 0,
    eWallFired: false,
    castCd: 0,
    healed: false,
    swayX: 0,
    swayY: 0,
    dir: V(),
    sp: 0,
    gravCrushT: 0,
    lastSafePos: V(0, 0, 11.5),
  });

  // ================= TWO-HAND ANIME VIEWMODEL RIG (ATTACHED TO CAM) =================
  const vmRig = grp(cam, 0, -0.24, -0.46);
  const vmRight = grp(vmRig, 0.42, -0.18, -0.18);
  const vmLeft = grp(vmRig, -0.36, -0.02, -0.16);

  // Right anime gauntlet + forearm
  function buildAnimeArm(parent, side) {
    const g = grp(parent);
    const sleeve = box(g, 0.11, 0.11, 0.3, 0x1e2c48, 0, -0.04, 0.15, { r: 0.72, m: 0.15 });
    const cuff = box(g, 0.125, 0.125, 0.055, 0xd9b056, 0, -0.04, 0.0, { r: 0.32, m: 0.7 });
    const palm = box(g, 0.095, 0.085, 0.12, 0x26344f, 0, -0.03, -0.08, { r: 0.48, m: 0.35 });
    const knuckle = box(g, 0.098, 0.03, 0.035, 0x74e8ff, 0, 0.015, -0.115, { r: 0.2, m: 0.6, e: 0x38cfff, g: 0.8 });
    const thumb = box(g, 0.03, 0.035, 0.07, 0x2b3a58, -side * 0.05, -0.01, -0.09, { r: 0.55 });
    sleeve.castShadow = cuff.castShadow = palm.castShadow = knuckle.castShadow = thumb.castShadow = false;
    return g;
  }
  buildAnimeArm(vmRight, 1);
  buildAnimeArm(vmLeft, -1);

  // Weapon 1: Anime Sword (Right hand, sleek heroic diagonal guard)
  const vmSword = grp(vmRight, -0.02, 0.01, -0.12);
  vmSword.rotation.set(-0.34, -0.28, 0.24);
  const swHilt = cyl(vmSword, 0.016, 0.018, 0.19, 8, 0x3b2316, 0, -0.04, 0, { r: 0.85 });
  const swPommel = ball(vmSword, 0.026, 0xe0b24e, 0, -0.14, 0, { r: 0.28, m: 0.8 });
  const swGuard = box(vmSword, 0.2, 0.03, 0.044, 0xe0b24e, 0, 0.06, 0, { r: 0.25, m: 0.82 });
  const swBladeMat = new THREE.MeshStandardMaterial({
    color: 0xd4f1ff,
    roughness: 0.18,
    metalness: 0.85,
    emissive: 0x2ea8e6,
    emissiveIntensity: 0.45,
  });
  const swBlade = mesh(new THREE.BoxGeometry(0.038, 0.68, 0.014), swBladeMat, vmSword, 0, 0.41, 0);
  const swTip = mesh(new THREE.ConeGeometry(0.027, 0.14, 4), swBladeMat, vmSword, 0, 0.82, 0);
  swTip.rotation.y = PI / 4;
  const swFullerMat = glowMat(0x6ce8ff, 0.78);
  const swFuller = mesh(new THREE.BoxGeometry(0.011, 0.56, 0.019), swFullerMat, vmSword, 0, 0.39, 0);
  [swHilt, swPommel, swGuard, swBlade, swTip, swFuller].forEach((m) => (m.castShadow = false));

  function updateSwordAppearance() {
    const holy = G.cfg.holySwordUnlocked || G.stage === 5;
    const relics = G.cfg.legacyRelicCount || 0;
    if (holy) {
      swBladeMat.color.setHex(0xfff6d8);
      swBladeMat.emissive.setHex(G.stage === 5 || relics >= 2 ? 0xffcf54 : 0x5ce6ff);
      swBladeMat.emissiveIntensity = 0.85 + Math.min(1.1, relics * 0.28 + (G.stage === 5 ? 0.35 : 0));
      swFullerMat.color.setHex(0xfff0aa);
    } else if (G.cfg.goldenAura) {
      swBladeMat.color.setHex(0xfff0c4);
      swBladeMat.emissive.setHex(0xf0b23a);
      swBladeMat.emissiveIntensity = 0.65;
      swFullerMat.color.setHex(0xffd46a);
    } else {
      swBladeMat.color.setHex(0xd4f1ff);
      swBladeMat.emissive.setHex(0x2ea8e6);
      swBladeMat.emissiveIntensity = 0.4;
      swFullerMat.color.setHex(0x6ce8ff);
    }
  }

  // Weapon 2: Anime Recurved Bow (Left hand holds riser, Right hand pulls string)
  const vmBow = grp(vmLeft, 0.18, 0.12, -0.22);
  vmBow.visible = false;
  const bowRiser = box(vmBow, 0.036, 0.24, 0.055, 0x5e3c24, 0, 0, 0, { r: 0.75 });
  const bowUp = box(vmBow, 0.026, 0.46, 0.035, 0xc99c52, 0, 0.31, 0.07, { r: 0.42, m: 0.4 });
  bowUp.rotation.x = 0.34;
  const bowDn = box(vmBow, 0.026, 0.46, 0.035, 0xc99c52, 0, -0.31, 0.07, { r: 0.42, m: 0.4 });
  bowDn.rotation.x = -0.34;
  const bowArrow = grp(vmBow, 0.025, 0.02, -0.08);
  const arShaft = cyl(bowArrow, 0.008, 0.008, 0.78, 6, 0x9b7248, 0, 0, 0, { r: 0.7 });
  arShaft.rotation.x = PI / 2;
  const arHead = cone(bowArrow, 0.022, 0.1, 4, 0x8ef2ff, 0, 0, -0.43, { r: 0.2, m: 0.8, e: 0x4ad8ff, g: 1.2 });
  arHead.rotation.x = -PI / 2;
  const bowStrGeo = new THREE.BufferGeometry().setFromPoints([V(0, 0.52, 0.14), V(0, 0, 0.14), V(0, -0.52, 0.14)]);
  const bowString = new THREE.Line(bowStrGeo, new THREE.LineBasicMaterial({ color: 0xfff0c8 }));
  vmBow.add(bowString);
  [bowRiser, bowUp, bowDn, arShaft, arHead].forEach((m) => (m.castShadow = false));

  // Weapon 3: Anime Magic Staff (Right hand)
  const vmStaff = grp(vmRight, 0, 0.02, -0.14);
  vmStaff.visible = false;
  vmStaff.rotation.set(0.28, -0.1, 0.06);
  const stPole = cyl(vmStaff, 0.02, 0.024, 1.15, 8, 0x483124, 0, 0.35, 0, { r: 0.75 });
  const stRing = mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 20), mat(0xe6ba58, { r: 0.25, m: 0.8 }), vmStaff, 0, 0.98, 0);
  const stCoreMat = new THREE.MeshStandardMaterial({
    color: 0xff803a,
    emissive: 0xff6a20,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  const stCore = mesh(new THREE.OctahedronGeometry(0.065, 0), stCoreMat, vmStaff, 0, 0.98, 0);
  [stPole, stRing, stCore].forEach((m) => (m.castShadow = false));

  // Left-Hand Rotating Elemental Rune Ring
  const EL_META = [
    { name: 'Hỏa', hex: 0xff6a28, css: '#ff7838', mp: 16, cd: 0.55 },
    { name: 'Phong', hex: 0x56f0c0, css: '#56f0c0', mp: 18, cd: 1.2 },
    { name: 'Thổ', hex: 0xe6b554, css: '#e6b554', mp: 22, cd: 2.2 },
    { name: 'Lôi', hex: 0xb28eff, css: '#b490ff', mp: 24, cd: 1.6 },
  ];
  const runeTexs = EL_META.map((e) => makeRuneTexture(e.css));
  const vmRuneMat = new THREE.MeshBasicMaterial({
    map: runeTexs[0],
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const vmRune = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.19), vmRuneMat);
  vmRune.position.set(0.02, 0.08, -0.2);
  vmLeft.add(vmRune);

  // Left-Hand Torch (Stage 1 visibility vs stealth tradeoff)
  const vmTorch = grp(vmLeft, -0.02, 0.0, -0.14);
  vmTorch.visible = false;
  vmTorch.scale.setScalar(0.76);
  const tStick = cyl(vmTorch, 0.02, 0.016, 0.36, 7, 0x4f3422, 0, 0.12, 0, { r: 0.9 });
  const tHead = cyl(vmTorch, 0.038, 0.025, 0.09, 7, 0x2b201c, 0, 0.31, 0, { r: 0.95 });
  const tFlame = mesh(
    new THREE.ConeGeometry(0.048, 0.16, 8),
    new THREE.MeshBasicMaterial({ color: 0xff9228, fog: false, toneMapped: false }),
    vmTorch,
    0,
    0.42,
    0
  );
  const tFlameCore = mesh(
    new THREE.ConeGeometry(0.024, 0.1, 7),
    new THREE.MeshBasicMaterial({ color: 0xfff0b0, fog: false, toneMapped: false }),
    tFlame,
    0,
    -0.02,
    0
  );
  const torchLight = new THREE.PointLight(0xff9238, 0, 30, 1.3);
  torchLight.position.set(0, 0.5, -0.15);
  vmTorch.add(torchLight);
  [tStick, tHead, tFlame, tFlameCore].forEach((m) => (m.castShadow = false));

  // ================= COMPOSITE HUMANOID RIG + REAL HITBOXES & MYSTIC LINES =================
  function buildHumanoid(o) {
    const g = grp();
    const body = grp(g, 0, 0.92, 0);
    const sk = o.skin ?? 0x8ea060;
    const c1 = o.c1;
    const c2 = o.c2 ?? 0x2a2f45;
    const h = { g, body, j: {}, hitboxes: [], weakLines: [], chargeOrbs: [], eyeMeshes: [] };

    // Contact shadow disc
    const sh = new THREE.Mesh(geo('cshadow', () => new THREE.CircleGeometry(1, 20)), shadowDiscMat);
    sh.rotation.x = -PI / 2;
    sh.position.y = 0.02;
    sh.scale.setScalar((o.shadowR ?? 0.65));
    sh.castShadow = false;
    g.add(sh);
    h.shadow = sh;

    // Torso + Armor trim
    box(body, 0.62, 0.68, 0.38, c1, 0, 0.36, 0, { r: 0.72, m: o.metal ?? 0.15 });
    box(body, 0.66, 0.13, 0.42, o.belt ?? c2, 0, 0.06, 0, { r: 0.5, m: 0.35 });
    if (o.skirt) cyl(body, 0.3, 0.48, 0.52, 10, o.skirt, 0, -0.2, 0);

    // Head
    const head = (h.j.head = grp(body, 0, 0.74, 0));
    box(head, 0.5, 0.5, 0.48, sk, 0, 0.27, 0, { r: 0.8 });
    for (const s of [-1, 1]) {
      const eyeM = new THREE.MeshStandardMaterial({
        color: o.eye ?? 0xffd23a,
        emissive: o.eye ?? 0xffd23a,
        emissiveIntensity: o.eyeGlow ? 2.4 : 0.4,
        roughness: 0.2,
      });
      const em = mesh(geo('eye', () => new THREE.BoxGeometry(0.085, 0.105, 0.025)), eyeM, head, s * 0.12, 0.28, 0.245);
      h.eyeMeshes.push(em);
      const brow = box(head, 0.14, 0.035, 0.03, o.hair ?? 0x222222, s * 0.12, 0.38, 0.248);
      brow.rotation.z = -s * (o.angry ?? 0.18);
    }
    if (o.hair != null) {
      box(head, 0.56, 0.17, 0.54, o.hair, 0, 0.53, -0.01);
      box(head, 0.56, 0.42, 0.13, o.hair, 0, 0.32, -0.23);
      if (o.long) box(head, 0.5, 0.75, 0.12, o.hair, 0, -0.12, -0.27);
    }

    // Arms & Legs
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'R' : 'L';
      const a = (h.j['a' + k] = grp(body, s * 0.42, 0.62, 0));
      box(a, 0.22, 0.42, 0.24, o.sleeve ?? c1, 0, -0.17, 0, { r: 0.75 });
      if (o.pad) {
        const pad = box(a, 0.34, 0.2, 0.36, o.pad, s * 0.04, 0.06, 0, { m: 0.55, r: 0.35 });
        pad.userData.armorPart = true;
      }
      const f = (h.j['f' + k] = grp(a, 0, -0.38, 0));
      box(f, 0.18, 0.36, 0.19, o.glove ?? sk, 0, -0.15, 0, { r: 0.7 });
      h['hand' + k] = grp(f, 0, -0.34, 0);

      const l = (h.j['l' + k] = grp(g, s * 0.17, 0.92, 0));
      box(l, 0.25, 0.46, 0.28, c2, 0, -0.22, 0, { r: 0.8 });
      const q = (h.j['k' + k] = grp(l, 0, -0.45, 0));
      box(q, 0.23, 0.44, 0.26, o.boot ?? c2, 0, -0.22, 0, { r: 0.85 });
      box(q, 0.24, 0.11, 0.37, o.boot ?? c2, 0, -0.42, 0.05, { r: 0.85 });
    }

    if (o.cape != null) {
      h.cape = grp(body, 0, 0.66, -0.22);
      box(h.cape, 0.64, 1.08, 0.05, o.cape, 0, -0.52, 0, { r: 0.88 });
    }

    // Real 3D Hitbox Colliders (invisible proxy meshes attached to joints)
    const mkCol = (parent, sx, sy, sz, x, y, z, kind) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(sx, sy, sz),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      m.position.set(x, y, z);
      m.userData.hitKind = kind;
      parent.add(m);
      h.hitboxes.push(m);
      return m;
    };
    // Weakspot: Head/Eyes + Left Knee
    mkCol(head, 0.62, 0.6, 0.6, 0, 0.28, 0.02, 'weakspot');
    mkCol(h.j.kL, 0.36, 0.34, 0.38, 0, -0.05, 0.04, 'weakspot');
    // Body: Torso + Legs
    mkCol(body, 0.84, 0.92, 0.62, 0, 0.34, 0, 'body');
    mkCol(h.j.lR, 0.38, 0.85, 0.4, 0, -0.42, 0, 'body');
    if (o.pad) {
      mkCol(h.j.aR, 0.42, 0.32, 0.44, -0.04, 0.06, 0, 'armor');
      mkCol(h.j.aL, 0.42, 0.32, 0.44, 0.04, 0.06, 0, 'armor');
    }

    // Mystic Eyes "Đường chỉ tử thần" rings on Head & Knee
    const mkWeakLine = (parent, r, y, z) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.022, 6, 20),
        new THREE.MeshBasicMaterial({
          color: 0x5ce6ff,
          transparent: true,
          opacity: 0,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          fog: false,
          toneMapped: false,
        })
      );
      ring.position.set(0, y, z);
      ring.renderOrder = 20;
      parent.add(ring);
      h.weakLines.push(ring);
    };
    mkWeakLine(head, 0.34, 0.28, 0.08);
    mkWeakLine(h.j.kL, 0.21, -0.02, 0.06);

    // Mana Charge Stream Orb (on right hand / weapon + chest) for reading attacks & Feint
    const mkCharge = (parent, y, z, r) => {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(r, 12, 8),
        new THREE.MeshBasicMaterial({
          color: 0xff8822,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
          toneMapped: false,
        })
      );
      orb.position.set(0, y, z);
      parent.add(orb);
      h.chargeOrbs.push(orb);
    };
    mkCharge(h.handR, 0, 0.25, 0.28);
    mkCharge(body, 0.42, 0.2, 0.34);

    g.scale.setScalar(o.scale ?? 1);
    return h;
  }

  function makeSwordMesh(p, len, c, gc = 0xd9b45a, glow = 0) {
    const s = grp(p);
    box(s, 0.055, 0.055, 0.28, 0x4a2f1c, 0, 0, 0);
    box(s, 0.32, 0.065, 0.065, gc, 0, 0, 0.16, { m: 0.65, r: 0.3 });
    box(s, 0.04, 0.14, len, c, 0, 0, 0.2 + len / 2, { m: 0.65, r: 0.24, e: glow ? c : 0, g: glow });
    return s;
  }

  const POSE = {
    idle: { aR: [-0.25, 0, 0.14], fR: [-0.5], aL: [-0.12, 0, -0.14], fL: [-0.35] },
    chop0: { aR: [-2.75, 0, 0.22], fR: [-0.85], aL: [-0.7, 0, -0.3], fL: [-0.8], b: [-0.14, 0.35, 0] },
    chop1: { aR: [-0.5, 0.3, 0], fR: [-0.1], aL: [0.4, 0, -0.3], b: [0.36, -0.35, 0] },
    feint: { aR: [-2.85, -0.55, 0.45], fR: [-0.65], aL: [-1.1, 0, -0.45], b: [-0.18, -0.55, 0], head: [-0.12] },
    side0: { aR: [-1.42, -1.15, 0.4], fR: [-0.4], aL: [-0.4, 0, -0.5], b: [0.06, -0.82, 0] },
    side1: { aR: [-1.45, 1.15, 0], fR: [-0.1], aL: [0.4, 0, -0.5], b: [0.16, 0.86, 0] },
    back0: { aR: [-1.4, 1.32, 0], fR: [-0.8], b: [0.06, 0.82, 0] },
    back1: { aR: [-1.5, -1.05, 0.3], fR: [0], b: [0.12, -0.75, 0] },
    punchR0: { aR: [-1.3, -0.8, 0.3], fR: [-1.2], aL: [-1.2, 0.4, -0.2], b: [0.12, -0.6, 0] },
    punchR1: { aR: [-1.55, 0.25, 0], fR: [-0.05], aL: [0.3, 0, -0.4], b: [0.22, 0.65, 0] },
    punchL0: { aL: [-1.3, 0.8, -0.3], fL: [-1.2], aR: [-1.2, -0.4, 0.2], b: [0.12, 0.6, 0] },
    punchL1: { aL: [-1.55, -0.25, 0], fL: [-0.05], aR: [0.3, 0, 0.4], b: [0.22, -0.65, 0] },
    guard: { aR: [-1.35, 0.75, 0], fR: [-1.0], aL: [-1.3, -0.6, 0], fL: [-0.9], b: [-0.05, 0.1, 0] },
    cast: { aR: [-1.6, 0, 0.15], aL: [-1.6, 0, -0.15], b: [-0.1, 0, 0] },
    up: { aR: [-2.9, 0, 0.35], aL: [-2.9, 0, -0.35], b: [-0.2, 0, 0], head: [-0.3] },
    snap: { aR: [-2.4, 0, 0.25], fR: [-0.5], head: [-0.1] },
    slam1: { aR: [-0.65, 0.2, 0], aL: [-0.65, -0.2, 0], b: [0.78, 0, 0], lR: [-0.4], lL: [-0.4], kR: [0.7], kL: [0.7] },
    horn: { aR: [-1.95, 0.65, 0], fR: [-1.45], head: [-0.28], b: [-0.16, 0, 0] },
    tired: { aR: [0.12, 0, 0.1], aL: [0.12, 0, -0.1], b: [0.58, 0, 0], head: [0.46], lL: [-0.5], kL: [0.9], lR: [0.1], kR: [0.5] },
    dash: { aR: [0.7, 0, 0.5], fR: [-0.2], aL: [0.5, 0, -0.4], b: [0.6, 0, 0], lL: [-0.9], kL: [0.8], lR: [0.7], kR: [0.6] },
    leap: { aR: [-2.6, 0, 0.3], aL: [-2.6, 0, -0.3], lL: [-1.1], kL: [1.4], lR: [-0.7], kR: [1.3], b: [0.32, 0, 0] },
  };

  function animateRig(h, dt, pose, sp = 0, rate = 14) {
    h.ph = (h.ph || 0) + dt * (2.2 + Math.abs(sp) * 1.45) * (sp ? 1 : 0);
    h.tt = (h.tt || 0) + dt;
    const P0 = POSE[pose] || POSE.idle;
    const w = clamp(Math.abs(sp) / 5);
    const s = S(h.ph) * w;
    const k = 1 - Math.exp(-rate * dt);
    const br = 0.03 * S(h.tt * 2.2);
    for (const n in h.j) {
      const t = [...(P0[n] || [0, 0, 0]), 0, 0].slice(0, 3);
      if (n === 'lL') t[0] += -0.95 * s;
      if (n === 'lR') t[0] += 0.95 * s;
      if (n === 'kL') t[0] += w * 0.9 * Math.max(0, S(h.ph + 2.2));
      if (n === 'kR') t[0] += w * 0.9 * Math.max(0, S(h.ph + 2.2 + PI));
      if (pose === 'idle') {
        if (n === 'aL') t[0] += 0.8 * s;
        if (n === 'aR') t[0] += -0.45 * s;
      }
      if (n === 'aL' || n === 'aR') t[0] += br;
      const r = h.j[n].rotation;
      r.x = lerp(r.x, t[0], k);
      r.y = lerp(r.y, t[1], k);
      r.z = lerp(r.z, t[2], k);
    }
    const b = [...(P0.b || [0, 0, 0])];
    b[0] += w * 0.16;
    h.body.rotation.x = lerp(h.body.rotation.x, b[0], k);
    h.body.rotation.y = lerp(h.body.rotation.y, b[1], k);
    h.body.rotation.z = lerp(h.body.rotation.z, b[2], k);
    const low = pose === 'tired' ? 0.24 : pose === 'slam1' ? 0.16 : 0;
    h.dn = lerp(h.dn || 0, low, k);
    h.body.position.y = 0.92 - h.dn + 0.05 * Math.abs(C(h.ph)) * w + br * 0.4;
    h.j.lL.position.y = h.j.lR.position.y = 0.92 - h.dn;
    if (h.cape) h.cape.rotation.x = lerp(h.cape.rotation.x, 0.12 + 0.78 * w + 0.08 * S(h.tt * 5), k * 0.5);
  }

  // ================= WORLD & UI HELPERS =================
  let world = grp(scene), timers = [], amb = [];
  const later = (s, fn) => timers.push({ t: s, fn });
  const stopLoops = () => [...loops].forEach((l) => l.stop());

  function say(title, desc, dur = 2.6) {
    const b = $('bang');
    b.children[0].textContent = title;
    b.children[1].textContent = desc;
    b.classList.add('hien');
    clearTimeout(say.t);
    say.t = setTimeout(() => b.classList.remove('hien'), dur * 1000);
  }

  function hint(text, dur = 3.2) {
    const n = $('nhac');
    n.textContent = text;
    n.classList.add('hien');
    clearTimeout(hint.t);
    hint.t = setTimeout(() => n.classList.remove('hien'), dur * 1000);
  }

  function spawnPop(worldPos, text, color = '#ffffff', big = false) {
    const el = document.createElement('div');
    el.className = 'dmg-pop';
    el.textContent = text;
    el.style.color = color;
    if (big) el.style.fontSize = '23px';
    $('v-pops').appendChild(el);
    G.pops.push({ el, pos: worldPos.clone(), t: 0, life: big ? 1.05 : 0.78 });
  }

  function setBar(id, ratio) {
    const v = `scaleX(${clamp(ratio)})`;
    const el = $(id);
    if (!el) return;
    for (const ch of el.children) {
      if (ch.style.transform !== v) ch.style.transform = v;
    }
  }

  function setStateAttr(st) {
    document.body.dataset.state = st;
  }

  // ================= REAL RAYCAST & COLLIDER ENGINE =================
  function getRaycastTargets(includeEnemies = true, includeObstacles = true) {
    const list = [];
    if (includeEnemies) {
      for (const e of G.enemies) {
        if (e.dead || e.inv || !e.g.visible) continue;
        for (const hb of e.hitboxes) list.push(hb);
      }
    }
    if (includeObstacles) {
      for (const ep of G.earthPillars) if (ep.hp > 0) list.push(ep.colMesh);
      for (const p of G.pillars) if (p.hp > 0 && p.colMesh) list.push(p.colMesh);
      for (const m of G.solidMeshes) list.push(m);
    }
    return list;
  }

  function lineBlockedByPillar(fromPos, toPos) {
    const obstacles = [];
    for (const ep of G.earthPillars) if (ep.hp > 0) obstacles.push(ep.colMesh);
    for (const p of G.pillars) if (p.hp > 0 && p.colMesh) obstacles.push(p.colMesh);
    if (!obstacles.length) return null;
    _v1.set(fromPos.x, fromPos.y ?? 1.2, fromPos.z);
    _v2.set(toPos.x, toPos.y ?? 1.2, toPos.z);
    _dir.subVectors(_v2, _v1);
    const len = _dir.length();
    if (len < 0.05) return null;
    _dir.divideScalar(len);
    _ray.set(_v1, _dir);
    _ray.near = 0.05;
    _ray.far = len;
    const hits = _ray.intersectObjects(obstacles, false);
    return hits.length ? hits[0] : null;
  }

  function getCamAimRay(originOut, dirOut) {
    cam.getWorldPosition(originOut);
    cam.getWorldDirection(dirOut);
  }

  // ================= COMBAT DAMAGE, POISE, INTERRUPT & STAGGER =================
  function hurtPlayer(rawDmg, from, o = {}) {
    if (G.mode !== 'play' || P.act === 'dead') return '';
    if (P.act === 'dash' && P.t < 0.25 && !o.sure) return 'ne';
    if (P.inv > 0 && !o.tick) return '';

    const parryWin = 0.24 + (hasRune('sekiro_parry') ? 0.08 : 0);
    if (o.unblockable && P.act === 'parry' && P.t <= parryWin + 0.08) {
      getCamAimRay(_v1, _v2);
      _v3.copy(_v1).addScaledVector(_v2, 1.1);
      spawnPop(_v3, 'PHÁ GIÁP! PHẢI DASH!', '#ff4c64', true);
    } else if (o.parry && !o.unblockable && P.act === 'parry' && P.t <= parryWin) {
      SND.parry();
      G.freeze = 0.08;
      G.shake = 0.42;
      G.parryFlash = 1.0;
      P.st = Math.min(G.cfg.maxStamina, P.st + 32);
      P.spirit = Math.min(100, P.spirit + 45);
      P.inv = 0.45;
      P.act = 'idle';
      G.parries++;
      getCamAimRay(_v1, _v2);
      _v3.copy(_v1).addScaledVector(_v2, 1.05);
      burst(_v3, 38, [0xffffff, 0xffe484, 0xffaa30], { v: 9, l: 0.35, s: 0.06, g: 5 });
      spawnPop(_v3.clone().add(V(0, 0.2, 0)), 'PHẢN ĐÒN!', '#ffe67a', true);
      return 'phan';
    }

    const dmg = G.god ? 0 : Math.max(1, rawDmg);
    P.hp -= dmg;
    G.damageTaken += dmg;
    $('v-hurt').style.opacity = o.tick ? 0.42 : 0.86;
    if (o.tick) {
      if (P.hp <= 0) die();
      return 'trung';
    }
    SND.hurt();
    G.shake = Math.max(G.shake, 0.52);
    G.freeze = 0.045;
    P.inv = 0.65;
    if (from) {
      const a = yawTo(from, P.pos);
      const kb = o.kb ?? 7;
      P.kb.set(S(a) * kb, 0, C(a) * kb);
    }
    if (P.hp <= 0) die();
    return 'trung';
  }

  function die() {
    P.hp = 0;
    P.act = 'dead';
    P.t = 0;
    G.mode = 'end';
    G.deaths++;
    stopLoops();
    document.exitPointerLock?.();
    setStateAttr('gameover');
    emitNexus('defeat', {
      stage: G.stage,
      bossName: G.boss?.name || STAGES[G.stage].boss,
      clearTimeSec: Math.round(G.stageTime),
      damageTaken: Math.round(G.damageTaken),
      parries: G.parries,
      weakspotHits: G.weakspotHits,
      interrupts: G.interrupts,
      devPreview: G.cfg.devPreview,
    });
    openOutcomeModal(false);
  }

  function spawnFoe(o) {
    const e = {
      pos: V(),
      yaw: 0,
      r: 0.65,
      hp: 40,
      max: 40,
      poise: 0,
      maxPoise: 0,
      mul: 1,
      sp: 0,
      pose: 'idle',
      wait: 0,
      flash: 0,
      y: 0,
      fy: 0,
      rate: 12,
      turn: 6,
      face: true,
      dead: false,
      inv: false,
      stag: false,
      rootT: 0,
      burnT: 0,
      burnAcc: 0,
      channeling: false,
      chargeColor: 0,
      chargeStrength: 0,
      hitboxes: [],
      weakLines: [],
      chargeOrbs: [],
      mats: [],
      ...o,
    };
    e.max = e.hp;
    if (e.maxPoise > 0) e.poise = e.maxPoise;
    e.g = e.h ? e.h.g : e.g;
    if (e.h) {
      e.hitboxes = e.h.hitboxes;
      e.weakLines = e.h.weakLines;
      e.chargeOrbs = e.h.chargeOrbs;
    }
    for (const hb of e.hitboxes) hb.userData.enemy = e;
    e.g.position.copy(e.pos);
    world.add(e.g);
    e.g.traverse((m) => {
      if (m.isMesh && m.material && m.material.emissive && !m.userData.skipFlash) {
        m.material = m.material.clone();
        e.mats.push([m.material, m.material.emissive.clone(), m.material.emissiveIntensity]);
      }
    });
    e.run = e.ai(e);
    G.enemies.push(e);
    return e;
  }

  const redo = (e, gen) => {
    e.channeling = false;
    e.chargeStrength = 0;
    e.run = gen;
    e.wait = 0;
  };

  function* stagger(e, dur, msg) {
    e.pose = 'tired';
    e.sp = 0;
    e.mul = 1.65;
    e.stag = true;
    e.channeling = false;
    e.chargeStrength = 0;
    if (msg) hint(msg, 2.2);
    const y0 = e.y;
    for (let t = 0; t < 0.25; t += e.dt) {
      e.y = lerp(y0, 0, t / 0.25);
      yield 0;
    }
    e.y = 0;
    yield dur;
    e.mul = 1;
    e.stag = false;
    e.pose = 'idle';
  }

  const ATK_LABEL = {
    sword: 'Kiếm Thuật',
    bow: 'Cung Thuật',
    fire: 'Hỏa',
    wind: 'Phong',
    earth: 'Thổ',
    bolt: 'Lôi',
  };

  function hurtFoe(e, baseDmg, hitPos, o = {}) {
    if (!e || e.dead || e.inv) return 0;
    const p = hitPos ? hitPos.clone() : V(e.pos.x, 1.3 + e.y, e.pos.z);
    const kind = o.kind || 'body';
    const atkType = o.attackType || (o.isSword ? 'sword' : o.isMagic ? 'fire' : 'bow');

    // Stage 5 Malakor Magic Absorption Shield (absorbs 100% magic!)
    if (e.magicShieldT > 0 && o.isMagic && !o.isDot) {
      SND.armorClink();
      burst(p, 18, [0xc255ff, 0xff4c64, 0xffffff], { v: 5.5, l: 0.35 });
      spawnPop(p.clone().add(V(0, 0.3, 0)), 'HẤP THỤ PHÉP!', '#d48cff', true);
      e.hp = Math.min(e.max, e.hp + 10);
      return 0;
    }

    // Stage 5 Malakor Adaptive AI streak tracking
    if (e.isMalakor && !o.isDot) {
      if (o.isMagic) G.malakorMagicStreak++;
      else G.malakorMagicStreak = 0;
    }

    // Stage 6 Vaelor Thấu Thị (Analysis & Nullification: >3 consecutive same attack type -> 30s immunity!)
    if (e.isVaelor && !o.isDot && !o.isParryCounter) {
      if ((G.vaelorImmune[atkType] || 0) > 0) {
        SND.armorClink();
        burst(p, 14, [0x9c7cff, 0xffffff], { v: 5, l: 0.3 });
        spawnPop(p.clone().add(V(0, 0.35, 0)), `VÔ HIỆU HÓA (${ATK_LABEL[atkType] || atkType})!`, '#c6a8ff', true);
        return 0;
      }
      if (G.vaelorLastType === atkType) {
        G.vaelorStreak++;
      } else {
        G.vaelorLastType = atkType;
        G.vaelorStreak = 1;
      }
      if (G.vaelorStreak >= 4) {
        G.vaelorImmune[atkType] = 30.0;
        G.vaelorStreak = 0;
        e.haloFlash = 1.6;
        SND.interrupt();
        spawnPop(V(e.pos.x, 3.2 + e.y, e.pos.z), `THẤU THỊ · MIỄN NHIỄM ${ATK_LABEL[atkType] || atkType}!`, '#d8b4ff', true);
        hint(`Vaelor kích hoạt 6 Vòng Đen Thấu Thị — Miễn nhiễm 100% ${ATK_LABEL[atkType] || atkType} trong 30 giây! Hãy đổi vũ khí/nguyên tố!`, 3.6);
      }
    }

    let mult = e.mul;
    let resisted = false;
    let effectiveKind = kind;

    // Stage 3 Ignis Scale Armor (90% magic resistance until physical sword/bow breaks leg/wing joints!)
    if (e.scaleArmor) {
      const broken = (e.armorBrokenT || 0) > 0;
      if (!broken) {
        if (o.isMagic) {
          mult *= 0.1;
          resisted = true;
        } else if (kind === 'joint') {
          effectiveKind = 'weakspot';
          e.jointHp = (e.jointHp ?? 120) - baseDmg;
          if (e.jointHp <= 0) {
            e.armorBrokenT = 12.0;
            e.jointHp = e.jointMaxHp || 120;
            SND.earthBreak();
            G.shake = Math.max(G.shake, 0.62);
            burst(p, 56, [0xffa638, 0x5ce6ff, 0xffffff], { v: 10, l: 0.75, s: 0.16 });
            spawnPop(V(e.pos.x, 4.2 + e.y, e.pos.z), 'VỠ GIÁP VẢY · 12s!', '#ffe484', true);
            hint('Giáp vảy Ignis đã vỡ! Lõi ngực lộ ra — nhận 100% sát thương phép trong 12 giây!', 3.4);
          }
        }
      } else if (kind === 'core' || kind === 'joint') {
        effectiveKind = 'weakspot';
        if (o.isMagic) mult *= 1.25;
      }
    }

    if (effectiveKind === 'weakspot') {
      const percBonus = 1 + (G.cfg.perception - 20) * 0.008 + (G.mysticT > 0 ? 0.35 : 0);
      mult *= 1.75 * percBonus;
      G.weakspotHits++;
    } else if (effectiveKind === 'armor') {
      mult *= o.isMagic && e.magicResist ? 0.12 : 0.55;
    }
    if (G.cfg.goldenAura) mult *= 1.15;
    if (o.isSword && (G.cfg.holySwordUnlocked || G.stage === 5)) {
      mult *= 1.2 + G.cfg.legacyRelicCount * 0.08;
    }
    if (o.isParryCounter && hasRune('sekiro_parry')) mult *= 1.3;

    const dmg = Math.max(1, Math.round(baseDmg * mult));
    e.hp -= dmg;
    e.flash = 0.11;

    if (resisted || effectiveKind === 'armor') SND.armorClink();
    else SND.hit(effectiveKind === 'weakspot');

    burst(
      p,
      effectiveKind === 'weakspot' ? 22 : 11,
      resisted
        ? [0x94a3b8, 0x64748b]
        : effectiveKind === 'weakspot'
        ? [0x5ce6ff, 0xffe484, 0xffffff]
        : [0xffffff, 0xffb27a],
      { v: 6.5, l: 0.35, s: 0.08 }
    );
    spawnPop(
      p.clone().add(V(0, 0.25, 0)),
      resisted
        ? `KHÁNG PHÉP -${dmg}`
        : effectiveKind === 'weakspot'
        ? `ĐIỂM YẾU -${dmg}`
        : `-${dmg}`,
      resisted
        ? '#94a3b8'
        : effectiveKind === 'weakspot'
        ? '#6ef2ff'
        : effectiveKind === 'armor'
        ? '#aeb9cc'
        : '#ffffff',
      effectiveKind === 'weakspot'
    );

    if (o.burn && !resisted) {
      e.burnT = 5.0;
    }
    if (o.root && !resisted) {
      e.rootT = Math.max(e.rootT, o.root);
    }

    // Poise damage
    if (e.maxPoise > 0 && !e.stag && !resisted) {
      const poiseDmg = (o.poise ?? 10) * (effectiveKind === 'weakspot' ? 1.8 : 1);
      e.poise -= poiseDmg;
      if (e.poise <= 0) {
        e.poise = e.maxPoise;
        spawnPop(V(e.pos.x, 2.8 + e.y, e.pos.z), 'VỠ THẾ!', '#ffcf5c', true);
        redo(e, stagger(e, 2.6, `${e.name || 'Boss'} vỡ thế đứng! Tấn công dồn dập!`));
      }
    }

    // Lightning Interrupt check
    if (o.interrupt && e.channeling && !e.stag) {
      G.interrupts++;
      SND.interrupt();
      G.freeze = 0.07;
      G.shake = 0.45;
      if (hasRune('storm_interrupt')) P.mp = Math.min(G.cfg.maxMana, P.mp + 22);
      spawnPop(V(e.pos.x, 2.6 + e.y, e.pos.z), 'NGẮT CHIÊU!', '#c49eff', true);
      if (e.onInterrupt) e.onInterrupt(e);
      redo(e, stagger(e, 2.4, 'Tia Lôi ngắt chiêu thành công!'));
    }

    if (e.hp <= 0) {
      e.hp = 0;
      e.onDie ? e.onDie(e) : killFoe(e);
    } else if (e.onHurt) {
      e.onHurt(e, dmg, effectiveKind);
    }
    return dmg;
  }

  function killFoe(e) {
    if (e.dead) return;
    e.dead = true;
    world.remove(e.g);
    G.enemies = G.enemies.filter((x) => x !== e);
    const p = V(e.pos.x, 1.1 + e.y, e.pos.z);
    const big = e.max > 120;
    burst(p, big ? 160 : 28, big ? [0x5ce6ff, 0xffe484, 0xffffff] : [0x8ef2ff, 0xffffff], {
      v: big ? 9 : 5,
      l: big ? 1.5 : 0.65,
      s: big ? 0.16 : 0.09,
      r: big ? 1.1 : 0.35,
      g: 3,
      up: big ? 2.5 : 1,
    });
    if (big) {
      ringFx(e.pos, 0x5ce6ff, 0.6, 15, 0.9);
      G.shake = 0.72;
    }
  }

  function clearStage() {
    if (G.mode !== 'play') return;
    stopLoops();
    G.orbs.forEach((o) => world.remove(o.m));
    G.orbs = [];
    G.boss = null;
    play('victory_crystal', { vol: 1.25 });
    G.mode = 'end';
    document.exitPointerLock?.();
    setStateAttr('gameover');
    const nextIdx = Math.min(5, G.stage + 1);
    G.unlocked = Math.max(G.unlocked, nextIdx);
    try {
      localStorage.setItem('aethelgard-fpv-progress', String(G.unlocked));
    } catch {}
    emitNexus('stage_clear', {
      stage: G.stage,
      bossName: STAGES[G.stage].boss,
      clearTimeSec: Math.round(G.stageTime),
      damageTaken: Math.round(G.damageTaken),
      parries: G.parries,
      weakspotHits: G.weakspotHits,
      interrupts: G.interrupts,
      devPreview: G.cfg.devPreview,
    });
    later(1.2, () => openOutcomeModal(true));
  }

  function moveTo(e, tgt, sp, stopDist = 0) {
    if (e.rootT > 0) {
      e.sp = 0;
      return false;
    }
    const d = dist2D(e.pos, tgt);
    if (d <= stopDist) {
      e.sp = 0;
      return true;
    }
    const a = yawTo(e.pos, tgt);
    e.pos.x += S(a) * sp * e.dt;
    e.pos.z += C(a) * sp * e.dt;
    e.sp = sp;
    return false;
  }

  const ahead = (e, d) => V(e.pos.x + S(e.yaw) * d, 0, e.pos.z + C(e.yaw) * d);
  const inMeleeArc = (e, r, arc) =>
    dist2D(e.pos, P.pos) < r && Math.abs(angDiff(yawTo(e.pos, P.pos), e.yaw)) < arc / 2;

  // ================= 4 ANIME COMBAT PILLARS (SWEPT RAYCAST PROJECTILES & ABILITIES) =================
  function selectWeapon(w) {
    if (P.weapon === w) return;
    P.weapon = w;
    P.bowDrawing = false;
    P.bowCharge = 0;
    P.bowZoom = false;
    vmSword.visible = w === 'sword';
    vmBow.visible = w === 'bow';
    vmStaff.visible = w === 'staff';
    vmRune.visible = w !== 'bow' && !P.torchOn;
    $('w-sword').classList.toggle('on', w === 'sword');
    $('w-bow').classList.toggle('on', w === 'bow');
    $('w-staff').classList.toggle('on', w === 'staff');
    $('bow-bar-wrap').classList.remove('on');
    $('v-zoom').style.opacity = 0;
    hint(
      w === 'sword'
        ? 'Kiếm Thuật: Chuột trái liên hoàn 3 nhát · Chuột phải Parry'
        : w === 'bow'
        ? 'Cung Thuật: Giữ Chuột trái kéo cung · Chuột phải Ưng Nhãn · R Mưa Tên'
        : 'Gậy Phép: Chuột trái hoặc E thi triển nguyên tố đang chọn',
      2.6
    );
  }

  function selectElement(idx) {
    P.element = clamp(idx, 0, 3);
    const meta = EL_META[P.element];
    vmRuneMat.map = runeTexs[P.element];
    vmRuneMat.needsUpdate = true;
    stCoreMat.color.setHex(meta.hex);
    stCoreMat.emissive.setHex(meta.hex);
    for (let i = 0; i < 4; i++) $(`el-${i}`).classList.toggle('on', i === P.element);
  }

  function toggleTorch() {
    if (G.stage !== 0) {
      hint('Đuốc soi sương chỉ dùng trong Vùng 1 (Rừng Sương Mù Độc Dược).', 2.2);
      return;
    }
    P.torchOn = !P.torchOn;
    vmTorch.visible = P.torchOn;
    vmRune.visible = P.weapon !== 'bow' && !P.torchOn;
    torchLight.intensity = P.torchOn ? 38 : 0;
    SND.torch();
    $('torch-txt').textContent = P.torchOn ? 'Đuốc Bật' : 'Đuốc Tắt';
    hint(
      P.torchOn
        ? 'Đuốc đã cháy (tầm nhìn 26m) — Cẩn thận, ánh lửa làm lộ vị trí cho bầy Goblin!'
        : 'Đã tắt đuốc — ẩn mình trở lại trong sương 15m.',
      3
    );
  }

  function activateMysticEyes() {
    if (G.mysticT > 0 || G.mysticCd > 0) return;
    if (P.mp < 25) {
      hint('Không đủ Ma Lực (cần 25 MP) để mở Tâm Nhãn!', 1.8);
      return;
    }
    P.mp -= 25;
    P.mpRest = 1.4;
    G.mysticT = 3.0 + (hasRune('mystic_eye') ? 0.9 : 0);
    G.mysticCd = 7.0;
    SND.mysticOn();
    $('v-mystic').style.opacity = 1;
    if (P.gravCrushT > 0) {
      P.gravCrushT = 0;
      $('v-gravity').style.opacity = 0;
      spawnPop(V(P.pos.x, P.pos.y + 1.9, P.pos.z), 'PHÁ TRỌNG LỰC!', '#6ef2ff', true);
    }
    hint('Tâm Nhãn kích hoạt! Thời gian địch chậm 0.3x — lộ rõ Đường Chỉ Tử Thần & Luồng Ma Lực.', 2.6);
  }

  // Swept-Segment Projectile Spawner (prevPos -> currPos raycast)
  function spawnProj(o) {
    const g = grp(world, o.pos.x, o.pos.y, o.pos.z);
    if (o.kind === 'arrow' || o.kind === 'rain_arrow') {
      const sh = cyl(g, 0.014, 0.014, 0.82, 6, o.kind === 'rain_arrow' ? 0xffe484 : 0xa57a4e, 0, 0, 0, {
        e: o.kind === 'rain_arrow' ? 0xffc84a : 0,
        g: 1.4,
      });
      sh.rotation.x = PI / 2;
      const tip = cone(g, 0.035, 0.14, 4, o.kind === 'rain_arrow' ? 0xffffff : 0x6ce8ff, 0, 0, -0.45, {
        e: 0x5ce6ff,
        g: 1.4,
      });
      tip.rotation.x = -PI / 2;
      sh.castShadow = tip.castShadow = false;
    } else if (o.kind === 'slash_wave') {
      const arc = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.35, 22, 1, -1.1, 2.2), glowMat(o.color ?? 0x6ce8ff, 0.95));
      arc.rotation.y = PI / 2;
      g.add(arc);
    } else if (o.kind === 'fireball') {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshBasicMaterial({ color: 0xffa638, toneMapped: false }));
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8), glowMat(0xff5218, 0.45));
      g.add(core, halo);
    } else if (o.kind === 'poison_vial') {
      const vial = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0xc255ff, toneMapped: false }));
      g.add(vial);
    } else if (o.kind === 'air_wave') {
      const cres = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.45, 20, 1, -1.0, 2.0), glowMat(0xff926b, 0.9));
      cres.rotation.y = PI / 2;
      g.add(cres);
    } else if (o.kind === 'meteor') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), mat(0x3a140e, { e: 0xff5a18, g: 1.4, r: 0.85 }));
      const aura = new THREE.Mesh(new THREE.SphereGeometry(1.38, 12, 8), glowMat(0xff4c18, 0.52));
      g.add(rock, aura);
    } else if (o.kind === 'crystal_arrow') {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.35, 4), glowMat(0xd684ff, 0.95));
      blade.rotation.x = PI / 2;
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.15), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
      g.add(blade, core);
    } else if (o.kind === 'dark_wave') {
      const tilt = o.tilt ?? 0;
      const arc = new THREE.Mesh(new THREE.RingGeometry(0.85, 2.1, 24, 1, -1.15, 2.3), glowMat(0xff3b58, 0.92));
      const inner = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.75, 20, 1, -1.0, 2.0), new THREE.MeshBasicMaterial({ color: 0x16040a, side: THREE.DoubleSide }));
      arc.rotation.z = tilt;
      inner.rotation.z = tilt;
      g.add(arc, inner);
    } else if (o.kind === 'boss_weapon') {
      const shaft = box(g, 0.16, 0.16, 2.2, o.color ?? 0xff6e38, 0, 0, 0, { e: o.color ?? 0xff6e38, g: 1.4 });
      const head = box(g, 0.85, 0.24, 0.55, 0xffe484, 0, 0, 0.88, { e: 0xffaa30, g: 1.6 });
      shaft.castShadow = head.castShadow = false;
    } else if (o.kind === 'void_spear') {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.13, 2.0, 6), glowMat(0xb89cff, 0.95));
      sp.rotation.x = PI / 2;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
      core.rotation.x = PI / 2;
      g.add(sp, core);
    }
    G.projs.push({
      g,
      pos: o.pos.clone(),
      prev: o.pos.clone(),
      vel: o.vel.clone(),
      grav: o.grav ?? 0,
      wind: o.wind ?? false,
      fromPlayer: !!o.fromPlayer,
      kind: o.kind,
      attackType: o.attackType || (o.kind === 'fireball' ? 'fire' : o.kind === 'slash_wave' ? 'sword' : 'bow'),
      dmg: o.dmg ?? 20,
      poise: o.poise ?? 12,
      burn: !!o.burn,
      root: o.root ?? 0,
      parry: !!o.parry,
      deflectable: !!o.deflectable,
      unblockable: !!o.unblockable,
      splashR: o.splashR ?? 0,
      life: o.life ?? 3.5,
      t: 0,
      pierce: !!o.pierce,
      hitSet: new Set(),
    });
  }

  function shootBowArrow(charge) {
    getCamAimRay(_v1, _v2);
    const start = _v1.clone().addScaledVector(_v2, 0.65);
    const spd = 25 + charge * 35;
    const vel = _v2.clone().multiplyScalar(spd);
    vel.y += 1.2 + charge * 0.8;
    const dmg = G.cfg.atk * (0.95 + charge * 1.45);
    SND.bowShoot(charge);
    spawnProj({
      kind: 'arrow',
      pos: start,
      vel,
      grav: 15,
      wind: true,
      fromPlayer: true,
      dmg,
      poise: 14 + charge * 18,
      life: 3.8,
    });
  }

  function castArrowRain() {
    if (P.weapon !== 'bow') return;
    if (P.rainCd > 0) {
      hint(`Mưa Tên Ma Pháp đang hồi (${P.rainCd.toFixed(1)}s).`, 1.4);
      return;
    }
    if (P.mp < 32) {
      hint('Không đủ Ma Lực (cần 32 MP) cho Mưa Tên Ma Pháp!', 1.8);
      return;
    }
    P.mp -= 32;
    P.mpRest = 1.4;
    P.rainCd = 9.0;
    SND.arrowRain();

    // Find target point on ground along aim ray (or boss pos if looking near boss)
    getCamAimRay(_v1, _v2);
    let tx = P.pos.x + _v2.x * 11;
    let tz = P.pos.z + _v2.z * 11;
    if (_v2.y < -0.05) {
      const k = clamp((0.2 - _v1.y) / _v2.y, 2, 26);
      tx = _v1.x + _v2.x * k;
      tz = _v1.z + _v2.z * k;
    } else if (G.boss && !G.boss.dead) {
      const toB = V(G.boss.pos.x - _v1.x, 1.2 - _v1.y, G.boss.pos.z - _v1.z).normalize();
      if (toB.dot(_v2) > 0.72) {
        tx = G.boss.pos.x;
        tz = G.boss.pos.z;
      }
    }

    // Visual rising sky arrow
    const upArrow = V(P.pos.x, P.pos.y + 1.8, P.pos.z);
    burst(upArrow, 18, [0xffe484, 0xffffff], { v: 7, up: 8, l: 0.5, g: 1 });
    ringFx(V(tx, 0, tz), 0xffe484, 0.5, 4.6, 1.3);
    hint('Mưa Tên Ma Pháp! 24 mũi tên ánh sáng giáng xuống ghim mục tiêu 2 giây!', 2.2);

    // 24 radiant arrows raining down
    for (let i = 0; i < 24; i++) {
      const delay = 0.25 + (i % 8) * 0.065 + Math.random() * 0.08;
      const a = rand(0, PI * 2);
      const r = Math.sqrt(Math.random()) * 4.1;
      const ax = tx + S(a) * r;
      const az = tz + C(a) * r;
      later(delay, () => {
        if (G.mode !== 'play') return;
        spawnProj({
          kind: 'rain_arrow',
          pos: V(ax, 14.5, az),
          vel: V(rand(-1.2, 1.2), -34, rand(-1.2, 1.2)),
          grav: 0,
          fromPlayer: true,
          dmg: G.cfg.atk * 0.42 + G.cfg.matk * 0.28,
          poise: 4,
          root: 2.0,
          life: 0.9,
        });
      });
    }
  }

  function castFireball() {
    if (P.mp < EL_META[0].mp) return hint('Không đủ Ma Lực (16 MP) cho Hỏa Cầu!', 1.6);
    P.mp -= EL_META[0].mp;
    P.mpRest = 1.0;
    P.castCd = 0.5;
    P.fireRevealT = 3.2;
    SND.fire();
    getCamAimRay(_v1, _v2);
    spawnProj({
      kind: 'fireball',
      pos: _v1.clone().addScaledVector(_v2, 0.75),
      vel: _v2.clone().multiplyScalar(28),
      grav: 2.2,
      fromPlayer: true,
      dmg: G.cfg.matk * 1.15,
      poise: 14,
      burn: true,
      life: 2.8,
    });
  }

  function castFireWall() {
    if (P.mp < 28) return hint('Không đủ Ma Lực (28 MP) dựng Tường Lửa!', 1.8);
    P.mp -= 28;
    P.mpRest = 1.3;
    P.castCd = 1.1;
    P.fireRevealT = 5.0;
    SND.fireWall();
    const fwdX = -S(P.yaw), fwdZ = -C(P.yaw);
    const wx = P.pos.x + fwdX * 3.8;
    const wz = P.pos.z + fwdZ * 3.8;
    const g = grp(world, wx, 0, wz);
    g.rotation.y = P.yaw;
    const m = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.5, 0.45), glowMat(0xff5e1a, 0.62));
    m.position.y = 1.25;
    g.add(m);
    const l = new THREE.PointLight(0xff6a20, 26, 15, 1.5);
    l.position.set(0, 1.5, 0);
    g.add(l);
    G.fireWalls.push({ g, x: wx, z: wz, yaw: P.yaw, life: 5.5, t: 0, tickAcc: 0 });
    burst(V(wx, 0.5, wz), 30, [0xff6a1a, 0xffc84a, 0xff3b10], { v: 6, up: 4, r: 1.5, l: 0.7, g: 1 });
    hint('Dựng Tường Lửa! Chắn đòn lao tới & thiêu đốt kẻ địch.', 2.2);
  }

  function castWindCyclone() {
    if (P.mp < EL_META[1].mp) return hint('Không đủ Ma Lực (18 MP) cho Phong Lốc!', 1.6);
    P.mp -= EL_META[1].mp;
    P.mpRest = 1.1;
    P.castCd = 0.85;
    P.windBuffT = 5.0;
    SND.wind();
    ringFx(P.pos, 0x56f0c0, 0.6, 7.5, 0.45, 1.0, 0.7);
    burst(V(P.pos.x, 1.2, P.pos.z), 42, [0x56f0c0, 0xd8fff4, 0xffffff], { v: 11, up: 2.5, l: 0.45, g: 1 });

    // Instantly disperse all poison clouds & Stage 3 blinding ash!
    let cleared = 0;
    for (const c of G.poisonClouds) {
      world.remove(c.g);
      cleared++;
    }
    G.poisonClouds = [];
    G.poisonAlpha = 0;
    $('v-poison').style.opacity = 0;
    const clearedAsh = G.ashAlpha > 0.1;
    G.ashAlpha = 0;
    $('v-ash').style.opacity = 0;

    // Push back nearby enemies
    for (const e of [...G.enemies]) {
      if (e.dead || e.inv) continue;
      const d = dist2D(P.pos, e.pos);
      if (d < 7.8) {
        const a = yawTo(P.pos, e.pos);
        const push = e.max > 150 ? 3.2 : 6.2;
        e.pos.x += S(a) * push;
        e.pos.z += C(a) * push;
        hurtFoe(e, G.cfg.matk * 0.55, V(e.pos.x, 1.2, e.pos.z), { poise: 12, isMagic: true, attackType: 'wind' });
      }
    }
    hint(
      clearedAsh
        ? 'Phong Lốc thổi tan màn tro bụi tức thì & cường hóa nhảy cao x3 (5s)!'
        : cleared > 0
        ? 'Phong Lốc thổi tan hoàn toàn khí độc & cường hóa nhảy cao x3 (5s)!'
        : 'Phong Lốc đẩy lùi quái & cường hóa nhảy cao x3 trong 5 giây!',
      2.4
    );
  }

  function castEarthPillar() {
    if (P.mp < EL_META[2].mp) return hint('Không đủ Ma Lực (22 MP) dựng Cột Đá Thổ!', 1.6);
    P.mp -= EL_META[2].mp;
    P.mpRest = 1.2;
    P.castCd = 1.4;
    SND.earthRaise();
    G.shake = Math.max(G.shake, 0.32);

    // Stage 6: Earth Pillar immediately shatters Vaelor's Gravity Crush!
    if (P.gravCrushT > 0) {
      P.gravCrushT = 0;
      $('v-gravity').style.opacity = 0;
      spawnPop(V(P.pos.x, P.pos.y + 1.9, P.pos.z), 'PHÁ TRỌNG LỰC!', '#f0c264', true);
    }

    // Keep max 2 active earth pillars
    while (G.earthPillars.length >= 2) {
      const old = G.earthPillars.shift();
      world.remove(old.g);
    }

    const fwdX = -S(P.yaw), fwdZ = -C(P.yaw);
    const px = P.pos.x + fwdX * 4.6;
    const pz = P.pos.z + fwdZ * 4.6;
    const g = grp(world, px, 0, pz);
    const pillarMesh = cyl(g, 0.82, 0.96, 4.2, 8, 0x7b6a56, 0, 2.1, 0, { r: 0.92 });
    const trim = cyl(g, 1.04, 1.08, 0.36, 8, 0x5c4f41, 0, 0.18, 0, { r: 0.95 });
    const runeBand = mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.16, 8), glowMat(0xf0c264, 0.72), g, 0, 2.4, 0);
    const colMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.98, 1.06, 4.3, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    colMesh.position.y = 2.15;
    colMesh.userData.hitKind = 'earth_pillar';
    g.add(colMesh);
    g.scale.y = 0.05;
    const ep = { g, colMesh, x: px, z: pz, r: 1.05, hp: 90, life: 8.0, t: 0 };
    colMesh.userData.earthPillar = ep;
    G.earthPillars.push(ep);
    burst(V(px, 0.25, pz), 32, [0x7b6a56, 0x9c8870, 0xf0c264], { v: 7, up: 4, r: 0.8, l: 0.65 });
    hint('Dựng Cột Đá Nguyên Khối (4.2m) — chắn thật đạn phép, sóng đá & hơi thở!', 2.2);
  }

  function breakEarthPillar(ep) {
    if (!ep || ep.hp <= 0) return;
    ep.hp = 0;
    SND.earthBreak();
    burst(V(ep.x, 1.8, ep.z), 46, [0x7b6a56, 0x9c8870, 0x4d4237], { v: 7, r: 0.9, s: 0.22, l: 0.9 });
    world.remove(ep.g);
    G.earthPillars = G.earthPillars.filter((x) => x !== ep);
  }

  function castLightningBolt() {
    if (P.mp < EL_META[3].mp) return hint('Không đủ Ma Lực (24 MP) cho Lôi Tiễn!', 1.6);
    P.mp -= EL_META[3].mp;
    P.mpRest = 1.1;
    P.castCd = 1.05;
    SND.bolt();
    G.shake = Math.max(G.shake, 0.24);

    getCamAimRay(_v1, _v2);
    _ray.set(_v1, _v2);
    _ray.near = 0.2;
    _ray.far = 48;
    const targets = getRaycastTargets(true, true);
    const hits = _ray.intersectObjects(targets, false);

    let endPt = _v1.clone().addScaledVector(_v2, 38);
    if (hits.length > 0) {
      const hit = hits[0];
      endPt.copy(hit.point);
      const ud = hit.object.userData;
      if (ud.enemy) {
        hurtFoe(ud.enemy, G.cfg.matk * 1.18, hit.point, {
          kind: ud.hitKind,
          poise: 24,
          interrupt: true,
          isMagic: true,
          attackType: 'bolt',
        });
      } else if (ud.earthPillar) {
        breakEarthPillar(ud.earthPillar);
      }
      burst(endPt, 26, [0xd4beff, 0xffffff, 0x7a5cff], { v: 8, l: 0.32, s: 0.09, g: 2 });
    }

    // Jagged 3D Hitscan Lightning visual from left hand to endPt
    const startPt = _v1.clone().addScaledVector(_v2, 0.55);
    startPt.y -= 0.12;
    const pts = [];
    const segs = 10;
    for (let i = 0; i <= segs; i++) {
      const k = i / segs;
      const p = V().lerpVectors(startPt, endPt, k);
      if (i > 0 && i < segs) {
        p.x += rand(-0.22, 0.22);
        p.y += rand(-0.22, 0.22);
        p.z += rand(-0.22, 0.22);
      }
      pts.push(p);
    }
    const boltLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xe6d4ff, toneMapped: false })
    );
    fx(boltLine, 0.2, (_, k) => {
      boltLine.material.opacity = 1 - k;
      boltLine.material.transparent = true;
    });
  }

  function triggerElement(holdWall = false) {
    if (P.castCd > 0) return;
    if (P.element === 0) {
      holdWall ? castFireWall() : castFireball();
    } else if (P.element === 1) {
      castWindCyclone();
    } else if (P.element === 2) {
      castEarthPillar();
    } else {
      castLightningBolt();
    }
  }

  // Sword 3-hit melee sweep + Slash Wave when Kiếm Khí = 100%
  const SW_DUR = [0.34, 0.34, 0.46];
  const SW_HIT = [0.11, 0.11, 0.18];
  const SW_MUL = [1.0, 1.18, 1.55];

  function startSwordSwing() {
    if (P.st < 7) return;
    const nextCombo = P.comboReset > 0 ? (P.combo + 1) % 3 : 0;
    P.act = 'attack';
    P.t = 0;
    P.combo = nextCombo;
    P.comboReset = 0.85;
    P.hitDone = false;
    P.st -= 8;
    P.stRest = 0.45;
    SND.swing(nextCombo);
  }

  function performSwordHitCheck() {
    getCamAimRay(_v1, _v2);
    const i = P.combo;
    slashArc(P.pos, P.yaw + PI, G.cfg.holySwordUnlocked ? 0xffe484 : 0x6ce8ff, 2.5, [0.22, -0.22, 1.05][i], i === 1 ? -1 : 1, 1.35);

    // If Kiếm Khí full (100%), release Slash Wave projectile!
    if (P.spirit >= 99.5) {
      P.spirit = 0;
      SND.slashWave();
      spawnProj({
        kind: 'slash_wave',
        pos: _v1.clone().addScaledVector(_v2, 0.9),
        vel: _v2.clone().multiplyScalar(32),
        fromPlayer: true,
        dmg: G.cfg.atk * 1.9 + G.cfg.matk * 0.6,
        poise: 26,
        pierce: true,
        color: G.cfg.holySwordUnlocked ? 0xffe484 : 0x6ce8ff,
        life: 1.1,
      });
      hint('Phóng Kiếm Khí!', 1.2);
    }

    // Real 3D forward fan raycasts across blade arc (5 rays)
    const targets = getRaycastTargets(true, false);
    const hitEnemies = new Map();
    const reach = i === 2 ? 3.35 : 3.0;
    for (let s = -2; s <= 2; s++) {
      const ang = s * 0.14;
      const dx = _v2.x * C(ang) - _v2.z * S(ang);
      const dz = _v2.x * S(ang) + _v2.z * C(ang);
      _v3.set(dx, _v2.y, dz).normalize();
      _ray.set(_v1, _v3);
      _ray.near = 0.15;
      _ray.far = reach;
      const hits = _ray.intersectObjects(targets, false);
      if (hits.length > 0) {
        const h = hits[0];
        const e = h.object.userData.enemy;
        if (e) {
          const prev = hitEnemies.get(e);
          if (!prev || h.object.userData.hitKind === 'weakspot') {
            hitEnemies.set(e, { kind: h.object.userData.hitKind, point: h.point });
          }
        }
      }
    }

    let anyHit = false;
    for (const [e, info] of hitEnemies.entries()) {
      hurtFoe(e, G.cfg.atk * SW_MUL[i], info.point, {
        kind: info.kind,
        poise: i === 2 ? 22 : 12,
        isSword: true,
        attackType: 'sword',
      });
      P.spirit = Math.min(100, P.spirit + (i === 2 ? 34 : 26));
      anyHit = true;
    }

    // Deflect Morgana magic orbs & Stage 4 Crystal Arrows / Boss Weapons with sword swing!
    for (const o of G.orbs) {
      if (!o.mine && o.m.position.distanceTo(_v1) < 3.4) {
        _v3.subVectors(o.m.position, _v1).normalize();
        if (_v3.dot(_v2) > 0.45) {
          o.mine = true;
          o.v = 19;
          o.t = 0;
          o.home = 9;
          if (o.src) o.yaw = yawTo(o.m.position, o.src.pos);
          o.m.material.color.setHex(0x6ad8ff);
          SND.parry();
          anyHit = true;
        }
      }
    }
    for (const pr of G.projs) {
      if (!pr.fromPlayer && pr.deflectable && pr.pos.distanceTo(_v1) < 3.8) {
        _v3.subVectors(pr.pos, _v1).normalize();
        if (_v3.dot(_v2) > 0.4) {
          pr.fromPlayer = true;
          pr.deflectable = false;
          pr.attackType = 'sword';
          pr.dmg = G.cfg.atk * 1.35;
          if (G.boss && !G.boss.dead) {
            pr.vel.subVectors(V(G.boss.pos.x, G.boss.y + 1.5, G.boss.pos.z), pr.pos).normalize().multiplyScalar(28);
          } else {
            pr.vel.negate().multiplyScalar(1.3);
          }
          SND.parry();
          burst(pr.pos, 16, [0x6ce8ff, 0xffe484, 0xffffff], { v: 7, l: 0.3 });
          spawnPop(pr.pos.clone().add(V(0, 0.25, 0)), 'CHÉM BẬT!', '#6ef2ff', false);
          anyHit = true;
        }
      }
    }

    if (anyHit) {
      G.freeze = i === 2 ? 0.065 : 0.032;
      G.shake = Math.max(G.shake, i === 2 ? 0.3 : 0.14);
    }
  }

  function startParry() {
    if (P.weapon !== 'sword' || P.act === 'dash' || P.st < 8) return;
    if (P.act === 'parry' && P.t < 0.28) return;
    P.act = 'parry';
    P.t = 0;
    P.st -= 8;
    P.stRest = 0.35;
    if (G.boss?.isMalakor) G.malakorGuardStreak++;
    SND.guard();
  }

  function startDash() {
    if (P.act === 'dash' || P.st < 20 || P.rootT > 0) return;
    P.st -= 22;
    P.stRest = 0.55;
    P.act = 'dash';
    P.t = 0;
    SND.dash();
    const w = wishMove();
    if (w.lengthSq() > 0.01) {
      P.dashDir.copy(w);
    } else {
      P.dashDir.set(-S(P.yaw), 0, -C(P.yaw));
    }
    const rightX = C(P.yaw), rightZ = -S(P.yaw);
    const sideDot = P.dashDir.x * rightX + P.dashDir.z * rightZ;
    P.dashSide = Math.abs(sideDot) > 0.2 ? Math.sign(sideDot) : 1;
    $('v-speed').style.opacity = 0.92;
  }

  function drinkPotion() {
    if (P.pot <= 0 || P.hp >= G.cfg.maxHp || P.act === 'dead' || P.act === 'heal') return;
    P.pot--;
    P.act = 'heal';
    P.t = 0;
    P.healed = false;
  }

  // ================= ENVIRONMENT BUILDERS =================
  function mood(bgHex, fogHex, near, far, sunC, sunI, sunPos, hTop, hBot, hI, rimC = 0x7cc8ff) {
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(fogHex, near, far);
    sun.color.setHex(sunC);
    sun.intensity = sunI;
    sun.position.set(...sunPos);
    hemi.color.setHex(hTop);
    hemi.groundColor.setHex(hBot);
    hemi.intensity = hI;
    rimLight.color.setHex(rimC);
  }

  function makeGround(r, col, o = {}) {
    const fl = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 6, r + 6, 0.4, 48),
      mat(col, { r: o.r ?? 0.92, m: o.m ?? 0 })
    );
    fl.position.y = -0.2;
    fl.receiveShadow = !isSoftwareGl;
    fl.castShadow = false;
    world.add(fl);
    return fl;
  }

  function addMotes(n, c, R, h = 7) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = rand(0, 2 * PI), rr = Math.sqrt(Math.random()) * R;
      pos[i * 3] = S(a) * rr;
      pos[i * 3 + 1] = rand(0.35, h);
      pos[i * 3 + 2] = C(a) * rr;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Points(
      g,
      new THREE.PointsMaterial({ color: c, size: 0.14, transparent: true, opacity: 0.72, depthWrite: false })
    );
    world.add(m);
    amb.push((t) => {
      m.position.y = 0.25 * S(t * 0.7);
      m.rotation.y = t * 0.03;
    });
  }

  function spawnPoisonCloud(x, z, r = 4.2, life = 7.5) {
    const g = grp(world, x, 0, z);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), glowMat(0x9a38e6, 0.26));
    dome.scale.y = 0.52;
    dome.position.y = 0.9;
    const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.75, r, 28), glowMat(0xc864ff, 0.45));
    ring.rotation.x = -PI / 2;
    ring.position.y = 0.06;
    g.add(dome, ring);
    G.poisonClouds.push({ g, x, z, r, life, t: 0, tick: 0 });
    burst(V(x, 0.7, z), 24, [0xa842f5, 0x5bd466, 0xd98cff], { v: 4.5, up: 1.8, r: 1.2, l: 0.8, g: 1 });
  }

  function triggerDirectionalAlert(fromPos) {
    const to = yawTo(P.pos, fromPos);
    const lookYaw = P.yaw + PI; // +Z convention match for yawTo
    const diff = angDiff(to, lookYaw);
    if (Math.abs(diff) > 2.05) {
      G.dirWarn.back = 1.15;
    } else if (diff > 0.35) {
      G.dirWarn.left = 1.15;
    } else if (diff < -0.35) {
      G.dirWarn.right = 1.15;
    } else {
      G.dirWarn.back = 0.9;
    }
  }

  // ================= STAGE 1: RỪNG SƯƠNG MÙ ĐỘC DƯỢC (02:00 SÁNG) =================
  function forestStage() {
    G.R = 22.5;
    mood(0x091a20, 0x0b1f26, 2.4, 15.0, 0x9cd2ee, 1.4, [12, 24, 16], 0x528da2, 0x13241f, 1.25, 0x58e0cc);
    makeGround(24, 0x1d2e23, { r: 0.94 });
    addMotes(isSoftwareGl ? 70 : 160, 0x7ef5be, 21, 7.5);

    // Primeval trees with splayed root buttresses & dense canopy
    const treePos = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * 2 * PI + rand(-0.08, 0.08);
      const r = i < 20 ? rand(20.5, 25.5) : rand(8.5, 16.5);
      treePos.push([S(a) * r, C(a) * r, i >= 20]);
    }

    const huts = [];
    treePos.forEach(([tx, tz, inside], idx) => {
      const tg = grp(world, tx, 0, tz);
      const h = inside ? rand(10.5, 13.5) : rand(12, 16);
      const rad = inside ? rand(0.65, 0.88) : rand(0.9, 1.3);
      cyl(tg, rad * 0.65, rad, h, 8, 0x261d17, 0, h / 2, 0, { r: 0.95 });
      // Buttress roots
      for (let k = 0; k < 4; k++) {
        const ra = (k / 4) * 2 * PI + idx * 0.4;
        const root = box(tg, rad * 0.45, 1.4, rad * 1.9, 0x221a15, S(ra) * rad * 0.9, 0.45, C(ra) * rad * 0.9, { r: 0.96 });
        root.rotation.y = ra;
        root.rotation.x = 0.45;
      }
      // Canopy foliage clusters
      cone(tg, rad * 3.4, 5.2, 8, 0x102820, 0, h - 1.2, 0, { r: 0.95 });
      cone(tg, rad * 2.5, 4.2, 8, 0x163529, 0, h + 1.2, 0, { r: 0.95 });

      // Glowing toxic mushroom at tree base
      if (idx % 3 === 0) {
        ball(tg, 0.16, 0x7ef0a6, rad + 0.2, 0.14, 0, { e: 0x4ae088, g: 1.5 });
      }
      // Canopy wooden huts on select inner trees
      if (inside && idx % 2 === 0) {
        const hy = 6.8;
        box(tg, 3.0, 0.24, 3.0, 0x4c3523, 0, hy, 0, { r: 0.9 });
        box(tg, 2.5, 1.6, 2.5, 0x3b281a, 0, hy + 0.9, 0, { r: 0.92 });
        cone(tg, 2.3, 1.4, 4, 0x2a1d14, 0, hy + 2.3, 0, { r: 0.92 });
        ball(tg, 0.18, 0xffaa44, 0, hy + 0.9, 1.35, { e: 0xff8822, g: 2.2 });
        huts.push(V(tx, hy + 0.4, tz));
      }
      // Real solid tree trunk collider for inner trees
      if (inside) {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(rad, rad * 1.1, 5, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        col.position.set(tx, 2.5, tz);
        col.userData.hitKind = 'pillar';
        world.add(col);
        G.solidMeshes.push(col);
        G.pillars.push({ x: tx, z: tz, r: rad + 0.15, hp: 9999, colMesh: col, indestruct: true });
      }
    });

    // 7 Camouflaged Spike Trap Pits (visible in Mystic Eyes)
    const trapCoords = [
      [-5.5, 4.5], [5.8, 3.2], [-3.2, -2.8], [4.6, -5.2], [0.5, 1.4], [-8.8, -4.0], [8.5, -1.5],
    ];
    for (const [tx, tz] of trapCoords) {
      const tg = grp(world, tx, 0, tz);
      // Dead leaf camouflage cover
      const cover = cyl(tg, 1.15, 1.2, 0.05, 10, 0x24301f, 0, 0.025, 0, { r: 0.98 });
      const pitRing = new THREE.Mesh(
        new THREE.RingGeometry(1.05, 1.25, 22),
        glowMat(0x5ce6ff, 0)
      );
      pitRing.rotation.x = -PI / 2;
      pitRing.position.y = 0.08;
      tg.add(pitRing);
      const spikes = grp(tg, 0, -0.55, 0);
      for (let s = 0; s < 5; s++) {
        const sa = (s / 5) * 2 * PI;
        cone(spikes, 0.12, 0.72, 5, 0x8e99a8, s === 0 ? 0 : S(sa) * 0.55, 0.36, s === 0 ? 0 : C(sa) * 0.55, { m: 0.75, r: 0.35 });
      }
      G.traps.push({ g: tg, cover, spikes, ring: pitRing, x: tx, z: tz, r: 1.15, sprung: false, cd: 0 });
    }

    // Goblin Lord (2.5m tall, horned skull helm, rusty greatsword, war horn)
    const lordH = buildHumanoid({
      skin: 0x5c7d3b,
      c1: 0x452d22,
      c2: 0x231d19,
      pad: 0x5e493b,
      eye: 0xffd23a,
      eyeGlow: true,
      scale: 1.44,
      shadowR: 1.05,
    });
    // Skull helm & horns
    box(lordH.j.head, 0.58, 0.28, 0.56, 0xd4cbb8, 0, 0.45, 0.02, { r: 0.75 });
    for (const s of [-1, 1]) {
      const horn = cone(lordH.j.head, 0.09, 0.46, 6, 0xe4dcc6, s * 0.34, 0.56, 0.06, { r: 0.6 });
      horn.rotation.z = -s * 0.65;
    }
    // Rusty greatsword
    makeSwordMesh(lordH.handR, 1.55, 0x6b5a52, 0x4a3b31, 0);
    // War horn on left hand
    const warHorn = cone(lordH.handL, 0.16, 0.52, 7, 0xd8c69b, 0, -0.05, 0.22, { r: 0.7 });
    warHorn.rotation.x = PI / 2;

    G.goblinFrenzy = false;

    const boss = spawnFoe({
      name: 'Goblin Lord — Thủ Lĩnh Rừng Độc',
      h: lordH,
      pos: V(0, 0, -2.0),
      r: 0.95,
      hp: 460,
      maxPoise: 85,
      turn: 7,
      onDie(e) {
        killFoe(e);
        // Remaining goblins panic & dissolve on Lord death
        for (const m of [...G.enemies]) killFoe(m);
        clearStage();
      },
      *ai(e) {
        yield 0.8;
        while (true) {
          // <50% HP: Blow War Horn -> Cuồng Nộ Bầy Đàn (Interruptible by Lôi V!)
          if (!e.hornUsed && e.hp < e.max * 0.52) {
            e.hornUsed = true;
            e.pose = 'horn';
            e.sp = 0;
            e.channeling = true;
            e.chargeColor = 0xb47aff;
            e.chargeStrength = 1.0;
            hint('Goblin Lord sắp thổi Tù Và Cuồng Nộ! Bắn Lôi (V → E) để NGẮT CHIÊU ngay!', 3.2);
            play('goblin_horn', { pos: e.pos, vol: 1.2 });
            yield 1.45;
            if (e.channeling && !e.stag) {
              e.channeling = false;
              e.chargeStrength = 0;
              G.goblinFrenzy = true;
              ringFx(e.pos, 0xff3b4a, 0.8, 16, 0.85);
              G.shake = 0.45;
              // Red glowing eyes across all goblins!
              for (const g of G.enemies) {
                if (g.h) {
                  for (const em of g.h.eyeMeshes) {
                    em.material.color.setHex(0xff2438);
                    em.material.emissive.setHex(0xff1e30);
                    em.material.emissiveIntensity = 3.2;
                  }
                }
              }
              say('CUỒNG NỘ BẦY ĐÀN!', 'Mắt bầy Goblin rực đỏ — tốc độ và sát thương tăng vọt!', 2.4);
            }
            e.pose = 'idle';
            yield 0.5;
          }

          const d = dist2D(e.pos, P.pos);
          const rushMul = (G.goblinFrenzy ? 1.38 : 1.0) * (P.exposed ? 1.35 : 1.0);
          if (d > 3.5) {
            e.pose = 'idle';
            for (let t = 0; t < 1.2 && dist2D(e.pos, P.pos) > 3.3; t += e.dt) {
              moveTo(e, P.pos, 4.9 * rushMul, 3.0);
              yield 0;
            }
          }

          // Parryable 2-hit Rusty Greatsword combo
          e.sp = 0;
          e.pose = 'side0';
          e.chargeColor = 0xff8828;
          e.chargeStrength = 0.85;
          yield G.goblinFrenzy ? 0.36 : 0.48;
          e.pose = 'side1';
          e.chargeStrength = 0;
          SND.swing(0);
          slashArc(e.pos, e.yaw, 0xff9a44, 3.2, 0.1, 1, 1.35);
          if (inMeleeArc(e, 3.5, 2.0)) {
            const res = hurtPlayer(G.goblinFrenzy ? 22 : 16, e.pos, { parry: true, kb: 6 });
            if (res === 'phan') {
              hurtFoe(e, G.cfg.atk * 0.7, V(e.pos.x, 1.8, e.pos.z), { poise: 35, isParryCounter: true });
              redo(e, stagger(e, 1.9, 'Phản đòn chuẩn xác! Goblin Lord loạng choạng!'));
              return;
            }
          }
          yield G.goblinFrenzy ? 0.25 : 0.34;

          // Heavy overhead chop
          e.pose = 'chop0';
          e.chargeColor = 0xff4c24;
          e.chargeStrength = 1.0;
          yield G.goblinFrenzy ? 0.4 : 0.56;
          e.pose = 'chop1';
          e.chargeStrength = 0;
          SND.swing(2);
          slashArc(e.pos, e.yaw, 0xff6b38, 3.4, 1.1, 1, 1.5);
          if (inMeleeArc(e, 3.7, 1.6)) {
            const res = hurtPlayer(G.goblinFrenzy ? 28 : 21, e.pos, { parry: true, kb: 9 });
            if (res === 'phan') {
              hurtFoe(e, G.cfg.atk * 0.85, V(e.pos.x, 1.9, e.pos.z), { poise: 42, isParryCounter: true });
              redo(e, stagger(e, 2.2, 'Phản đòn chém bổ! Điểm yếu mở toang!'));
              return;
            }
          }
          yield G.goblinFrenzy ? 0.55 : 0.85;
          e.pose = 'idle';
        }
      },
    });
    G.boss = boss;

    // 6 Goblin Pack Members: 2 Sát Thủ (canopy backstab), 2 Pháp Sư Độc (poison bombs), 2 Trinh Sát
    const roles = ['assassin', 'assassin', 'shaman', 'shaman', 'scout', 'scout'];
    roles.forEach((role, i) => {
      const a = ((i + 0.5) / roles.length) * 2 * PI;
      const startPos = V(S(a) * rand(11, 16), 0, C(a) * rand(11, 16));
      const gh = buildHumanoid({
        skin: role === 'shaman' ? 0x5c7c5c : 0x6a8a44,
        c1: role === 'shaman' ? 0x3b224f : role === 'assassin' ? 0x1b242a : 0x453528,
        c2: 0x1d1a17,
        eye: role === 'shaman' ? 0xd270ff : 0xffcc33,
        eyeGlow: true,
        scale: 0.72,
        shadowR: 0.5,
      });
      if (role === 'shaman') {
        cyl(gh.handR, 0.03, 0.03, 1.0, 6, 0x3b261c, 0, 0.3, 0.15);
        ball(gh.handR, 0.14, 0xc255ff, 0, 0.85, 0.15, { e: 0xa438ff, g: 2.0 });
      } else {
        makeSwordMesh(gh.handR, 0.75, 0x86929e, 0x403a34, 0);
      }
      const homeHut = huts[i % Math.max(1, huts.length)] || V(startPos.x, 6.8, startPos.z);

      spawnFoe({
        name: role === 'assassin' ? 'Goblin Sát Thủ' : role === 'shaman' ? 'Goblin Pháp Sư Độc' : 'Goblin Trinh Sát',
        h: gh,
        pos: startPos,
        r: 0.52,
        hp: role === 'shaman' ? 68 : 76,
        turn: 9,
        *ai(e) {
          yield rand(0.8, 2.2) + i * 0.4;
          while (true) {
            const frenzyMul = (G.goblinFrenzy ? 1.45 : 1.0) * (P.exposed ? 1.38 : 1.0);
            if (role === 'assassin') {
              // Climb up to canopy/shadows -> play 360° HRTF rustle behind player -> leap backstab!
              e.g.visible = false;
              e.inv = true;
              yield rand(2.6, 4.4) / frenzyMul;

              // Pick ambush spot behind/flanking player
              const backYaw = P.yaw + rand(-1.0, 1.0);
              const ambushPos = V(
                clamp(P.pos.x + S(backYaw) * rand(5.2, 7.8), -20, 20),
                6.2,
                clamp(P.pos.z + C(backYaw) * rand(5.2, 7.8), -20, 20)
              );
              e.pos.set(ambushPos.x, 0, ambushPos.z);
              e.y = 6.2;
              e.g.visible = true;
              e.inv = false;
              e.pose = 'leap';
              e.chargeColor = 0xff7038;
              e.chargeStrength = 0.9;
              play('goblin_rustle_mono', { pos: ambushPos, vol: 1.35 });
              triggerDirectionalAlert(ambushPos);
              burst(ambushPos, 14, [0x2a4d34, 0x4b6e44], { v: 3.5, l: 0.6 });
              yield 1.05;

              // Dive straight at player!
              const target = P.pos.clone();
              const p0 = e.pos.clone();
              for (let t = 0; t < 0.42; t += e.dt) {
                const k = t / 0.42;
                e.pos.lerpVectors(p0, target, k);
                e.y = 6.2 * (1 - k * k);
                yield 0;
              }
              e.y = 0;
              e.chargeStrength = 0;
              e.pose = 'chop1';
              SND.swing(1);
              if (dist2D(e.pos, P.pos) < 2.65) {
                const res = hurtPlayer(G.goblinFrenzy ? 20 : 14, e.pos, { parry: true, kb: 5 });
                if (res === 'phan') {
                  hurtFoe(e, G.cfg.atk * 1.1, V(e.pos.x, 1.1, e.pos.z), { isParryCounter: true });
                  redo(e, stagger(e, 1.8));
                  return;
                }
              }
              yield 1.1;
              e.pose = 'idle';
            } else if (role === 'shaman') {
              // Keep distance and lob purple poison gas vials
              const d = dist2D(e.pos, P.pos);
              if (d < 8.5) {
                const away = yawTo(P.pos, e.pos);
                for (let t = 0; t < 0.8; t += e.dt) {
                  e.pos.x += S(away) * 4.5 * e.dt;
                  e.pos.z += C(away) * 4.5 * e.dt;
                  e.sp = 4.5;
                  yield 0;
                }
              } else if (d > 16) {
                for (let t = 0; t < 0.9; t += e.dt) {
                  moveTo(e, P.pos, 4.2, 12);
                  yield 0;
                }
              }
              e.sp = 0;
              e.pose = 'cast';
              e.channeling = true;
              e.chargeColor = 0xb852ff;
              e.chargeStrength = 0.95;
              yield 0.85;
              e.channeling = false;
              e.chargeStrength = 0;
              const start = V(e.pos.x, 1.5, e.pos.z);
              const vel = V(P.pos.x - start.x, 4.8, P.pos.z - start.z);
              const distH = Math.max(4, Math.hypot(vel.x, vel.z));
              const flightT = clamp(distH / 12, 0.55, 1.25);
              vel.x /= flightT;
              vel.z /= flightT;
              vel.y = 0.5 * 14 * flightT;
              spawnProj({
                kind: 'poison_vial',
                pos: start,
                vel,
                grav: 14,
                fromPlayer: false,
                dmg: 10,
                life: 2.5,
              });
              SND.orb();
              e.pose = 'idle';
              yield rand(2.8, 4.2) / frenzyMul;
            } else {
              // Scout: flank and quick slash
              for (let t = 0; t < 1.8 && dist2D(e.pos, P.pos) > 2.2; t += e.dt) {
                moveTo(e, P.pos, 5.4 * frenzyMul, 2.0);
                yield 0;
              }
              e.sp = 0;
              e.pose = 'chop0';
              e.chargeColor = 0xff9238;
              e.chargeStrength = 0.7;
              yield 0.36;
              e.pose = 'chop1';
              e.chargeStrength = 0;
              if (inMeleeArc(e, 2.5, 1.7)) {
                const res = hurtPlayer(G.goblinFrenzy ? 15 : 11, e.pos, { parry: true, kb: 4 });
                if (res === 'phan') {
                  hurtFoe(e, G.cfg.atk * 0.9, V(e.pos.x, 1.0, e.pos.z), { isParryCounter: true });
                  redo(e, stagger(e, 1.6));
                  return;
                }
              }
              yield rand(0.9, 1.5);
              e.pose = 'idle';
            }
          }
        },
      });
    });

    say('VÙNG 1 · RỪNG SƯƠNG MÙ ĐỘC DƯỢC', '02:00 sáng — Bật Đuốc [T] để soi đường nhưng cẩn thận lộ vị trí; dùng Phong [X] thổi tan khí độc!', 4.2);
  }

  // ================= STAGE 2: ĐẦM LẦY TỬ KHÍ & PHẾ TÍCH ĐÁ (05:30 SÁNG) =================
  function swampStage() {
    G.R = 23;
    mood(0x32404f, 0x384858, 12, 58, 0xe4eefc, 2.05, [14, 22, 18], 0x9ab4cc, 0x2a343b, 1.55, 0xaad0ef);
    addMotes(isSoftwareGl ? 60 : 130, 0xb8d8ec, 22, 6.5);

    // Reflective shallow swamp water plane
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 28, 0.25, 48),
      mat(0x253942, { r: 0.16, m: 0.16 })
    );
    water.position.y = -0.14;
    water.receiveShadow = !isSoftwareGl;
    world.add(water);

    // 6 Dry Earth Mounds & Stone Slabs (standing off them = -40% walk & Dash speed)
    const moundSpecs = [
      [0, 11, 4.4],
      [-9.5, 4.5, 3.8],
      [9.5, 4.0, 3.9],
      [-7.2, -7.8, 3.8],
      [7.8, -7.2, 4.0],
      [0, -1.5, 3.5],
    ];
    for (const [mx, mz, mr] of moundSpecs) {
      cyl(world, mr * 0.92, mr * 1.08, 0.34, 12, 0x6a6152, mx, 0.12, mz, { r: 0.92 });
      cyl(world, mr * 0.78, mr * 0.86, 0.12, 10, 0x827a6b, mx, 0.3, mz, { r: 0.88 });
      G.mounds.push({ x: mx, z: mz, r: mr });
    }

    // Ancient Ruined Stone Monoliths framing perimeter
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 2 * PI + 0.15;
      const dist = 22.8;
      const h = rand(5.5, 9.5);
      const mon = box(world, 2.2, h, 1.5, 0x5d6772, S(a) * dist, h / 2 - 0.3, C(a) * dist, { r: 0.9 });
      mon.rotation.y = a;
      mon.rotation.z = rand(-0.08, 0.08);
    }

    // DORGON, CHIẾN THẦN OGRE (4.0m tall, scale 2.08, high Poise, Feint combo, Oni Mode <50% HP)
    const ogreH = buildHumanoid({
      skin: 0x778868,
      c1: 0x544238,
      c2: 0x352c26,
      pad: 0x7b8392,
      eye: 0xffc642,
      eyeGlow: true,
      scale: 2.08,
      shadowR: 1.55,
    });
    // Heavy Iron War Mace
    const mace = grp(ogreH.handR);
    cyl(mace, 0.06, 0.07, 1.65, 8, 0x473526, 0, 0, 0.75, { r: 0.85 });
    const maceHead = ball(mace, 0.34, 0x42474f, 0, 0, 1.52, { m: 0.75, r: 0.35 });
    for (let k = 0; k < 6; k++) {
      const ka = (k / 6) * 2 * PI;
      const spk = cone(maceHead, 0.09, 0.3, 5, 0x7c848f, S(ka) * 0.32, C(ka) * 0.32, 0, { m: 0.8, r: 0.25 });
      spk.rotation.z = -ka;
    }

    // Oni Mode long curved crimson horns (hidden until <50% HP)
    const oniHorns = grp(ogreH.j.head);
    oniHorns.visible = false;
    for (const s of [-1, 1]) {
      const h1 = cone(oniHorns, 0.11, 0.68, 7, 0xd82834, s * 0.24, 0.66, 0.08, { e: 0xff3030, g: 1.4 });
      h1.rotation.z = -s * 0.42;
      h1.rotation.x = 0.22;
    }

    function spawnRockSpikeWave(origin, dirYaw) {
      for (let i = 1; i <= 7; i++) {
        later(i * 0.085, () => {
          if (G.mode !== 'play') return;
          const sx = origin.x + S(dirYaw) * (2.6 + i * 2.35);
          const sz = origin.z + C(dirYaw) * (2.6 + i * 2.35);
          const spPos = V(sx, 0, sz);

          // Real Earth Pillar collider stops the stone spike wave!
          for (const ep of G.earthPillars) {
            if (ep.hp > 0 && dist2D(spPos, ep) < ep.r + 1.1) {
              ep.hp -= 45;
              burst(V(ep.x, 1.4, ep.z), 22, [0x7b6a56, 0x9c8870], { v: 6, l: 0.5 });
              if (ep.hp <= 0) breakEarthPillar(ep);
              return;
            }
          }

          const g = grp(null, sx, 0, sz);
          const spk = cone(g, 0.72, 2.2, 6, 0x565a62, 0, 1.0, 0, { r: 0.9 });
          spk.rotation.z = rand(-0.18, 0.18);
          fx(g, 0.75, (_, k) => {
            g.scale.y = k < 0.2 ? k / 0.2 : 1 - Math.max(0, (k - 0.65) / 0.35);
          });
          burst(V(sx, 0.3, sz), 10, [0x58524a, 0x3b352c], { v: 4.5, up: 3, l: 0.45 });

          // Hit check (player can jump over on dry mound or with Wind x3 jump!)
          if (dist2D(spPos, P.pos) < 1.65 && P.pos.y < 1.6) {
            hurtPlayer(22, spPos, { kb: 10 });
          }
        });
      }
    }

    const boss = spawnFoe({
      name: 'Dorgon, Chiến Thần Ogre',
      h: ogreH,
      pos: V(0, 0, -10.5),
      r: 1.45,
      hp: 620,
      maxPoise: 115,
      turn: 5.5,
      oni: false,
      steamAcc: 0,
      onDie(e) {
        killFoe(e);
        clearStage();
      },
      *ai(e) {
        yield 0.9;
        while (true) {
          // <50% HP: HÓA QUỶ (Oni Mode) — shatters mace, grows crimson horns, steams, x2 melee speed, air shockwaves!
          if (!e.oni && e.hp < e.max * 0.52) {
            e.oni = true;
            e.inv = true;
            e.sp = 0;
            e.pose = 'up';
            SND.oniBreak();
            play('ogre_slam', { pos: e.pos, vol: 1.3 });
            mace.visible = false;
            oniHorns.visible = true;
            // Flush skin crimson & intensify eyes
            e.mats.forEach(([m]) => {
              if (m.color) m.color.lerp(new THREE.Color(0x9e2528), 0.58);
            });
            for (const em of e.h.eyeMeshes) {
              em.material.color.setHex(0xff2a20);
              em.material.emissive.setHex(0xff1e10);
              em.material.emissiveIntensity = 3.5;
            }
            burst(V(e.pos.x, 2.6, e.pos.z), 70, [0xff3a24, 0xff9844, 0xffffff], { v: 10, l: 0.95, s: 0.16 });
            ringFx(e.pos, 0xff3b28, 1.0, 14, 0.8);
            G.shake = 0.72;
            say('HÓA QUỶ — ONI MODE!', 'Dorgon bẻ gãy chùy sắt, mọc sừng đỏ rực! Tốc độ đấm x2 và bắn sóng xung kích không khí!', 3.2);
            yield 1.2;
            e.inv = false;
            e.pose = 'idle';
          }

          if (!e.oni) {
            // PHASE 1: Iron Mace Slam (Mud Splatter + Rock Spike Wave) & 4-Hit Feint Combo
            const d = dist2D(e.pos, P.pos);
            if (d > 7.5 || Math.random() < 0.42) {
              // Move mid-range then Ogre Slam -> Mud Splatter + Rock Spike Wave
              for (let t = 0; t < 1.2 && dist2D(e.pos, P.pos) > 8.5; t += e.dt) {
                moveTo(e, P.pos, 4.4, 7.5);
                yield 0;
              }
              e.sp = 0;
              e.pose = 'up';
              e.channeling = true;
              e.chargeColor = 0xff5428;
              e.chargeStrength = 1.0;
              yield 0.72;
              e.channeling = false;
              e.chargeStrength = 0;
              e.pose = 'slam1';
              play('ogre_slam', { pos: e.pos, vol: 1.25 });
              G.shake = 0.65;
              if (dist2D(e.pos, P.pos) < 16) G.mudAlpha = 1.0;
              ringFx(e.pos, 0xb88b58, 1.2, 10, 0.65);
              spawnRockSpikeWave(e.pos, yawTo(e.pos, P.pos));
              if (dist2D(e.pos, P.pos) < 5.0 && P.pos.y < 1.5) {
                hurtPlayer(26, e.pos, { kb: 12 });
              }
              yield 0.95;
              e.pose = 'idle';
            } else {
              // Approach for 4-Hit Combo WITH 1.5s FEINT PAUSE!
              for (let t = 0; t < 1.8 && dist2D(e.pos, P.pos) > 4.4; t += e.dt) {
                moveTo(e, P.pos, 4.8, 4.1);
                yield 0;
              }
              e.sp = 0;

              // Hit 1: Right sweep
              e.pose = 'side0';
              e.chargeColor = 0xff8c28;
              e.chargeStrength = 0.8;
              yield 0.45;
              e.pose = 'side1';
              e.chargeStrength = 0;
              SND.swing(0);
              slashArc(e.pos, e.yaw, 0xe8a85a, 4.6, 0.05, 1, 1.7);
              if (inMeleeArc(e, 4.9, 2.2)) {
                const r = hurtPlayer(20, e.pos, { parry: true, kb: 7 });
                if (r === 'phan') {
                  hurtFoe(e, G.cfg.atk * 0.75, V(e.pos.x, 2.3, e.pos.z), { poise: 34, isParryCounter: true });
                }
              }
              yield 0.34;

              // Hit 2: Backhand sweep
              e.pose = 'back0';
              e.chargeColor = 0xff8c28;
              e.chargeStrength = 0.8;
              yield 0.42;
              e.pose = 'back1';
              e.chargeStrength = 0;
              SND.swing(1);
              slashArc(e.pos, e.yaw, 0xe8a85a, 4.6, -0.05, -1, 1.7);
              if (inMeleeArc(e, 4.9, 2.2)) {
                const r = hurtPlayer(20, e.pos, { parry: true, kb: 7 });
                if (r === 'phan') {
                  hurtFoe(e, G.cfg.atk * 0.75, V(e.pos.x, 2.3, e.pos.z), { poise: 34, isParryCounter: true });
                }
              }
              yield 0.25;

              // Hit 3: 1.5s FEINT PAUSE (baits early Parry! Steady amber orb -> violent crimson flash before real strike)
              e.pose = 'feint';
              e.chargeColor = 0xffaa38;
              e.chargeStrength = 0.55;
              hint('Cẩn thận ĐÒN GIẢ! Dorgon khựng 1.5 giây — chờ luồng khí bùng đỏ mới Parry!', 2.2);
              yield 1.25;
              // Real strike flash (0.25s right before hit)
              e.chargeColor = 0xff2820;
              e.chargeStrength = 1.4;
              yield 0.25;
              e.pose = 'side1';
              e.chargeStrength = 0;
              SND.swing(2);
              slashArc(e.pos, e.yaw, 0xff5a38, 5.1, 0.15, 1, 1.8);
              if (inMeleeArc(e, 5.2, 2.3)) {
                const r = hurtPlayer(30, e.pos, { parry: true, kb: 11 });
                if (r === 'phan') {
                  hurtFoe(e, G.cfg.atk * 1.15, V(e.pos.x, 2.4, e.pos.z), { poise: 55, isParryCounter: true });
                  redo(e, stagger(e, 2.4, 'Đọc vị Đòn Giả hoàn hảo! Dorgon khụy gối!'));
                  return;
                }
              }
              yield 0.28;

              // Hit 4: Overhead finisher
              e.pose = 'chop0';
              e.chargeColor = 0xff4220;
              e.chargeStrength = 1.0;
              yield 0.52;
              e.pose = 'chop1';
              e.chargeStrength = 0;
              play('ogre_slam', { pos: e.pos, vol: 0.9 });
              G.shake = 0.45;
              if (inMeleeArc(e, 4.8, 1.8)) {
                const r = hurtPlayer(28, e.pos, { parry: true, kb: 12 });
                if (r === 'phan') {
                  hurtFoe(e, G.cfg.atk * 1.0, V(e.pos.x, 2.3, e.pos.z), { poise: 48, isParryCounter: true });
                }
              }
              yield 0.85;
              e.pose = 'idle';
            }
          } else {
            // PHASE 2: ONI MODE — x2 speed bare-hand rush + every punch fires an Air Shockwave!
            for (let t = 0; t < 0.9 && dist2D(e.pos, P.pos) > 4.2; t += e.dt) {
              moveTo(e, P.pos, 8.2, 3.8);
              yield 0;
            }
            e.sp = 0;
            for (let p = 0; p < 4; p++) {
              const isR = p % 2 === 0;
              e.pose = isR ? 'punchR0' : 'punchL0';
              e.chargeColor = 0xff3624;
              e.chargeStrength = 1.1;
              yield 0.22;
              e.pose = isR ? 'punchR1' : 'punchL1';
              e.chargeStrength = 0;
              SND.swing(2);
              // Fire Air Shockwave crescent from fist!
              const start = V(e.pos.x, 1.9, e.pos.z);
              const dir = V(P.pos.x - start.x, 1.3 - start.y, P.pos.z - start.z).normalize();
              spawnProj({
                kind: 'air_wave',
                pos: start.addScaledVector(dir, 1.5),
                vel: dir.multiplyScalar(22),
                fromPlayer: false,
                dmg: 18,
                parry: true,
                life: 1.8,
              });
              if (inMeleeArc(e, 4.4, 1.9)) {
                const r = hurtPlayer(22, e.pos, { parry: true, kb: 8 });
                if (r === 'phan') {
                  hurtFoe(e, G.cfg.atk * 0.9, V(e.pos.x, 2.3, e.pos.z), { poise: 38, isParryCounter: true });
                }
              }
              yield 0.22;
            }
            e.pose = 'idle';
            yield 0.55;
          }
        }
      },
    });
    G.boss = boss;

    say('VÙNG 2 · ĐẦM LẦY TỬ KHÍ & PHẾ TÍCH ĐÁ', '05:30 sáng — Bùn lầy làm chậm 40% tốc độ & Dash. Đứng lên mô đất khô, đọc Đòn Giả của Dorgon!', 4.2);
  }

  // ================= VÙNG 3: THUNG LŨNG TÀN TÍCH CỔ ĐẠI (17:30 HOÀNG HÔN) — IGNIS =================
  function dragonStage() {
    G.R = 26;
    // 17:30 low fiery sunset + warm front-3/4 key light so Ignis scales & molten joints read crisply
    mood(0x3a1814, 0x421c16, 18, 76, 0xffb36c, 2.5, [15, 16, 20], 0xd67452, 0x3b2622, 1.35, 0xff6e30);
    // Low crimson-gold sun disc on western horizon (-X, low Y, -Z) -> drives #v-glare when looking up!
    const sunDiscPos = V(-18, 12, -46);
    G.sunDir = sunDiscPos.clone().normalize();
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(6.8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd284, fog: false, toneMapped: false })
    );
    sunDisc.position.copy(sunDiscPos);
    sunDisc.lookAt(0, 2, 0);
    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(13.5, 32),
      glowMat(0xff6b26, 0.42)
    );
    sunHalo.position.copy(sunDiscPos).add(V(0, 0, -0.4));
    sunHalo.lookAt(0, 2, 0);
    world.add(sunDisc, sunHalo);

    // Wide pale-ash basin floor + distant crater ridge wall
    makeGround(28, 0x6f6560, { r: 0.94 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 2 * PI;
      const rx = S(a) * 31.5, rz = C(a) * 31.5;
      const h = rand(4.5, 9.5);
      const ridge = cone(world, rand(4.5, 7.5), h, 6, 0x3d2824, rx, h * 0.42, rz, { r: 0.95 });
      ridge.rotation.y = rand(0, PI);
    }
    addMotes(isSoftwareGl ? 65 : 160, 0xffb068, 26, 12);

    // 6 Ruined Stone Pillars (6m tall) — real LOS shields against Solar Breath, glow molten red & crumble!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI + PI / 6;
      const px = S(a) * 13.5, pz = C(a) * 13.5;
      const pg = grp(world, px, 0, pz);
      const shaftMat = new THREE.MeshStandardMaterial({
        color: 0x857b72,
        roughness: 0.92,
        metalness: 0.05,
        emissive: 0xff3a10,
        emissiveIntensity: 0,
      });
      const shaft = mesh(new THREE.CylinderGeometry(1.08, 1.24, 6.0, 9), shaftMat, pg, 0, 3.0, 0);
      cyl(pg, 1.42, 1.48, 0.55, 9, 0x655c54, 0, 0.28, 0, { r: 0.95 });
      cyl(pg, 1.32, 1.15, 0.48, 9, 0x70665d, 0, 5.85, 0, { r: 0.92 });
      const crackRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.08, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xff4c18, transparent: true, opacity: 0, toneMapped: false })
      );
      crackRing.rotation.x = PI / 2;
      crackRing.position.y = 3.0;
      pg.add(crackRing);
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(1.24, 1.32, 6.1, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      col.position.y = 3.05;
      col.userData.hitKind = 'pillar';
      pg.add(col);
      const pil = { g: pg, colMesh: col, shaftMat, crackRing, x: px, z: pz, r: 1.3, hp: 100, maxHp: 100, cracked: false };
      col.userData.ruinPillar = pil;
      G.pillars.push(pil);
    }

    // Charred War Chariot Wrecks scattered in the ash valley
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 2 * PI + 0.35;
      const cx = S(a) * 19.2, cz = C(a) * 19.2;
      const cg = grp(world, cx, 0, cz);
      cg.rotation.y = a + 0.7;
      box(cg, 1.7, 0.75, 2.3, 0x3b2c26, 0, 0.55, 0, { r: 0.95 });
      for (const s of [-1, 1]) {
        const wh = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 6, 14), mat(0x4f3d32, { r: 0.9 }));
        wh.position.set(s * 0.95, 0.68, 0);
        wh.rotation.y = PI / 2;
        cg.add(wh);
      }
      box(cg, 0.14, 0.14, 2.4, 0x2c211d, 0, 0.45, 2.0, { r: 0.95 });
    }

    // COLOSSAL IGNIS (~15x player scale: towering wingspan, armored scales, breakable leg/wing joints, glowing chest core)
    const dg = grp();
    const dShadow = new THREE.Mesh(geo('cshadow', () => new THREE.CircleGeometry(1, 20)), shadowDiscMat);
    dShadow.rotation.x = -PI / 2;
    dShadow.position.y = 0.03;
    dShadow.scale.setScalar(5.8);
    dg.add(dShadow);

    const body = grp(dg, 0, 3.6, 0);
    // Armored volcanic scale torso
    box(body, 3.8, 2.8, 6.2, 0x7a2119, 0, 0.3, 0, { r: 0.58, m: 0.25 });
    box(body, 4.1, 0.9, 5.4, 0x451a18, 0, 1.65, -0.2, { r: 0.5, m: 0.35 }); // dorsal scale ridge
    // Molten chest core (exposed when scale armor breaks for 12s!)
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffaa38,
      emissive: 0xff6a18,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const coreMesh = mesh(new THREE.OctahedronGeometry(1.15, 1), coreMat, body, 0, -0.25, 2.9);

    // Towering Neck & Horned Head
    const neck = grp(body, 0, 1.2, 2.7);
    box(neck, 1.6, 3.2, 1.7, 0x8e271e, 0, 1.4, 0.7, { r: 0.6 });
    const head = grp(neck, 0, 3.1, 1.25);
    box(head, 1.9, 1.35, 2.4, 0xa23022, 0, 0, 0.6, { r: 0.55 });
    box(head, 1.65, 0.45, 2.1, 0x621c16, 0, -0.68, 0.65, { r: 0.65 }); // jaw
    for (const s of [-1, 1]) {
      ball(head, 0.26, 0xffd84a, s * 0.62, 0.2, 1.55, { e: 0xffa820, g: 2.6 });
      const horn = cone(head, 0.24, 1.8, 6, 0x3b2824, s * 0.78, 0.95, -0.45, { r: 0.7 });
      horn.rotation.set(-0.65, 0, -s * 0.35);
    }

    // Articulated Front Legs (breakable 'joint' weakspots!)
    const legL = grp(body, 2.15, -1.2, 1.8);
    const legR = grp(body, -2.15, -1.2, 1.8);
    for (const lg of [legL, legR]) {
      box(lg, 1.15, 2.6, 1.25, 0x5c1a16, 0, -1.1, 0, { r: 0.7 });
      box(lg, 1.35, 0.55, 1.55, 0x3d1c18, 0, -2.25, 0.25, { r: 0.8 });
      // Glowing joint band
      box(lg, 1.24, 0.38, 1.34, 0xff9238, 0, -0.95, 0, { e: 0xff7020, g: 1.3 });
    }

    // Colossal Wings (root joints also breakable by Bow/Sword!)
    const wL = grp(body, 2.1, 1.25, 0.4);
    const wR = grp(body, -2.1, 1.25, 0.4);
    box(wL, 8.2, 0.24, 3.8, 0x6b1a14, 4.1, 0.4, -0.4, { r: 0.72 });
    box(wL, 8.4, 0.35, 0.45, 0x3e1512, 4.1, 0.55, 1.35, { r: 0.65 });
    box(wR, 8.2, 0.24, 3.8, 0x6b1a14, -4.1, 0.4, -0.4, { r: 0.72 });
    box(wR, 8.4, 0.35, 0.45, 0x3e1512, -4.1, 0.55, 1.35, { r: 0.65 });

    // Articulated Heavy Tail (for Parryable Tail Sweep!)
    const tail = grp(body, 0, -0.3, -3.1);
    box(tail, 1.45, 1.2, 3.6, 0x6c1d16, 0, -0.3, -1.8, { r: 0.68 });
    box(tail, 0.95, 0.85, 3.4, 0x521712, 0, -0.5, -5.0, { r: 0.72 });

    // Real 3D Hitboxes: 'joint' (front legs & wing roots), 'core' (chest), 'weakspot' (head), 'body' (torso)
    const hitboxes = [];
    const weakLines = [];
    const mkCol = (par, sx, sy, sz, x, y, z, kind) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({ visible: false }));
      m.position.set(x, y, z);
      m.userData.hitKind = kind;
      par.add(m);
      hitboxes.push(m);
      return m;
    };
    const mkRing = (par, r, x, y, z, col = 0x5ce6ff) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.06, 6, 20),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          fog: false,
          toneMapped: false,
        })
      );
      ring.position.set(x, y, z);
      ring.renderOrder = 20;
      par.add(ring);
      weakLines.push(ring);
      return ring;
    };

    mkCol(legL, 1.6, 2.5, 1.6, 0, -1.0, 0, 'joint');
    mkCol(legR, 1.6, 2.5, 1.6, 0, -1.0, 0, 'joint');
    mkCol(wL, 2.8, 1.6, 2.2, 1.4, 0.4, 0, 'joint');
    mkCol(wR, 2.8, 1.6, 2.2, -1.4, 0.4, 0, 'joint');
    mkCol(body, 2.2, 2.0, 1.6, 0, -0.25, 2.9, 'core');
    mkCol(head, 2.2, 1.7, 2.6, 0, 0, 0.6, 'weakspot');
    mkCol(body, 4.2, 3.2, 6.4, 0, 0.3, 0, 'body');

    mkRing(legL, 0.95, 0, -0.95, 0.3);
    mkRing(legR, 0.95, 0, -0.95, 0.3);
    mkRing(wL, 1.1, 1.2, 0.45, 0.6);
    mkRing(wR, 1.1, -1.2, 0.45, 0.6);
    mkRing(body, 1.25, 0, -0.25, 3.2, 0xffe484);
    mkRing(head, 1.15, 0, 0.1, 1.2);

    const throatOrb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 8), glowMat(0xff3814, 0));
    throatOrb.position.set(0, -0.25, 1.5);
    head.add(throatOrb);

    const flameMesh = new THREE.Mesh(new THREE.ConeGeometry(2.3, 28, 14, 1, true), glowMat(0xff6b22, 0.72));
    flameMesh.rotation.x = -PI / 2;
    flameMesh.position.set(0, -0.25, 15.5);
    flameMesh.visible = false;
    head.add(flameMesh);

    const boss = spawnFoe({
      name: 'Ignis, Cổ Long Tro Tàn',
      g: dg,
      pos: V(0, 0, -11.5),
      r: 3.4,
      hp: 820,
      maxPoise: 130,
      scaleArmor: true,
      jointHp: 110,
      jointMaxHp: 110,
      armorBrokenT: 0,
      hitboxes,
      weakLines,
      chargeOrbs: [throatOrb],
      onInterrupt() {
        flameMesh.visible = false;
        boss.y = 0;
      },
      tickVisual(e, dt) {
        const hover = e.y > 0.5 ? 6.8 : 3.2;
        const fl = S(G.time * hover) * (e.y > 0.5 ? 0.55 : 0.22);
        wL.rotation.z = 0.22 + fl;
        wR.rotation.z = -0.22 - fl;
        tail.rotation.y = lerp(tail.rotation.y, e.tailSwing || 0, 1 - Math.exp(-12 * dt));
        // Glow chest core brightly whenever Scale Armor is shattered!
        const broken = (e.armorBrokenT || 0) > 0;
        coreMat.emissiveIntensity = broken ? 2.4 + 0.6 * S(G.time * 12) : 0.5;
        coreMesh.scale.setScalar(broken ? 1.28 : 1.0);
        // Under-belly proximity causes heavy screen shake!
        if (dist2D(e.pos, P.pos) < 4.6 && e.y < 1.5 && G.mode === 'play') {
          G.shake = Math.max(G.shake, 0.34);
        }
      },
      onDie(e) {
        flameMesh.visible = false;
        killFoe(e);
        clearStage();
      },
      *ai(e) {
        let meteorMode = false;
        yield 1.1;
        while (true) {
          // Phase transition <30% HP: Crimson Sky + Meteor Rain!
          if (!meteorMode && e.hp < e.max * 0.3) {
            meteorMode = true;
            mood(0x280608, 0x30080a, 16, 70, 0xff5a30, 2.2, [14, 15, 20], 0x992622, 0x260808, 1.15, 0xff3b18);
            say('MƯA THIÊN THẠCH!', 'Bầu trời tối sầm đỏ thẫm — Ignis gọi thiên thạch giáng thẳng xuống thung lũng!', 3.2);
          }

          if (meteorMode) {
            // Spawn 5 vertical flaming meteors across the valley
            for (let m = 0; m < 5; m++) {
              const mx = m === 0 ? P.pos.x + rand(-2, 2) : rand(-17, 17);
              const mz = m === 0 ? P.pos.z + rand(-2, 2) : rand(-17, 17);
              magicTileWarn(mx, mz, 3.4, 1.25, 0xff4818);
              later(0.18 * m, () => {
                if (G.mode !== 'play' || e.dead) return;
                spawnProj({
                  kind: 'meteor',
                  pos: V(mx, 24, mz),
                  vel: V(0, -18.5, 0),
                  grav: 0,
                  dmg: 26,
                  splashR: 3.6,
                  life: 2.0,
                });
              });
            }
          }

          const dP = dist2D(e.pos, P.pos);
          // 1) If player stands close under belly -> Tail Sweep (Parryable) or Wing Flap (20m knockback + Ash Blind!)
          if (dP < 7.8 && Math.random() < 0.65) {
            if (Math.random() < 0.5) {
              // Parryable Tail Sweep
              e.tailSwing = -1.25;
              e.chargeColor = 0xff9a30;
              e.chargeStrength = 0.9;
              hint('Ignis vung đuôi quét ngang! Chuột Phải [Parry] đúng nhịp để phản đòn!', 2.2);
              yield 0.55;
              e.chargeStrength = 0;
              e.tailSwing = 1.35;
              SND.swing(2);
              slashArc(e.pos, e.yaw, 0xff9a30, 7.6, 0.05, 1, 1.3);
              if (dist2D(e.pos, P.pos) < 8.2) {
                const r = hurtPlayer(24, e.pos, { parry: true, kb: 12 });
                if (r === 'phan') {
                  hurtFoe(e, G.cfg.atk * 1.25, V(e.pos.x, 2.2, e.pos.z), { poise: 48, isParryCounter: true });
                  redo(e, stagger(e, 2.0, 'Phản đòn Quét Đuôi Cổ Long!'));
                  e.tailSwing = 0;
                  return;
                }
              }
              yield 0.55;
              e.tailSwing = 0;
            } else {
              // Wing Flap -> 20m Knockback + 2s Blinding Ash (cleared by Wind [X]!)
              e.chargeColor = 0xd8d0c8;
              e.chargeStrength = 1.0;
              play('dragon_roar', { pos: e.pos, vol: 0.85, rate: 1.15 });
              yield 0.6;
              e.chargeStrength = 0;
              SND.wind();
              G.shake = 0.65;
              ringFx(e.pos, 0xe8ded2, 1.5, 18, 0.6, 1.4, 0.8);
              burst(V(e.pos.x, 2.5, e.pos.z), 70, [0xe6dfd6, 0xb8afa6, 0xff9248], { v: 14, up: 3, r: 2.5, l: 0.85 });
              const pushA = yawTo(e.pos, P.pos);
              P.kb.set(S(pushA) * 26, 0, C(pushA) * 26); // ~20m knockback!
              G.ashAlpha = 1.0;
              $('v-ash').style.opacity = 0.92;
              hint('Vỗ Cánh Thổi Tro! Tầm nhìn bị mù 2 giây — Dùng Hệ Phong [X→E] thổi tan ngay!', 2.8);
              yield 0.9;
            }
            continue;
          }

          // 2) Hơi Thở Thiêu Rụi (Solar Breath): Hover high -> dragon_roar -> real LOS pillar raycast + pillar cracking!
          for (let t = 0; t < 0.65; t += e.dt) {
            e.y = lerp(e.y, 4.0, 1 - Math.exp(-6 * e.dt));
            yield 0;
          }
          e.channeling = true;
          e.chargeColor = 0xff3018;
          e.chargeStrength = 1.35;
          play('dragon_roar', { pos: e.pos, vol: 1.15 });
          hint('HƠI THỞ THIÊU RỤI! Nấp sau Cột Đá 6m / Cột Thổ [C→E], hoặc bắn Lôi [V→E] vào cổ họng ngắt chiêu!', 3.2);
          yield 1.25;

          if (!e.stag) {
            e.channeling = false;
            e.chargeStrength = 0;
            flameMesh.visible = true;
            const brLoop = play('dragon_breath_loop', { pos: e.pos, loop: true, vol: 1.0 });
            const baseYaw = yawTo(e.pos, P.pos);
            for (let t = 0; t < 2.6; t += e.dt) {
              // Sweeping horizontal breath arc
              e.face = false;
              e.yaw = baseYaw + S((t / 2.6) * PI - PI / 2) * 0.42;
              const blocked = lineBlockedByPillar(V(e.pos.x, e.y + 3.2, e.pos.z), V(P.pos.x, P.pos.y + 1.3, P.pos.z));
              if (blocked) {
                const ud = blocked.object.userData;
                if (ud.earthPillar) {
                  ud.earthPillar.hp -= 32 * e.dt;
                  if (ud.earthPillar.hp <= 0) breakEarthPillar(ud.earthPillar);
                } else if (ud.ruinPillar) {
                  const pil = ud.ruinPillar;
                  pil.hp -= 38 * e.dt;
                  const heat = clamp(1 - pil.hp / pil.maxHp, 0, 1);
                  pil.shaftMat.emissiveIntensity = heat * 2.2;
                  pil.crackRing.material.opacity = heat * 0.95;
                  if (!pil.cracked && pil.hp < 55) {
                    pil.cracked = true;
                    play('pillar_crack', { pos: V(pil.x, 3, pil.z) });
                  }
                  if (pil.hp <= 0) {
                    play('pillar_crack', { pos: V(pil.x, 3, pil.z), vol: 1.2 });
                    burst(V(pil.x, 3.0, pil.z), 55, [0x857b72, 0xff5a18, 0xffc84a], { v: 9, r: 1.2, s: 0.22, l: 0.95 });
                    world.remove(pil.g);
                    hint('Cột đá tàn tích đã nứt vỡ dưới hơi thở Cổ Long! Di chuyển sang cột khác!', 2.4);
                  }
                }
              } else if (dist2D(e.pos, P.pos) < 28 && Math.abs(angDiff(yawTo(e.pos, P.pos), e.yaw)) < 0.32) {
                hurtPlayer(17 * e.dt * 4, e.pos, { tick: true });
              }
              yield 0;
            }
            e.face = true;
            brLoop.stop();
            flameMesh.visible = false;
          }
          // Land back down cleanly
          for (let t = 0; t < 0.55; t += e.dt) {
            e.y = lerp(e.y, 0, 1 - Math.exp(-7 * e.dt));
            yield 0;
          }
          e.y = 0;
          yield 0.7;

          // 3) Advance toward player so Sword/Bow can hit breakable front leg/wing joints!
          for (let t = 0; t < 1.2 && dist2D(e.pos, P.pos) > 6.5; t += e.dt) {
            moveTo(e, P.pos, 7.2, 6.2);
            yield 0;
          }
          e.sp = 0;
          yield 0.5;
        }
      },
    });
    G.boss = boss;
    say('VÙNG 3 · THUNG LŨNG TÀN TÍCH CỔ ĐẠI', '17:30 Hoàng Hôn — Giáp Vảy Ignis kháng 90% phép! Dùng Kiếm/Cung phá khớp chân/cánh lộ lõi ngực!', 4.2);
  }

  // ================= VÙNG 4: THÁP ĐỒNG HỒ NGƯỢC & RỪNG PHA LÊ (00:00 TRĂNG MÁU) — MORGANA =================
  function morganaStage() {
    G.R = 23;
    G.gravScale = 0.54; // Low gravity: higher jump & slower fall!
    // 00:00 Blood Moon + crisp silvery-crimson front-3/4 key light so Morgana & crystals shine!
    mood(0x16081a, 0x1e0c24, 18, 74, 0xff9ec2, 2.25, [14, 22, 18], 0x9b5cb8, 0x24102c, 1.3, 0xd874ff);

    // Giant Blood Moon & Inverted Floating Clock Face in the Midnight Sky
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(7.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xe62e4c, fog: false, toneMapped: false })
    );
    moon.position.set(0, 22, -46);
    const moonHalo = new THREE.Mesh(new THREE.CircleGeometry(13.5, 32), glowMat(0xb81a38, 0.36));
    moonHalo.position.set(0, 22, -46.5);
    const clockGrp = grp(world, 0, 14, -36);
    const clockRing = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.24, 8, 36), glowMat(0xd4a4ff, 0.72));
    const handH = box(clockGrp, 0.24, 5.2, 0.14, 0xffe49c, 0, 2.2, 0, { e: 0xffc864, g: 1.2 });
    const handM = box(clockGrp, 0.16, 7.6, 0.14, 0x8ef2ff, 0, 3.2, 0.15, { e: 0x5ce6ff, g: 1.4 });
    clockGrp.add(clockRing);
    world.add(moon, moonHalo);
    amb.push((t) => {
      // Counter-clockwise inverted clock!
      handH.rotation.z = t * 0.25;
      handM.rotation.z = t * 1.1;
      clockRing.rotation.z = -t * 0.14;
    });

    // Circular Granite Plaza + Embedded Arcane Square Tile Grid
    makeGround(24, 0x342a46, { r: 0.72, m: 0.18 });
    const plazaTiles = [];
    for (let gx = -3; gx <= 3; gx++) {
      for (let gz = -3; gz <= 3; gz++) {
        const tx = gx * 4.6, tz = gz * 4.6;
        if (Math.hypot(tx, tz) > 19.5) continue;
        const tileMat = new THREE.MeshStandardMaterial({
          color: (gx + gz) % 2 === 0 ? 0x3f3454 : 0x302742,
          roughness: 0.65,
          metalness: 0.22,
          emissive: 0xc24aff,
          emissiveIntensity: 0,
        });
        const tileMesh = mesh(new THREE.BoxGeometry(4.2, 0.08, 4.2), tileMat, world, tx, 0.02, tz);
        tileMesh.castShadow = false;
        plazaTiles.push({ x: tx, z: tz, mat: tileMat, mesh: tileMesh, hot: 0 });
      }
    }

    // 10 Tall Reflective Crystal Mirrors ringing the granite plaza + Giant Floating Crystals
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI;
      const mx = S(a) * 22.8, mz = C(a) * 22.8;
      const mg = grp(world, mx, 0, mz);
      mg.rotation.y = a + PI;
      box(mg, 3.6, 8.8, 0.28, 0x2a1c3c, 0, 4.4, 0, { r: 0.4, m: 0.6 });
      box(mg, 3.1, 8.2, 0.12, 0xc8b4f0, 0, 4.4, 0.14, { r: 0.08, m: 0.92, e: 0x5c348c, g: 0.35 });
    }
    const floatCrystals = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI + 0.2;
      const rad = rand(14, 24);
      const cy = rand(5.5, 13.5);
      const cm = new THREE.Mesh(
        new THREE.OctahedronGeometry(rand(1.1, 2.0), 0),
        mat(i % 2 ? 0xd074ff : 0x74e8ff, { r: 0.15, m: 0.4, e: i % 2 ? 0xa038ff : 0x38cfff, g: 0.9 })
      );
      cm.scale.set(0.65, 1.85, 0.65);
      cm.position.set(S(a) * rad, cy, C(a) * rad);
      world.add(cm);
      floatCrystals.push({ m: cm, y0: cy, ph: rand(0, 6.28) });
    }
    amb.push((t) => {
      for (const c of floatCrystals) {
        c.m.position.y = c.y0 + S(t * 1.4 + c.ph) * 0.85;
        c.m.rotation.y = t * 0.4 + c.ph;
      }
    });
    addMotes(isSoftwareGl ? 60 : 140, 0xd890ff, 22, 12);

    // Helper to build Morgana body (real has shadow visible, Mirage clones hide shadow!)
    function buildMorganaRig(isClone = false) {
      const mh = buildHumanoid({
        skin: 0xf2e2ec,
        c1: 0x58248c,
        c2: 0x2d1448,
        belt: 0xe6be68,
        skirt: 0x3b185e,
        cape: 0x7026a8,
        hair: 0xe8daff,
        long: true,
        eye: 0xff6ee6,
        eyeGlow: true,
        scale: 1.12,
        shadowR: 0.85,
      });
      // Witch crystal staff
      cyl(mh.handR, 0.032, 0.032, 1.85, 6, 0x3a2054, 0, 0.55, 0.2);
      ball(mh.handR, 0.22, 0xe078ff, 0, 1.5, 0.2, { e: 0xc24aff, g: 2.2 });
      // Floating crescent crown
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 16, PI * 1.3), glowMat(0xffe096, 0.85));
      crown.position.set(0, 0.62, 0);
      crown.rotation.x = 0.35;
      mh.j.head.add(crown);
      if (isClone && mh.shadow) {
        mh.shadow.visible = false; // KEY MECHANIC: Mirage clones cast NO ground shadow!
      }
      return mh;
    }

    const realRig = buildMorganaRig(false);
    let mirageClones = [];
    const clearMirages = () => {
      for (const cl of mirageClones) {
        if (!cl.dead) killFoe(cl);
      }
      mirageClones = [];
    };

    const boss = spawnFoe({
      name: 'Morgana, Phù Thủy Không Thời Gian',
      h: realRig,
      pos: V(0, 0, -10),
      y: 0.65,
      r: 0.8,
      hp: 620,
      maxPoise: 75,
      magicResist: true,
      tickVisual(e) {
        if (!e.stag) {
          e.y = 0.65 + S(G.time * 2.8) * 0.22;
          if (realRig.shadow) {
            realRig.shadow.position.y = -e.y + 0.03; // Keep real shadow pinned cleanly to stone floor!
          }
        }
      },
      onHurt() {
        // Hitting the real Morgana shatters all Mirage clones!
        if (mirageClones.length > 0) {
          clearMirages();
          hint('Bạn đã nhìn thấu bản thể thật của Morgana! Toàn bộ Ảo Ảnh vỡ tan!', 2.4);
        }
      },
      onDie(e) {
        clearMirages();
        G.invertT = 0;
        killFoe(e);
        clearStage();
      },
      *ai(e) {
        let cycle = 0;
        yield 1.0;
        while (true) {
          cycle++;
          // 1) Rapid Teleport Blink (cannot chase on foot -> use Bow or Lightning interrupt!)
          play('morgana_blink', { pos: e.pos });
          burst(V(e.pos.x, e.y + 1.2, e.pos.z), 26, [0xc255ff, 0xffffff], { v: 7, l: 0.45 });
          const ang = rand(0, 2 * PI);
          e.pos.set(S(ang) * 12.5, 0, C(ang) * 12.5);
          yield 0.55;

          // 2) Every 2nd cycle: Ảo Ảnh Phân Thân (4 shadowless clones + 1 real Morgana with ground shadow!)
          if (cycle % 2 === 0 && mirageClones.length === 0) {
            e.pose = 'cast';
            play('morgana_blink', { pos: e.pos, vol: 1.1 });
            const slots = [];
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * 2 * PI + rand(-0.2, 0.2);
              slots.push(V(S(a) * 11.5, 0, C(a) * 11.5));
            }
            const realSlot = Math.floor(Math.random() * 5);
            e.pos.copy(slots[realSlot]);
            for (let k = 0; k < 5; k++) {
              if (k === realSlot) continue;
              const ch = buildMorganaRig(true);
              const cl = spawnFoe({
                name: 'Ảo Ảnh Morgana',
                h: ch,
                pos: slots[k].clone(),
                y: 0.65,
                r: 0.75,
                hp: 15,
                tickVisual(c) {
                  c.y = 0.65 + S(G.time * 2.8 + k) * 0.22;
                },
                onDie(c) {
                  killFoe(c);
                  spawnPop(V(c.pos.x, 2.0, c.pos.z), 'ẢO ẢNH VỠ!', '#d48cff', false);
                },
                *ai(c) {
                  while (true) {
                    c.pose = 'cast';
                    yield 2.4;
                    if (!c.dead) {
                      const start = V(c.pos.x, c.y + 1.5, c.pos.z);
                      const dir = V(P.pos.x - start.x, P.pos.y + 1.1 - start.y, P.pos.z - start.z).normalize();
                      spawnProj({
                        kind: 'crystal_arrow',
                        pos: start,
                        vel: dir.multiplyScalar(19),
                        dmg: 11,
                        parry: true,
                        deflectable: true,
                        life: 2.5,
                      });
                    }
                    yield 1.4;
                  }
                },
              });
              mirageClones.push(cl);
            }
            hint('ẢO ẢNH PHÂN THÂN (4 bản sao)! Quan sát mặt sàn: CHỈ BẢN THỂ THẬT mới có bóng đổ (hoặc mở Tâm Nhãn [F])!', 3.6);
            yield 1.1;
          }

          // 3) Exploding Arcane Floor Tiles (square tiles light up then explode!)
          e.pose = 'cast';
          e.channeling = true;
          e.chargeColor = 0xd06bff;
          e.chargeStrength = 1.25;
          const sorted = [...plazaTiles].sort((a, b) => dist2D(a, P.pos) - dist2D(b, P.pos));
          const lit = sorted.slice(0, 5);
          for (const tl of lit) {
            tl.mat.emissiveIntensity = 1.8;
          }
          yield 1.2;
          e.channeling = false;
          e.chargeStrength = 0;
          if (!e.stag) {
            for (const tl of lit) {
              tl.mat.emissiveIntensity = 0;
              burst(V(tl.x, 0.35, tl.z), 22, [0xd06bff, 0xffffff, 0xff5a9a], { v: 7, up: 5, l: 0.55 });
              if (Math.abs(P.pos.x - tl.x) < 2.2 && Math.abs(P.pos.z - tl.z) < 2.2 && P.pos.y < 1.2) {
                hurtPlayer(20, V(tl.x, 0, tl.z), { kb: 8 });
              }
            }
          } else {
            for (const tl of lit) tl.mat.emissiveIntensity = 0;
          }
          yield 0.45;

          // 4) Mưa Kiếm Ma Thuật: 3 purple magic circles behind Morgana firing sword-deflectable crystal arrows!
          e.pose = 'cast';
          e.channeling = true;
          e.chargeColor = 0xc255ff;
          e.chargeStrength = 1.15;
          const circles = [];
          for (let c = -1; c <= 1; c++) {
            const sideA = e.yaw + PI / 2;
            const cx = e.pos.x + S(sideA) * c * 1.9 - S(e.yaw) * 0.9;
            const cz = e.pos.z + C(sideA) * c * 1.9 - C(e.yaw) * 0.9;
            const cm = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.05, 22), glowMat(0xd46bff, 0.9));
            cm.position.set(cx, e.y + 2.1 + Math.abs(c) * 0.35, cz);
            cm.lookAt(P.pos.x, P.pos.y + 1.2, P.pos.z);
            world.add(cm);
            circles.push(cm);
          }
          hint('MƯA KIẾM MA THUẬT! Dựng Cột Đá [C→E] chặn hoặc vung Kiếm [Chuột Trái] chém bật từng mũi tên pha lê!', 2.8);
          yield 0.65;
          e.channeling = false;
          e.chargeStrength = 0;
          for (let wave = 0; wave < 3 && !e.stag; wave++) {
            for (const cm of circles) {
              const start = cm.position.clone();
              const dir = V(P.pos.x - start.x, P.pos.y + 1.15 - start.y, P.pos.z - start.z).normalize();
              SND.orb();
              spawnProj({
                kind: 'crystal_arrow',
                pos: start,
                vel: dir.multiplyScalar(23),
                dmg: 14,
                parry: true,
                deflectable: true,
                life: 2.6,
              });
            }
            yield 0.36;
          }
          for (const cm of circles) world.remove(cm);

          // 5) Đảo Ngược Không Gian (5s: flips A <-> D + gentle camera roll unless comfort mode is on!)
          if (cycle % 2 === 1 && !e.stag) {
            e.pose = 'snap';
            play('morgana_blink', { pos: e.pos, rate: 0.72, vol: 1.1 });
            G.invertT = 5.0;
            $('v-invert').style.opacity = 0.88;
            hint('ĐẢO NGƯỢC KHÔNG GIAN (5s)! Phím di chuyển Trái ↔ Phải (A ↔ D) bị đảo ngược!', 3.2);
          }
          e.pose = 'idle';
          yield 1.05;
        }
      },
    });
    G.boss = boss;
    say('VÙNG 4 · THÁP ĐỒNG HỒ NGƯỢC & RỪNG PHA LÊ', '00:00 Đêm Trăng Máu — Trọng lực nhẹ! Tìm bản thể thật có bóng đổ, chém bật Mưa Kiếm & tránh ô sàn phát nổ!', 4.2);
  }

  // ================= VÙNG 5: LÂU ĐÀI HẮC ÁM & NGAI VÀNG ĐỔ NÁT (NHẬT THỰC) — MALAKOR =================
  function malakorStage() {
    G.R = 22;
    // Total Solar Eclipse twilight + crisp high-contrast front key so black armor & sword glint pop!
    mood(0x131724, 0x191f30, 18, 72, 0xd8e4ff, 2.35, [12, 22, 18], 0x7c8eb8, 0x1e1a28, 1.35, 0xff4c64);

    // Total Solar Eclipse overhead (black sun disc + fiery corona ring)
    const eclipseGrp = grp(world, 0, 26, -34);
    const ecBlack = new THREE.Mesh(
      new THREE.CircleGeometry(4.4, 32),
      new THREE.MeshBasicMaterial({ color: 0x050508, fog: false })
    );
    const ecCorona = new THREE.Mesh(new THREE.RingGeometry(4.35, 5.9, 36), glowMat(0xff9248, 0.92));
    const ecOuter = new THREE.Mesh(new THREE.RingGeometry(5.6, 8.8, 36), glowMat(0xff3b52, 0.35));
    ecCorona.position.z = -0.15;
    ecOuter.position.z = -0.3;
    eclipseGrp.add(ecBlack, ecCorona, ecOuter);
    eclipseGrp.lookAt(0, 2, 0);

    // Ruined Marble Throne Hall group (dissolves during <35% HP Domain Expansion!)
    const hallGrp = grp(world);
    const hallFloor = makeGround(24, 0x323644, { r: 0.45, m: 0.25 });
    hallFloor.parent.remove(hallFloor);
    hallGrp.add(hallFloor);
    // Marble floor inlay lines
    for (let i = -3; i <= 3; i++) {
      box(hallGrp, 0.16, 0.04, 42, 0x5c637a, i * 5.2, 0.02, 0, { r: 0.3, m: 0.4 });
    }
    // Broken Marble Columns & Tall Gothic Stained-Glass Windows
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1;
      const idx = i % 4;
      const cz = -14 + idx * 9.5;
      const cx = side * 15.5;
      const h = idx === 1 ? 4.4 : 9.6;
      cyl(hallGrp, 0.95, 1.05, h, 10, 0x6c7286, cx, h / 2, cz, { r: 0.65, m: 0.2 });
      // Gothic stained glass behind columns
      const win = box(hallGrp, 0.25, 10.5, 4.2, 0x241222, side * 21.5, 6.2, cz, {
        e: idx % 2 === 0 ? 0xff4258 : 0xff9a3c,
        g: 0.85,
      });
      win.castShadow = false;
    }
    // Elevated Ruined Throne & Stairs at -Z
    box(hallGrp, 10.5, 0.6, 6.2, 0x454a5c, 0, 0.3, -18.5, { r: 0.6 });
    box(hallGrp, 8.8, 0.45, 1.4, 0x52586e, 0, 0.22, -14.8, { r: 0.65 });
    box(hallGrp, 3.2, 5.2, 1.6, 0x1e202c, 0, 3.1, -19.8, { r: 0.45, m: 0.55 }); // Obsidian throne

    // Hidden Domain Expansion Infinite Black Mirror Water Expanse (<35% HP!)
    const domainGrp = grp(world);
    domainGrp.visible = false;
    const mirrorWater = new THREE.Mesh(
      new THREE.CircleGeometry(95, 48),
      new THREE.MeshStandardMaterial({ color: 0x0a0d16, roughness: 0.06, metalness: 0.88 })
    );
    mirrorWater.rotation.x = -PI / 2;
    mirrorWater.position.y = 0.01;
    // Reflected Solar Eclipse shimmering directly on the dark water floor!
    const refBlack = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32), new THREE.MeshBasicMaterial({ color: 0x030306 }));
    refBlack.rotation.x = -PI / 2;
    refBlack.position.set(0, 0.025, -8);
    const refCorona = new THREE.Mesh(new THREE.RingGeometry(5.15, 7.2, 36), glowMat(0xff6b38, 0.62));
    refCorona.rotation.x = -PI / 2;
    refCorona.position.set(0, 0.022, -8);
    domainGrp.add(mirrorWater, refBlack, refCorona);
    addMotes(isSoftwareGl ? 55 : 130, 0xff7082, 22, 10);

    // Malakor Rig: Dark Plate Armor, Crimson Cape, Silver Trim, Greatsword, Magic Absorb Shield Dome, Scabbard Glint Star
    const kh = buildHumanoid({
      skin: 0x464a5c,
      c1: 0x262d42,
      c2: 0x1a1f2e,
      belt: 0xe6b858,
      pad: 0x626e8e,
      cape: 0x8c182c,
      eye: 0xff3b58,
      eyeGlow: true,
      scale: 1.32,
      metal: 0.65,
    });
    makeSwordMesh(kh.handR, 2.05, 0xff4c68, 0xf0c264, 1.45);
    // Magic Absorption Shield visual dome
    const shieldDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 16, 12),
      glowMat(0xc255ff, 0.38)
    );
    shieldDome.position.set(0, 1.15, 0);
    shieldDome.visible = false;
    kh.g.add(shieldDome);
    // Flash-Step Scabbard Glint cross-flare
    const glintGrp = grp(kh.body, 0.15, 0.35, 0.55);
    const glH = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.18), glowMat(0xffffff, 0.95));
    const glV = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1.6), glowMat(0xffd068, 0.95));
    glintGrp.add(glH, glV);
    glintGrp.visible = false;

    const boss = spawnFoe({
      name: 'Malakor, Đại Tướng Ma Nhân',
      h: kh,
      pos: V(0, 0, -10.5),
      r: 0.9,
      hp: 760,
      maxPoise: 105,
      isMalakor: true,
      magicShieldT: 0,
      domainOn: false,
      tickVisual(e) {
        shieldDome.visible = (e.magicShieldT || 0) > 0;
        if (shieldDome.visible) shieldDome.rotation.y += 0.05;
        if (glintGrp.visible) glintGrp.lookAt(cam.position);
      },
      onDie(e) {
        killFoe(e);
        clearStage();
      },
      *ai(e) {
        yield 0.85;
        while (true) {
          // <35% HP: DOMAIN EXPANSION — Infinite Black Mirror Water reflecting the Eclipse!
          if (!e.domainOn && e.hp < e.max * 0.35) {
            e.domainOn = true;
            hallGrp.visible = false;
            domainGrp.visible = true;
            mood(0x070912, 0x0b0e1c, 22, 85, 0xffd0b0, 2.2, [10, 20, 18], 0x5c6896, 0x0a0d16, 1.1, 0xff3b58);
            G.shake = 0.72;
            play('malakor_flashstep', { pos: e.pos, rate: 0.75, vol: 1.2 });
            ringFx(e.pos, 0xff3b58, 1.0, 28, 0.85);
            say('MỞ LÃNH ĐỊA · MẶT NƯỚC NHẬT THỰC', 'Ngai vàng tan biến vào biển gương đen vô tận! Malakor đạt tốc độ tối đa!', 3.6);
            yield 0.8;
          }

          // ADAPTIVE AI 1: Player used >2 consecutive spells -> Raise Magic Absorption Shield!
          if (G.malakorMagicStreak >= 3 && e.magicShieldT <= 0) {
            G.malakorMagicStreak = 0;
            e.magicShieldT = 6.5;
            e.pose = 'guard';
            SND.guard();
            ringFx(e.pos, 0xc255ff, 0.6, 4.5, 0.45);
            hint('AI THÍCH ỨNG: Malakor dựng Khiên Hấp Thụ Phép (6.5s)! Chuyển sang Kiếm/Cung đánh vật lý!', 3.0);
            yield 0.55;
          }

          // ADAPTIVE AI 2: Player spams passive Parry -> Red Unblockable Guard-Breaker (MUST DASH!)
          if (G.malakorGuardStreak >= 2) {
            G.malakorGuardStreak = 0;
            for (let t = 0; t < 0.75 && dist2D(e.pos, P.pos) > 3.6; t += e.dt) {
              moveTo(e, P.pos, e.domainOn ? 12.5 : 9.8, 3.2);
              yield 0;
            }
            e.sp = 0;
            e.pose = 'chop0';
            e.chargeColor = 0xff1830;
            e.chargeStrength = 1.5;
            spawnPop(V(e.pos.x, 3.0, e.pos.z), 'ĐÒN PHÁ GIÁP ĐỎ! DASH!', '#ff3b58', true);
            hint('AI THÍCH ỨNG: Đòn Phá Giáp Đỏ KHÔNG THỂ PARRY! Bấm [Shift] Dash né ngang ngay!', 2.4);
            yield e.domainOn ? 0.48 : 0.6;
            e.pose = 'chop1';
            e.chargeStrength = 0;
            SND.swing(2);
            slashArc(e.pos, e.yaw, 0xff1830, 4.6, 0.4, 1, 1.4);
            if (inMeleeArc(e, 4.8, 2.2)) {
              hurtPlayer(30, e.pos, { unblockable: true, kb: 13 });
            }
            yield e.domainOn ? 0.45 : 0.75;
            e.pose = 'idle';
            continue;
          }

          const roll = Math.random();
          if (roll < 0.48) {
            // TỐC BIẾN (FLASH STEP): Vanish -> appear 1.6m in front of player's face with scabbard glint -> horizontal Parryable slash!
            play('malakor_flashstep', { pos: e.pos });
            burst(V(e.pos.x, 1.4, e.pos.z), 24, [0xff3b58, 0xffffff], { v: 7, l: 0.35 });
            e.g.visible = false;
            yield e.domainOn ? 0.16 : 0.24;
            const fwdX = -S(P.yaw), fwdZ = -C(P.yaw);
            e.pos.set(
              clamp(P.pos.x + fwdX * 1.85, -20, 20),
              0,
              clamp(P.pos.z + fwdZ * 1.85, -20, 20)
            );
            e.yaw = yawTo(e.pos, P.pos);
            e.g.visible = true;
            e.pose = 'side0';
            glintGrp.visible = true;
            e.chargeColor = 0xffffff;
            e.chargeStrength = 1.4;
            SND.armorClink();
            hint('TỐC BIẾN! Chớp ánh kiếm trước mặt — Chuột Phải [Parry] ngay!', 1.8);
            yield e.domainOn ? 0.32 : 0.42;
            glintGrp.visible = false;
            e.pose = 'side1';
            e.chargeStrength = 0;
            SND.swing(2);
            slashArc(e.pos, e.yaw, 0xff3b58, 4.2, 0.08, 1, 1.45);
            if (inMeleeArc(e, 4.3, 2.5)) {
              const r = hurtPlayer(26, e.pos, { parry: true, kb: 10 });
              if (r === 'phan') {
                hurtFoe(e, G.cfg.atk * 1.35, V(e.pos.x, 1.9, e.pos.z), { poise: 55, isParryCounter: true });
                redo(e, stagger(e, 2.2, 'Phản đòn Tốc Biến hoàn hảo! Malakor loạng choạng!'));
                return;
              }
            }
            yield e.domainOn ? 0.45 : 0.72;
          } else {
            // KIẾM KHÍ HẮC ÁM: Criss-crossing horizontal & diagonal black-crimson waves with gaps to Dash through!
            e.pose = 'side0';
            e.chargeColor = 0xff3b58;
            e.chargeStrength = 1.2;
            yield 0.42;
            const tilts = [0, 0.68, -0.68];
            const offsets = [-0.22, 0.22, 0];
            for (let k = 0; k < (e.domainOn ? 3 : 2); k++) {
              e.pose = k % 2 === 0 ? 'side1' : 'back1';
              SND.slashWave();
              const a = yawTo(e.pos, P.pos) + offsets[k];
              spawnProj({
                kind: 'dark_wave',
                pos: V(e.pos.x, 1.4, e.pos.z),
                vel: V(S(a) * 20, 0, C(a) * 20),
                tilt: tilts[k],
                dmg: 22,
                parry: true,
                life: 2.2,
              });
              yield e.domainOn ? 0.24 : 0.34;
            }
            e.chargeStrength = 0;
            yield e.domainOn ? 0.42 : 0.75;
          }
          e.pose = 'idle';
        }
      },
    });
    G.boss = boss;
    say('VÙNG 5 · LÂU ĐÀI HẮC ÁM & NGAI VÀNG ĐỔ NÁT', 'Nhật Thực Toàn Phần — Đấu kiếm 1v1! Malakor học thói quen dùng phép & Parry của bạn!', 4.2);
  }

  // ================= VÙNG 6: ĐỈNH THÁP HƯ VÔ & TINH CẦU VỠ (00:00 VÔ CỰC) — VAELOR =================
  function vaelorStage() {
    G.R = 22;
    G.noWalls = true; // NO invisible walls! Falling off edge -> -22 HP & warp back!
    // Cosmic twilight + bright celestial front-3/4 key light so Vaelor, white marble & Time Gears gleam!
    mood(0x0b0e20, 0x10142e, 24, 96, 0xfff0cc, 2.4, [14, 24, 20], 0x9aa8e8, 0x1a1e38, 1.4, 0x74e8ff);

    // Fractured Cosmic Galaxy Sky: Shattered Planet Fragments + Nebula Ring + 3 Colossal Counter-Rotating Time Gears!
    const nebRing = new THREE.Mesh(new THREE.TorusGeometry(42, 1.1, 8, 48), glowMat(0x6e88ff, 0.38));
    nebRing.position.set(0, 18, -32);
    nebRing.rotation.set(1.15, 0.3, 0.4);
    world.add(nebRing);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 2 * PI;
      const frag = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rand(1.8, 4.2), 0),
        mat(0x2e3558, { r: 0.72, e: 0x5c72cc, g: 0.35 })
      );
      frag.position.set(S(a) * 38, rand(10, 26), C(a) * 38 - 10);
      world.add(frag);
    }

    function makeTimeGear(radius, teeth, color, x, y, z, rotSpeed) {
      const gg = grp(world, x, y, z);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.08, 8, 32), mat(color, { r: 0.28, m: 0.82, e: color, g: 0.38 }));
      const hub = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.35, radius * 0.06, 6, 18), mat(color, { r: 0.3, m: 0.8 }));
      gg.add(rim, hub);
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * 2 * PI;
        const t = box(gg, radius * 0.14, radius * 0.22, radius * 0.12, color, C(a) * (radius * 1.08), S(a) * (radius * 1.08), 0, {
          m: 0.8,
          r: 0.28,
          e: color,
          g: 0.3,
        });
        t.rotation.z = a - PI / 2;
        t.castShadow = false;
      }
      for (let s = 0; s < 4; s++) {
        const sp = box(gg, radius * 1.85, radius * 0.09, radius * 0.09, color, 0, 0, 0, { m: 0.8, r: 0.3 });
        sp.rotation.z = (s * PI) / 4;
        sp.castShadow = false;
      }
      amb.push((t) => {
        gg.rotation.z = t * rotSpeed;
      });
      return gg;
    }
    makeTimeGear(14, 14, 0xe8c468, 0, 14, -42, 0.16);
    makeTimeGear(9.5, 10, 0x9cb4ff, -18, 9, -36, -0.26);
    makeTimeGear(8.5, 10, 0xd8a8ff, 18, 17, -38, -0.22);
    addMotes(isSoftwareGl ? 65 : 150, 0xffe49c, 26, 14);

    // Reflective White Marble Floating Floor (NO walls! Splits into 7 platforms in Phase 2!)
    const solidFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(22, 21.4, 0.65, 48),
      new THREE.MeshStandardMaterial({ color: 0xe6eaf4, roughness: 0.14, metalness: 0.38 })
    );
    solidFloor.position.y = -0.32;
    const floorTrim = new THREE.Mesh(new THREE.TorusGeometry(21.9, 0.16, 8, 48), glowMat(0xffe49c, 0.82));
    floorTrim.rotation.x = PI / 2;
    floorTrim.position.y = 0.03;
    const floorGrp = grp(world);
    floorGrp.add(solidFloor, floorTrim);

    // Phase 2: 7 Floating Marble Platforms (1 center + 6 outer spaced 3.5-4.5m apart!)
    const platContainer = grp(world);
    platContainer.visible = false;
    function activateSevenPlatforms() {
      if (G.platforms.length > 0) return;
      floorGrp.visible = false;
      platContainer.visible = true;
      const defs = [{ x: 0, z: 0, r: 5.4, core: true }];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 2 * PI;
        defs.push({ x: S(a) * 13.0, z: C(a) * 13.0, r: 4.3, core: false });
      }
      for (const d of defs) {
        const pg = grp(platContainer, d.x, 0, d.z);
        const slab = new THREE.Mesh(
          new THREE.CylinderGeometry(d.r, d.r * 0.92, 0.7, 24),
          new THREE.MeshStandardMaterial({ color: 0xe8edf7, roughness: 0.16, metalness: 0.35 })
        );
        slab.position.y = -0.35;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.12, 6, 28), glowMat(d.core ? 0xffe484 : 0x6ce8ff, 0.82));
        rim.rotation.x = PI / 2;
        rim.position.y = 0.02;
        pg.add(slab, rim);
        G.platforms.push({ g: pg, x: d.x, z: d.z, r: d.r, core: d.core, intact: true });
      }
      // Pull player safely onto nearest platform if currently over a void gap
      if (getGroundFloorY(P.pos.x, P.pos.z) < -50) {
        P.pos.set(0, 0.2, 4.2);
      }
      G.shake = 0.75;
      SND.earthBreak();
    }

    // Build Vaelor Rig: White Porcelain Mask, Violet Eyes, 6 Dorsal Black Halo Rings (Thấu Thị), 3m Ma Kiếm Vô Cực, Phase 3 Fallen Angel Wings
    const vh = buildHumanoid({
      skin: 0xf4ece4,
      c1: 0xe6e0d4,
      c2: 0x262a42,
      belt: 0xf0c264,
      pad: 0xf5d078,
      cape: 0x2c3468,
      hair: 0xffffff,
      long: true,
      eye: 0xc26bff,
      eyeGlow: true,
      scale: 1.42,
      metal: 0.45,
    });
    // White Porcelain Mask (splits/vanishes in Phase 2!)
    const maskMesh = box(vh.j.head, 0.54, 0.52, 0.08, 0xf8f9fc, 0, 0.27, 0.25, { r: 0.2, m: 0.15 });
    // 3m Ma Kiếm Vô Cực (drawn in Phase 2!)
    const infSword = makeSwordMesh(vh.handR, 3.0, 0x2a1442, 0xf0c264, 1.6);
    infSword.visible = false;
    // 6 Black Dorsal Halo Rings (Thấu Thị — light up when analyzing repeated attack types!)
    const haloGrp = grp(vh.body, 0, 0.65, -0.55);
    const haloMats = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI;
      const hm = new THREE.MeshStandardMaterial({
        color: 0x161422,
        emissive: 0x9c6bff,
        emissiveIntensity: 0.6,
        roughness: 0.25,
        metalness: 0.7,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 18), hm);
      ring.position.set(S(a) * 1.15, C(a) * 1.15 + 0.15, 0);
      haloGrp.add(ring);
      haloMats.push(hm);
    }
    // Phase 3 Fallen Angel Energy Wings (6 huge glowing blades)
    const angelWings = grp(vh.body, 0, 0.55, -0.4);
    angelWings.visible = false;
    for (const s of [-1, 1]) {
      for (let w = 0; w < 3; w++) {
        const wb = new THREE.Mesh(
          new THREE.BoxGeometry(3.4 - w * 0.45, 0.26, 0.08),
          glowMat(w === 0 ? 0xffe484 : 0xb884ff, 0.85)
        );
        wb.position.set(s * (1.85 - w * 0.18), 0.75 - w * 0.55, -0.15);
        wb.rotation.z = s * (0.45 - w * 0.38);
        angelWings.add(wb);
      }
    }

    function spawnSpatialTear() {
      const yaw = rand(0, PI);
      const cx = P.pos.x + rand(-2.5, 2.5);
      const cz = P.pos.z + rand(-2.5, 2.5);
      const len = 11.0;
      const dx = S(yaw) * (len / 2), dz = C(yaw) * (len / 2);
      const g = grp(world, cx, 1.35, cz);
      g.rotation.y = yaw;
      const lineMat = glowMat(0xb874ff, 0.78);
      const slashBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.55, len), lineMat);
      const coreBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, len), new THREE.MeshBasicMaterial({ color: 0x05020a }));
      g.add(slashBar, coreBar);
      G.spatialTears.push({
        g,
        lineMat,
        center: V(cx, 1.35, cz),
        a: V(cx - dx, 0, cz - dz),
        b: V(cx + dx, 0, cz + dz),
        t: 0,
        dur: 1.5,
      });
    }

    const boss = spawnFoe({
      name: 'Vaelor, Ma Vương Khởi Nguyên',
      h: vh,
      pos: V(0, 0, -11),
      y: 1.4,
      r: 0.95,
      hp: 940,
      maxPoise: 120,
      isVaelor: true,
      phase: 1,
      haloFlash: 0,
      tickVisual(e, dt) {
        if (!e.stag) {
          const baseY = e.phase === 1 ? 1.45 : e.phase === 3 ? 2.1 : 0.75;
          e.y = baseY + S(G.time * 2.5) * 0.25;
        }
        haloGrp.rotation.z += dt * (e.haloFlash > 0 ? 3.5 : 0.65);
        const anyImm = Object.values(G.vaelorImmune).some((v) => v > 0);
        for (const hm of haloMats) {
          hm.emissiveIntensity = e.haloFlash > 0 ? 3.2 : anyImm ? 1.7 : 0.55;
        }
        if (angelWings.visible) {
          angelWings.rotation.z = S(G.time * 4.0) * 0.08;
        }
      },
      onHurt(e) {
        // Trigger Final Clash QTE as soon as HP <= 5%!
        if (!e.clashed && e.hp <= e.max * 0.05) {
          e.clashed = true;
          e.hp = Math.max(1, Math.round(e.max * 0.05));
          e.inv = true;
          startFinalClash(e);
        }
      },
      onDie(e) {
        if (!e.clashed) {
          e.clashed = true;
          e.hp = 1;
          e.inv = true;
          startFinalClash(e);
        } else {
          killFoe(e);
          clearStage();
        }
      },
      *ai(e) {
        yield 1.0;
        while (true) {
          // PHASE 2 TRANSITION (<60% HP): Mask Shatters + 7 Floating Marble Platforms + 3m Ma Kiếm Vô Cực!
          if (e.phase === 1 && e.hp < e.max * 0.6) {
            e.phase = 2;
            maskMesh.visible = false;
            infSword.visible = true;
            burst(V(e.pos.x, e.y + 2.4, e.pos.z), 42, [0xffffff, 0xc26bff, 0xffe484], { v: 8, l: 0.7 });
            activateSevenPlatforms();
            say('GIAI ĐOẠN 2 · MẶT NẠ VỠ & 7 BỆ ĐÁ NỔI', 'Vaelor rút Ma Kiếm Vô Cực 3m! Dùng Phong [X→E] nhảy x3 & Dash vượt khoảng trống!', 3.8);
            yield 0.9;
          }

          // PHASE 3 TRANSITION (<25% HP): Absorbs 6 Halo Rings -> Fallen Angel Wings!
          if (e.phase === 2 && e.hp < e.max * 0.25) {
            e.phase = 3;
            haloGrp.visible = false;
            angelWings.visible = true;
            burst(V(e.pos.x, e.y + 2.0, e.pos.z), 80, [0xffe484, 0xc26bff, 0xffffff], { v: 11, l: 0.9 });
            ringFx(e.pos, 0xffe484, 1.0, 22, 0.75);
            say('GIAI ĐOẠN 3 · THIÊN THẦN SA NGÃ', 'Vaelor hấp thụ 6 Vòng Đen bung cánh năng lượng! Các bệ đá ngoài rìa bắt đầu sụp đổ!', 3.8);
            yield 0.85;
          }

          if (e.phase === 1) {
            // PHASE 1: Calm levitation -> Gravity Crush OR Summon Old Boss Weapons
            if (Math.random() < 0.45) {
              e.pose = 'cast';
              e.channeling = true;
              e.chargeColor = 0xff3b58;
              e.chargeStrength = 1.25;
              P.gravCrushT = 3.2;
              G.shake = 0.45;
              hint('TRỌNG LỰC NGHIỀN NÁT (-70% tốc độ)! Dùng Cột Đá Thổ [C→E] hoặc Tâm Nhãn [F] phá ngay!', 3.0);
              yield 1.4;
              e.channeling = false;
              e.chargeStrength = 0;
            } else {
              // Summon Old Boss Weapons from golden-crimson portals (Parry / Sword-Deflectable!)
              e.pose = 'cast';
              hint('TRIỆU HỒI VŨ KHÍ BOSS CŨ! Chuột Phải [Parry] hoặc chém bật vũ khí bay tới!', 2.6);
              for (let k = 0; k < 3; k++) {
                const a = yawTo(e.pos, P.pos) + (k - 1) * 0.45;
                const sp = V(e.pos.x + S(a + PI / 2) * (k - 1) * 2.2, e.y + 1.8, e.pos.z + C(a + PI / 2) * (k - 1) * 2.2);
                const dir = V(P.pos.x - sp.x, P.pos.y + 1.15 - sp.y, P.pos.z - sp.z).normalize();
                SND.swing(k % 3);
                spawnProj({
                  kind: 'boss_weapon',
                  pos: sp,
                  vel: dir.multiplyScalar(21),
                  color: [0xff6a28, 0xd06bff, 0xff3b58][k],
                  dmg: 22,
                  parry: true,
                  deflectable: true,
                  life: 2.6,
                });
                yield 0.34;
              }
            }
            e.pose = 'idle';
            yield 0.9;
          } else {
            // PHASE 2 & 3: Spatial Tears + 3s Monochrome Time Stop (5 spears from behind) + Phase 3 Platform Collapse
            const roll = Math.random();
            if (roll < 0.42) {
              // (a) Nhát Chém Cắt Không Gian (erupts after 1.5s)
              e.pose = 'side0';
              yield 0.35;
              e.pose = 'side1';
              SND.slashWave();
              spawnSpatialTear();
              if (e.phase === 3) spawnSpatialTear();
              hint('NHÁT CHÉM CẮT KHÔNG GIAN! Vệt rách đen nổ sau 1.5s — Dash song song né khỏi đường cắt!', 2.6);
              yield 1.25;
            } else if (roll < 0.78) {
              // (b) NGƯNG ĐỌNG THỜI GIAN (3s): Monochrome + Audio mute dip + Teleport behind player + 5 Void Spears + 0.5s reaction window!
              e.pose = 'snap';
              play('vaelor_timestop', { pos: e.pos, vol: 1.2 });
              G.timeStopDip = 3.0;
              P.froze = 2.5; // 2.5s frozen + 0.5s reaction window before spears fly!
              $('v-time').style.opacity = 1;
              hint('NGƯNG ĐỌNG THỜI GIAN (3s)! Vaelor dịch chuyển ra SAU LƯNG — chuẩn bị xoay người Parry / dựng Cột Thổ!', 3.2);
              yield 0.8;
              // Teleport behind player's back
              const backX = S(P.yaw), backZ = C(P.yaw);
              e.pos.set(clamp(P.pos.x + backX * 4.8, -16, 16), 0, clamp(P.pos.z + backZ * 4.8, -16, 16));
              e.yaw = yawTo(e.pos, P.pos);
              G.dirWarn.back = 2.2;
              // Visually aim 5 spears behind player
              const spears = [];
              for (let s = -2; s <= 2; s++) {
                const sideA = e.yaw + PI / 2;
                const spPos = V(e.pos.x + S(sideA) * s * 0.9, e.y + 1.5 + Math.abs(s) * 0.2, e.pos.z + C(sideA) * s * 0.9);
                const preview = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.9, 6), glowMat(0xb89cff, 0.95));
                preview.position.copy(spPos);
                preview.lookAt(P.pos.x, P.pos.y + 1.2, P.pos.z);
                preview.rotateX(PI / 2);
                world.add(preview);
                spears.push({ mesh: preview, pos: spPos });
              }
              yield 1.7;
              $('v-time').style.opacity = 0;
              // 0.5s thrilling reaction window after player unfreezes!
              yield 0.5;
              for (const sp of spears) {
                world.remove(sp.mesh);
                const dir = V(P.pos.x - sp.pos.x, P.pos.y + 1.15 - sp.pos.y, P.pos.z - sp.pos.z).normalize();
                spawnProj({
                  kind: 'void_spear',
                  pos: sp.pos,
                  vel: dir.multiplyScalar(25),
                  dmg: 18,
                  parry: true,
                  life: 2.2,
                });
              }
              SND.bolt();
              yield 0.9;
            } else {
              // Phase 3: Meteor + Black Lightning collapse an outer platform!
              if (e.phase === 3) {
                const outer = G.platforms.filter((pl) => !pl.core && pl.intact);
                if (outer.length > 1) {
                  const targetPl = pick(outer);
                  targetPl.intact = false;
                  SND.earthBreak();
                  burst(V(targetPl.x, 0.4, targetPl.z), 48, [0xe8edf7, 0xb884ff, 0xff5a18], { v: 9, r: 2.5, l: 0.9 });
                  platContainer.remove(targetPl.g);
                  hint('Một bệ đá ngoài rìa vừa sụp xuống Hư Không! Di chuyển về bệ trung tâm!', 2.6);
                }
                for (let m = 0; m < 3; m++) {
                  const mx = P.pos.x + rand(-4, 4), mz = P.pos.z + rand(-4, 4);
                  spawnProj({
                    kind: 'meteor',
                    pos: V(mx, 22, mz),
                    vel: V(0, -19, 0),
                    dmg: 24,
                    splashR: 3.4,
                    life: 1.9,
                  });
                }
              }
              // 3m Ma Kiếm Vô Cực close-range sweeping slash
              e.pose = 'chop0';
              e.chargeColor = 0xffe484;
              e.chargeStrength = 1.2;
              yield 0.48;
              e.pose = 'chop1';
              e.chargeStrength = 0;
              SND.swing(2);
              slashArc(e.pos, e.yaw, 0xc26bff, 5.2, 0.2, 1, 1.5);
              if (inMeleeArc(e, 5.4, 2.2)) {
                const r = hurtPlayer(28, e.pos, { parry: true, kb: 11 });
                if (r === 'phan') {
                  hurtFoe(e, G.cfg.atk * 1.2, V(e.pos.x, 2.0, e.pos.z), { poise: 45, isParryCounter: true });
                }
              }
              yield 0.7;
            }
            e.pose = 'idle';
          }
        }
      },
    });
    G.boss = boss;
    say('VÙNG 6 · ĐỈNH THÁP HƯ VÔ & TINH CẦU VỠ', '00:00 Vô Cực — Thánh Kiếm Tri Thức đã thức tỉnh! Xoay vòng vũ khí/nguyên tố để phá Thấu Thị (6 Vòng Đen)!', 4.4);
  }

  let clashState = null;
  function startFinalClash(boss) {
    G.mode = 'clash';
    P.gravCrushT = 0;
    $('v-gravity').style.opacity = 0;
    P.weapon = 'sword';
    vmSword.visible = true;
    vmBow.visible = false;
    vmStaff.visible = false;
    updateSwordAppearance();
    G.timeStopDip = 0;
    gl.domElement.classList.remove('bw-stop');
    $('clash').classList.remove('an');
    const snd = play('final_clash_beam', { loop: true, vol: 1.15 });

    // Giant Descending Black Sun overhead + Radiant White-Gold Clash Beam from Thánh Kiếm Tri Thức!
    const blackSun = grp(world, P.pos.x, 10.5, P.pos.z - 13.5);
    const core = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 18), new THREE.MeshBasicMaterial({ color: 0x05020a }));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.3, 8, 32), glowMat(0xb874ff, 0.95));
    const outer = new THREE.Mesh(new THREE.SphereGeometry(3.9, 18, 14), glowMat(0xff4c64, 0.35));
    blackSun.add(core, rim, outer);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.95, 16, 16, 1, true),
      glowMat(0xffe484, 0.72)
    );
    beam.position.set(P.pos.x, 5.2, P.pos.z - 6.8);
    beam.rotation.x = -0.68;
    world.add(beam);

    // Study power scales QTE mash push!
    const powerBonus = clamp((G.cfg.atk + G.cfg.matk) / 700 + G.cfg.legacyRelicCount * 0.012, 0.075, 0.14);
    clashState = { boss, p: 0.45, snd, blackSun, beam, gain: powerBonus };
    say('ĐỌ CHIÊU CUỐI CÙNG · THÁNH KIẾM TRI THỨC!', 'Mặt Trời Đen đang giáng xuống! Nhấn liên tục Chuột Trái / phím J chém ngược xé toạc bầu trời!', 3.2);
  }

  // ================= STAGES REGISTRY & LOADER =================
  const STAGES = [
    {
      name: 'Vùng 1 · Rừng Sương Mù Độc Dược',
      short: 'Rừng Sương Mù Độc Dược',
      boss: 'Goblin Lord & Đội Quân Sát Thủ',
      tag: '02:00 sáng · Hoàn Thiện',
      build: forestStage,
    },
    {
      name: 'Vùng 2 · Đầm Lầy Tử Khí & Phế Tích Đá',
      short: 'Đầm Lầy Tử Khí',
      boss: 'Dorgon, Chiến Thần Ogre',
      tag: '05:30 sáng · Hoàn Thiện',
      build: swampStage,
    },
    {
      name: 'Vùng 3 · Thung Lũng Tàn Tích Cổ Đại',
      short: 'Thung Lũng Tàn Tích',
      boss: 'Ignis, Cổ Long Tro Tàn',
      tag: '17:30 Hoàng Hôn · Đợt 2',
      build: dragonStage,
    },
    {
      name: 'Vùng 4 · Tháp Đồng Hồ Ngược & Rừng Pha Lê',
      short: 'Tháp Đồng Hồ Ngược',
      boss: 'Morgana, Phù Thủy Không Thời Gian',
      tag: '00:00 Trăng Máu · Đợt 2',
      build: morganaStage,
    },
    {
      name: 'Vùng 5 · Lâu Đài Hắc Ám & Ngai Vàng Đổ Nát',
      short: 'Lâu Đài Hắc Ám',
      boss: 'Malakor, Đại Tướng Ma Nhân',
      tag: 'Nhật Thực Toàn Phần · Đợt 2',
      build: malakorStage,
    },
    {
      name: 'Vùng 6 · Đỉnh Tháp Hư Vô & Tinh Cầu Vỡ',
      short: 'Đỉnh Tháp Hư Vô',
      boss: 'Vaelor, Ma Vương Khởi Nguyên',
      tag: '00:00 Vô Cực · True Final Boss',
      build: vaelorStage,
    },
  ];

  function clearWorld() {
    stopLoops();
    if (clashState) {
      clashState.snd?.stop();
      clashState = null;
    }
    $('clash').classList.add('an');
    fxs.forEach(dropFx);
    fxs = [];
    for (const pop of G.pops) pop.el.remove();
    G.pops = [];
    scene.remove(world);
    world = grp(scene);
    timers = [];
    amb = [];
    G.enemies = [];
    G.pillars = [];
    G.earthPillars = [];
    G.fireWalls = [];
    G.traps = [];
    G.mounds = [];
    G.poisonClouds = [];
    G.projs = [];
    G.orbs = [];
    G.solidMeshes = [];
    G.platforms = [];
    G.spatialTears = [];
    G.sunDir = null;
    G.gravScale = 1.0;
    G.noWalls = false;
    G.boss = null;
    G.mysticT = 0;
    G.mysticCd = 0;
    G.mudAlpha = 0;
    G.poisonAlpha = 0;
    G.parryFlash = 0;
    G.ashAlpha = 0;
    G.invertT = 0;
    G.malakorMagicStreak = 0;
    G.malakorGuardStreak = 0;
    G.vaelorLastType = '';
    G.vaelorStreak = 0;
    G.vaelorImmune = {};
    G.timeStopDip = 0;
    G.dirWarn = { left: 0, right: 0, back: 0 };
    gl.domElement.classList.remove('bw-stop');
    if (out && ac) out.gain.setTargetAtTime(0.85, ac.currentTime, 0.08);
    $('v-mystic').style.opacity = 0;
    $('v-poison').style.opacity = 0;
    $('v-hurt').style.opacity = 0;
    $('v-parry').style.opacity = 0;
    $('v-zoom').style.opacity = 0;
    $('v-mud').style.opacity = 0;
    $('v-speed').style.opacity = 0;
    $('v-time').style.opacity = 0;
    $('v-ash').style.opacity = 0;
    $('v-glare').style.opacity = 0;
    $('v-invert').style.opacity = 0;
    $('v-gravity').style.opacity = 0;
    $('v-crystal').style.opacity = 0;
    $('v-dir-left').style.opacity = 0;
    $('v-dir-right').style.opacity = 0;
    $('v-dir-back').style.opacity = 0;
  }

  function loadStage(idx, enterPlay = true) {
    G.stage = clamp(idx, 0, STAGES.length - 1);
    G.selectedStage = G.stage;
    clearWorld();

    // Reset player FPV state cleanly
    P.pos.set(0, 0, 11.5);
    P.lastSafePos.set(0, 0, 11.5);
    P.vy = 0;
    P.onGround = true;
    P.yaw = 0; // Look straight down -Z toward boss!
    P.pitch = 0;
    P.roll = 0;
    P.hp = G.cfg.maxHp;
    P.st = G.cfg.maxStamina;
    P.mp = G.cfg.maxMana;
    P.spirit = 0;
    P.pot = 3;
    P.act = 'idle';
    P.t = 0;
    P.inv = 0;
    P.froze = 0;
    P.rootT = 0;
    P.gravCrushT = 0;
    P.windBuffT = 0;
    P.inSwamp = false;
    P.torchOn = false;
    P.fireRevealT = 0;
    P.exposed = false;
    P.bowDrawing = false;
    P.bowCharge = 0;
    P.bowZoom = false;
    P.rainCd = 0;
    P.castCd = 0;
    P.eHolding = false;
    P.eHoldT = 0;
    P.kb.set(0, 0, 0);
    vmTorch.visible = false;
    torchLight.intensity = 0;
    $('torch-txt').textContent = 'Đuốc Tắt';
    $('torch-hud').style.display = G.stage === 0 ? 'inline-flex' : 'none';
    selectWeapon('sword');
    selectElement(0);
    updateSwordAppearance();

    G.stageTime = 0;
    G.damageTaken = 0;
    G.parries = 0;
    G.weakspotHits = 0;
    G.interrupts = 0;
    G.time = 0;

    STAGES[G.stage].build();
    $('stage-tag').textContent = STAGES[G.stage].name;

    if (enterPlay) {
      G.mode = 'play';
      setStateAttr('playing');
      $('man').classList.add('an');
      $('hud').classList.remove('an');
      vmRig.visible = true;
    } else {
      G.mode = 'menu';
      setStateAttr('title');
      vmRig.visible = false;
    }
  }

  // ================= SIMULATION TICKS =================
  const K = new Set();

  function wishMove() {
    let f = 0, r = 0;
    if (K.has('KeyW') || K.has('ArrowUp')) f += 1;
    if (K.has('KeyS') || K.has('ArrowDown')) f -= 1;
    if (K.has('KeyD') || K.has('ArrowRight')) r += 1;
    if (K.has('KeyA') || K.has('ArrowLeft')) r -= 1;
    if (G.invertT > 0) r = -r; // Stage 4 Morgana Spatial Inversion (A <-> D)
    if (!f && !r) return _v4.set(0, 0, 0);
    const fx = -S(P.yaw), fz = -C(P.yaw);
    const rx = C(P.yaw), rz = -S(P.yaw);
    _v4.set(fx * f + rx * r, 0, fz * f + rz * r).normalize();
    return _v4;
  }

  function keepInsideArenaAndColliders(pos, radius, isPlayer = false) {
    if (!G.noWalls || !isPlayer) {
      const d = Math.hypot(pos.x, pos.z);
      if (d > G.R - radius) {
        const k = (G.R - radius) / d;
        pos.x *= k;
        pos.z *= k;
      }
    }
    const blockers = [...G.pillars, ...G.earthPillars];
    for (const b of blockers) {
      if (b.hp <= 0) continue;
      const dx = pos.x - b.x, dz = pos.z - b.z;
      const dist = Math.hypot(dx, dz);
      const minD = b.r + radius;
      if (dist > 0.001 && dist < minD) {
        pos.x = b.x + (dx / dist) * minD;
        pos.z = b.z + (dz / dist) * minD;
      }
    }
  }

  function getGroundFloorY(x, z) {
    if (G.platforms.length > 0) {
      for (const pl of G.platforms) {
        if (!pl.intact) continue;
        if (Math.hypot(x - pl.x, z - pl.z) <= pl.r) return 0;
      }
      return -99; // Void gap between Stage 6 floating marble platforms!
    }
    if (G.noWalls) {
      return Math.hypot(x, z) <= G.R ? 0 : -99;
    }
    if (G.stage === 1) return P.inSwamp ? 0 : 0.32;
    return 0;
  }

  function tickPlayer(dt) {
    if (P.act === 'dead') return;
    P.inv = Math.max(0, P.inv - dt);
    P.froze = Math.max(0, P.froze - dt);
    P.rootT = Math.max(0, P.rootT - dt);
    P.gravCrushT = Math.max(0, P.gravCrushT - dt);
    P.windBuffT = Math.max(0, P.windBuffT - dt);
    P.fireRevealT = Math.max(0, P.fireRevealT - dt);
    P.comboReset = Math.max(0, P.comboReset - dt);
    P.rainCd = Math.max(0, P.rainCd - dt);
    P.castCd = Math.max(0, P.castCd - dt);

    // Stage 6 Phase 1 Gravity Crush forces camera pitch down & -70% move speed
    if (P.gravCrushT > 0) {
      P.pitch = lerp(P.pitch, -0.52, 1 - Math.exp(-5.5 * dt));
      $('v-gravity').style.opacity = 0.85;
    } else {
      const curG = parseFloat($('v-gravity').style.opacity) || 0;
      if (curG > 0) $('v-gravity').style.opacity = Math.max(0, curG - dt * 3.5);
    }

    // Stage 1 dynamic fog visibility (Torch / Fire extends 15m -> 26m, but exposes position!)
    P.exposed = P.torchOn || P.fireRevealT > 0;
    if (G.stage === 0 && scene.fog) {
      const targetFar = P.exposed ? 26.0 : 15.0;
      scene.fog.far = lerp(scene.fog.far, targetFar, 1 - Math.exp(-5 * dt));
      if (P.torchOn) {
        torchLight.intensity = 36 + S(G.time * 18) * 4 + S(G.time * 31) * 2;
        tFlame.scale.set(1 + S(G.time * 24) * 0.1, 1 + C(G.time * 19) * 0.16, 1);
      }
    }

    // Stage 2 Swamp Slow check (standing off dry mounds -> -40% walk & Dash speed)
    P.inSwamp = false;
    if (G.stage === 1 && P.pos.y < 0.35) {
      let onDry = false;
      for (const m of G.mounds) {
        if (dist2D(P.pos, m) <= m.r) {
          onDry = true;
          break;
        }
      }
      P.inSwamp = !onDry;
    }
    const swampMul = (P.inSwamp ? 0.6 : 1.0) * (P.gravCrushT > 0 ? 0.3 : 1.0);

    // Stamina & Mana Regen
    if (P.stRest > 0) P.stRest -= dt;
    else if (!P.bowZoom) P.st = Math.min(G.cfg.maxStamina, P.st + 28 * dt);

    if (P.mpRest > 0) P.mpRest -= dt;
    else P.mp = Math.min(G.cfg.maxMana, P.mp + (11 + G.cfg.int * 0.14) * dt);

    // Eagle Eye Zoom (Bow RMB) drains Stamina
    if (P.weapon === 'bow' && P.bowZoom) {
      P.st = Math.max(0, P.st - 15 * dt);
      P.stRest = 0.4;
      if (P.st <= 1) P.bowZoom = false;
    }
    $('v-zoom').style.opacity = P.weapon === 'bow' && P.bowZoom ? 0.95 : 0;

    // Bow Draw Charge (0 -> 100% in 0.8s)
    if (P.weapon === 'bow' && P.bowDrawing) {
      P.bowCharge = Math.min(1, P.bowCharge + dt / 0.8);
      $('bow-bar-wrap').classList.add('on');
      $('bow-lbl').textContent = `Lực Cung ${Math.round(P.bowCharge * 100)}%`;
      setBar('bow-bar', P.bowCharge);
    } else {
      $('bow-bar-wrap').classList.remove('on');
    }

    // Element Hold E >= 0.45s -> Fire Wall when Fire selected
    if (P.eHolding) {
      P.eHoldT += dt;
      if (P.element === 0 && !P.eWallFired && P.eHoldT >= 0.45) {
        P.eWallFired = true;
        triggerElement(true);
      }
    }

    // Knockback decay
    if (P.kb.lengthSq() > 0.01) {
      P.pos.addScaledVector(P.kb, dt);
      P.kb.multiplyScalar(Math.exp(-8.5 * dt));
    }

    // Actions & Horizontal Movement
    let speed = 0;
    let targetRoll = G.invertT > 0 && !G.comfortMode ? 0.16 * S(G.time * 2.2) : 0;
    if (P.froze > 0) {
      // Frozen by Vaelor time stop
    } else if (P.act === 'dash') {
      P.t += dt;
      const dashSpd = 17.5 * swampMul;
      P.pos.addScaledVector(P.dashDir, dashSpd * dt);
      speed = dashSpd;
      targetRoll = -P.dashSide * (15 * PI / 180); // Exact 15° camera roll tilt!
      $('v-speed').style.opacity = clamp(1 - P.t / 0.32, 0, 0.92);
      if (P.t >= 0.28) {
        P.act = 'idle';
        $('v-speed').style.opacity = 0;
      }
    } else if (P.act === 'attack') {
      P.t += dt;
      const i = P.combo;
      if (!P.hitDone && P.t >= SW_HIT[i]) {
        P.hitDone = true;
        performSwordHitCheck();
      }
      const w = wishMove();
      if (P.rootT <= 0 && w.lengthSq() > 0.01) {
        speed = 4.4 * swampMul;
        P.pos.addScaledVector(w, speed * dt);
      }
      if (P.t >= SW_DUR[i]) P.act = 'idle';
    } else if (P.act === 'parry') {
      P.t += dt;
      const w = wishMove();
      if (P.rootT <= 0 && w.lengthSq() > 0.01) {
        speed = 3.2 * swampMul;
        P.pos.addScaledVector(w, speed * dt);
      }
      if (P.t >= 0.36) P.act = 'idle';
    } else if (P.act === 'heal') {
      P.t += dt;
      if (!P.healed && P.t >= 0.35) {
        P.healed = true;
        P.hp = Math.min(G.cfg.maxHp, P.hp + Math.round(G.cfg.maxHp * 0.45));
        SND.heal();
        spawnPop(V(P.pos.x, P.pos.y + 1.8, P.pos.z), '+HỒI MÁU', '#5cf0a8', false);
      }
      if (P.t >= 0.65) P.act = 'idle';
    } else {
      const w = wishMove();
      if (P.rootT <= 0 && w.lengthSq() > 0.01) {
        const baseSpd = P.bowDrawing || P.bowZoom ? 4.3 : 7.6;
        speed = baseSpd * swampMul;
        P.pos.addScaledVector(w, speed * dt);
        P.walkDist += speed * dt;
        const stepEvery = P.inSwamp ? 2.0 : 2.5;
        if (P.walkDist > stepEvery && P.onGround) {
          P.walkDist = 0;
          P.inSwamp ? SND.splash() : SND.step();
        }
        // Subtle strafe camera roll
        const rightX = C(P.yaw), rightZ = -S(P.yaw);
        targetRoll += -(w.x * rightX + w.z * rightZ) * 0.028;
      }
    }
    P.sp = speed;

    // Vertical Jump, Low Gravity (Stage 4), & Wall-less Void Floor (Stage 6)
    const floorY = getGroundFloorY(P.pos.x, P.pos.z);
    if (floorY > -50 && P.onGround) {
      P.lastSafePos.set(P.pos.x, floorY, P.pos.z);
    }
    if (P.onGround && floorY < -50) {
      P.onGround = false;
    }
    if (!P.onGround || P.vy > 0) {
      P.pos.y += P.vy * dt;
      P.vy -= 21 * G.gravScale * dt;
      if (floorY > -50 && P.pos.y <= floorY && P.vy <= 0) {
        P.pos.y = floorY;
        P.vy = 0;
        P.onGround = true;
      } else if (P.pos.y < -4.5) {
        // Stage 6 fell into cosmic void -> -22 HP & warp back to nearest intact platform!
        let best = P.lastSafePos;
        if (G.platforms.length > 0) {
          let bestD = 1e9;
          for (const pl of G.platforms) {
            if (!pl.intact) continue;
            const d = Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z);
            if (d < bestD) {
              bestD = d;
              best = V(pl.x, 0, pl.z);
            }
          }
        } else if (G.noWalls) {
          const d = Math.hypot(P.pos.x, P.pos.z) || 1;
          best = V((P.pos.x / d) * (G.R - 3.0), 0, (P.pos.z / d) * (G.R - 3.0));
        }
        P.pos.set(best.x, 0.3, best.z);
        P.vy = 0;
        P.onGround = true;
        P.kb.set(0, 0, 0);
        hurtPlayer(22, null, { sure: true });
        hint('Rơi khỏi rìa Hư Không (-22 HP)! Đã dịch chuyển về bệ đá gần nhất.', 2.2);
      }
    } else if (G.stage === 1) {
      P.pos.y = lerp(P.pos.y, P.inSwamp ? 0 : 0.32, 1 - Math.exp(-14 * dt));
    }

    keepInsideArenaAndColliders(P.pos, 0.52, true);

    // Smooth camera roll tilt
    P.roll = lerp(P.roll, targetRoll, 1 - Math.exp(-14 * dt));

    // Animate Two-Hand FPV Viewmodel Rig
    const bob = P.onGround ? clamp(speed / 7.5) : 0;
    const bobX = S(G.time * 9.5) * 0.018 * bob;
    const bobY = Math.abs(C(G.time * 9.5)) * 0.022 * bob;
    P.swayX = lerp(P.swayX, 0, 1 - Math.exp(-10 * dt));
    P.swayY = lerp(P.swayY, 0, 1 - Math.exp(-10 * dt));
    vmRig.position.set(bobX + P.swayX * 0.04, -0.24 - bobY + P.swayY * 0.04, -0.46);

    // Rotating left-hand elemental rune ring
    vmRune.rotation.z += dt * 1.45;
    const runePulse = 0.72 + 0.18 * S(G.time * 4.5);
    vmRuneMat.opacity = P.castCd > 0 ? 1.0 : runePulse;

    // Weapon-specific FPV poses
    if (P.weapon === 'sword') {
      let rx = -0.34, ry = -0.28, rz = 0.24, px = 0.42, py = -0.18, pz = -0.18;
      if (P.act === 'parry') {
        // Horizontal anime sword block across center!
        px = 0.04; py = 0.02; pz = -0.24;
        rx = 0.08; ry = 0.18; rz = 1.42;
      } else if (P.act === 'attack') {
        const k = clamp(P.t / SW_DUR[P.combo]);
        const swing = S(k * PI);
        if (P.combo === 0) {
          px = lerp(0.46, -0.22, k); py = lerp(0.06, -0.18, k); pz = -0.22;
          rx = 0.35 + swing * 0.85; ry = lerp(-0.6, 0.95, k); rz = lerp(-0.4, 1.15, k);
        } else if (P.combo === 1) {
          px = lerp(-0.2, 0.46, k); py = lerp(-0.14, 0.05, k); pz = -0.22;
          rx = 0.4 + swing * 0.8; ry = lerp(0.95, -0.65, k); rz = lerp(1.15, -0.45, k);
        } else {
          px = 0.14; py = lerp(0.28, -0.24, k); pz = -0.24;
          rx = lerp(-0.45, 1.45, k); ry = 0.05; rz = 0.12;
        }
      }
      const rk = 1 - Math.exp(-22 * dt);
      vmRight.position.lerp(_v1.set(px, py, pz), rk);
      vmSword.rotation.x = lerp(vmSword.rotation.x, rx, rk);
      vmSword.rotation.y = lerp(vmSword.rotation.y, ry, rk);
      vmSword.rotation.z = lerp(vmSword.rotation.z, rz, rk);
      vmLeft.position.lerp(_v2.set(-0.36, -0.02, -0.16), 1 - Math.exp(-12 * dt));
    } else if (P.weapon === 'bow') {
      const pull = P.bowDrawing ? P.bowCharge : 0;
      const rk = 1 - Math.exp(-18 * dt);
      vmLeft.position.lerp(_v1.set(P.bowZoom ? -0.14 : -0.26, P.bowZoom ? 0.02 : -0.06, -0.12), rk);
      vmRight.position.lerp(_v2.set(P.bowZoom ? 0.06 : 0.2, -0.04, -0.04 + pull * 0.24), rk);
      // Pull bowstring & arrow back toward cheek!
      const posAttr = bowString.geometry.attributes.position;
      posAttr.setXYZ(1, 0, 0, 0.14 + pull * 0.36);
      posAttr.needsUpdate = true;
      bowArrow.position.z = -0.08 + pull * 0.34;
    } else {
      // Staff
      const castPush = P.castCd > 0 ? 0.18 : 0;
      vmRight.position.lerp(_v1.set(0.32, -0.1, -0.08 - castPush), 1 - Math.exp(-16 * dt));
      vmLeft.position.lerp(_v2.set(-0.32, -0.1, -0.1 - castPush), 1 - Math.exp(-16 * dt));
      stCore.rotation.y += dt * 3.2;
      stCore.rotation.x += dt * 1.9;
    }
  }

  function tickProjectiles(dt, enemyDt) {
    const targetsAll = getRaycastTargets(true, true);
    const targetsObs = getRaycastTargets(false, true);

    for (let i = G.projs.length - 1; i >= 0; i--) {
      const pr = G.projs[i];
      const stepDt = pr.fromPlayer ? dt : enemyDt;
      pr.t += stepDt;
      if (pr.t >= pr.life) {
        world.remove(pr.g);
        G.projs.splice(i, 1);
        continue;
      }

      pr.prev.copy(pr.pos);
      if (pr.grav) pr.vel.y -= pr.grav * stepDt;
      if (pr.wind) {
        pr.vel.x += G.wind.x * stepDt;
        pr.vel.z += G.wind.z * stepDt;
      }
      pr.pos.addScaledVector(pr.vel, stepDt);
      pr.g.position.copy(pr.pos);
      if (pr.vel.lengthSq() > 0.1) {
        _v1.copy(pr.pos).add(pr.vel);
        pr.g.lookAt(_v1);
      }

      // Swept Segment Raycast (prev -> pos)
      _dir.subVectors(pr.pos, pr.prev);
      const segLen = _dir.length();
      let consumed = false;

      if (segLen > 0.001) {
        _dir.divideScalar(segLen);
        _ray.set(pr.prev, _dir);
        _ray.near = 0;
        _ray.far = segLen;

        if (pr.fromPlayer) {
          const hits = _ray.intersectObjects(targetsAll, false);
          if (hits.length > 0) {
            const hit = hits[0];
            const ud = hit.object.userData;
            if (ud.enemy && !pr.hitSet.has(ud.enemy)) {
              pr.hitSet.add(ud.enemy);
              hurtFoe(ud.enemy, pr.dmg, hit.point, {
                kind: ud.hitKind,
                poise: pr.poise,
                burn: pr.burn,
                root: pr.root,
                isMagic: pr.kind === 'fireball',
                isSword: pr.kind === 'slash_wave',
                attackType: pr.attackType,
              });
              if (pr.kind === 'fireball') {
                burst(hit.point, 26, [0xff6a1a, 0xffe066, 0xff2810], { v: 7, l: 0.45 });
              }
              if (!pr.pierce) consumed = true;
            } else if (!ud.enemy) {
              // Hit solid pillar / earth pillar / tree
              burst(hit.point, 10, [0xa89b88, 0xffffff], { v: 4, l: 0.3 });
              consumed = true;
            }
          }
        } else {
          // Enemy projectile: check obstacles first, then real player capsule proximity
          const obsHits = _ray.intersectObjects(targetsObs, false);
          if (obsHits.length > 0) {
            const ud = obsHits[0].object.userData;
            if (ud.earthPillar) {
              ud.earthPillar.hp -= pr.kind === 'meteor' ? 45 : 26;
              if (ud.earthPillar.hp <= 0) breakEarthPillar(ud.earthPillar);
            }
            if (pr.kind === 'poison_vial') spawnPoisonCloud(obsHits[0].point.x, obsHits[0].point.z);
            else burst(obsHits[0].point, 14, [0xffa060, 0x998878], { v: 5, l: 0.35 });
            consumed = true;
          } else {
            // Closest point on segment prev->pos to player center (P.pos.x, P.pos.y + 1.0, P.pos.z)
            _v2.set(P.pos.x, P.pos.y + 1.0, P.pos.z);
            _v3.subVectors(_v2, pr.prev);
            const projK = clamp(_v3.dot(_dir), 0, segLen);
            _v4.copy(pr.prev).addScaledVector(_dir, projK);
            const hitR =
              pr.kind === 'dark_wave'
                ? 1.45
                : pr.kind === 'air_wave' || pr.kind === 'boss_weapon'
                ? 1.25
                : pr.kind === 'meteor'
                ? 1.55
                : 0.78;
            if (_v4.distanceTo(_v2) < hitR) {
              const res = hurtPlayer(pr.dmg, pr.prev, {
                parry: pr.parry,
                unblockable: pr.unblockable,
                kb: pr.kind === 'meteor' ? 12 : 7,
              });
              if (pr.kind === 'poison_vial') spawnPoisonCloud(P.pos.x, P.pos.z);
              if (res === 'phan' && (pr.kind === 'air_wave' || pr.kind === 'boss_weapon' || pr.kind === 'void_spear')) {
                // Reflect parried wave/weapon/spear back!
                pr.fromPlayer = true;
                pr.attackType = 'sword';
                pr.vel.negate().multiplyScalar(1.35);
                pr.dmg = G.cfg.atk * 1.65;
              } else {
                consumed = true;
              }
            }
          }
        }
      }

      // Ground impact
      if (!consumed && pr.pos.y <= 0.08) {
        if (pr.kind === 'poison_vial') {
          spawnPoisonCloud(pr.pos.x, pr.pos.z);
        } else if (pr.kind === 'fireball') {
          burst(V(pr.pos.x, 0.2, pr.pos.z), 20, [0xff6a1a, 0xffd058], { v: 6, l: 0.45 });
        } else if (pr.kind === 'meteor') {
          SND.slam();
          G.shake = Math.max(G.shake, 0.45);
          const mp = V(pr.pos.x, 0.15, pr.pos.z);
          burst(mp, 42, [0xff5a18, 0xffd04a, 0x3a140e], { v: 9, up: 4, l: 0.75, s: 0.16 });
          ringFx(mp, 0xff5a18, 0.6, pr.splashR || 3.8, 0.5);
          if (dist2D(mp, P.pos) < (pr.splashR || 3.6)) {
            hurtPlayer(pr.dmg, mp, { kb: 10 });
          }
        }
        consumed = true;
      }

      if (consumed) {
        world.remove(pr.g);
        G.projs.splice(i, 1);
      }
    }

    // Morgana Homing Orbs
    for (let i = G.orbs.length - 1; i >= 0; i--) {
      const o = G.orbs[i];
      const stepDt = o.mine ? dt : enemyDt;
      o.t += stepDt;
      const targetPos = o.mine && o.src && !o.src.dead ? o.src.pos : P.pos;
      const aim = yawTo(o.m.position, targetPos);
      o.yaw += clamp(angDiff(aim, o.yaw), -o.home * stepDt, o.home * stepDt);
      o.m.position.x += S(o.yaw) * o.v * stepDt;
      o.m.position.z += C(o.yaw) * o.v * stepDt;
      o.m.rotation.y += 4 * stepDt;

      let drop = o.t > 5.5;
      if (!drop && !o.mine) {
        // Blocked by Earth Pillar?
        for (const ep of G.earthPillars) {
          if (ep.hp > 0 && dist2D(o.m.position, ep) < ep.r + 0.5) {
            ep.hp -= 25;
            if (ep.hp <= 0) breakEarthPillar(ep);
            drop = true;
            break;
          }
        }
        if (!drop && dist2D(o.m.position, P.pos) < 0.95) {
          hurtPlayer(16, o.m.position, { parry: true, kb: 6 });
          drop = true;
        }
      } else if (!drop && o.mine && o.src && !o.src.dead && dist2D(o.m.position, o.src.pos) < o.src.r + 0.9) {
        hurtFoe(o.src, G.cfg.matk * 1.8, o.m.position, { kind: 'weakspot', poise: 30 });
        drop = true;
      }

      if (drop) {
        burst(o.m.position, 14, [o.mine ? 0x6ce8ff : 0xc255ff, 0xffffff], { v: 5, l: 0.35 });
        world.remove(o.m);
        G.orbs.splice(i, 1);
      }
    }
  }

  function tickFoes(enemyDt, realDt) {
    const mysticOn = G.mysticT > 0;
    for (const e of [...G.enemies]) {
      if (e.dead) continue;
      e.dt = enemyDt;
      e.rootT = Math.max(0, e.rootT - realDt);

      // Burn DoT from Fireball / Fire Wall
      if (e.burnT > 0) {
        e.burnT -= realDt;
        e.burnAcc += realDt;
        if (e.burnAcc >= 0.65) {
          e.burnAcc = 0;
          hurtFoe(e, Math.max(4, G.cfg.matk * 0.24), V(e.pos.x, 1.5, e.pos.z), { poise: 1, isMagic: true, isDot: true, attackType: 'fire' });
          burst(V(e.pos.x, 1.2, e.pos.z), 6, [0xff6a1a, 0xffc84a], { v: 2.5, up: 2, l: 0.35, g: 1 });
          if (e.dead) continue;
        }
      }

      // Boss Wave 2 timers (Ignis armor break, Malakor magic shield)
      if (e.armorBrokenT > 0) e.armorBrokenT = Math.max(0, e.armorBrokenT - realDt);
      if (e.magicShieldT > 0) e.magicShieldT = Math.max(0, e.magicShieldT - realDt);
      if (e.haloFlash > 0) e.haloFlash = Math.max(0, e.haloFlash - realDt);

      // Oni Mode steam vapor particles (Dorgon <50% HP)
      if (e.oni) {
        e.steamAcc = (e.steamAcc || 0) + realDt;
        if (e.steamAcc > 0.1) {
          e.steamAcc = 0;
          burst(V(e.pos.x, 2.3, e.pos.z), 3, [0xff6040, 0xffe0d4, 0xd8c8c8], { v: 1.5, up: 3.4, r: 0.9, l: 0.75, g: -1.5 });
        }
      }

      if (e.wait > 0) {
        e.wait -= enemyDt;
      } else if (e.run) {
        const res = e.run.next();
        if (res.done) e.run = e.ai(e);
        else if (typeof res.value === 'number' && res.value > 0) e.wait = res.value;
      }

      keepInsideArenaAndColliders(e.pos, e.r);
      if (e.face && !e.stag) {
        const tgtYaw = yawTo(e.pos, P.pos);
        e.yaw += clamp(angDiff(tgtYaw, e.yaw), -e.turn * enemyDt, e.turn * enemyDt);
      }

      e.g.position.set(e.pos.x, e.y, e.pos.z);
      e.g.rotation.y = e.yaw;
      if (e.h) animateRig(e.h, enemyDt, e.pose, e.sp, e.rate);
      if (e.tickVisual) e.tickVisual(e, enemyDt);

      // Hit flash decay
      if (e.flash > 0) {
        e.flash = Math.max(0, e.flash - realDt);
        const k = e.flash / 0.11;
        e.mats.forEach(([m, c0, i0]) => {
          if (k > 0) {
            m.emissive.setHex(0xffffff);
            m.emissiveIntensity = 1.4 * k;
          } else {
            m.emissive.copy(c0);
            m.emissiveIntensity = i0;
          }
        });
      }

      // Mystic Eyes "Đường chỉ tử thần" + Mana Charge Orbs visibility!
      for (const wl of e.weakLines) {
        wl.material.opacity = mysticOn ? 0.92 : 0;
        if (mysticOn) {
          wl.lookAt(cam.position);
          wl.scale.setScalar(1 + 0.1 * S(G.time * 12));
        }
      }
      for (const co of e.chargeOrbs) {
        const show = e.chargeStrength > 0 && (mysticOn || e.chargeStrength >= 0.85);
        co.material.opacity = show ? clamp(e.chargeStrength * (mysticOn ? 0.95 : 0.42), 0, 0.95) : 0;
        if (show) {
          co.material.color.setHex(e.chargeColor || 0xff8822);
          co.scale.setScalar(0.85 + 0.35 * S(G.time * 18));
        }
      }
    }
  }

  function tickEnvironment(dt) {
    // Stage 1 Camouflaged Spike Trap Pits
    const mysticOn = G.mysticT > 0;
    for (const tr of G.traps) {
      tr.ring.material.opacity = mysticOn ? 0.85 : 0;
      if (tr.cd > 0) tr.cd -= dt;
      if (!tr.sprung && tr.cd <= 0 && P.pos.y < 0.3 && dist2D(P.pos, tr) < tr.r) {
        tr.sprung = true;
        tr.cd = 4.0;
        tr.cover.visible = false;
        tr.spikes.position.y = 0;
        SND.trapSnap();
        P.rootT = 0.9;
        hurtPlayer(14, V(tr.x, 0, tr.z), { kb: 2 });
        hint('Dẫm trúng Bẫy Hố Gai! Dùng Tâm Nhãn [F] để nhìn thấu hố bẫy trong rừng!', 2.4);
      } else if (tr.sprung && tr.cd <= 0) {
        tr.sprung = false;
        tr.cover.visible = true;
        tr.spikes.position.y = -0.55;
      }
    }

    // Stage 1 Shaman Poison Clouds
    let inPoison = false;
    for (let i = G.poisonClouds.length - 1; i >= 0; i--) {
      const c = G.poisonClouds[i];
      c.t += dt;
      if (c.t >= c.life) {
        world.remove(c.g);
        G.poisonClouds.splice(i, 1);
        continue;
      }
      c.g.rotation.y += dt * 0.6;
      if (dist2D(P.pos, c) < c.r) {
        inPoison = true;
        c.tick += dt;
        if (c.tick >= 0.7) {
          c.tick = 0;
          hurtPlayer(5, V(c.x, 0, c.z), { tick: true });
        }
      }
    }
    G.poisonAlpha = lerp(G.poisonAlpha, inPoison ? 0.92 : 0, 1 - Math.exp(-6 * dt));
    $('v-poison').style.opacity = G.poisonAlpha;

    // Player Fire Walls (block/burn enemies rushing through)
    for (let i = G.fireWalls.length - 1; i >= 0; i--) {
      const fw = G.fireWalls[i];
      fw.t += dt;
      if (fw.t >= fw.life) {
        world.remove(fw.g);
        G.fireWalls.splice(i, 1);
        continue;
      }
      fw.tickAcc += dt;
      if (fw.tickAcc >= 0.45) {
        fw.tickAcc = 0;
        for (const e of [...G.enemies]) {
          if (e.dead || e.inv) continue;
          if (dist2D(e.pos, fw) < 2.8) {
            hurtFoe(e, G.cfg.matk * 0.52, V(e.pos.x, 1.2, e.pos.z), { burn: true, poise: 6, isMagic: true, attackType: 'fire' });
            const pushA = yawTo(fw, e.pos);
            e.pos.x += S(pushA) * 0.85;
            e.pos.z += C(pushA) * 0.85;
          }
        }
      }
    }

    // Player Solid Earth Pillars (4.2m rise animation + 8s duration)
    for (let i = G.earthPillars.length - 1; i >= 0; i--) {
      const ep = G.earthPillars[i];
      ep.t += dt;
      ep.g.scale.y = lerp(ep.g.scale.y, 1, 1 - Math.exp(-16 * dt));
      if (ep.t >= ep.life) {
        breakEarthPillar(ep);
      }
    }

    // Stage 6 Phase 2 Spatial Tears (erupt after 1.5s along slash line!)
    for (let i = G.spatialTears.length - 1; i >= 0; i--) {
      const st = G.spatialTears[i];
      st.t += dt;
      const pulse = 0.55 + 0.45 * S(st.t * 18);
      st.lineMat.opacity = clamp(0.45 + (st.t / st.dur) * 0.55, 0, 1);
      st.g.scale.set(1, 0.7 + pulse * 0.4, 1);
      if (st.t >= st.dur) {
        // Erupt spatial slash!
        SND.slashWave();
        G.shake = Math.max(G.shake, 0.38);
        burst(st.center, 34, [0xc49eff, 0xffffff, 0x241038], { v: 9, r: 2.2, l: 0.55 });
        // Distance from player to horizontal line segment [st.a -> st.b]
        const dx = st.b.x - st.a.x, dz = st.b.z - st.a.z;
        const l2 = dx * dx + dz * dz || 1;
        const proj = clamp(((P.pos.x - st.a.x) * dx + (P.pos.z - st.a.z) * dz) / l2, 0, 1);
        const cx = st.a.x + dx * proj, cz = st.a.z + dz * proj;
        if (Math.hypot(P.pos.x - cx, P.pos.z - cz) < 1.65) {
          hurtPlayer(26, st.center, { kb: 9 });
        }
        world.remove(st.g);
        G.spatialTears.splice(i, 1);
      }
    }

    // Stage 6 Vaelor Thấu Thị immunity timers
    for (const k of Object.keys(G.vaelorImmune)) {
      if (G.vaelorImmune[k] > 0) {
        G.vaelorImmune[k] = Math.max(0, G.vaelorImmune[k] - dt);
      }
    }

    // Stage 6 Time Stop monochrome + audio dip
    if (G.timeStopDip > 0) {
      G.timeStopDip = Math.max(0, G.timeStopDip - dt);
      gl.domElement.classList.add('bw-stop');
      if (out && ac) out.gain.setTargetAtTime(0.14, ac.currentTime, 0.05);
      if (G.timeStopDip <= 0) {
        gl.domElement.classList.remove('bw-stop');
        if (out && ac) out.gain.setTargetAtTime(0.85, ac.currentTime, 0.08);
      }
    }

    // Stage 3 17:30 Low Sunset Glare when looking up toward the sun
    if (G.sunDir && G.mode === 'play') {
      cam.getWorldDirection(_v1);
      const dSun = _v1.dot(G.sunDir);
      const glare = dSun > 0.65 && _v1.y > -0.05 ? clamp((dSun - 0.65) / 0.3, 0, 0.85) : 0;
      $('v-glare').style.opacity = glare.toFixed(2);
    } else {
      $('v-glare').style.opacity = 0;
    }

    // Screen overlays fade
    if (G.mysticT > 0) {
      G.mysticT -= dt;
      if (G.mysticT <= 0) {
        G.mysticT = 0;
        SND.mysticOff();
        $('v-mystic').style.opacity = 0;
      }
    }
    if (G.mysticCd > 0) G.mysticCd = Math.max(0, G.mysticCd - dt);

    if (G.ashAlpha > 0) {
      G.ashAlpha = Math.max(0, G.ashAlpha - dt * 0.45);
      $('v-ash').style.opacity = clamp(G.ashAlpha, 0, 0.94);
    }
    if (G.invertT > 0) {
      G.invertT = Math.max(0, G.invertT - dt);
      $('v-invert').style.opacity = G.invertT > 0 ? 0.88 : 0;
    }
    const curCry = parseFloat($('v-crystal').style.opacity) || 0;
    if (curCry > 0) $('v-crystal').style.opacity = Math.max(0, curCry - dt * 1.1);

    if (G.mudAlpha > 0) {
      G.mudAlpha = Math.max(0, G.mudAlpha - dt * 0.34);
      $('v-mud').style.opacity = G.mudAlpha;
    }
    if (G.parryFlash > 0) {
      G.parryFlash = Math.max(0, G.parryFlash - dt * 4.5);
      $('v-parry').style.opacity = G.parryFlash;
    }
    const curHurt = parseFloat($('v-hurt').style.opacity) || 0;
    if (curHurt > 0) $('v-hurt').style.opacity = Math.max(0, curHurt - dt * 2.1);

    for (const side of ['left', 'right', 'back']) {
      if (G.dirWarn[side] > 0) {
        G.dirWarn[side] = Math.max(0, G.dirWarn[side] - dt);
        $(`v-dir-${side}`).style.opacity = clamp(G.dirWarn[side], 0, 1);
      }
    }

    // Project floating damage callouts to screen
    for (let i = G.pops.length - 1; i >= 0; i--) {
      const p = G.pops[i];
      p.t += dt;
      if (p.t >= p.life) {
        p.el.remove();
        G.pops.splice(i, 1);
        continue;
      }
      p.pos.y += dt * 1.15;
      _v1.copy(p.pos).project(cam);
      if (_v1.z > 1) {
        p.el.style.opacity = 0;
      } else {
        const sx = (_v1.x * 0.5 + 0.5) * innerWidth;
        const sy = (-_v1.y * 0.5 + 0.5) * innerHeight;
        p.el.style.left = `${sx}px`;
        p.el.style.top = `${sy}px`;
        p.el.style.opacity = clamp(1 - (p.t / p.life) ** 2, 0, 1);
      }
    }
  }

  function tickCamera(dt) {
    if (G.mode === 'menu') {
      const a = G.time * 0.16;
      cam.position.set(S(a) * 14, 5.2 + 0.5 * S(a * 1.5), C(a) * 14);
      cam.lookAt(0, 2.0, -5);
      return;
    }

    // 100% Fixed First-Person Camera at Eye Height (y = 1.65)
    let sx = 0, sy = 0;
    if (G.shake > 0) {
      G.shake = Math.max(0, G.shake - dt * 2.1);
      const amp = G.shake * G.shake * 0.45;
      sx = rand(-amp, amp);
      sy = rand(-amp, amp);
    }
    const stepBob = P.onGround && P.sp > 0.5 ? S(G.time * 9.5) * 0.035 : 0;
    cam.position.set(P.pos.x + sx, P.pos.y + 1.65 + stepBob + sy, P.pos.z);
    cam.rotation.set(P.pitch, P.yaw, P.roll, 'YXZ');

    // Eagle Eye Zoom FOV (62° -> 32°)
    const targetFov = P.weapon === 'bow' && P.bowZoom ? 32 : G.mysticT > 0 ? 58 : 62;
    if (Math.abs(cam.fov - targetFov) > 0.05) {
      cam.fov = lerp(cam.fov, targetFov, 1 - Math.exp(-14 * dt));
      cam.updateProjectionMatrix();
    }

    // Sync Web Audio HRTF 360° spatial listener with FPV camera!
    if (ac && ac.listener && ac.listener.positionX) {
      ac.listener.positionX.value = cam.position.x;
      ac.listener.positionY.value = cam.position.y;
      ac.listener.positionZ.value = cam.position.z;
      cam.getWorldDirection(_v1);
      ac.listener.forwardX.value = _v1.x;
      ac.listener.forwardY.value = _v1.y;
      ac.listener.forwardZ.value = _v1.z;
      ac.listener.upX.value = 0;
      ac.listener.upY.value = 1;
      ac.listener.upZ.value = 0;
    }
  }

  function tickParticlesAndFx(dt) {
    for (let i = 0; i < NP; i++) {
      const q = parts[i];
      if (q.l <= 0) continue;
      q.l -= dt;
      if (q.l <= 0) {
        _dum.scale.setScalar(0);
      } else {
        q.vy -= q.g * dt;
        q.x += q.vx * dt;
        q.y = Math.max(0.04, q.y + q.vy * dt);
        q.z += q.vz * dt;
        _dum.position.set(q.x, q.y, q.z);
        _dum.rotation.set(q.l * 5, q.l * 3, 0);
        _dum.scale.setScalar(q.s * (q.l / q.L));
      }
      _dum.updateMatrix();
      pm.setMatrixAt(i, _dum.matrix);
    }
    pm.instanceMatrix.needsUpdate = true;

    for (let i = fxs.length - 1; i >= 0; i--) {
      const f = fxs[i];
      f.dt = dt;
      f.t += dt;
      if (f.t >= f.life) {
        dropFx(f);
        fxs.splice(i, 1);
      } else if (f.fn) {
        f.fn(f, f.t / f.life);
      }
    }
  }

  let hudAcc = 0, timePingAcc = 0;
  function updateHud(dt) {
    setBar('mau', P.hp / G.cfg.maxHp);
    setBar('luc', P.st / G.cfg.maxStamina);
    setBar('mana', P.mp / G.cfg.maxMana);
    setBar('khi', P.spirit / 100);
    $('mau-num').textContent = `${Math.max(0, Math.ceil(P.hp))}/${Math.round(G.cfg.maxHp)}`;
    $('luc-num').textContent = `${Math.round(P.st)}/${Math.round(G.cfg.maxStamina)}`;
    $('mana-num').textContent = `${Math.round(P.mp)}/${Math.round(G.cfg.maxMana)}`;
    $('khi-num').textContent = `${Math.round(P.spirit)}%`;
    $('binh').textContent = `Bình ${P.pot}`;
    $('mystic-cd').textContent =
      G.mysticT > 0
        ? `Tâm Nhãn ${G.mysticT.toFixed(1)}s`
        : G.mysticCd > 0
        ? `Hồi ${G.mysticCd.toFixed(1)}s`
        : 'Tâm Nhãn';

    if (G.boss && !G.boss.dead) {
      $('boss').classList.remove('an');
      $('bten').textContent = G.boss.name;
      $('bsub').textContent = `${Math.ceil(G.boss.hp)}/${G.boss.max} HP`;
      setBar('bmau', G.boss.hp / G.boss.max);
      if (G.boss.maxPoise > 0) {
        $('bpoise-wrap').classList.remove('an');
        setBar('bpoise', G.boss.poise / G.boss.maxPoise);
      } else {
        $('bpoise-wrap').classList.add('an');
      }
    } else {
      $('boss').classList.add('an');
    }

    // Time limit countdown when launched from NEXUS AWAKENING
    if (G.cfg.timeLimitSec > 0 && G.mode === 'play') {
      $('timer-box').classList.remove('an');
      G.timeLeft = Math.max(0, G.timeLeft - dt);
      const m = Math.floor(G.timeLeft / 60);
      const s = Math.floor(G.timeLeft % 60);
      $('timer-box').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      timePingAcc += dt;
      if (timePingAcc >= 5) {
        timePingAcc = 0;
        emitNexus('tick_time', { seconds: 5 });
      }
      if (G.timeLeft <= 0) {
        G.mode = 'end';
        stopLoops();
        document.exitPointerLock?.();
        setStateAttr('gameover');
        emitNexus('timeup', { stage: G.stage });
        openOutcomeModal(false, 'Hết quỹ thời gian Hầm Ngục hôm nay! Quay lại học tập để nạp thêm SP.');
      }
    } else {
      $('timer-box').classList.add('an');
    }

    // Live tactical status chips (top-right, clean and concise)
    hudAcc += dt;
    if (hudAcc >= 0.15) {
      hudAcc = 0;
      const chips = [];
      if (G.mysticT > 0) chips.push(`<span class="st-chip st-cyan">Tâm Nhãn · 0.3x Thời Gian</span>`);
      if (P.windBuffT > 0) chips.push(`<span class="st-chip st-cyan">Phong Cường Hóa · Nhảy x3 (${P.windBuffT.toFixed(1)}s)</span>`);
      if (P.inSwamp) chips.push(`<span class="st-chip st-warn">Đầm Lầy · Chậm -40%</span>`);
      if (G.stage === 0 && P.exposed) chips.push(`<span class="st-chip st-warn">Ánh Lửa Lộ Vị Trí · Goblin Tăng Tốc</span>`);
      if (G.goblinFrenzy && G.stage === 0) chips.push(`<span class="st-chip st-warn">Cuồng Nộ Bầy Đàn</span>`);
      if (G.poisonAlpha > 0.2) chips.push(`<span class="st-chip st-poison">Nhiễm Độc · Dùng Phong [X]</span>`);
      if (G.ashAlpha > 0.15) chips.push(`<span class="st-chip st-warn">Mù Tro Bụi · Dùng Phong [X]</span>`);
      if (G.boss?.scaleArmor && (G.boss.armorBrokenT || 0) > 0) {
        chips.push(`<span class="st-chip st-gold">Vỡ Giáp Vảy · Lõi Ngực Lộ (${G.boss.armorBrokenT.toFixed(1)}s)</span>`);
      }
      if (G.invertT > 0) chips.push(`<span class="st-chip st-poison">Đảo Ngược A ↔ D (${G.invertT.toFixed(1)}s)</span>`);
      if (G.boss?.magicShieldT > 0) chips.push(`<span class="st-chip st-poison">Khiên Hấp Thụ Phép (${G.boss.magicShieldT.toFixed(1)}s)</span>`);
      if (P.gravCrushT > 0) chips.push(`<span class="st-chip st-warn">Trọng Lực Nghiền Nát · Phá bằng [C→E] / [F]</span>`);
      for (const [k, v] of Object.entries(G.vaelorImmune)) {
        if (v > 0) chips.push(`<span class="st-chip st-poison">Thấu Thị Miễn ${ATK_LABEL[k] || k} (${Math.ceil(v)}s)</span>`);
      }
      if (G.stage === 5) chips.push(`<span class="st-chip st-gold">Thánh Kiếm Tri Thức</span>`);
      if (G.cfg.goldenAura) chips.push(`<span class="st-chip st-gold">Golden Aura +15%</span>`);
      $('status-strip').innerHTML = chips.join('');
    }
  }

  // ================= MAIN LOOP (WITH SOFTWARE WEBGL PACING) =================
  let lastT = performance.now();
  const afterDraw = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));

  function frame() {
    const now = performance.now();
    const realDt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (G.mode !== 'pause') {
      G.time += realDt;
      amb.forEach((fn) => fn(G.time));
      tickMusic();

      if (G.mode === 'play') {
        G.stageTime += realDt;
        G.total += realDt;

        // Timers
        for (let i = timers.length - 1; i >= 0; i--) {
          timers[i].t -= realDt;
          if (timers[i].t <= 0) {
            const fn = timers[i].fn;
            timers.splice(i, 1);
            fn();
          }
        }

        if (G.freeze > 0) {
          G.freeze -= realDt;
        } else {
          // Mystic Eyes slows Boss & enemy projectiles to 0.3x while player mouse/action stays 100% responsive!
          const enemyScale = G.mysticT > 0 ? 0.3 : 1.0;
          const enemyDt = realDt * enemyScale;

          tickPlayer(realDt);
          tickProjectiles(realDt, enemyDt);
          tickFoes(enemyDt, realDt);
          tickEnvironment(realDt);
          tickParticlesAndFx(enemyDt);
        }
        updateHud(realDt);
      } else if (G.mode === 'clash' && clashState) {
        clashState.p -= 0.145 * realDt;
        $('clash').querySelector('i').style.transform = `scaleX(${clamp(clashState.p)})`;
        G.shake = 0.2 + clashState.p * 0.18;
        // FPV Cinematic: thrust Thánh Kiếm Tri Thức upward cleanly from lower-right foreground into the descending Black Sun!
        P.pitch = lerp(P.pitch, 0.28, 1 - Math.exp(-5 * realDt));
        vmRig.position.set(S(G.time * 28) * 0.01, -0.27 + C(G.time * 24) * 0.01, -0.52);
        vmRight.position.lerp(_v1.set(0.24, -0.14, -0.22), 1 - Math.exp(-10 * realDt));
        vmLeft.position.lerp(_v2.set(-0.34, -0.16, -0.18), 1 - Math.exp(-10 * realDt));
        vmSword.rotation.set(-0.18, -0.12, 0.22);
        if (clashState.blackSun) {
          clashState.blackSun.position.y = lerp(12.2, 5.8, 1 - clashState.p);
          clashState.blackSun.rotation.y += realDt * 1.6;
        }
        if (clashState.beam) {
          clashState.beam.scale.set(0.65 + clashState.p * 1.15, 1, 0.65 + clashState.p * 1.15);
        }
        tickParticlesAndFx(realDt);
        if (clashState.p >= 1) {
          clashState.snd?.stop();
          const b = clashState.boss;
          if (clashState.blackSun) world.remove(clashState.blackSun);
          if (clashState.beam) world.remove(clashState.beam);
          clashState = null;
          $('clash').classList.add('an');
          $('v-crystal').style.opacity = 1;
          G.shake = 0.9;
          G.mode = 'play';
          killFoe(b);
          clearStage();
        } else if (clashState.p <= 0) {
          clashState.snd?.stop();
          if (clashState.blackSun) world.remove(clashState.blackSun);
          if (clashState.beam) world.remove(clashState.beam);
          clashState = null;
          $('clash').classList.add('an');
          die();
        }
      } else {
        tickParticlesAndFx(realDt);
      }
      tickCamera(realDt);
    }

    gl.render(scene, cam);
    if (isSoftwareGl) afterDraw(frame);
    else requestAnimationFrame(frame);
  }

  // ================= MENUS, PAUSE & OUTCOME MODALS =================
  function refreshMenuRegions() {
    const tang = $('tang');
    tang.innerHTML = '';
    STAGES.forEach((st, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'reg-btn' + (i === G.selectedStage ? ' selected' : '');
      b.disabled = i > G.unlocked;
      b.innerHTML = `<span class="rk">VÙNG ${i + 1} · ${st.tag}</span><span class="rn">${st.short}</span><span class="rb">${st.boss}</span>`;
      b.onclick = async () => {
        G.selectedStage = i;
        await audioOn();
        loadStage(i, true);
        gl.domElement.requestPointerLock?.();
      };
      tang.appendChild(b);
    });
  }

  function showTitleMenu() {
    G.mode = 'menu';
    setStateAttr('title');
    $('hud').classList.add('an');
    $('man').classList.remove('an', 'modal-center');
    $('stats-grid').classList.add('an');
    $('pause-settings').classList.add('an');
    $('tang').classList.remove('an');
    $('controls-foot').classList.remove('an');
    $('tieu').textContent = 'AETHELGARD';
    $('sub-tieu').textContent = 'Lục Địa Bị Phong Ấn · Cố Định Góc Nhìn Thứ Nhất';
    $('ta').textContent =
      'Bước vào đấu trường hành động Anime góc nhìn thứ nhất: 4 Trụ Cột chiến đấu (Tâm Nhãn, Kiếm Thuật & Parry Sekiro, Cung Thuật Ưng Nhãn, Tứ Đại Nguyên Tố) cùng Hitbox 3D thực tế không vòng đỏ giả.';
    const nut = $('nut');
    nut.innerHTML = '';
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'primary';
    playBtn.id = 'btn-start-game';
    playBtn.textContent = `Chinh Phạt Vùng ${G.selectedStage + 1}: ${STAGES[G.selectedStage].short}`;
    playBtn.onclick = async () => {
      await audioOn();
      loadStage(G.selectedStage, true);
      gl.domElement.requestPointerLock?.();
    };
    nut.appendChild(playBtn);

    const optBtn = document.createElement('button');
    optBtn.type = 'button';
    optBtn.className = 'phu';
    optBtn.textContent = 'Cài đặt chuột & Chỉ số';
    optBtn.onclick = () => {
      $('pause-settings').classList.toggle('an');
      updateNexusSummary();
    };
    nut.appendChild(optBtn);

    refreshMenuRegions();
  }

  function openPauseModal() {
    if (G.mode !== 'play') return;
    G.mode = 'pause';
    setStateAttr('paused');
    K.clear();
    P.bowDrawing = false;
    P.bowZoom = false;
    P.eHolding = false;
    document.exitPointerLock?.();

    $('man').classList.remove('an');
    $('man').classList.add('modal-center');
    $('stats-grid').classList.add('an');
    $('pause-settings').classList.remove('an');
    $('tang').classList.add('an');
    $('controls-foot').classList.add('an');
    $('tieu').textContent = 'TẠM DỪNG';
    $('sub-tieu').textContent = STAGES[G.stage].name;
    $('ta').textContent = 'Điều chỉnh độ nhạy chuột, công tắc chấm ngắm phụ hoặc đổi vùng chinh phạt.';
    updateNexusSummary();

    const nut = $('nut');
    nut.innerHTML = '';
    const mkBtn = (txt, cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = txt;
      b.onclick = fn;
      nut.appendChild(b);
    };
    mkBtn('Tiếp tục chiến đấu', 'primary', () => {
      G.mode = 'play';
      setStateAttr('playing');
      $('man').classList.add('an');
      gl.domElement.requestPointerLock?.();
    });
    mkBtn('Chơi lại vùng này', 'phu', () => {
      loadStage(G.stage, true);
      gl.domElement.requestPointerLock?.();
    });
    mkBtn('Về chọn 6 Vùng', 'phu', () => {
      loadStage(G.stage, false);
      showTitleMenu();
    });
  }

  function openOutcomeModal(won, customMsg) {
    $('hud').classList.add('an');
    $('man').classList.remove('an');
    $('man').classList.add('modal-center');
    $('pause-settings').classList.add('an');
    $('tang').classList.add('an');
    $('controls-foot').classList.add('an');

    $('tieu').textContent = won ? 'CHIẾN THẮNG!' : 'THẤT BẠI';
    $('sub-tieu').textContent = STAGES[G.stage].name;
    $('ta').textContent =
      customMsg ||
      (won
        ? `Bạn đã khuất phục ${STAGES[G.stage].boss}! Phong ấn vùng lãnh thổ đã được gỡ bỏ.`
        : 'Đọc nhịp chiêu bằng Tâm Nhãn [F], phản đòn đúng khung hình hoặc dựng Cột Đá [C→E] để xoay chuyển cục diện.');

    const sg = $('stats-grid');
    sg.classList.remove('an');
    sg.innerHTML = `
      <div class="stat-tile"><span>Thời gian</span><strong class="num">${Math.round(G.stageTime)}s</strong></div>
      <div class="stat-tile"><span>Phản đòn / Ngắt chiêu</span><strong class="num">${G.parries} / ${G.interrupts}</strong></div>
      <div class="stat-tile"><span>Trúng Điểm Yếu</span><strong class="num">${G.weakspotHits}</strong></div>
    `;

    const nut = $('nut');
    nut.innerHTML = '';
    const mkBtn = (txt, cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = txt;
      b.onclick = fn;
      nut.appendChild(b);
    };
    if (won && G.stage < STAGES.length - 1 && G.stage + 1 <= G.unlocked) {
      mkBtn(`Tiến tới Vùng ${G.stage + 2}`, 'primary', () => {
        loadStage(G.stage + 1, true);
        gl.domElement.requestPointerLock?.();
      });
    }
    mkBtn(won ? 'Đánh lại vùng này' : 'Thử lại ngay', won ? 'phu' : 'primary', () => {
      loadStage(G.stage, true);
      gl.domElement.requestPointerLock?.();
    });
    mkBtn('Chọn 6 Vùng', 'phu', () => {
      loadStage(G.stage, false);
      showTitleMenu();
    });
  }

  // ================= INPUT & POINTER LOCK CONTROLS =================
  let wasLocked = false;
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === gl.domElement;
    if (locked) {
      wasLocked = true;
    } else if (wasLocked && G.mode === 'play') {
      wasLocked = false;
      openPauseModal();
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (G.mode !== 'play') return;
    if (document.pointerLockElement !== gl.domElement) return;
    const zoomScale = P.weapon === 'bow' && P.bowZoom ? 0.52 : 1.0;
    const sens = 0.0022 * G.mouseSens * zoomScale;
    const dx = clamp(e.movementX, -180, 180);
    const dy = clamp(e.movementY, -180, 180);
    P.yaw -= dx * sens;
    P.pitch = clamp(P.pitch - dy * sens, -1.32, 1.32);
    P.swayX = clamp(P.swayX - dx * 0.004, -1, 1);
    P.swayY = clamp(P.swayY + dy * 0.004, -1, 1);
  });

  gl.domElement.addEventListener('mousedown', async (e) => {
    if (G.mode === 'clash') {
      if (e.button === 0 && clashState) {
        clashState.p = Math.min(1, clashState.p + (clashState.gain || 0.085));
        SND.hit(true);
      }
      return;
    }
    if (G.mode !== 'play') return;
    await audioOn();
    if (document.pointerLockElement !== gl.domElement) {
      gl.domElement.requestPointerLock?.();
    }
    if (e.button === 0) {
      if (P.weapon === 'sword') {
        if (P.act === 'idle' || (P.act === 'attack' && P.t > SW_HIT[P.combo] + 0.08)) startSwordSwing();
      } else if (P.weapon === 'bow') {
        P.bowDrawing = true;
        P.bowCharge = 0;
        SND.bowDraw();
      } else if (P.weapon === 'staff') {
        triggerElement(false);
      }
    } else if (e.button === 2) {
      if (P.weapon === 'sword') startParry();
      else if (P.weapon === 'bow' && P.st > 8) P.bowZoom = true;
      else if (P.weapon === 'staff' && P.element === 0) triggerElement(true);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (G.mode !== 'play') return;
    if (e.button === 0 && P.weapon === 'bow' && P.bowDrawing) {
      const ch = P.bowCharge;
      P.bowDrawing = false;
      P.bowCharge = 0;
      if (ch > 0.08) shootBowArrow(ch);
    }
    if (e.button === 2 && P.weapon === 'bow') {
      P.bowZoom = false;
    }
  });

  gl.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', async (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (G.mode === 'play') openPauseModal();
      else if (G.mode === 'pause') {
        G.mode = 'play';
        setStateAttr('playing');
        $('man').classList.add('an');
      }
      return;
    }

    if (e.code === 'KeyM') {
      muted = !muted;
      if (musOut) musOut.gain.value = muted ? 0 : 0.44;
      $('opt-music').checked = !muted;
      hint(muted ? 'Đã tắt nhạc nền.' : 'Đã bật nhạc nền.', 1.4);
      return;
    }

    if (G.mode === 'clash') {
      if (e.code === 'KeyJ' || e.code === 'Space') {
        if (clashState) {
          clashState.p = Math.min(1, clashState.p + (clashState.gain || 0.085));
          SND.hit(true);
        }
      }
      return;
    }

    if (G.mode !== 'play') return;
    await audioOn();
    K.add(e.code);

    if (e.code === 'Space' && P.onGround && P.rootT <= 0 && P.froze <= 0) {
      const windJump = P.windBuffT > 0;
      P.vy = windJump ? 14.5 : 8.2; // x3 jump height with Wind buff (14.5^2 / 8.2^2 ≈ 3.1x)!
      P.onGround = false;
      SND.jump(windJump);
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      startDash();
    } else if (e.code === 'KeyF') {
      activateMysticEyes();
    } else if (e.code === 'Digit1') {
      selectWeapon('sword');
    } else if (e.code === 'Digit2') {
      selectWeapon('bow');
    } else if (e.code === 'Digit3') {
      selectWeapon('staff');
    } else if (e.code === 'KeyZ') {
      selectElement(0);
    } else if (e.code === 'KeyX') {
      selectElement(1);
    } else if (e.code === 'KeyC') {
      selectElement(2);
    } else if (e.code === 'KeyV') {
      selectElement(3);
    } else if (e.code === 'KeyE') {
      P.eHolding = true;
      P.eHoldT = 0;
      P.eWallFired = false;
    } else if (e.code === 'KeyR') {
      castArrowRain();
    } else if (e.code === 'KeyT') {
      toggleTorch();
    } else if (e.code === 'KeyQ') {
      drinkPotion();
    } else if (e.code === 'KeyJ') {
      if (P.weapon === 'sword') startSwordSwing();
      else if (P.weapon === 'bow') shootBowArrow(0.85);
      else triggerElement(false);
    } else if (e.code === 'KeyK') {
      if (P.weapon === 'sword') startParry();
    }
  });

  window.addEventListener('keyup', (e) => {
    K.delete(e.code);
    if (e.code === 'KeyE' && P.eHolding) {
      P.eHolding = false;
      if (!P.eWallFired && G.mode === 'play') {
        triggerElement(false);
      }
    }
  });

  // Never auto-pause on blur (clear held keys safely so automated tests / iframe focus switches stay responsive)
  window.addEventListener('blur', () => {
    K.clear();
    P.bowDrawing = false;
    P.bowZoom = false;
    P.eHolding = false;
  });

  // HUD icon buttons & Pause settings controls
  $('btn-mute').onclick = () => {
    muted = !muted;
    if (musOut) musOut.gain.value = muted ? 0 : 0.44;
    $('opt-music').checked = !muted;
  };
  $('btn-pause').onclick = () => openPauseModal();
  $('opt-sens').oninput = (e) => {
    G.mouseSens = parseFloat(e.target.value) || 1.0;
    $('opt-sens-val').textContent = `${G.mouseSens.toFixed(1)}x`;
  };
  $('opt-dot').onchange = (e) => {
    G.showDot = !!e.target.checked;
    $('v-dot').style.display = G.showDot ? 'block' : 'none';
  };
  $('opt-music').onchange = (e) => {
    muted = !e.target.checked;
    if (musOut) musOut.gain.value = muted ? 0 : 0.44;
  };
  if ($('opt-comfort')) {
    $('opt-comfort').onchange = (e) => {
      G.comfortMode = !!e.target.checked;
    };
  }

  // Expose full programmatic API on window.GAME for NEXUS integration & testing
  Object.assign(G, {
    loadStage,
    selectWeapon,
    selectElement,
    toggleTorch,
    activateMysticEyes,
    castArrowRain,
    triggerElement,
    applyNexusConfig,
    openPauseModal,
    showTitleMenu,
    startFinalClash,
  });

  // ================= BOOT =================
  const qs = new URLSearchParams(location.search);
  const startStage = qs.has('stage') ? clamp(parseInt(qs.get('stage'), 10) || 0, 0, 5) : 0;
  G.selectedStage = startStage;
  updateNexusSummary();

  if (qs.get('autostart') === '1') {
    loadStage(startStage, true);
  } else {
    loadStage(startStage, false);
    showTitleMenu();
  }

  emitNexus('NEXUS_READY', { stages: STAGES.length });
  frame();
})().catch((err) => {
  const el = document.getElementById('loi');
  if (el) el.textContent = String(err && err.stack ? err.stack : err);
});
