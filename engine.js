// Rust Ramen · engine: world, player, meters, machines, networks, threats, save.
// Player controller, hunger logic, touch and save patterns adapted from Bloodcoin SMP.
'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a), rint = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const damp = (r, dt) => 1 - Math.exp(-r * dt);
const I = RR.ITEMS, DAY = 600, TICK = .5;
const IS_TOUCH = matchMedia('(pointer: coarse)').matches; if (IS_TOUCH) document.body.classList.add('touch');
const touchUI = () => IS_TOUCH;

// ---------- audio ----------
let AC = null, VOL = (() => { try { const v = localStorage.getItem('rustramen_vol'); return v == null ? .6 : +v; } catch (e) { return .6; } })();
function sfx(k) {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return; }
  if (!VOL) return;
  const S = { pick: [520, .06, 'triangle', 1.6], craft: [300, .18, 'square', 1.5], build: [140, .3, 'sawtooth', .6], hit: [180, .08, 'square', .5], hurt: [110, .2, 'sawtooth', .5],
    eat: [260, .12, 'triangle', .8], warn: [440, .35, 'square', .7], bad: [90, .4, 'sawtooth', .8], good: [660, .2, 'triangle', 1.5], click: [800, .03, 'square', 1], dog: [150, .25, 'sawtooth', 1.3] }[k] || [400, .05, 'sine', 1];
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = S[2]; o.frequency.setValueAtTime(S[0], t); o.frequency.exponentialRampToValueAtTime(S[0] * S[3], t + S[1]);
  g.gain.setValueAtTime(.12 * VOL, t); g.gain.exponentialRampToValueAtTime(.001, t + S[1]);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + S[1] + .02);
}

// ---------- state ----------
const DIFF = { relaxed: { meter: .65, threat: .6, delay: 2, loss: 0, dmg: .6 }, normal: { meter: 1, threat: 1, delay: 0, loss: .25, dmg: 1 }, hard: { meter: 1.3, threat: 1.4, delay: -1, loss: .5, dmg: 1.35 } };
const EQ_SLOTS = ['head', 'face', 'body', 'outer', 'legs', 'feet', 'hands', 'back', 'belt', 'light', 'cooler', 'mount'];
const SPAWN = { x: 0, z: 24 };
function freshState(diff, perma) {
  return { v: 1, diff: diff || 'normal', perma: !!perma, day: 1, t: .27, seed: (Math.random() * 1e9) | 0, over: false, escaped: false,
    p: { x: SPAWN.x, z: SPAWN.z, yaw: 0, pitch: 0, hp: 100, hun: 85, thi: 80, warm: 75, sick: 0, buffs: {}, light: false },
    inv: [], eq: {}, known: RR.START_KNOWN.slice(), mknown: {}, built: [], dishes: [], fav: [], seen: {},
    machines: [], links: [], props: [], nodes: {}, drops: [], pondClean: false, neut: 0, truck: {}, uid: 1,
    tut: 0, path: 0, warned: {}, stats: { searched: 0, crafted: 0, cooked: 0, kills: 0, deaths: 0, built: 0 }, best: 0 };
}
let G = null, state = 'menu', paused = false, panelOpen = null;
const P = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, onG: false, camY: 0, bob: 0, atkT: 0, hurtT: 0 };
const keys = {};
const TJ = { f: 0, s: 0, run: false };
let SENS = (() => { try { return +localStorage.getItem('rustramen_sens') || 1; } catch (e) { return 1; } })();
let GFX = (() => { try { const v = localStorage.getItem('rustramen_gfx'); return v == null ? (IS_TOUCH ? 0 : 1) : +v; } catch (e) { return 1; } })();
const D = () => DIFF[G.diff];
const threatDay = k => ({ rats: 2, dogs: 4, storms: 5, toxic: 7, packs: 9 }[k] + D().delay);
const isNight = () => G.t < .23 || G.t > .77;

// ---------- renderer & scene ----------
const cv = $('c');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = GFX >= 2;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .1, 400);
camera.rotation.order = 'YXZ';
scene.fog = new THREE.Fog(0x8a7a66, 20, 150);
scene.background = new THREE.Color(0x8a7a66);
const hemi = new THREE.HemisphereLight(0xd8c8b0, 0x3a2a1a, .7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe0b8, .8); sun.position.set(60, 90, 30); scene.add(sun); scene.add(sun.target);
sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 250 });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
const MATS = {};
const mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MATS[k] || (MATS[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o))); };
const GEOS = {};
const gbox = (w, h, d) => GEOS['b' + w + h + d] || (GEOS['b' + w + h + d] = new THREE.BoxGeometry(w, h, d));
const gcyl = (a, b, h, s) => GEOS['c' + a + b + h + s] || (GEOS['c' + a + b + h + s] = new THREE.CylinderGeometry(a, b, h, s || 10));
function bx(g, w, h, d, c, x, y, z, o) { const m = new THREE.Mesh(gbox(w, h, d), typeof c === 'object' ? c : mat(c)); m.position.set(x || 0, (y || 0) + h / 2, z || 0); if (o) Object.assign(m.rotation, o); m.castShadow = GFX >= 2; g.add(m); return m; }
function cy(g, a, b, h, c, x, y, z, s, o) { const m = new THREE.Mesh(gcyl(a, b, h, s), typeof c === 'object' ? c : mat(c)); m.position.set(x || 0, (y || 0) + h / 2, z || 0); if (o) Object.assign(m.rotation, o); g.add(m); return m; }

// ---------- seeded rng ----------
let _s = 1; const srand = s => { _s = s >>> 0 || 1; }; const sr = () => { _s |= 0; _s = _s + 0x6D2B79F5 | 0; let t = Math.imul(_s ^ _s >>> 15, 1 | _s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const srr = (a, b) => a + sr() * (b - a);

// ---------- terrain ----------
const PIT = { x: 55, z: -55, r: 24 }, POND = { x: -52, z: 42, r: 17 }, GATE = { x: 0, z: 96 }, CRANE = { x: 28, z: -12 };
let HEAPS = [];
function height(x, z) {
  let h = .35 * Math.sin(x * .05) * Math.cos(z * .043) + .2 * Math.sin(x * .13 + z * .07);
  for (const p of HEAPS) { const dx = x - p.x, dz = z - p.z, q = 1 - (dx * dx + dz * dz) / (p.r * p.r); if (q > 0) h += p.h * q * Math.sqrt(q); }
  let d = Math.hypot(x - PIT.x, z - PIT.z); if (d < PIT.r) { const q = 1 - d / PIT.r; h -= 7 * (q * q * (3 - 2 * q)); }
  d = Math.hypot(x - POND.x, z - POND.z); if (d < POND.r + 4) { const q = clamp(1 - (d - 2) / (POND.r + 2), 0, 1); h -= 2.4 * q * q * (3 - 2 * q); }
  return h;
}
// obstacles: AABB {x0,x1,z0,z1,y0,y1}, spatial hash 10m
const OBS = new Map(); const ok = (i, j) => i * 1000 + j;
function addObs(o) { for (let i = Math.floor(o.x0 / 10); i <= Math.floor(o.x1 / 10); i++) for (let j = Math.floor(o.z0 / 10); j <= Math.floor(o.z1 / 10); j++) { const k = ok(i, j); if (!OBS.has(k)) OBS.set(k, []); OBS.get(k).push(o); } return o; }
function remObs(o) { for (const a of OBS.values()) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); } }
const obsAt = (x, z) => OBS.get(ok(Math.floor(x / 10), Math.floor(z / 10))) || [];
function groundAt(x, z, y) { let g = height(x, z); for (const o of obsAt(x, z)) if (x > o.x0 - .3 && x < o.x1 + .3 && z > o.z0 - .3 && z < o.z1 + .3 && o.y1 <= y + .65 && o.y1 > g) g = o.y1; return g; }
function blocked(x, z, y) {
  if (Math.abs(x) > 98 || Math.abs(z) > 98) return true;
  for (const o of obsAt(x, z)) if (x > o.x0 - .35 && x < o.x1 + .35 && z > o.z0 - .35 && z < o.z1 + .35 && o.y1 > y + .65 && o.y0 < y + 1.7) return true;
  return false;
}

// ---------- world generation ----------
const NODES = [];      // loot spots {i,type,x,y,z,r,name}
let pondMesh, toxicPts = [], rainLines, truckObj;
let WORLD = [];
function buildWorld() {
  for (const o of WORLD) scene.remove(o); OBS.clear(); NODES.length = 0; const before = new Set(scene.children);
  srand(G.seed);
  HEAPS = [];
  for (let i = 0; i < 26; i++) {
    let x, z, tries = 0;
    do { x = srr(-88, 88); z = srr(-88, 88); tries++; } while (tries < 40 && (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 26 || Math.hypot(x - PIT.x, z - PIT.z) < PIT.r + 8 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 8 || (x > -85 && x < -15 && z > -78 && z < -32) || (x > 15 && x < 85 && z > 15 && z < 58) || Math.abs(x) < 8 && z > 70));
    HEAPS.push({ x, z, r: srr(7, 14), h: srr(2.5, 6.5) });
  }
  // ground
  const N = 140, geo = new THREE.PlaneGeometry(220, 220, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h);
    const n = Math.sin(x * .9) * Math.cos(z * .7) * .5 + .5;
    if (Math.hypot(x - PIT.x, z - PIT.z) < PIT.r) c.setRGB(.24 + n * .05, .22, .16);
    else if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 3) c.setRGB(.3, .32 + n * .04, .2);
    else if (h > 1.2) c.setRGB(.42 + n * .12, .3 + n * .06, .2);
    else c.setRGB(.44 + n * .06, .38 + n * .05, .3);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 0 })); ground.receiveShadow = true; scene.add(ground);
  // debris on heaps (instanced)
  const deb = [], junkCols = [0x7a4a34, 0x5c5a55, 0x8f3f1c, 0x4a5e6a, 0x9a8a6a, 0x3d3d3d, 0xb0a080, 0x6a7a4a, 0xa8682e];
  for (const p of HEAPS) for (let k = 0; k < p.r * p.h * 2.6; k++) {
    const a = sr() * 6.283, d = Math.sqrt(sr()) * p.r * .92, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
    deb.push([x, height(x, z), z, srr(.3, 1.6), srr(.2, .9), srr(.3, 1.4), sr() * 6.28, sr() * .8, pick2(junkCols)]);
  }
  for (let k = 0; k < 260; k++) { const x = srr(-95, 95), z = srr(-95, 95); deb.push([x, height(x, z), z, srr(.2, .8), srr(.1, .4), srr(.2, .8), sr() * 6.28, 0, pick2(junkCols)]); }
  instBoxes(deb);
  // tyres
  const tg = new THREE.TorusGeometry(.42, .16, 6, 12), tm = new THREE.InstancedMesh(tg, mat(0x2b2826), 180), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let k = 0; k < 180; k++) { const p = HEAPS[k % HEAPS.length], a = sr() * 6.28, d = sr() * p.r * .8, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; E.set(sr() * 3, sr() * 3, 0); Q.setFromEuler(E); M4.compose(new THREE.Vector3(x, height(x, z) + .2, z), Q, new THREE.Vector3(1, 1, 1)); tm.setMatrixAt(k, M4); }
  scene.add(tm);
  // car rows
  const cars = [], carCols = [0x8f3f1c, 0x4a5e6a, 0x6a6a5a, 0x7a2a22, 0x3a4a3a, 0xa08a50, 0x55616e];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
    const x = -80 + i * 7.2, z = -72 + r * 11, y = height(x, z), cc = pick2(carCols), st = sr() < .35 ? 2 : 1;
    for (let s = 0; s < st; s++) { cars.push([x, y + s * 1.25, z, 4.2, 1.2, 2.1, (sr() - .5) * .12, 0, cc]); cars.push([x - .3, y + s * 1.25 + 1.2, z, 2, .5, 1.9, 0, 0, 0x2a2a2a]); }
    addObs({ x0: x - 2.1, x1: x + 2.1, z0: z - 1.05, z1: z + 1.05, y0: y, y1: y + st * 1.25 + (st === 1 ? .5 : .45) });
    NODES.push({ type: 'car', x, z, y: y + 1, r: 2.2 });
  }
  instBoxes(cars);
  // shipping containers
  const ccols = [0x8f3f1c, 0x2f5a7a, 0x3a6a3a, 0xa06a20, 0x6a2a2a];
  for (let i = 0; i < 10; i++) {
    const x = 22 + (i % 5) * 13, z = 22 + Math.floor(i / 5) * 18, y = height(x, z), g = new THREE.Group(), col = pick2(ccols);
    bx(g, 6, 2.6, 2.5, col, 0, 0, 0); for (let k = -2.6; k <= 2.6; k += .5) bx(g, .08, 2.5, 2.56, mat(col).color.clone().multiplyScalar(.8).getHex(), k, .05, 0);
    bx(g, .1, 2.4, 1.1, 0x1a1612, 3.02, .1, .55, { y: -.9 });
    g.position.set(x, y, z); scene.add(g);
    addObs({ x0: x - 3, x1: x + 3, z0: z - 1.25, z1: z + 1.25, y0: y, y1: y + 2.6 });
    if (i % 2 === 0 || i === 7) NODES.push({ type: 'container', x: x + 3.4, z, y: y + 1, r: 1.4 });
    if (sr() < .5) { const g2 = g.clone(); g2.position.y += 2.6; g2.rotation.y = (sr() - .5) * .2; scene.add(g2); }
  }
  // broken crane
  { const g = new THREE.Group(), x = CRANE.x, z = CRANE.z, y = height(x, z), Y = 0xd0a030;
    bx(g, 5, 1.2, 5, 0x5a5048, 0, 0, 0); for (let k = 0; k < 9; k++) { bx(g, 1.4, 2, .12, Y, 0, 1.2 + k * 2, .7); bx(g, 1.4, 2, .12, Y, 0, 1.2 + k * 2, -.7); bx(g, .12, 2, 1.4, Y, .7, 1.2 + k * 2, 0); bx(g, .12, 2, 1.4, Y, -.7, 1.2 + k * 2, 0); }
    const jib = new THREE.Group(); jib.position.set(0, 19.4, 0); jib.rotation.z = -.35; bx(jib, 22, 1, 1, Y, 8, 0, 0); bx(jib, 6, 1.6, 1.6, 0x4a4038, -5, 0, 0); g.add(jib);
    cy(g, .04, .04, 10, 0x222222, 16, 3, 0); bx(g, 1, .6, .6, 0x333333, 16, 2.4, 0);
    g.position.set(x, y, z); scene.add(g); addObs({ x0: x - 2.5, x1: x + 2.5, z0: z - 2.5, z1: z + 2.5, y0: y, y1: y + 1.2 }); }
  // pond
  pondMesh = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 1, 40), new THREE.MeshLambertMaterial({ color: G.pondClean ? 0x3d6a7a : 0x6f8a2a, transparent: true, opacity: .85 }));
  pondMesh.rotation.x = -Math.PI / 2; pondMesh.position.set(POND.x, -1.1, POND.z); scene.add(pondMesh);
  // pit fence
  for (let a = 0; a < 6.283; a += .18) { if (Math.abs(a - 2.36) < .25) continue; const x = PIT.x + Math.cos(a) * (PIT.r + 2), z = PIT.z + Math.sin(a) * (PIT.r + 2), y = height(x, z); const g = new THREE.Group(); cy(g, .06, .06, 2.2, 0x6a6a6a, 0, 0, 0, 6); bx(g, .05, 1.6, 4.4, 0x8a8a7a, 0, .5, 0, { y: -a }); g.position.set(x, y, z); g.children[1].material = new THREE.MeshLambertMaterial({ color: 0x8a8a7a, transparent: true, opacity: .45 }); scene.add(g); }
  // perimeter fence (instanced posts) and gate
  const posts = []; for (let k = -98; k <= 98; k += 6) for (const [x, z] of [[k, -99], [k, 99], [-99, k], [99, k]]) if (!(Math.abs(x) < 5 && z > 95)) posts.push([x, height(x, z), z, .2, 2.6, .2, 0, 0, 0x5a5048]);
  instBoxes(posts);
  for (const [x, z, w, d] of [[0, -99, 198, .06], [0, 99.02, 198, .06], [-99, 0, .06, 198], [99, 0, .06, 198]]) { const m = bx(scene, w, 2.2, d, new THREE.MeshLambertMaterial({ color: 0x8a8a7a, transparent: true, opacity: .35 }), x, .3, z); }
  // the truck by the gate
  truckObj = new THREE.Group(); { const g = truckObj; bx(g, 2.4, 1.2, 6.5, 0x7a3a22, 0, .6, 0); bx(g, 2.3, 1.6, 2.2, 0x8a4a2a, 0, 1.8, 2); bx(g, 2.2, .7, .1, 0x3a5a6a, 0, 2.4, 3.12); bx(g, 2.4, .5, 4, 0x5a3020, 0, 1.8, -1.2);
    for (const [x, z] of [[-1.2, 2], [1.2, 2], [-1.2, -2], [1.2, -2]]) cy(g, .55, .55, .4, 0x1f1d1b, x, .1, z, 12, { z: Math.PI / 2 }); }
  truckObj.position.set(GATE.x + 6, height(GATE.x + 6, GATE.z - 6), GATE.z - 6); scene.add(truckObj);
  addObs({ x0: GATE.x + 4.8, x1: GATE.x + 7.2, z0: GATE.z - 9.3, z1: GATE.z - 2.7, y0: 0, y1: 3.4 });
  // loot nodes
  for (const p of HEAPS) for (let k = 0; k < Math.round(p.r / 3.5); k++) { const a = sr() * 6.28, d = sr() * p.r * .6, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; NODES.push({ type: 'pile', x, z, y: height(x, z) + .3, r: 1.3 }); }
  const bagM = mat(0x1d1d1f), appM = mat(0xd8d0c0), crM = mat(0x5a7a3a), hvM = mat(0x6a3a22);
  for (let k = 0; k < 44; k++) { const x = srr(-92, 92), z = srr(-92, 92); if (Math.hypot(x - PIT.x, z - PIT.z) < PIT.r + 3 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 2) continue; const y = height(x, z); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(.45, 0), bagM); m.position.set(x, y + .3, z); m.scale.y = .8; scene.add(m); NODES.push({ type: 'bag', x, z, y: y + .4, r: .8 }); }
  for (let k = 0; k < 30; k++) { const x = srr(-90, 90), z = srr(-90, 90); if (Math.hypot(x - PIT.x, z - PIT.z) < PIT.r + 3 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 2 || Math.hypot(x - SPAWN.x, z - SPAWN.z) < 12) continue; const y = height(x, z), g = new THREE.Group(), w = srr(.7, 1), h = srr(.9, 1.7); bx(g, w, h, .75, appM, 0, 0, 0); bx(g, w * .8, .06, .05, 0x3a3a3a, 0, h * .7, .4); g.position.set(x, y, z); g.rotation.set(sr() * .3, sr() * 6, sr() * .3); scene.add(g); NODES.push({ type: 'appliance', x, z, y: y + .7, r: 1 }); addObs({ x0: x - .4, x1: x + .4, z0: z - .4, z1: z + .4, y0: y, y1: y + h }); }
  for (let k = 0; k < 9; k++) { const x = srr(-85, 85), z = srr(-85, 85); if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 14 || Math.hypot(x - PIT.x, z - PIT.z) < PIT.r + 3) continue; const y = height(x, z); const g = new THREE.Group(); bx(g, .9, .7, .9, crM, 0, 0, 0); bx(g, .95, .08, .95, 0x3a5a2a, 0, .35, 0); g.position.set(x, y, z); g.rotation.y = sr() * 6; scene.add(g); NODES.push({ type: 'crate', x, z, y: y + .5, r: .9 }); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 + .3, d = k % 2 ? 60 : 78, x = Math.cos(a) * d, z = Math.sin(a) * d * .9, y = height(x, z), g = new THREE.Group(); bx(g, 3, 2.4, 7, hvM, 0, 0, 0); bx(g, 2.8, 1.4, 2.4, 0x4a2a1a, 0, 2.4, 2); cy(g, .7, .7, .5, 0x1f1d1b, 1.6, .2, 2.4, 10, { z: Math.PI / 2 }); g.position.set(x, y - .3, z); g.rotation.set(0, a, .12); scene.add(g); NODES.push({ type: 'heavy', x, z, y: y + 1.5, r: 3.2 }); addObs({ x0: x - 2.6, x1: x + 2.6, z0: z - 2.6, z1: z + 2.6, y0: y, y1: y + 3.4 }); }
  for (let k = 0; k < 16; k++) { const a = sr() * 6.28, d = sr() * PIT.r * .7, x = PIT.x + Math.cos(a) * d, z = PIT.z + Math.sin(a) * d; NODES.push({ type: 'pit', x, z, y: height(x, z) + .4, r: 1.4 }); }
  NODES.forEach((n, i) => { n.i = i; n.name = RR.LOOT[n.type][0]; });
  // starting camp: tarp lean-to
  { const g = new THREE.Group(), y = height(SPAWN.x, SPAWN.z - 4); cy(g, .05, .05, 2, 0x5a4a3a, -1.5, 0, 0, 5); cy(g, .05, .05, 2, 0x5a4a3a, 1.5, 0, 0, 5); bx(g, 3.4, .04, 2.4, 0x3d5a7a, 0, 1.4, -.8, { x: .6 }); g.position.set(SPAWN.x, y, SPAWN.z - 4); scene.add(g); }
  // toxic haze points
  const tg2 = new THREE.BufferGeometry(), tp = new Float32Array(900 * 3); tg2.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  toxicPts = new THREE.Points(tg2, new THREE.PointsMaterial({ color: 0x9bc53d, size: .5, transparent: true, opacity: .55, depthWrite: false })); toxicPts.frustumCulled = false; scene.add(toxicPts);
  // rain
  const rg = new THREE.BufferGeometry(), rp = new Float32Array(1400 * 6); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  rainLines = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xaab8c4, transparent: true, opacity: .45 })); rainLines.frustumCulled = false; rainLines.visible = false; scene.add(rainLines);
  WORLD = scene.children.filter(o => !before.has(o));
}
function pick2(a) { return a[Math.floor(sr() * a.length)]; }
function instBoxes(list) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), list.length);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
  list.forEach((b, i) => { E.set(b[7] || 0, b[6] || 0, 0); Q.setFromEuler(E); M4.compose(new THREE.Vector3(b[0], b[1] + b[4] / 2, b[2]), Q, new THREE.Vector3(b[3], b[4], b[5])); im.setMatrixAt(i, M4); im.setColorAt(i, C.setHex(b[8])); });
  im.castShadow = GFX >= 2; im.receiveShadow = true; scene.add(im); return im;
}

// ---------- inventory ----------
const INV_N = 36;
const stackMax = id => I[id] && I[id].stack ? 50 : 1;
function newStack(id, n) {
  const it = I[id], s = { id, n: n || 1 };
  if (it.dur) s.d = it.dur; if (it.cat === 'light') s.d = s.d || 300;
  if (it.food && it.food.spoil) s.e = G.day + G.t + it.food.spoil * rnd(.85, 1.15);
  return s;
}
function invCount(id) { let n = 0; for (const s of G.inv) if (s && s.id === id) n += s.n; return n; }
function invWeight() { let w = 0; for (const s of G.inv) if (s) w += (I[s.id].w || .2) * s.n; for (const k in G.eq) if (G.eq[k]) w += (I[G.eq[k].id].w || 0) * .3; return w; }
function carryMax() { let c = 25; for (const k in G.eq) { const s = G.eq[k]; if (s && I[s.id].s && I[s.id].s.carry) c += I[s.id].s.carry; } return c; }
function invAdd(id, n, extra) {
  if (!I[id]) return 0; n = n || 1; let left = n;
  if (stackMax(id) > 1) for (const s of G.inv) if (s && s.id === id && s.n < stackMax(id) && (!s.q === !(extra && extra.q))) { const k = Math.min(left, stackMax(id) - s.n); if (s.e && I[id].food) { const ne = newStack(id).e; s.e = Math.min(s.e, ne); } s.n += k; left -= k; if (!left) break; }
  for (let i = 0; i < INV_N && left > 0; i++) if (!G.inv[i]) { const k = Math.min(left, stackMax(id)); G.inv[i] = Object.assign(newStack(id, k), extra || {}); left -= k; }
  if (left > 0) { dropAt(P.x, P.z, [Object.assign(newStack(id, left), extra || {})]); toast('Bag full: dropped ' + I[id].n, 'warn'); }
  if (!G.seen[id]) { G.seen[id] = 1; }
  if (typeof refreshHot === 'function') refreshHot();
  return n;
}
function invTake(id, n) { // removes, earliest-expiring first
  let left = n; const order = G.inv.map((s, i) => [s, i]).filter(a => a[0] && a[0].id === id).sort((a, b) => (a[0].e || 1e9) - (b[0].e || 1e9));
  for (const [s, i] of order) { const k = Math.min(left, s.n); s.n -= k; left -= k; if (!s.n) G.inv[i] = null; if (!left) break; }
  if (typeof refreshHot === 'function') refreshHot(); return n - left;
}
function hasAll(ins, mult) { for (const [i, q] of ins) if (invCount(i) < q * (mult || 1)) return false; return true; }
function missingN(ins) { let m = 0; for (const [i, q] of ins) m += Math.max(0, q - invCount(i)); return m; }
function bestTool(tk) { let b = null; for (const s of G.inv) if (s && I[s.id].s && I[s.id].s.tk === tk && (!b || I[s.id].s.p > I[b.id].s.p)) b = s; return b; }
function wear(s, n) { if (!s || s.d == null) return; s.d -= n; if (s.d <= 0) { const i = G.inv.indexOf(s); if (i >= 0) G.inv[i] = null; for (const k in G.eq) if (G.eq[k] === s) G.eq[k] = null; toast(I[s.id].n + ' broke', 'bad'); sfx('bad'); refreshHot(); } }
function eqStat(k) { let v = 0; for (const s of Object.values(G.eq)) if (s && I[s.id].s && I[s.id].s[k]) v += I[s.id].s[k]; return v; }
// ground drops become a node you can search
function dropAt(x, z, stacks) { G.drops.push({ x, z, y: height(x, z) + .3, items: stacks }); }

// ---------- player ----------
function physics(dt, wx, wz, jump) {
  const nx = P.x + wx * dt; if (!blocked(nx, P.z, P.y)) P.x = nx;
  const nz = P.z + wz * dt; if (!blocked(P.x, nz, P.y)) P.z = nz;
  for (const m of G.machines) { const r = m._r + .35, dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz); if (d < r && d > .001 && !m._walk) { P.x = m.x + dx / d * r; P.z = m.z + dz / d * r; } }
  P.vy -= 28 * dt; P.y += P.vy * dt;
  const g = groundAt(P.x, P.z, P.y);
  if (P.y <= g) { if (P.vy < -17) hurt((-P.vy - 17) * 4, 'fall'); P.y = g; P.vy = 0; P.onG = true; } else P.onG = P.y - g < .05;
  if (jump && P.onG) { P.vy = 8.4; P.onG = false; }
}
function playerUpdate(dt) {
  const p = G.p; let f = 0, s = 0;
  if (!panelOpen) { if (keys.KeyW) f++; if (keys.KeyS) f--; if (keys.KeyD) s++; if (keys.KeyA) s--; f += TJ.f; s += TJ.s; }
  const len = Math.hypot(f, s); if (len > 1) { f /= len; s /= len; }
  const over = invWeight() / carryMax();
  const sprint = (keys.ShiftLeft || keys.ShiftRight || TJ.run) && f > 0 && p.hun > 6 && over < 1.5;
  let spd = sprint ? 6.8 : 4.3; if (over > 1) spd *= .6; if (p.buffs.coffee || p.buffs.energy) spd *= 1.08;
  const mount = G.eq.mount && I[G.eq.mount.id].s.spd; if (mount) spd *= mount;
  if (inZone() && !gasProof()) spd *= .9;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  const wx = (fx * f + rx * s) * spd, wz = (fz * f + rz * s) * spd;
  P.vx = lerp(P.vx || 0, wx, damp(P.onG ? 14 : 4, dt)); P.vz = lerp(P.vz || 0, wz, damp(P.onG ? 14 : 4, dt));
  physics(dt, P.vx, P.vz, !panelOpen && keys.Space);
  if (sprint && (f || s)) exhaust(dt * (p.buffs.coffee ? .3 : 1) * .5);
  const moving = Math.hypot(P.vx, P.vz) > .5 && P.onG; P.bob += moving ? dt * (sprint ? 11 : 8) : 0;
  P.camY = lerp(P.camY, P.y, damp(18, dt));
  camera.position.set(P.x, P.camY + 1.62 + (moving ? Math.sin(P.bob) * .05 : 0), P.z);
  camera.rotation.y = P.yaw; camera.rotation.x = P.pitch;
  const fov = sprint && f > 0 ? 84 : 75; if (Math.abs(camera.fov - fov) > .1) { camera.fov = lerp(camera.fov, fov, damp(8, dt)); camera.updateProjectionMatrix(); }
  p.x = P.x; p.z = P.z; p.yaw = P.yaw; p.pitch = P.pitch;
}
const eye = () => new THREE.Vector3(P.x, P.camY + 1.62, P.z);
const lookDir = () => new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));

// ---------- meters (Bloodcoin's exhaustion/saturation idea, four meters) ----------
let exhAcc = 0;
function exhaust(v) { exhAcc += v; }
function meterMul() { return D().meter * (G.day <= 3 ? .7 : 1); }
function envWarmTarget() {
  const day = G.day <= 3; let t = isNight() ? (day ? 52 : 34) : 78;
  if (G.t > .7 && G.t < .77 || G.t > .23 && G.t < .3) t -= 10;
  t -= WX.rain * 16 * (1 - Math.min(.85, eqStat('rain'))) + (WX.storm ? 14 : 0);
  t += eqStat('ins') * .9 + (G.p.buffs.hot ? 14 : 0) + (G.p.buffs.warm ? 10 : 0);
  t += heatNear(P.x, P.z);
  if (shelterNear(P.x, P.z)) t += 14;
  return clamp(t, 0, 100);
}
function metersUpdate(dt) {
  const p = G.p, M = meterMul();
  p.hun = clamp(p.hun - dt * (.075 + exhAcc / Math.max(dt, .001) * .2) * M * (p.sick > 0 ? 1.5 : 1) * (p.warm < 40 ? 1.3 : 1), 0, 100); exhAcc = 0;
  p.thi = clamp(p.thi - dt * .105 * M * (G.t > .35 && G.t < .65 && !WX.rain ? 1.2 : 1), 0, 100);
  const tw = envWarmTarget(); p.warm = lerp(p.warm, tw, damp(tw > p.warm ? .08 : .025 * M, dt));
  if (p.hun <= 0) hurt(dt * .5, 'starve');
  if (p.thi <= 0) hurt(dt * .8, 'thirst');
  if (p.warm < 22) hurt(dt * .45 * M, 'cold');
  if (p.sick > 0) { p.sick -= dt; hurt(dt * .18, 'sick'); }
  if (inZone() && !gasProof()) { hurt(dt * 1.6 * D().dmg, 'toxic'); if (Math.random() < dt * .03) p.sick = Math.max(p.sick, 60); }
  const regen = (p.buffs.hearty ? .5 : 0) + (p.buffs.regen ? .4 : 0) + (p.hun > 60 && p.thi > 50 && p.warm > 45 && p.sick <= 0 ? .15 : 0);
  p.hp = clamp(p.hp + regen * dt, 0, 100);
  for (const k in p.buffs) { p.buffs[k] -= dt; if (p.buffs[k] <= 0) delete p.buffs[k]; }
  // light drain
  const L = G.eq.light; if (p.light && L) { L.d -= dt / 6; if (L.d <= 0) { L.d = 0; p.light = false; toast('Your light is out of power', 'warn'); } }
  // spoilage: a cooler slows food spoiling in the bag
  const keep = G.eq.cooler ? I[G.eq.cooler.id].s.keep || .5 : 0;
  if (keep) for (const s of G.inv) if (s && s.e) s.e += dt / DAY * (1 - keep);
}
function hurt(n, why) {
  if (G.over || state !== 'play') return;
  const p = G.p; let dmg = n;
  if (why === 'bite' || why === 'hit') { dmg *= D().dmg * (1 - Math.min(.6, eqStat('arm'))); if (p.buffs.tough) dmg *= .7; for (const k of ['head', 'body', 'legs', 'hands', 'feet']) if (G.eq[k] && I[G.eq[k].id].s.arm) wear(G.eq[k], 1); P.hurtT = .4; sfx('hurt'); }
  p.hp -= dmg; p.lastHurt = why;
  if (p.hp <= 0) die(why);
}
function eat(s) {
  const it = I[s.id], f = it.food, p = G.p; if (!f && !it.med && s.id !== 'water_clean' && s.id !== 'water_dirty') return false;
  if (it.med) { const m = it.med; if (m.heal) p.hp = Math.min(100, p.hp + m.heal); if (m.regen) p.buffs.regen = m.regen; if (m.cure) p.sick = 0; if (m.tough) p.buffs.tough = m.tough; if (m.antitox) p.buffs.antitox = m.antitox; if (m.warm) p.buffs.warm = m.warm * 3; toast('Used ' + it.n, 'good'); }
  else if (s.id === 'water_clean' || s.id === 'water_dirty') { p.thi = Math.min(100, p.thi + (s.id === 'water_clean' ? 32 : 26)); if (s.id === 'water_dirty' && Math.random() < .35) sicken('dirty water'); invAdd('bottle', 1); }
  else {
    const spoiled = s.e && G.day + G.t > s.e, mul = (spoiled ? .5 : 1) * (1 + (s.q || 0) * .15);
    p.hun = Math.min(100, p.hun + f.hun * mul); p.thi = clamp(p.thi + f.thi * mul, 0, 100); p.warm = Math.min(100, p.warm + f.warm * .6);
    if (f.hot) p.buffs.hot = 90 + (s.q || 0) * 30; if (f.hearty) p.buffs.hearty = 90; if (f.buff === 'coffee' || f.buff === 'coffee1') p.buffs.coffee = f.buff === 'coffee' ? 150 : 60; if (f.buff === 'energy') p.buffs.energy = 60;
    if (spoiled && Math.random() < .6) sicken('spoiled food'); else if (f.raw && Math.random() < .5) sicken('raw meat');
    if (f.empty) invAdd(f.empty, 1);
    toast((spoiled ? 'Ate spoiled ' : 'Ate ') + it.n, spoiled ? 'bad' : 'good');
  }
  sfx('eat'); s.n--; if (!s.n) { const i = G.inv.indexOf(s); if (i >= 0) G.inv[i] = null; } refreshHot(); return true;
}
function sicken(why) { G.p.sick = Math.max(G.p.sick, 120); toast('You feel sick from ' + why + '. Charcoal tablets help.', 'bad'); sfx('bad'); }

// ---------- weather & day/night ----------
const WX = { rain: 0, rainT: 0, storm: false, stormT: 0, wind: .5, warnT: 0, flash: 0, next: 120 };
const SKY_DAY = new THREE.Color(0xb8a88e), SKY_DUSK = new THREE.Color(0xc0703a), SKY_NIGHT = new THREE.Color(0x14161c), SKY_STORM = new THREE.Color(0x4a4e52);
const sunLevel = () => clamp(Math.sin((G.t - .25) * Math.PI * 2) * 1.6 + .2, 0, 1);
function weatherUpdate(dt) {
  const prevDay = G.day; G.t += dt / DAY; if (G.t >= 1) { G.t -= 1; G.day++; newDay(); }
  WX.next -= dt;
  if (WX.next <= 0 && !WX.storm && !WX.warnT) {
    if (G.day >= threatDay('storms') && Math.random() < .35 * D().threat) { WX.warnT = 30; toast('Storm coming. Get machines under a shelter or fit Weatherproof modules.', 'warn'); sfx('warn'); }
    else if (Math.random() < .45) { WX.rainT = rnd(60, 160); }
    WX.next = rnd(100, 220);
  }
  if (WX.warnT) { WX.warnT -= dt; if (WX.warnT <= 0) { WX.warnT = 0; WX.storm = true; WX.stormT = rnd(80, 150) * (G.diff === 'hard' ? 1.3 : 1); banner('Storm', 'Machines out in the open will take damage'); } }
  if (WX.storm) { WX.stormT -= dt; WX.rainT = Math.max(WX.rainT, 5); if (Math.random() < dt * .15) WX.flash = 1; if (WX.stormT <= 0) { WX.storm = false; toast('The storm has passed', 'good'); } }
  WX.rainT = Math.max(0, WX.rainT - dt);
  WX.rain = lerp(WX.rain, WX.storm ? 1 : WX.rainT > 0 ? .55 : 0, damp(.4, dt));
  WX.wind = lerp(WX.wind, WX.storm ? 2 : .35 + .35 * Math.sin(G.day * 3.1 + G.t * 20) + WX.rain * .3, damp(.2, dt));
  WX.flash = Math.max(0, WX.flash - dt * 3);
  // sky and light
  const sl = sunLevel(), dusk = clamp(1 - Math.abs(sl - .35) * 3, 0, 1) * (sl > 0 ? 1 : 0);
  const sky = SKY_NIGHT.clone().lerp(SKY_DAY, sl).lerp(SKY_DUSK, dusk * .45).lerp(SKY_STORM, WX.rain * .55);
  if (WX.flash > 0) sky.lerp(new THREE.Color(0xdde4ff), WX.flash * .7);
  scene.background.copy(sky); scene.fog.color.copy(sky);
  scene.fog.far = lerp(55, GFX ? 170 : 120, sl) * (1 - WX.rain * .35); scene.fog.near = scene.fog.far * .15;
  hemi.intensity = .18 + sl * .55 + WX.flash; sun.intensity = sl * .75 * (1 - WX.rain * .5);
  const a = (G.t - .25) * Math.PI * 2; sun.position.set(P.x + Math.cos(a) * 80, Math.max(10, Math.sin(a) * 100), P.z + 30); sun.target.position.set(P.x, 0, P.z);
  // rain particles
  rainLines.visible = WX.rain > .05;
  if (rainLines.visible) { const a2 = rainLines.geometry.attributes.position.array, n = Math.floor(1400 * WX.rain); for (let i = 0; i < 1400; i++) { const k = i * 6; if (i >= n) { a2[k + 1] = a2[k + 4] = -99; continue; } let y = a2[k + 1] - dt * 26; if (y < P.y - 2 || y > P.y + 30 || Math.abs(a2[k] - P.x) > 30) { a2[k] = P.x + rnd(-28, 28); a2[k + 2] = P.z + rnd(-28, 28); y = P.y + rnd(5, 26); } a2[k + 1] = y; a2[k + 3] = a2[k] + WX.wind * .25; a2[k + 4] = y + .7; a2[k + 5] = a2[k + 2]; } rainLines.geometry.attributes.position.needsUpdate = true; }
}
function newDay() {
  banner('Day ' + G.day, G.day === 2 ? 'Keep building. Things get harder from here.' : ''); sfx('good');
  // regrow loot
  for (const k in G.nodes) { const s = G.nodes[k]; if (s[0] <= 0 && G.day >= s[1]) delete G.nodes[k]; }
  // warnings one day ahead
  const W = { rats: 'Rats have been sniffing around. Keep food in lockers or fridges, or set rat traps.', dogs: 'Stray dogs prowl at night from tomorrow. They hate light: lamps, fires, a torch.',
    storms: 'Storms are coming from tomorrow. A shelter or Weatherproof modules protect machines.', toxic: 'The pond and pit are starting to leak fumes. A gas mask will be needed.', packs: 'Dog packs are forming. Electric fences and floodlights will help.' };
  for (const k in W) if (G.day === threatDay(k) - 1 && !G.warned[k]) { G.warned[k] = 1; after(3, () => { toast(W[k], 'warn'); sfx('warn'); }); }
  for (const k in W) if (G.day === threatDay(k) && !G.warned[k + '!']) { G.warned[k + '!'] = 1; }
  // coops lay, snares catch
  save();
}

// ---------- machines ----------
const FOOT = { shelter: 2.8, greenhouse: 2.4, tower: 1.6, forklift: 1.7, crane: 2.4, truck: 2.2, coop: 1.7, vbay: 2.4, waterwheel: 1.8, efence: .5, spikes: 1, wind: .8, lamp: .35, flood: .45, relay: .4, alarm: .35, zipline: .4, sprinkler: .3, scarecrow: .5, campfire: .9 };
const mdef = m => RR.MACH[m.id];
const MODEL_FN = {};
// small DSL for models: each family draws a few primitives. anim entries: [obj, kind, speed]
function machineModel(def) {
  const g = new THREE.Group(), T = RR.TIERS[def.mt], c = T.c, dk = new THREE.Color(c).multiplyScalar(.6).getHex(), A = [];
  const fn = MODEL_FN[def.fam] || MODEL_FN._box; fn(g, c, dk, A, def);
  g.scale.setScalar(def.scale); g.userData.anim = A; return g;
}
const EM = c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .9 });
const wheel = (g, r, c, x, y, z, ax) => { const w = new THREE.Group(); w.position.set(x, y, z); cy(w, r, r, .12, c, 0, -.06, 0, 12, { x: Math.PI / 2 }); for (let i = 0; i < 4; i++) bx(w, r * 1.9, .06, .06, 0x2a2a2a, 0, -.03, .07, { z: i * .785 }); if (ax) w.rotation.y = ax; g.add(w); return w; };
Object.assign(MODEL_FN, {
  _box(g, c, dk) { bx(g, 1.2, 1, 1.2, c, 0, 0, 0); bx(g, 1, .1, 1, dk, 0, 1, 0); },
  crank(g, c, dk, A) { bx(g, .8, .9, .6, c, 0, 0, 0); const w = wheel(g, .45, dk, 0, 1.15, .36); A.push([w, 'spinz', 4]); bx(g, .3, .3, .3, 0xc7b23a, 0, .3, .32); },
  pedal(g, c, dk, A) { bx(g, 1.6, .12, .3, c, 0, .5, 0); bx(g, .1, .9, .1, c, -.5, 0, 0); bx(g, .3, .08, .4, 0x222222, -.5, 1, 0); A.push([wheel(g, .45, 0x2a2826, .45, .5, 0), 'spinz', 6]); },
  wind(g, c, dk, A) { cy(g, .12, .2, 6, c, 0, 0, 0, 6); bx(g, .4, .4, .9, dk, 0, 6, 0); const r = new THREE.Group(); r.position.set(0, 6.2, .5); for (let i = 0; i < 3; i++) bx(r, .25, 1.8, .05, 0xd8d0c0, 0, 0, 0, { z: i * 2.094 }).geometry.translate(0, .9, 0); g.add(r); A.push([r, 'wind', 3]); },
  solar(g, c, dk) { bx(g, .15, 1, .15, c, 0, 0, 0); bx(g, 1.8, .08, 1.2, 0x1f2a44, 0, 1, 0, { x: -.5 }); bx(g, 1.9, .04, 1.3, c, 0, .96, 0, { x: -.5 }); },
  waterwheel(g, c, dk, A) { bx(g, .2, 2, 2, dk, -1, 0, 0); bx(g, .2, 2, 2, dk, 1, 0, 0); const w = new THREE.Group(); w.position.y = 1.8; for (let i = 0; i < 8; i++) bx(w, 1.6, .1, 1.6, c, 0, 0, 0, { x: i * .785 }).scale.set(1, 1, .2); g.add(w); A.push([w, 'spinx', 1]); },
  fuelgen(g, c, dk, A) { const b = bx(g, 1.4, .9, .9, c, 0, 0, 0); cy(g, .08, .08, .8, 0x333333, .5, .9, .2); bx(g, .3, .3, .3, 0xc4452f, -.4, .9, 0); A.push([b, 'shake', 1]); },
  battery(g, c, dk, A) { for (let i = 0; i < 3; i++) bx(g, .4, .9, .5, i % 2 ? dk : c, (i - 1) * .45, 0, 0); const l = bx(g, .9, .06, .1, EM(0x9bc53d), 0, .7, .26); A.push([l, 'charge', 1]); },
  relay(g, c) { cy(g, .08, .12, 3.5, 0x6a5a48, 0, 0, 0, 6); bx(g, 1, .1, .1, c, 0, 3.4, 0); cy(g, .06, .06, .2, 0xd8d0c0, -.4, 3.5, 0, 6); cy(g, .06, .06, .2, 0xd8d0c0, .4, 3.5, 0, 6); },
  raincol(g, c, dk) { cy(g, .4, .4, .9, 0x3d5a7a, 0, 0, 0, 10); cy(g, .9, .25, .5, c, 0, .9, 0, 10); bx(g, .05, 1.4, .05, dk, .8, 0, .8); bx(g, .05, 1.4, .05, dk, -.8, 0, -.8); },
  filter(g, c, dk) { cy(g, .35, .35, 1.1, 0x5a7a8a, 0, 0, 0, 10); cy(g, .3, .3, .6, c, .6, 0, 0, 10); cy(g, .05, .05, .7, dk, .3, .8, 0, 6, { z: 1.57 }); },
  boiler(g, c, dk, A) { cy(g, .45, .45, 1.2, c, 0, .4, 0, 10, { z: 1.57 }); bx(g, 1.2, .4, .7, dk, 0, 0, 0); const f = bx(g, .6, .2, .3, EM(0xe07a2a), 0, .1, .36); A.push([f, 'flame', 1]); },
  pump(g, c, dk, A) { bx(g, .9, .5, .7, c, 0, 0, 0); const p = cy(g, .1, .1, .7, dk, 0, .5, 0, 6); A.push([p, 'bob', 3]); cy(g, .07, .07, 1, 0x5a7a8a, .5, .2, 0, 6, { z: 1.57 }); },
  purifier(g, c, dk, A) { cy(g, .45, .45, 1.4, 0xb8c0c8, 0, 0, 0, 12); bx(g, .5, .7, .4, c, .6, 0, 0); const l = bx(g, .1, .1, .05, EM(0x7d9cb3), .6, .5, .21); A.push([l, 'blink', 2]); },
  tower(g, c, dk) { for (const [x, z] of [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]]) bx(g, .15, 3.5, .15, dk, x, 0, z); cy(g, 1.3, 1.3, 1.8, c, 0, 3.5, 0, 12); cy(g, 1.35, .2, .5, dk, 0, 5.3, 0, 12); },
  campfire(g, c, dk, A) { for (let i = 0; i < 8; i++) bx(g, .3, .2, .25, 0x6a645c, Math.cos(i * .785) * .55, 0, Math.sin(i * .785) * .55, { y: i }); bx(g, .9, .12, .12, 0x5a3a22, 0, .1, 0, { y: .5 }); bx(g, .9, .12, .12, 0x5a3a22, 0, .12, 0, { y: -.6 }); const f = cy(g, .01, .3, .7, EM(0xe8902a), 0, .15, 0, 6); A.push([f, 'flame', 1]); },
  stove(g, c, dk, A) { bx(g, 1, .8, .8, c, 0, 0, 0); cy(g, .1, .1, 1.6, dk, .3, .8, -.25, 6); const f = bx(g, .5, .2, .05, EM(0xe07a2a), 0, .2, .41); A.push([f, 'flame', 1]); },
  heater(g, c, dk, A) { bx(g, .8, 1, .4, c, 0, 0, 0); const f = bx(g, .6, .6, .05, EM(0xe0502a), 0, .2, .21); A.push([f, 'glow', 1]); },
  lamp(g, c, dk, A) { cy(g, .06, .08, 2.6, dk, 0, 0, 0, 6); bx(g, .5, .1, .5, c, 0, 2.6, 0); const l = cy(g, .15, .15, .2, EM(0xffe8b0), 0, 2.4, 0, 8); A.push([l, 'lamp', 1]); },
  flood(g, c, dk, A) { cy(g, .08, .1, 3.2, dk, 0, 0, 0, 6); const h = bx(g, .8, .5, .3, c, 0, 3.1, 0); const l = bx(g, .7, .4, .05, EM(0xffefc0), 0, 3.15, .16); A.push([l, 'lamp', 1]); },
  shelter(g, c, dk) { for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) bx(g, .15, 2.4, .15, dk, x, 0, z); bx(g, 4.6, .12, 4.6, c, 0, 2.4, 0, { z: .08 }); bx(g, 4, 2.2, .08, c, 0, 0, -2); bx(g, .08, 2.2, 4, c, -2, 0, 0); bx(g, 2, .5, 1, 0x6a4a3a, 1, 0, -1.3); },
  grill(g, c, dk, A) { for (const x of [-.4, .4]) bx(g, .06, .8, .06, dk, x, 0, 0); bx(g, 1, .15, .6, c, 0, .8, 0); const f = bx(g, .8, .03, .5, EM(0xc0401a), 0, .9, 0); A.push([f, 'glow', 1]); },
  hotplate(g, c, dk, A) { bx(g, .8, .7, .5, dk, 0, 0, 0); bx(g, .6, .08, .4, c, 0, .7, 0); const f = cy(g, .15, .15, .02, EM(0xe04a2a), 0, .78, 0, 12); A.push([f, 'glow', 1]); },
  pcooker(g, c, dk, A) { bx(g, .8, .6, .6, dk, 0, 0, 0); cy(g, .3, .3, .45, c, 0, .6, 0, 12); const v = cy(g, .05, .05, .15, 0x333333, 0, 1.05, 0, 6); A.push([v, 'shake', 2]); },
  microwave(g, c, dk, A) { bx(g, .8, .5, .5, dk, 0, .6, 0); bx(g, .8, .6, .5, c, 0, 0, 0); const w = bx(g, .45, .3, .02, EM(0xe8d07a), -.1, .7, .26); A.push([w, 'glow', 1]); },
  smoker(g, c, dk, A) { cy(g, .4, .4, 1.3, c, 0, .4, 0, 10, { z: 1.57 }); for (const x of [-.5, .5]) bx(g, .06, .6, .06, dk, x, 0, 0); cy(g, .08, .08, 1, dk, .55, .8, 0, 6); },
  dryrack(g, c, dk) { for (const x of [-.7, .7]) bx(g, .06, 1.4, .06, dk, x, 0, 0); for (let i = 0; i < 3; i++) bx(g, 1.4, .04, .04, c, 0, .6 + i * .3, 0); for (let i = 0; i < 5; i++) bx(g, .1, .3, .02, 0x8a3a2a, -.5 + i * .25, .6, 0); },
  fridge(g, c, dk, A) { bx(g, .8, 1.8, .7, 0xd8d0c0, 0, 0, 0); bx(g, .05, .5, .05, dk, .3, 1.1, .36); const l = bx(g, .1, .05, .02, EM(0x7d9cb3), -.25, 1.6, .36); A.push([l, 'blink', .5]); },
  greenhouse(g, c, dk, A) { const gl = new THREE.MeshLambertMaterial({ color: 0xa8d0cf, transparent: true, opacity: .3 }); bx(g, 4, 2.2, 3, gl, 0, 0, 0); for (const x of [-2, 2]) for (const z of [-1.5, 1.5]) bx(g, .08, 2.3, .08, c, x, 0, z); bx(g, 3.4, .3, .8, 0x4a3422, 0, 0, -.7); bx(g, 3.4, .3, .8, 0x4a3422, 0, 0, .7); g.userData.plants = []; for (let i = 0; i < 8; i++) { const p = bx(g, .3, .5, .3, 0x5a9a3a, -1.4 + (i % 4) * .9, .3, i < 4 ? -.7 : .7); p.visible = false; g.userData.plants.push(p); } },
  sprinkler(g, c, dk, A) { cy(g, .05, .05, 1.2, dk, 0, 0, 0, 6); const h = bx(g, .6, .06, .06, c, 0, 1.2, 0); A.push([h, 'spiny', 3]); },
  coop(g, c, dk) { bx(g, 2.4, 1.3, 1.8, 0x7a5a3a, 0, .3, 0); bx(g, 2.6, .1, 2, c, 0, 1.6, 0, { z: .1 }); for (const x of [-1.1, 1.1]) for (const z of [-.8, .8]) bx(g, .1, .3, .1, dk, x, 0, z); for (let i = 0; i < 2; i++) bx(g, .3, .3, .4, 0xf0e8d8, -.6 + i * 1.4, 0, 1.3); },
  fishtrap(g, c) { bx(g, 1, .6, .6, new THREE.MeshLambertMaterial({ color: c, wireframe: true }), 0, 0, 0); },
  ramen(g, c, dk, A) { bx(g, 1.6, .9, .8, c, 0, 0, 0); cy(g, .3, .25, .4, 0x9a9a9a, -.3, .9, 0, 12); bx(g, 1.6, .4, .05, 0xd4692f, 0, 1.7, -.4); for (const x of [-.75, .75]) bx(g, .05, 1.8, .05, dk, x, 0, -.4); const st = cy(g, .1, .25, .5, new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .25 }), -.3, 1.3, 0, 6); A.push([st, 'steam', 1]); },
  shredder(g, c, dk, A) { bx(g, 1.2, 1, 1, c, 0, 0, 0); cy(g, .7, .4, .5, dk, 0, 1, 0, 4); const r = cy(g, .15, .15, .9, 0x444444, 0, .85, 0, 6, { z: 1.57 }); A.push([r, 'spinx', 8]); },
  smelter(g, c, dk, A) { cy(g, .7, .8, 1.4, c, 0, 0, 0, 8); cy(g, .15, .15, 1.2, dk, .3, 1.4, 0, 6); const m = bx(g, .4, .3, .05, EM(0xe86a1a), 0, .4, .72); A.push([m, 'glow', 1]); },
  press(g, c, dk, A) { for (const x of [-.5, .5]) bx(g, .15, 2, .5, c, x, 0, 0); bx(g, 1.2, .2, .6, dk, 0, 2, 0); bx(g, .9, .3, .5, dk, 0, 0, 0); const p = bx(g, .7, .3, .4, 0x777777, 0, 1.2, 0); A.push([p, 'press', 1.5]); },
  lathe(g, c, dk, A) { bx(g, 1.8, .8, .5, c, 0, 0, 0); bx(g, .4, .4, .4, dk, -.7, .8, 0); const ch = cy(g, .15, .15, .3, 0x888888, -.4, .85, 0, 8, { z: 1.57 }); A.push([ch, 'spinx', 10]); },
  spooler(g, c, dk, A) { bx(g, .9, .5, .5, c, 0, 0, 0); const s = cy(g, .3, .3, .4, 0xc9773a, 0, .8, 0, 10, { x: 1.57 }); A.push([s, 'spinz', 4]); },
  sorttable(g, c, dk) { bx(g, 1.6, .9, .9, c, 0, 0, 0); for (let i = 0; i < 6; i++) bx(g, .2, .1, .2, pick([0x9a6a4a, 0x7aa6c2, 0xa8d0cf]), -.6 + i * .25, .9, Math.random() * .4 - .2); },
  recycler(g, c, dk, A) { bx(g, 1.4, 1.2, 1.1, c, 0, 0, 0); const d = cy(g, .4, .4, .2, dk, 0, .6, .56, 10, { x: 1.57 }); A.push([d, 'spinz', 3]); },
  still(g, c, dk, A) { cy(g, .4, .5, .8, c, 0, 0, 0, 10); cy(g, .05, .05, 1, 0xc9773a, .5, .6, 0, 6, { z: .7 }); cy(g, .2, .2, .4, 0xa8d0cf, 1, 0, 0, 8); },
  junction(g, c, dk, A) { bx(g, 1.2, .6, 1.2, c, 0, 0, 0); const r = bx(g, .9, .05, .9, dk, 0, .6, 0); A.push([r, 'spiny', 1]); },
  arm(g, c, dk, A) { cy(g, .4, .5, .4, dk, 0, 0, 0, 10); const a = new THREE.Group(); a.position.y = .4; bx(a, .2, 1.2, .2, c, 0, 0, 0); bx(a, 1, .15, .15, c, .5, 1.1, 0); bx(a, .2, .25, .25, 0x333333, 1, .9, 0); g.add(a); A.push([a, 'arm', 1]); },
  drone(g, c, dk, A) { bx(g, 1.6, .2, 1.6, dk, 0, 0, 0); const d = new THREE.Group(); d.position.y = .8; bx(d, .5, .15, .5, c, 0, 0, 0); for (const [x, z] of [[.4, .4], [-.4, .4], [.4, -.4], [-.4, -.4]]) bx(d, .35, .02, .05, 0x222222, x, .15, z); g.add(d); A.push([d, 'hover', 1]); },
  isorter(g, c, dk) { bx(g, 1, .7, .8, c, 0, 0, 0); bx(g, .3, .2, .1, 0xe8b437, 0, .5, .41); },
  feeder(g, c, dk) { bx(g, 1, 1, 1, c, 0, 0, 0); cy(g, .5, .2, .4, dk, 0, 1, 0, 4); },
  efence(g, c, dk, A) { for (const x of [-1.8, 0, 1.8]) bx(g, .1, 1.5, .1, dk, x, 0, 0); for (let i = 0; i < 3; i++) { const w = bx(g, 3.6, .03, .03, EM(0x7d9cb3), 0, .4 + i * .4, 0); A.push([w, 'blink', 4]); } },
  alarm(g, c, dk, A) { cy(g, .05, .05, 2.2, dk, 0, 0, 0, 6); const s = cy(g, .2, .2, .3, EM(0xd8443a), 0, 2.2, 0, 8); A.push([s, 'blink', 1]); },
  turret(g, c, dk, A) { cy(g, .5, .6, .7, dk, 0, 0, 0, 8); const h = new THREE.Group(); h.position.y = .9; bx(h, .6, .4, .8, c, 0, 0, 0); bx(h, .4, .3, .05, EM(0xffefc0), 0, .05, .41); g.add(h); A.push([h, 'sweep', 1]); },
  scarecrow(g, c, dk) { bx(g, .1, 2, .1, 0x5a3a22, 0, 0, 0); bx(g, 1.4, .1, .1, 0x5a3a22, 0, 1.5, 0); bx(g, .7, .8, .3, 0x9a6a4a, 0, 1, 0); bx(g, .35, .35, .35, 0xd8c070, 0, 1.85, 0); },
  spikes(g, c) { bx(g, 1.8, .06, 1.8, c, 0, 0, 0); for (let i = 0; i < 9; i++) cy(g, 0, .08, .3, 0x888888, -.6 + (i % 3) * .6, .06, -.6 + Math.floor(i / 3) * .6, 4); },
  cart(g, c, dk) { bx(g, 1.4, .8, 1, new THREE.MeshLambertMaterial({ color: c, wireframe: true }), 0, .4, 0); for (const [x, z] of [[-.6, -.4], [.6, -.4], [-.6, .4], [.6, .4]]) cy(g, .15, .15, .08, 0x222222, x, .05, z, 8, { x: 1.57 }); },
  forklift(g, c, dk) { bx(g, 1.4, 1, 2.2, 0xd0a030, 0, .3, 0); bx(g, 1.2, 1.2, .1, dk, 0, 1.3, -.4); for (const x of [-.6, .6]) bx(g, .1, 3, .1, 0x333333, x, 0, 1.2); for (const x of [-.35, .35]) bx(g, .15, .05, 1.2, 0x444444, x, .3, 1.8); for (const z of [-.7, .7]) cy(g, .3, .3, 1.6, 0x222222, 0, .3, z, 10, { z: 1.57 }); },
  crane(g, c, dk, A) { bx(g, 3, .8, 3, dk, 0, 0, 0); const b = new THREE.Group(); b.position.y = .8; bx(b, 1.4, 1.2, 1.6, 0xd0a030, 0, 0, 0); const arm = bx(b, .5, .5, 7, 0xd0a030, 0, 1.6, 3, { x: -.4 }); g.add(b); A.push([b, 'spiny', .1]); },
  zipline(g, c, dk) { cy(g, .12, .15, 4, dk, 0, 0, 0, 6); bx(g, .6, .1, .1, c, 0, 3.9, 0); },
  truck(g, c, dk) { bx(g, 2, 1, 4.6, c, 0, .5, 0); bx(g, 1.9, 1.1, 1.6, dk, 0, 1.5, 1.4); for (const [x, z] of [[-1, 1.4], [1, 1.4], [-1, -1.4], [1, -1.4]]) cy(g, .45, .45, .3, 0x1f1d1b, x, .3, z, 10, { z: 1.57 }); },
  workbench(g, c, dk) { bx(g, 1.8, .1, .9, 0x8c6239, 0, .85, 0); for (const [x, z] of [[-.8, -.35], [.8, -.35], [-.8, .35], [.8, .35]]) bx(g, .1, .85, .1, c, x, 0, z); bx(g, .3, .25, .2, dk, .6, .95, 0); bx(g, .5, .05, .15, 0x888888, -.4, .95, .2); },
  forge(g, c, dk, A) { bx(g, 1.3, .9, 1, c, 0, 0, 0); cy(g, .25, .4, 1.4, dk, 0, .9, -.2, 6); const f = bx(g, .6, .25, .05, EM(0xe86a1a), 0, .4, .51); A.push([f, 'glow', 1]); bx(g, .6, .35, .3, 0x333333, .9, 0, .2); },
  ebench(g, c, dk, A) { bx(g, 1.6, .1, .8, c, 0, .85, 0); for (const x of [-.7, .7]) bx(g, .1, .85, .7, dk, x, 0, 0); const s = bx(g, .5, .35, .05, EM(0x9bc53d), 0, .95, -.25); A.push([s, 'blink', .7]); },
  chemstation(g, c, dk) { bx(g, 1.4, .9, .7, c, 0, 0, 0); for (let i = 0; i < 3; i++) cy(g, .1, .14, .3, pick([0x9bc53d, 0x7d9cb3, 0xd8443a]), -.4 + i * .4, .9, 0, 8); },
  kitchen(g, c, dk) { bx(g, 1.8, .9, .7, c, 0, 0, 0); bx(g, 1.8, .05, .7, 0xb0a890, 0, .9, 0); cy(g, .2, .2, .25, 0x777777, -.4, .95, 0, 10); bx(g, .4, .05, .3, 0x8c6239, .4, .95, 0); },
  vbay(g, c, dk) { for (const x of [-1.8, 1.8]) bx(g, .2, 2.4, .2, dk, x, 0, 0); bx(g, 3.8, .2, .3, c, 0, 2.4, 0); bx(g, 3, .15, 1.5, c, 0, .3, 0); },
});
// placed props (crafted items with "place")
function propModel(it) {
  const g = new THREE.Group(), c = it.c, k = it.s.place, A = [];
  if (k === 'crate') bx(g, 1, .8, .7, 0x7a5a3a, 0, 0, 0), bx(g, 1.02, .08, .72, c, 0, .7, 0);
  else if (k === 'locker') bx(g, .8, 1.8, .6, c, 0, 0, 0), bx(g, .05, .3, .05, 0x222222, .3, 1, .31);
  else if (k === 'barrel') cy(g, .38, .38, .95, 0x3d5a7a, 0, 0, 0, 10), cy(g, .4, .4, .05, c, 0, .9, 0, 10);
  else if (k === 'bed') bx(g, 1, .35, 2, 0x5a4a3a, 0, 0, 0), bx(g, .95, .15, 1.9, 0x8a7a6a, 0, .35, 0);
  else if (k === 'seat') bx(g, .6, .45, .6, c, 0, 0, 0), bx(g, .6, .6, .08, c, 0, .45, -.26);
  else if (k === 'table') bx(g, 1.2, .08, .8, 0x8c6239, 0, .7, 0), bx(g, .08, .7, .08, c, -.5, 0, -.3), bx(g, .08, .7, .08, c, .5, 0, .3);
  else if (k === 'light') { cy(g, .04, .06, 1.4, 0x3a3026, 0, 0, 0, 6); const l = cy(g, .14, .14, .25, EM(0xffd890), 0, 1.4, 0, 8); A.push([l, 'lamp', 1]); }
  else if (k === 'spikes') { bx(g, 1.6, .05, 1, c, 0, 0, 0); for (let i = 0; i < 6; i++) cy(g, 0, .06, .25, 0x999999, -.6 + (i % 3) * .6, .05, i < 3 ? -.25 : .25, 4); }
  else if (k === 'wall') bx(g, 2.4, 1.6, .25, c, 0, 0, 0);
  else if (k === 'trap') bx(g, .6, .12, .4, c, 0, 0, 0), bx(g, .5, .04, .04, 0x999999, 0, .14, 0);
  else if (k === 'alarm') cy(g, .04, .04, 1, 0x3a3026, 0, 0, 0, 6), bx(g, .3, .3, .1, c, 0, 1, 0);
  else if (k === 'rug') bx(g, 2, .03, 1.4, c, 0, 0, 0);
  else { bx(g, .5, 1, .5, c, 0, 0, 0); cy(g, .3, .1, .4, 0xd4692f, 0, 1, 0, 6); }
  g.userData.anim = A; return g;
}

// runtime machine objects
const MOBJ = new Map();
function spawnMachine(m) {
  const def = mdef(m); if (!def) return;
  const o = machineModel(def), y = height(m.x, m.z); o.position.set(m.x, y, m.z); o.rotation.y = m.r || 0; scene.add(o);
  m._o = o; m._r = (FOOT[def.fam] || .75) * def.scale; m._walk = def.fam === 'spikes'; m._y = y;
  m.inv = m.inv || []; m.out = m.out || []; m.mods = m.mods || []; if (m.cond == null) m.cond = 100; if (m.e == null) m.e = 0; if (m.wd == null) { m.wd = 0; m.wc = 0; } if (m.fuel == null) m.fuel = 0;
  if (def.s.plots && !m.plots) m.plots = Array.from({ length: def.s.plots }, () => null);
  MOBJ.set(m.uid, m);
}
function removeMachine(m) { scene.remove(m._o); MOBJ.delete(m.uid); G.machines.splice(G.machines.indexOf(m), 1); G.links = G.links.filter(l => l.a !== m.uid && l.b !== m.uid); rebuildLinks(); }
const PROPS3D = new Map();
function spawnProp(pr) { const it = I[pr.id]; const o = propModel(it), y = height(pr.x, pr.z); o.position.set(pr.x, y, pr.z); o.rotation.y = pr.r || 0; scene.add(o); pr._o = o; pr.inv = pr.inv || []; pr._y = y;
  if (it.s.place === 'wall' || it.s.place === 'locker') { const c = Math.cos(pr.r || 0), s = Math.sin(pr.r || 0), hw = it.s.place === 'wall' ? 1.2 : .4, hd = it.s.place === 'wall' ? .15 : .3, ex = Math.abs(c * hw) + Math.abs(s * hd), ez = Math.abs(s * hw) + Math.abs(c * hd); pr._obs = addObs({ x0: pr.x - ex, x1: pr.x + ex, z0: pr.z - ez, z1: pr.z + ez, y0: y, y1: y + 1.7 }); } }
function removeProp(pr) { scene.remove(pr._o); if (pr._obs) remObs(pr._obs); G.props.splice(G.props.indexOf(pr), 1); }
const modLvl = (m, k) => m.mods.filter(x => x && I[x].mod === k).reduce((a, x) => a + I[x].grade, 0);
const mCap = m => Math.round((mdef(m).s.cap || 0) * (1 + modLvl(m, 'store') * .5));
const mStore = m => Math.round((mdef(m).s.store || 0) * (1 + modLvl(m, 'store') * .5));
const mSpeed = m => (mdef(m).s.rate || 1) * (1 + modLvl(m, 'speed') * .25) * (m.cond < 30 ? .6 : 1);
const mUse = m => (mdef(m).s.use || 0) * (1 - modLvl(m, 'eff') * .15);
const isWire = m => { const s = mdef(m).s; return !!(s.gen || s.use || (mdef(m).grp === 'power') || s.manual) && !s.burn || mdef(m).fam === 'fuelgen'; };
const isPipe = m => { const s = mdef(m).s; return !!(s.cap || s.rain || s.conv || s.pump || s.wuse || mdef(m).fam === 'sprinkler'); };
const isBelt = m => { const s = mdef(m).s; return !!(s.proc || s.store || s.cook || s.burn || s.feed || s.eggs || s.scav || s.sort) && !s.station; };

// ---------- links (wire / pipe / belt) ----------
let LINK3D = [], NETS = { wire: new Map(), pipe: new Map() };
function rebuildLinks() {
  for (const o of LINK3D) scene.remove(o); LINK3D = [];
  for (const L of G.links) {
    const a = MOBJ.get(L.a), b = MOBJ.get(L.b); if (!a || !b) continue;
    const A = new THREE.Vector3(a.x, a._y + (L.t === 'wire' ? 1.6 : .3), a.z), B = new THREE.Vector3(b.x, b._y + (L.t === 'wire' ? 1.6 : .3), b.z);
    if (L.t === 'wire') { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, p = A.clone().lerp(B, t); p.y -= Math.sin(t * Math.PI) * A.distanceTo(B) * .06; pts.push(p); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xc9773a })); scene.add(l); LINK3D.push(l); }
    else { const d = A.distanceTo(B), mid = A.clone().lerp(B, .5); const geo = L.t === 'pipe' ? gcyl(.08, .08, 1, 6) : gbox(.5, .08, 1); const m = new THREE.Mesh(geo, mat(L.t === 'pipe' ? 0x6a7f8f : 0x2a2622)); m.position.copy(mid); m.lookAt(B); if (L.t === 'pipe') m.rotateX(Math.PI / 2); m.scale[L.t === 'pipe' ? 'y' : 'z'] = d; scene.add(m); LINK3D.push(m); L._m = m; }
  }
  // union-find for wire and pipe networks
  for (const t of ['wire', 'pipe']) {
    const par = new Map(), f = x => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
    for (const m of G.machines) par.set(m.uid, m.uid);
    for (const L of G.links) if (L.t === t && par.has(L.a) && par.has(L.b)) par.set(f(L.a), f(L.b));
    const nets = new Map(); for (const m of G.machines) { const r = f(m.uid); if (!nets.has(r)) nets.set(r, []); nets.get(r).push(m); m['_' + t] = r; }
    NETS[t] = nets;
  }
}
function linkable(a, b, t) {
  if (a === b) return 'Pick a different machine';
  const range = Math.max(mdef(a).s.range || 0, mdef(b).s.range || 0, t === 'belt' ? 10 : 14);
  if (Math.hypot(a.x - b.x, a.z - b.z) > range) return 'Too far apart (' + range + ' m max' + (t === 'wire' ? ', a Power Relay reaches further' : '') + ')';
  if (t === 'wire' && !(isWire(a) || mdef(a).fam === 'zipline') ) return mdef(a).n + ' does not use power';
  if (t === 'wire' && !(isWire(b) || mdef(b).fam === 'zipline')) return mdef(b).n + ' does not use power';
  if (t === 'pipe' && (!isPipe(a) || !isPipe(b))) return 'Both machines need water tanks';
  if (t === 'belt' && (!isBelt(a) || !isBelt(b))) return 'Both machines need item slots';
  if (G.links.some(L => L.t === t && (L.a === a.uid && L.b === b.uid || L.a === b.uid && L.b === a.uid))) return 'Already linked';
  return '';
}

// ---------- machine simulation (fixed tick) ----------
let tickAcc = 0;
const sunNow = () => sunLevel() * (1 - WX.rain * .6);
const nearPond = m => Math.hypot(m.x - POND.x, m.z - POND.z) < POND.r + 9;
function machineWork(m) { // does the machine have something to do (wants power)?
  const def = mdef(m), s = def.s; if (!m.on && m.on !== undefined) return false; if (m.cond <= 0) return false;
  if (s.proc) return !!procRecipe(m);
  if (s.cook) return !!m.cook;
  if (s.fridge) return true;
  if (def.fam === 'heater') return Math.hypot(P.x - m.x, P.z - m.z) < 14 || isNight();
  if (def.fam === 'lamp' || def.fam === 'flood' || def.fam === 'turret' || def.fam === 'efence') return isNight() || WX.storm || !!m.alwaysOn;
  if (s.pump) return m.wd + m.wc < mCap(m);
  if (def.fam === 'purifier') return m.wd > .1;
  if (def.fam === 'alarm' || def.fam === 'arm' || def.fam === 'isorter' || def.fam === 'drone' || def.fam === 'sprinkler') return true;
  return !!s.use;
}
function procRecipe(m) {
  const k = mdef(m).s.proc; if (k === 'recycle') { const s = m.inv.find(s => s && RR.RECIPE[s.id] && RR.RECIPE[s.id].kind === 'craft'); return s ? { recycle: s } : null; }
  for (const r of RR.PROC[k] || []) { if (r[4] && mdef(m).T < r[4]) continue; const [id, q] = r[0]; if (stCount(m.inv, id) >= q) return r; } return null;
}
const stCount = (arr, id) => arr.reduce((n, s) => n + (s && s.id === id ? s.n : 0), 0);
function stTake(arr, id, n) { for (let i = 0; i < arr.length && n > 0; i++) { const s = arr[i]; if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) { arr.splice(i, 1); i--; } } } }
function stAdd(arr, id, n, cap, extra) { n = Math.round(n); if (n <= 0) return 0; const mx = stackMax(id); let left = n; for (const s of arr) if (s.id === id && s.n < mx && !extra) { const k = Math.min(left, mx - s.n); s.n += k; left -= k; } while (left > 0 && arr.length < (cap || 24)) { const k = Math.min(left, mx); arr.push(Object.assign(newStack(id, k), extra || {})); left -= k; } return n - left; }
function burnFuel(m, dt) { // returns true while fire burns
  if (m.fuel <= 0) { const s = m.inv.find(s => RR.BURN[s.id] && (mdef(m).s.burn === 'any' || s.id === 'fuel')); if (s) { m.fuel = RR.BURN[s.id]; stTake(m.inv, s.id, 1); } }
  if (m.fuel > 0) { m.fuel -= dt; return true; } return false;
}
function machineTick(dt) {
  const ms = G.machines; if (!ms.length) return;
  for (const m of ms) { m._work = machineWork(m); m._pow = 0; m._act = false; }
  // power networks
  for (const net of NETS.wire.values()) {
    let gen = 0, dem = 0; const bats = [];
    for (const m of net) {
      const d = mdef(m), s = d.s; if (m.cond <= 0) continue;
      if (s.gen) {
        let g = s.gen * (m.cond < 30 ? .6 : 1);
        if (d.fam === 'wind') g *= WX.wind; else if (d.fam === 'solar') g *= sunNow(); else if (d.fam === 'waterwheel') g *= nearPond(m) ? 1 : 0;
        else if (d.fam === 'fuelgen') g *= (net.some(x => x._work && x !== m) || bats.length) && burnFuel(m, dt) ? 1 : 0;
        else if (s.manual) g *= m._crank > 0 ? 1 : 0;
        m._out = g; gen += g; if (g > 0) m._act = true;
      }
      if (s.store) bats.push(m);
      if (m._work && s.use) dem += mUse(m);
    }
    let ratio = 1, net2 = (gen - dem) / 60 * dt;   // energy units: watt-minutes
    if (net2 >= 0) { for (const b of bats) { const cap = mStore(b), k = Math.min(net2, cap - b.e); b.e += k; net2 -= k; if (net2 <= 0) break; } }
    else { let need = -net2; for (const b of bats) { const k = Math.min(need, b.e); b.e -= k; need -= k; } ratio = dem > 0 ? clamp(1 - need / (dem / 60 * dt), 0, 1) : 1; }
    net.ratio = ratio; net.gen = gen; net.dem = dem; net.store = bats.reduce((a, b) => a + b.e, 0); net.cap = bats.reduce((a, b) => a + mStore(b), 0);
    for (const m of net) if (mdef(m).s.use) m._pow = m._work ? ratio * (gen + net.store > 0 ? 1 : 0) : 0;
  }
  for (const m of ms) { // self-powered variants
    const pv = mdef(m).s.pv; if (!m._work) continue;
    if (pv === 'sol' && sunNow() > .2) m._pow = Math.max(m._pow, sunNow());
    if (pv === 'fuel' && m._pow < 1 && burnFuel(m, dt)) m._pow = 1;
  }
  // water networks
  for (const net of NETS.pipe.values()) {
    for (const m of net) {
      const d = mdef(m), s = d.s, cap = mCap(m); if (m.cond <= 0) continue;
      if (s.rain && WX.rain > .1) { m.wd = Math.min(cap - m.wc, m.wd + s.rain * WX.rain * dt / 60 * 4); m._act = true; }
      if (s.pump && m._pow > 0) { m.wd = Math.min(cap - m.wc, m.wd + s.pump * m._pow * (nearPond(m) ? 1 : .3) * dt / 60 * 3); m._act = true; }
      if (s.conv) { let rate = s.conv * dt / 60 * 3 * (1 + modLvl(m, 'speed') * .25);
        if (d.fam === 'boiler') rate *= m.wd > .05 && burnFuel(m, dt) ? 1 : 0; else if (d.fam === 'purifier') rate *= m._pow;
        const k = Math.min(m.wd, rate); m.wd -= k; m.wc += k; if (k > 0) m._act = true; }
    }
    // share water across the network in proportion to tank size
    if (net.length > 1) { let D2 = 0, C2 = 0, CAP = 0; for (const m of net) { D2 += m.wd; C2 += m.wc; CAP += mCap(m); } if (CAP > 0) for (const m of net) { const f = mCap(m) / CAP; m.wd = D2 * f; m.wc = C2 * f; } }
  }
  for (const m of ms) {
    const d = mdef(m), s = d.s; if (m.cond <= 0) continue;
    // processing
    if (s.proc && s.proc !== 'sort') {
      const r = procRecipe(m), pw = s.use ? m._pow : (s.burn ? (burnFuel(m, dt) ? 1 : 0) : 0);
      if (r && pw > 0) { m.prog = (m.prog || 0) + dt * mSpeed(m) * pw / (r.recycle ? 6 : r[2]); m._act = true;
        if (m.prog >= 1) { m.prog = 0;
          if (r.recycle) { const it = r.recycle, rec = RR.RECIPE[it.id]; stTake(m.inv, it.id, 1); for (const [i, q] of rec.ins) if (I[i]) stAdd(m.out, i, Math.max(i === rec.ins[0][0] ? 1 : 0, Math.floor(q * .6))); learnFamily(it.id); }
          else { stTake(m.inv, r[0][0], r[0][1]); for (const [i, q] of r[1]) stAdd(m.out, i, q); if (r[3]) for (const [i, p] of r[3]) if (Math.random() < p) stAdd(m.out, i, 1); }
        } }
    }
    // cooking
    if (m.cook) { let heat = 0; if (s.burn) heat = burnFuel(m, dt) ? 1 : 0; else if (s.use) heat = m._pow; else heat = .6;
      if (heat > 0) { m.cook.p += dt * heat * (s.speed || 1) * (1 + modLvl(m, 'speed') * .25) / m.cook.time; m._act = true;
        if (m.cook.p >= 1) finishCook(m); } }
    else if (d.fam === 'campfire' || d.fam === 'stove') { if (burnFuel(m, dt)) m._act = true; }
    // greenhouse growth
    if (m.plots) { const water = m.wd + m.wc > .2 || sprinklerNear(m); let used = 0;
      for (const p of m.plots) if (p && p.g < 1) { if (water) { p.g += dt / (DAY * 1.2) * (s.rate || 1) * (sunNow() > .1 ? 1 : .5); used += .02 * dt; m._act = true; } }
      if (used) { const k = Math.min(used, m.wd); m.wd -= k; m.wc = Math.max(0, m.wc - (used - k)); } }
    // coop: eggs while fed
    if (s.eggs && stCount(m.inv, 'feed') > 0) { m.eggT = (m.eggT || 0) + dt * s.eggs; if (m.eggT >= DAY / 4) { m.eggT = 0; stTake(m.inv, 'feed', 1); stAdd(m.out, 'egg', rint(1, 2)); } m._act = true; }
    if (s.fish && G.pondClean && nearPond(m)) { m.fishT = (m.fishT || 0) + dt * s.fish; if (m.fishT >= 90) { m.fishT = 0; stAdd(m.out, 'fish', 1, 12); } m._act = true; }
    if (s.scav && (d.fam === 'drone' ? m._pow > 0 : burnFuel(m, dt))) { m.scT = (m.scT || 0) + dt * s.scav; if (m.scT >= 50) { m.scT = 0; for (const [i, q] of rollLoot(d.fam === 'truck' ? 'car' : 'pile', 1)) stAdd(m.out, i, q, mStore(m) || 16); } m._act = true; }
    if (d.fam === 'arm' && m._pow > 0) { m.armT = (m.armT || 0) + dt; if (m.armT > 2) { m.armT = 0; armMove(m); } }
    if (s.feed) { m.fdT = (m.fdT || 0) + dt; if (m.fdT > 4) { m.fdT = 0; feederTick(m); } }
    if (s.fridge && m._pow > 0) for (const st of m.inv) if (st.e) st.e += dt / DAY;
    // wear and storms
    if (m._act || m._pow > 0) m.cond -= .02 * s.wear * dt;
    if (WX.storm && !modLvl(m, 'weather') && !shelterNear(m.x, m.z) && d.grp !== 'station') m.cond -= .22 * s.wear * dt;
    if (modLvl(m, 'repair')) m.cond = Math.min(100, m.cond + .02 * modLvl(m, 'repair') * dt);
    if (m.cond <= 0) { m.cond = 0; if (!m._brokeMsg) { m._brokeMsg = 1; toast(d.n + ' broke down. Repair it with a hammer or wrench.', 'bad'); } } else m._brokeMsg = 0;
  }
  // belts: move one item per second along each belt (twice as fast from a Conveyor Hub)
  G._beltT = (G._beltT || 0) + dt;
  if (G._beltT >= .5) { G._beltT = 0;
    for (const L of G.links) if (L.t === 'belt') { const a = MOBJ.get(L.a), b = MOBJ.get(L.b); if (!a || !b) continue;
      L.acc = (L.acc || 0) + .5 * (mdef(a).s.boost || mdef(b).s.boost ? 2 : 1); if (L.acc < 1) continue; L.acc = 0;
      const src = a.out.length ? a.out : (mdef(a).s.store && !mdef(a).s.fridge ? a.inv : null); if (!src || !src.length) continue;
      let st = src[0]; if (mdef(a).fam === 'isorter' && a.sortId) { const outs = G.links.filter(x => x.t === 'belt' && x.a === a.uid); const first = outs[0] === L; st = src.find(s => (s.id === a.sortId) === first); if (!st) continue; }
      if (accepts(b, st.id)) { if (stAdd(b.inv, st.id, 1, 24, st.e ? { e: st.e } : null)) { stTake(src, st.id, 1); L.pulse = 1; } } } }
}
function accepts(m, id) {
  const s = mdef(m).s, it = I[id];
  if (s.proc === 'recycle') return !!(RR.RECIPE[id] && RR.RECIPE[id].kind === 'craft');
  if (s.proc) return (RR.PROC[s.proc] || []).some(r => r[0][0] === id);
  if (s.burn && RR.BURN[id] && (s.burn === 'any' || id === 'fuel')) return m.inv.length < 6;
  if (s.fridge) return !!(it.food);
  if (s.eggs) return id === 'feed';
  if (s.store || s.feed) return m.inv.reduce((n, x) => n + x.n, 0) < mStore(m) * 10;
  return false;
}
function armMove(m) {
  const R = mdef(m).s.reach; const near = G.machines.filter(o => o !== m && Math.hypot(o.x - m.x, o.z - m.z) < R);
  for (const a of near) if (a.out.length) { const st = a.out[0]; const b = near.find(o => o !== a && accepts(o, st.id)); if (b && stAdd(b.inv, st.id, 1)) { stTake(a.out, st.id, 1); m._act = true; return; } }
}
function feederTick(m) {
  const R = mdef(m).s.feed;
  for (const o of G.machines) { if (o === m || Math.hypot(o.x - m.x, o.z - m.z) > R) continue; const s = mdef(o).s;
    if (s.burn && o.fuel < 20 && !o.inv.some(x => RR.BURN[x.id])) { const f = m.inv.find(x => RR.BURN[x.id] && (s.burn === 'any' || x.id === 'fuel')); if (f) { stAdd(o.inv, f.id, 1); stTake(m.inv, f.id, 1); } }
    if (s.eggs && stCount(o.inv, 'feed') < 2 && stCount(m.inv, 'feed')) { stAdd(o.inv, 'feed', 1); stTake(m.inv, 'feed', 1); } }
}
function sprinklerNear(m) { return G.machines.some(o => mdef(o).fam === 'sprinkler' && o._pow > 0 && Math.hypot(o.x - m.x, o.z - m.z) < mdef(o).s.radius && o.wd + o.wc + (NETS.pipe.get(o._pipe) || []).reduce((a, x) => a + x.wd + x.wc, 0) > .2); }
function heatNear(x, z) { let w = 0; for (const m of G.machines) { const d = mdef(m), s = d.s; if (!s.warm) continue; const on = d.fam === 'shelter' || (s.burn ? m.fuel > 0 : m._pow > .2); if (!on) continue; const r = d.fam === 'shelter' ? s.shelter : 7 * d.scale; const dist = Math.hypot(m.x - x, m.z - z); if (dist < r) w += s.warm * (1 - dist / r * .6); } return Math.min(45, w); }
function shelterNear(x, z) { return G.machines.some(m => mdef(m).fam === 'shelter' && m.cond > 0 && Math.hypot(m.x - x, m.z - z) < mdef(m).s.shelter); }
// light sources: [x,z,radius]
function lightsList() {
  const L = []; for (const m of G.machines) { const d = mdef(m), s = d.s; if (!s.light) continue; const on = s.burn ? m.fuel > 0 : m._pow > .2; if (on) L.push([m.x, m.z, s.light * (m._pow > 0 ? Math.max(.5, m._pow) : 1), m]); }
  for (const p of G.props) { const s = I[p.id].s; if (s.light && isNight()) L.push([p.x, p.z, s.light * .8, p]); }
  return L;
}

// ---------- cooking ----------
function resolveCook(items, methods) { // items: array of ids in the pot
  if (!items.length) return null;
  const bases = items.filter(i => Object.values(RR.DISH_ITEM).includes(i));
  if (bases.length === 1 && methods.includes('boil')) {
    const b = Object.keys(RR.DISH_ITEM).find(k => RR.DISH_ITEM[k] === bases[0]);
    const adds = [...new Set(items.filter(i => i !== bases[0]).map(i => RR.addOf(i)).filter(Boolean))];
    let key = RR.dishKey(b, adds);
    if (!RR.RECIPE['dish:' + key]) key = RR.dishKey(b, adds.slice(0, 2));
    const r = RR.RECIPE['dish:' + key]; if (r) return { r, use: items };
  }
  if (items.length === 1) { for (const m of methods) { const r = RR.RECIPE['cook:' + m + ':' + items[0]]; if (r) return { r, use: items }; } }
  if (methods.includes('boil') && items.some(i => I[i].food)) return { r: RR.RECIPE['cook:boil:junk'], use: items, junk: 1 };
  return null;
}
function startCook(m, items) {
  const d = mdef(m), methods = (d.s.cook || '').split(' '), res = resolveCook(items, methods);
  if (!res) return 'That will not cook here. Try a different station or different ingredients.';
  const boil = res.r.method === 'boil';
  if (boil) { // needs clean water: from bag, or from a linked water network
    const net = (NETS.pipe.get(m._pipe) || []).filter(x => x.wc >= 1);
    if (invCount('water_clean')) { invTake('water_clean', 1); invAdd('bottle', 1); } else if (invCount('bottled_water')) invTake('bottled_water', 1); else if (net.length) net[0].wc -= 1; else return 'Boiling needs 1 clean water (a bottle in your bag or a piped tank).';
  }
  for (const i of items) invTake(i, 1);
  m.cook = { rid: res.r.id, p: 0, time: res.r.time, q: (d.s.bonus || 0) > Math.random() * .4 ? 1 : 0, junk: res.junk };
  sfx('craft'); return '';
}
function finishCook(m) {
  const r = RR.RECIPE[m.cook.rid]; stAdd(m.out, r.out, 1, 24, m.cook.q ? { q: 1 } : null);
  if (!G.dishes.includes(r.id) && !m.cook.junk) { G.dishes.push(r.id); toast('New recipe in your cookbook: ' + I[r.out].n, 'rust'); sfx('good'); }
  G.stats.cooked++; m.cook = null; if (r.out.startsWith('dish:') || r.out === 'ramen_pack') checkGoals();
}

// ---------- loot ----------
function rollLoot(type, bonus) {
  const L = RR.LOOT[type], [lo, hi] = L[4], out = [], tbl = L[5], tot = tbl.reduce((a, x) => a + x[1], 0);
  const n = rint(lo, hi) + (bonus || 0);
  for (let k = 0; k < n; k++) { let r = Math.random() * tot; for (const e of tbl) { r -= e[1]; if (r <= 0) { let id = e[0]; if (id[0] === '#') id = pick(RR.LOOT_GROUPS[id.slice(1)]); out.push([id, rint(e[2] || 1, e[3] || e[2] || 1)]); break; } } }
  return out;
}
const NODE_TOOL = { car: 'pry', container: 'pry', appliance: 'cut', pit: 'dig', pile: 'search', bag: 'search', heavy: 'pry' };
function nodeLeft(n) { const s = G.nodes[n.i]; return s ? s[0] : RR.LOOT[n.type][2]; }
function heavyLifted(n) { return G.machines.some(m => mdef(m).s.heavy && m.cond > 0 && Math.hypot(m.x - n.x, m.z - n.z) < mdef(m).s.heavy); }
function searchNode(n) {
  const L = RR.LOOT[n.type], left = nodeLeft(n); if (left <= 0) return;
  const tool = bestTool(NODE_TOOL[n.type]), det = bestTool('detect');
  const got = rollLoot(n.type, (tool ? 1 : 0) + (det && Math.random() < .3 ? 1 : 0));
  if (det && Math.random() < .12 * I[det.id].s.p) got.push([pick(['magnet', 'gold', 'pristine', 'board']), 1]);
  for (const [id, q] of got) invAdd(id, q);
  if (tool) wear(tool, 1); if (det) wear(det, .5);
  G.nodes[n.i] = [left - 1, G.day + L[3] + (Math.random() < .5 ? 1 : 0)];
  toast('Found ' + got.map(([id, q]) => (q > 1 ? q + ' × ' : '') + I[id].n).join(', '), 'rust'); sfx('pick');
  G.stats.searched++; checkGoals();
}

// ---------- learning ----------
function learn(ids, quiet) { let n = 0; for (const id of ids) if (RR.RECIPE[id] && !G.known.includes(id)) { G.known.push(id); n++; } if (n && !quiet) { toast('Learned ' + n + ' new recipe' + (n > 1 ? 's' : ''), 'rust'); sfx('good'); } return n; }
function learnFamily(itemId) { const it = I[itemId]; if (!it) return 0; const ids = it.base ? RR.RECIPES.filter(r => r.base === it.base && r.t === it.t).map(r => r.id) : [itemId]; return learn(ids); }
function bestStation() { let b = 0; for (const m of G.machines) if (mdef(m).s.station) b = Math.max(b, mdef(m).T); return b; }
function useBlueprint() {
  const lim = bestStation() + 1, pool = RR.RECIPES.filter(r => r.kind === 'craft' && !G.known.includes(r.id) && (r.stt || 0) <= lim);
  const pref = pool.filter(r => r.base && G.known.some(k => RR.RECIPE[k].base === r.base)); const src = pref.length > 8 ? pref : pool;
  const got = []; for (let i = 0; i < 12 && src.length; i++) got.push(src.splice(Math.floor(Math.random() * src.length), 1)[0].id);
  return learn(got);
}
function useMachineBlueprint() {
  const fams = Object.keys(RR.FAM).filter(f => (G.mknown[f] || 1) < 5 && G.built.some(id => RR.MACH[id].fam === f));
  const f = pick(fams.length ? fams : Object.keys(RR.FAM).filter(f => (G.mknown[f] || 1) < 5)); if (!f) return '';
  G.mknown[f] = (G.mknown[f] || 1) + 1; toast('Unlocked tier ' + G.mknown[f] + ' ' + RR.FAM[f].n, 'rust'); sfx('good'); return f;
}
function experiment() {
  if (invCount('scrap') < 2) return 'Experimenting needs 2 Scrap Metal.';
  invTake('scrap', 2);
  const lim = bestStation() + 1, pool = RR.RECIPES.filter(r => r.kind === 'craft' && !G.known.includes(r.id) && (r.stt || 0) <= lim && r.ins.every(([i]) => invCount(i) > 0));
  if (!pool.length || Math.random() < .25) return 'You tinker for a while. Nothing clicks. Try carrying different materials.';
  const r = pick(pool); learn([r.id], true); return 'Eureka! You worked out how to make ' + I[r.out].n + '.';
}
function takeApart(slot) {
  const s = G.inv[slot]; if (!s) return; const rec = RR.RECIPE[s.id]; if (!rec || rec.kind !== 'craft') return;
  const f = s.d != null && I[s.id].dur ? s.d / I[s.id].dur : 1;
  for (const [i, q] of rec.ins) { const k = Math.floor(q * .5 * f); if (k) invAdd(i, k); }
  s.n--; if (!s.n) G.inv[slot] = null; const n = learnFamily(s.id); toast('Took apart ' + I[s.id].n + (n ? '' : '. You already knew how to make it'), 'rust'); sfx('craft'); refreshHot();
}

// ---------- crafting ----------
function stationsNear() { const st = {}; for (const m of G.machines) { const d = mdef(m); if (d.s.station && m.cond > 0 && Math.hypot(m.x - P.x, m.z - P.z) < 9) st[d.fam] = Math.max(st[d.fam] || 0, d.T); } return st; }
function campfireNear() { return G.machines.some(m => mdef(m).s.cook && Math.hypot(m.x - P.x, m.z - P.z) < 9); }
function stationOK(r) {
  if (!r.st) return true; if (r.st === 'campfire') return campfireNear();
  const st = stationsNear(); return (st[r.st] || 0) >= Math.max(1, r.stt);
}
function craft(rid, times) {
  const r = RR.RECIPE[rid]; times = times || 1; let made = 0;
  for (let k = 0; k < times; k++) { if (!hasAll(r.ins) || !stationOK(r)) break;
    for (const [i, q] of r.ins) invTake(i, q);
    const q = invCount('pristine') && I[r.out].dur ? (invTake('pristine', 1), 1) : 0;
    invAdd(r.out, r.q, q ? { q: 1, d: Math.round(I[r.out].dur * 1.3) } : null); made++; }
  if (made) { G.stats.crafted += made; sfx('craft'); toast('Made ' + (made * r.q > 1 ? made * r.q + ' × ' : '') + I[r.out].n, 'good'); checkGoals(); }
  return made;
}

// ---------- building ----------
let BUILD = null; // {id, kind:'m'|'p', rot, ghost, ok}
const GHOST_OK = new THREE.MeshBasicMaterial({ color: 0x9bc53d, transparent: true, opacity: .42, depthWrite: false }), GHOST_NO = new THREE.MeshBasicMaterial({ color: 0xd8443a, transparent: true, opacity: .42, depthWrite: false });
function startBuild(id, kind) {
  cancelBuild(); const g = kind === 'p' ? propModel(I[id]) : machineModel(RR.MACH[id]);
  g.traverse(o => { if (o.isMesh) o.material = GHOST_OK; }); scene.add(g);
  BUILD = { id, kind, rot: 0, ghost: g, ok: false, x: 0, z: 0 }; closePanel(); lockPointer();
  $('buildbar').classList.remove('hide');
}
function cancelBuild() { if (BUILD) { scene.remove(BUILD.ghost); BUILD = null; $('buildbar').classList.add('hide'); } }
function buildCost(id) { return RR.MACH[id].cost; }
function buildUpdate() {
  if (!BUILD) return;
  const e = eye(), d = lookDir(); let x = P.x + d.x * 4, z = P.z + d.z * 4;
  for (let t = 1; t < 7; t += .25) { const px = e.x + d.x * t, py = e.y + d.y * t, pz = e.z + d.z * t; if (py <= height(px, pz)) { x = px; z = pz; break; } if (t > 5.5) { x = px; z = pz; } }
  BUILD.x = x; BUILD.z = z; const y = height(x, z);
  BUILD.ghost.position.set(x, y, z); BUILD.ghost.rotation.y = BUILD.rot;
  const r = BUILD.kind === 'm' ? (FOOT[RR.MACH[BUILD.id].fam] || .75) * RR.MACH[BUILD.id].scale : .6;
  let why = '';
  if (Math.abs(x) > 96 || Math.abs(z) > 96) why = 'Too close to the fence';
  else if (Math.hypot(x - POND.x, z - POND.z) < POND.r - 1 && RR.MACH[BUILD.id] && RR.MACH[BUILD.id].fam !== 'waterwheel') why = 'In the water';
  else if (Math.abs(height(x + r, z) - height(x - r, z)) > 1.3 || Math.abs(height(x, z + r) - height(x, z - r)) > 1.3) why = 'Ground too steep';
  else if (G.machines.some(m => Math.hypot(m.x - x, m.z - z) < m._r + r - .1)) why = 'Overlaps another machine';
  else if (obsAt(x, z).some(o => x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r && o.y1 > y + .4)) why = 'Something is in the way';
  else if (Math.hypot(x - P.x, z - P.z) < r + .2) why = 'Step back a little';
  else if (BUILD.kind === 'm' && !hasAll(buildCost(BUILD.id))) why = 'Missing parts';
  else if (BUILD.kind === 'p' && !invCount(BUILD.id)) why = 'You have none left';
  BUILD.ok = !why; const mt = why ? GHOST_NO : GHOST_OK; BUILD.ghost.traverse(o => { if (o.isMesh) o.material = mt; });
  $('buildbar').innerHTML = (BUILD.kind === 'm' ? RR.MACH[BUILD.id].n : I[BUILD.id].n) + ' &nbsp;·&nbsp; ' + (why ? '<b style="color:#e98a80">' + why + '</b>' : '<b>Click to place</b>') + (IS_TOUCH ? '' : ' &nbsp;·&nbsp; R rotate · Q cancel');
}
function placeBuild() {
  if (!BUILD || !BUILD.ok) { sfx('bad'); return; }
  if (BUILD.kind === 'm') {
    const def = RR.MACH[BUILD.id]; for (const [i, q] of def.cost) invTake(i, q);
    const m = { uid: G.uid++, id: def.id, x: BUILD.x, z: BUILD.z, r: BUILD.rot }; G.machines.push(m); spawnMachine(m);
    if (!G.built.includes(def.id)) G.built.push(def.id); G.stats.built++;
    if ((G.mknown[def.fam] || 1) < Math.min(2, 5) && def.T === 1) { G.mknown[def.fam] = 2; toast('You can now build tier 2 ' + RR.FAM[def.fam].n + 's', 'rust'); }
    rebuildLinks(); toast('Built ' + def.n, 'good'); sfx('build'); checkGoals();
    if (!hasAll(def.cost)) cancelBuild();
  } else {
    invTake(BUILD.id, 1); const pr = { id: BUILD.id, x: BUILD.x, z: BUILD.z, r: BUILD.rot }; G.props.push(pr); spawnProp(pr); sfx('build'); toast('Placed ' + I[BUILD.id].n, 'good'); checkGoals();
    if (!invCount(BUILD.id)) cancelBuild();
  }
}
function upgradeCost(m) { const def = mdef(m); if (def.T >= 5) return null; const nid = def.id.replace('.' + def.T, '.' + (def.T + 1)); const nd = RR.MACH[nid]; if (!nd) return null; return { id: nid, cost: nd.cost.map(([i, q]) => [i, Math.ceil(q * .6)]) }; }
function upgradeMachine(m) {
  const u = upgradeCost(m); if (!u) return 'Already top tier';
  if ((G.mknown[mdef(m).fam] || 1) < mdef(m).T + 1) return 'You have not unlocked tier ' + (mdef(m).T + 1) + ' yet. Machine blueprints unlock tiers.';
  if (!hasAll(u.cost)) return 'Missing parts';
  for (const [i, q] of u.cost) invTake(i, q); scene.remove(m._o); m.id = u.id; m.cond = 100; spawnMachine(m); if (!G.built.includes(u.id)) G.built.push(u.id);
  rebuildLinks(); sfx('build'); toast('Upgraded to ' + mdef(m).n, 'good'); checkGoals(); return '';
}
function repairMachine(m) {
  const tool = bestTool('repair'); if (!tool) return 'You need a hammer or wrench in your bag.';
  const need = Math.ceil((100 - m.cond) / 25); if (invCount('scrap') < need) return 'Repairs need ' + need + ' Scrap Metal.';
  invTake('scrap', need); m.cond = 100; wear(tool, 2); sfx('craft'); return '';
}
function dismantle(m) { for (const [i, q] of mdef(m).cost) { const k = Math.floor(q * .6); if (k) invAdd(i, k); } for (const s of [...m.inv, ...m.out]) invAdd(s.id, s.n); for (const x of m.mods) invAdd(x, 1); removeMachine(m); sfx('build'); }

// ---------- creatures ----------
const MOBS = [];
function mobModel(type) {
  const g = new THREE.Group();
  if (type === 'rat') { bx(g, .22, .14, .4, 0x5a504a, 0, 0, 0); bx(g, .12, .1, .14, 0x6a5e58, 0, .03, -.24); cy(g, .015, .01, .35, 0xb08a80, 0, .05, .35, 4, { x: 1.57 }); }
  else { const c = pick([0x4a3a2a, 0x2a2622, 0x7a5a3a, 0x8a7a6a]); bx(g, .45, .45, 1, c, 0, .45, 0); bx(g, .35, .35, .45, c, 0, .75, -.6); bx(g, .2, .15, .25, 0x1a1612, 0, .7, -.88); for (const [x, z] of [[-.17, -.35], [.17, -.35], [-.17, .35], [.17, .35]]) bx(g, .1, .45, .1, c, x, 0, z); bx(g, .06, .06, .4, c, 0, .8, .6, { x: -.6 }); const e1 = bx(g, .06, .06, .02, EM(0xe8d040), -.1, .82, -.83); const e2 = bx(g, .06, .06, .02, EM(0xe8d040), .1, .82, -.83); }
  scene.add(g); return g;
}
function spawnMob(type, x, z) { const o = mobModel(type); const m = { type, x, z, y: height(x, z), hp: type === 'rat' ? 6 : 30 + Math.max(0, G.day - 10) * 3, o, st: 'seek', t: 0, cd: 0, fleeT: 0 }; MOBS.push(m); return m; }
function killMob(m, drop) { scene.remove(m.o); MOBS.splice(MOBS.indexOf(m), 1); if (drop) { if (m.type === 'rat') invAdd('rat_meat', 1); else if (Math.random() < .3) invAdd('fabric', 1); G.stats.kills++; } }
function edgePoint() { const a = Math.random() * 6.283; return [clamp(Math.cos(a) * 110, -95, 95), clamp(Math.sin(a) * 110, -95, 95)]; }
let mobT = 0;
function threatTick(dt) {
  mobT -= dt; const T = D().threat, base = G.machines.length;
  if (mobT <= 0) { mobT = rnd(18, 30);
    // rats raid food storage
    if (G.day >= threatDay('rats')) { const food = G.props.filter(p => I[p.id].s.store && !I[p.id].s.seal && p.inv.some(s => I[s.id].food));
      if (food.length && Math.random() < .45 * T * (1 + base / 40) && MOBS.filter(m => m.type === 'rat').length < 3 + G.day / 4) { const tgt = pick(food); const a = Math.random() * 6.28; const r = spawnMob('rat', tgt.x + Math.cos(a) * 30, tgt.z + Math.sin(a) * 30); r.tgt = tgt; }
      else if (Math.random() < .3) { const a = Math.random() * 6.28; const r = spawnMob('rat', P.x + Math.cos(a) * 25, P.z + Math.sin(a) * 25); r.st = 'wander'; } }
    // dogs at night
    if (isNight() && G.day >= threatDay('dogs')) { const dogs = MOBS.filter(m => m.type === 'dog').length, cap = Math.round((1 + (G.day - threatDay('dogs')) / 3 + base / 25) * T);
      if (dogs < cap && Math.random() < .55) { const pack = G.day >= threatDay('packs') ? rint(2, Math.min(5, 2 + Math.floor((G.day - threatDay('packs')) / 3))) : 1; const [x, z] = edgePoint(); for (let i = 0; i < pack && dogs + i < cap + 2; i++) spawnMob('dog', x + rnd(-3, 3), z + rnd(-3, 3)); if (!G.warned.dogNight) { G.warned.dogNight = 1; toast('You hear dogs howling. Stay near light.', 'warn'); sfx('dog'); } } }
  }
  const lights = lightsList(); const pl = G.p.light && G.eq.light ? I[G.eq.light.id].s.light : 0;
  const decoys = G.machines.filter(m => mdef(m).s.decoy);
  for (const m of [...MOBS]) {
    m.cd -= dt; m.fleeT -= dt;
    const dx = P.x - m.x, dz = P.z - m.z, dist = Math.hypot(dx, dz);
    let tx = P.x, tz = P.z, spd = m.type === 'rat' ? 4.6 : 5.3;
    if (m.type === 'rat') {
      if (m.st === 'wander') { m.t += dt; if (!m.wx || m.t > 4) { m.t = 0; m.wx = m.x + rnd(-8, 8); m.wz = m.z + rnd(-8, 8); } tx = m.wx; tz = m.wz; spd = 2; if (dist < 5) { m.st = 'flee'; } if (dist > 70) { killMob(m); continue; } }
      else if (m.st === 'seek' && m.tgt) { tx = m.tgt.x; tz = m.tgt.z;
        const trap = G.props.find(p => I[p.id].s.traps === 'rat' && Math.hypot(p.x - m.x, p.z - m.z) < 6 && p.inv.length < 4);
        if (trap) { stAdd(trap.inv, 'rat_meat', 1); killMob(m); continue; }
        if (G.machines.some(a => mdef(a).fam === 'alarm' && a._pow > 0 && Math.hypot(a.x - m.x, a.z - m.z) < mdef(a).s.radius) || decoys.some(a => Math.hypot(a.x - m.x, a.z - m.z) < mdef(a).s.radius * .5)) { m.st = 'flee'; }
        if (Math.hypot(tx - m.x, tz - m.z) < 1) { const st = m.tgt.inv.find(s => I[s.id].food); if (st) { st.n--; if (!st.n) m.tgt.inv.splice(m.tgt.inv.indexOf(st), 1); toast('A rat stole ' + I[st.id].n + ' from your ' + I[m.tgt.id].n + '!', 'bad'); } m.st = 'flee'; } }
      if (m.st === 'flee') { tx = m.x - (P.x - m.x) * 5; tz = m.z - (P.z - m.z) * 5; if (!m.tgt) { tx = m.x * 2; tz = m.z * 2; } if (dist > 60 || Math.abs(m.x) > 96 || Math.abs(m.z) > 96) { killMob(m); continue; } }
    } else {
      const dec = decoys.find(a => Math.hypot(a.x - m.x, a.z - m.z) < mdef(a).s.radius * 2); if (dec) { tx = dec.x; tz = dec.z; }
      let lit = null; for (const L of lights) if (Math.hypot(L[0] - m.x, L[1] - m.z) < L[2]) { lit = L; break; }
      if (!lit && pl && dist < pl) { const ang = Math.atan2(-dx, -dz), f = Math.cos(ang - Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw))); if (f < -.5 || dist < 3) lit = [P.x, P.z]; }
      if (lit) { m.fleeT = 2.5; m.lx = lit[0]; m.lz = lit[1]; }
      if (m.fleeT > 0) { tx = m.x + (m.x - m.lx) * 3; tz = m.z + (m.z - m.lz) * 3; spd = 6; }
      if (!isNight() && G.t > .3) { tx = m.x * 3; tz = m.z * 3; if (Math.abs(m.x) > 94 || Math.abs(m.z) > 94) { killMob(m); continue; } }
      if (m.fleeT <= 0 && dist < 1.7 && m.cd <= 0 && !dec) { m.cd = 1.3; hurt(7, 'bite'); }
      // defences
      for (const a of G.machines) { const s = mdef(a).s; if (!s.dmg || !s.radius) continue; const on = s.use ? a._pow > .2 : true; if (!on) continue; const d2 = Math.hypot(a.x - m.x, a.z - m.z); if (d2 < s.radius) { m.hp -= s.dmg * dt; m.fleeT = Math.max(m.fleeT, 1); m.lx = a.x; m.lz = a.z; } }
      for (const p of G.props) { const s = I[p.id].s; if (s.dmg && Math.hypot(p.x - m.x, p.z - m.z) < 1.2) { m.hp -= s.dmg * dt; if (s.traps === 'dog' && !p.sprung) { p.sprung = 1; m.hp -= s.dmg; } } }
      if (m.hp <= 0) { killMob(m, true); continue; }
      if (dist > 120) { killMob(m); continue; }
    }
    const ddx = tx - m.x, ddz = tz - m.z, dd = Math.hypot(ddx, ddz);
    if (dd > .3) { const nx = m.x + ddx / dd * spd * dt, nz = m.z + ddz / dd * spd * dt; if (!blocked(nx, nz, m.y)) { m.x = nx; m.z = nz; } else { m.x += ddz / dd * spd * dt; m.z -= ddx / dd * spd * dt; } m.o.rotation.y = Math.atan2(-ddx, -ddz); }
    m.y = height(m.x, m.z); m.o.position.set(m.x, m.y + (m.type === 'dog' ? Math.abs(Math.sin(performance.now() / 90)) * .06 : 0), m.z);
  }
  // snares catch pigeons by day; coops/traps handled elsewhere
  for (const p of G.props) if (I[p.id].s.traps === 'pigeon' && !isNight() && p.inv.length < 3 && Math.random() < dt / 120) stAdd(p.inv, 'pigeon_meat', 1);
}
// toxic zones
function zones() { if (G.day < threatDay('toxic')) return []; const g = G.day - threatDay('toxic'), Z = [];
  if (!G.pondClean) Z.push([POND.x, POND.z, Math.min(POND.r + 6, 10 + g * 1.5)]); Z.push([PIT.x, PIT.z, Math.min(PIT.r + 4, 8 + g * 2)]);
  if (g > 3) Z.push([-70, -20, Math.min(14, 4 + (g - 3) * 1.5)]); if (g > 6) Z.push([70, 70, Math.min(14, 4 + (g - 6) * 1.5)]); return Z; }
function inZone() { return zones().some(z => Math.hypot(P.x - z[0], P.z - z[1]) < z[2]); }
function gasProof() { return eqStat('tox') > 0 || !!G.p.buffs.antitox; }
function toxicFx(dt) {
  const Z = zones(), a = toxicPts.geometry.attributes.position.array; let k = 0;
  for (const z of Z) for (let i = 0; i < 225 && k < 900; i++, k++) { if (!a[k * 3 + 1] || Math.random() < dt * .3) { const r = Math.sqrt(Math.random()) * z[2], t = Math.random() * 6.28; a[k * 3] = z[0] + Math.cos(t) * r; a[k * 3 + 2] = z[1] + Math.sin(t) * r; a[k * 3 + 1] = height(a[k * 3], a[k * 3 + 2]) + Math.random() * 2.5; } else a[k * 3 + 1] += dt * .2; }
  for (; k < 900; k++) a[k * 3 + 1] = -99; toxicPts.geometry.attributes.position.needsUpdate = true;
  const inz = inZone(); $('toxfx').style.opacity = inz ? (gasProof() ? .35 : 1) : 0;
  if (inz && gasProof() && G.eq.face) wear(G.eq.face, dt * .2);
}

// ---------- animation of machine parts (only near and on screen) ----------
const FRUST = new THREE.Frustum(), PM = new THREE.Matrix4(), SPH = new THREE.Sphere();
const POINTS = []; for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffc27a, 0, 16, 2); scene.add(l); POINTS.push(l); }
function animate(dt, now) {
  PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); FRUST.setFromProjectionMatrix(PM);
  for (const m of G.machines) { const o = m._o; if (!o) continue; const d2 = (m.x - P.x) ** 2 + (m.z - P.z) ** 2; if (d2 > 2500) continue; SPH.set(o.position, 4); if (!FRUST.intersectsSphere(SPH)) continue;
    const on = m._act || m._pow > .2 || (mdef(m).s.burn && m.fuel > 0) || m._crank > 0;
    for (const [p, k, sp] of o.userData.anim) {
      if (k === 'spinz') { if (on) p.rotation.z += dt * sp; } else if (k === 'spinx') { if (on) p.rotation.x += dt * sp; } else if (k === 'spiny') { if (on) p.rotation.y += dt * sp; }
      else if (k === 'wind') p.rotation.z += dt * sp * WX.wind * (m.cond > 0 ? 1 : 0);
      else if (k === 'flame') { p.visible = on; p.scale.y = .8 + Math.sin(now * .02 + m.uid) * .2 + Math.random() * .1; }
      else if (k === 'glow' || k === 'lamp') p.material.emissiveIntensity = on ? (k === 'glow' ? .7 + Math.sin(now * .005) * .2 : 1) : 0;
      else if (k === 'blink') p.material.emissiveIntensity = on ? (Math.sin(now * .004 * sp) > 0 ? 1 : .1) : 0;
      else if (k === 'bob') p.position.y = .5 + (on ? Math.abs(Math.sin(now * .004 * sp)) * .25 : 0);
      else if (k === 'press') p.position.y = on ? .5 + (Math.sin(now * .003 * sp) * .5 + .5) * .9 : 1.2;
      else if (k === 'shake') p.position.x = on ? Math.sin(now * .08) * .015 : 0;
      else if (k === 'charge') p.scale.x = Math.max(.02, mStore(m) ? m.e / mStore(m) : 0);
      else if (k === 'hover') p.position.y = .8 + (on ? Math.sin(now * .003) * .3 + .6 : 0);
      else if (k === 'arm' || k === 'sweep') { if (on) p.rotation.y = Math.sin(now * .0015 * sp + m.uid) * (k === 'arm' ? 2 : 1.2); }
      else if (k === 'steam') { p.visible = !!m.cook; p.position.y = 1.3 + (now * .001 % 1) * .6; }
    }
    if (o.userData.plants && m.plots) o.userData.plants.forEach((pl, i) => { const p = m.plots[i % m.plots.length]; pl.visible = !!p && i < m.plots.length * 2; if (p) pl.scale.y = .2 + p.g * 1.6; });
  }
  for (const p of G.props) { if (!p._o.userData.anim.length) continue; for (const [o, k] of p._o.userData.anim) o.material.emissiveIntensity = isNight() ? 1 : .15; }
  // assign the few real lights to the nearest active sources
  const L = lightsList().sort((a, b) => ((a[0] - P.x) ** 2 + (a[1] - P.z) ** 2) - ((b[0] - P.x) ** 2 + (b[1] - P.z) ** 2));
  const dark = 1 - sunLevel();
  POINTS.forEach((pt, i) => { const s = L[i]; if (s && dark > .2) { pt.position.set(s[0], height(s[0], s[1]) + 2.2, s[1]); pt.distance = s[2] * 1.6; pt.intensity = dark * 1.2 * (s[3] && mdef(s[3]) && mdef(s[3]).s.burn ? .9 + Math.random() * .15 : 1); } else pt.intensity = 0; });
  for (const L2 of G.links) if (L2._m && L2.pulse) { L2.pulse = Math.max(0, L2.pulse - dt * 2); }
}
// player flashlight
const flash = new THREE.SpotLight(0xfff0d0, 0, 26, .5, .5, 1.4); scene.add(flash); scene.add(flash.target);

// ---------- interaction ----------
let TARGET = null, holdE = 0, holdT = 0;
function findTarget() {
  const e = eye(), d = lookDir(); let best = null, bt = 4.2;
  const test = (x, y, z, r, o) => { const vx = x - e.x, vy = y - e.y, vz = z - e.z, t = vx * d.x + vy * d.y + vz * d.z; if (t < 0 || t > bt) return; const px = e.x + d.x * t - x, py = e.y + d.y * t - y, pz = e.z + d.z * t - z; if (px * px + py * py + pz * pz < r * r) { bt = t; best = o; } };
  for (const m of MOBS) test(m.x, m.y + (m.type === 'dog' ? .6 : .1), m.z, m.type === 'dog' ? .9 : .5, { k: 'mob', o: m });
  for (const m of G.machines) test(m.x, m._y + .9 * mdef(m).scale, m.z, Math.max(.8, m._r), { k: 'mach', o: m });
  for (const p of G.props) test(p.x, p._y + .5, p.z, .8, { k: 'prop', o: p });
  for (const n of NODES) test(n.x, n.y, n.z, n.r, { k: 'node', o: n });
  for (const dr of G.drops) test(dr.x, dr.y, dr.z, .8, { k: 'drop', o: dr });
  test(truckObj.position.x, truckObj.position.y + 1.4, truckObj.position.z, 3, { k: 'truck' });
  if (Math.hypot(P.x - POND.x, P.z - POND.z) < POND.r + 3) test(POND.x + (P.x - POND.x) * .8, -1, POND.z + (P.z - POND.z) * .8, 4, { k: 'pond' });
  return best;
}
function tipFor(t) {
  if (!t) return '';
  const K = IS_TOUCH ? 'E' : 'Right-click';
  if (t.k === 'node') { const n = t.o, left = nodeLeft(n); if (n.type === 'heavy' && !heavyLifted(n)) return `<b>${n.name}</b><div class="sub">Too heavy to dig into. Build a Forklift or Crane nearby.</div>`; return left > 0 ? `<kbd>${K}</kbd>Hold to search <b>${n.name}</b><div class="sub">${left} search${left > 1 ? 'es' : ''} left</div>` : `<b>${n.name}</b><div class="sub">Picked clean. Check back in a day or two.</div>`; }
  if (t.k === 'drop') return `<kbd>${K}</kbd>Pick up dropped items`;
  if (t.k === 'mob') return `<b>${t.o.type === 'rat' ? 'Rat' : 'Stray dog'}</b><div class="sub">Click to hit</div>`;
  if (t.k === 'truck') { const n = RR.TRUCK.filter(([id, , q]) => (G.truck[id] || 0) >= q).length; return `<kbd>${K}</kbd><b>Broken truck</b><div class="sub">${n} / ${RR.TRUCK.length} parts fitted. Fix it to escape.</div>`; }
  if (t.k === 'pond') return G.pondClean ? `<b>The pond</b><div class="sub">Clean enough for fish now</div>` : `<kbd>${K}</kbd><b>Toxic runoff pond</b><div class="sub">${invCount('bottle') ? 'Fill a bottle with dirty water · ' : ''}Pour neutralizer to clean it (${G.neut}/5)</div>`;
  if (t.k === 'prop') { const it = I[t.o.id]; return `<kbd>${K}</kbd><b>${it.n}</b>` + (it.s.sleep ? `<div class="sub">${isNight() ? 'Sleep until morning' : 'Sleep at night'}</div>` : ''); }
  if (t.k === 'mach') { const m = t.o, d = mdef(m), s = d.s; let sub = m.cond <= 0 ? 'Broken: needs repair' : '';
    if (s.manual && !s.proc) sub = 'Hold right-click to ' + (d.fam === 'pedal' ? 'pedal' : 'crank');
    if (s.proc === 'sort') sub = 'Hold right-click to sort junk by hand';
    return `<kbd>${K}</kbd><b>${d.n}</b><div class="sub">${sub || (d.fam === 'zipline' ? 'Ride the zipline' : 'Open')}${m.cond < 60 && m.cond > 0 ? ' · condition ' + Math.round(m.cond) + '%' : ''}</div>`; }
  return '';
}
function interact(hold) { // tap E
  const t = TARGET; if (!t) return;
  if (t.k === 'node') return; // hold handled in update
  if (t.k === 'drop') { for (const s of t.o.items) invAdd(s.id, s.n, s.d != null ? { d: s.d } : null); G.drops.splice(G.drops.indexOf(t.o), 1); sfx('pick'); return; }
  if (t.k === 'truck') return openPanel('truck');
  if (t.k === 'pond') return pondUse();
  if (t.k === 'prop') { const it = I[t.o.id]; if (it.s.sleep) return sleep(); return openPanel('prop', t.o); }
  if (t.k === 'mach') { const d = mdef(t.o); if ((d.s.manual && !d.s.proc) || d.s.proc === 'sort') return; if (d.fam === 'zipline') return zipRide(t.o); return openPanel('mach', t.o); }
}
function pondUse() {
  if (invCount('neutralizer') && !G.pondClean) { invTake('neutralizer', 1); G.neut++; toast('Poured neutralizer into the pond (' + G.neut + '/5)', 'good'); if (G.neut >= 5) { G.pondClean = true; pondMesh.material.color.setHex(0x3d6a7a); banner('Pond cleaned', 'Fish traps work now, and the fumes are gone'); } return; }
  if (invCount('bottle')) { invTake('bottle', 1); invAdd('water_dirty', 1); sfx('pick'); return; }
  toast('Bring empty bottles to fill, or neutralizer to clean it', 'warn');
}
function sleep() {
  if (!isNight()) return toast('You can only sleep at night', 'warn');
  if (MOBS.some(m => m.type === 'dog' && Math.hypot(m.x - P.x, m.z - P.z) < 30)) return toast('Not with dogs this close', 'bad');
  const p = G.p; const skip = (1.27 - (G.t > .5 ? G.t : G.t + 1)) * DAY; tickSim(skip, true); p.hun = Math.max(5, p.hun - 25); p.thi = Math.max(5, p.thi - 30); p.hp = Math.min(100, p.hp + 30);
  toast('You slept until morning', 'good'); save();
}
function tickSim(sec, sleeping) { // fast-forward (sleep)
  const steps = Math.ceil(sec / 5); for (let i = 0; i < steps; i++) { G.t += 5 / DAY; if (G.t >= 1) { G.t -= 1; G.day++; newDay(); } machineTick(5); }
  for (const m of [...MOBS]) killMob(m);
}
function zipRide(a) {
  const L = G.links.find(l => l.t === 'wire' && (l.a === a.uid || l.b === a.uid)); const b = L && MOBJ.get(L.a === a.uid ? L.b : L.a);
  if (!b || mdef(b).fam !== 'zipline') return toast('Link this anchor to another Zipline Anchor with a Power Cable', 'warn');
  ZIP = { ax: a.x, az: a.z, bx: b.x, bz: b.z, t: 0, d: Math.hypot(b.x - a.x, b.z - a.z) };
}
let ZIP = null;
function attack() {
  if (P.atkT > 0 || BUILD) return; const held = G.inv[HOT], it = held && I[held.id], s = it && it.s || {};
  const rate = it && it.cat === 'weapon' ? s.rate : .5; P.atkT = rate; sfx('hit');
  if (it && it.cat === 'weapon' && s.range) { if (!invCount('bolts')) return toast('Needs Nuts & Bolts as ammo', 'warn'); invTake('bolts', 1);
    const e = eye(), d = lookDir(); let best = null, bd = s.range; for (const m of MOBS) { const vx = m.x - e.x, vz = m.z - e.z, vy = m.y + .4 - e.y, t = vx * d.x + vy * d.y + vz * d.z; if (t < 0 || t > bd) continue; const px = e.x + d.x * t - m.x, pz = e.z + d.z * t - m.z; if (px * px + pz * pz < 1) { bd = t; best = m; } }
    if (best) hitMob(best, s.dmg, held); return; }
  if (TARGET && TARGET.k === 'mob') hitMob(TARGET.o, it && it.cat === 'weapon' ? s.dmg * (held.q ? 1.15 : 1) : 4, it && it.cat === 'weapon' ? held : null);
}
function hitMob(m, dmg, w) { m.hp -= dmg; m.fleeT = m.type === 'dog' ? .6 : 3; m.lx = P.x; m.lz = P.z; if (m.type === 'rat') m.st = 'flee'; if (w) wear(w, 1); if (m.hp <= 0) killMob(m, true); }
function useHeld() { // right click / USE
  const s = G.inv[HOT]; if (!s) return; const it = I[s.id];
  if (it.s && it.s.link) { const t = TARGET; if (!t || t.k !== 'mach') return toast('Look at a machine to connect the ' + it.n, 'warn');
    if (!LINKING) { LINKING = { t: it.s.link, a: t.o, item: s.id }; toast('Now look at the second machine and use the ' + it.n + ' again', 'rust'); return; }
    const why = linkable(LINKING.a, t.o, LINKING.t); if (why) { toast(why, 'bad'); LINKING = null; return; }
    G.links.push({ t: LINKING.t, a: LINKING.a.uid, b: t.o.uid }); invTake(LINKING.item, 1); LINKING = null; rebuildLinks(); sfx('build'); toast('Connected', 'good'); return; }
  if (it.s && it.s.place) return startBuild(s.id, 'p');
  if (s.id === 'blueprint') { const n = useBlueprint(); if (n) invTake('blueprint', 1); else toast('Nothing new to learn here yet. Build better stations first.', 'warn'); return; }
  if (s.id === 'mblueprint') { if (useMachineBlueprint()) invTake('mblueprint', 1); return; }
  if (it.food || it.med || s.id.startsWith('water_')) return eat(s);
  if (it.cat === 'seed') return toast('Plant seeds in a Greenhouse', 'warn');
  if (it.s && it.s.slot) return equip(G.inv.indexOf(s));
}
let LINKING = null, HOT = 0;
function equip(i) { const s = G.inv[i]; if (!s) return; const it = I[s.id]; const slot = it.s && it.s.slot; if (!slot) return; const old = G.eq[slot]; G.eq[slot] = s; G.inv[i] = old || null; toast('Equipped ' + it.n, 'good'); sfx('click'); refreshHot(); }
function unequip(slot) { const s = G.eq[slot]; if (!s) return; const i = G.inv.findIndex((x, k) => !x && k < INV_N); if (i < 0) return toast('No room in your bag', 'bad'); G.inv[i] = s; G.eq[slot] = null; if (slot === 'light') G.p.light = false; refreshHot(); }

// ---------- goals (tutorial + early path) ----------
const TUT = [
  ['Search 3 trash piles', 'Look at a pile and hold right-click. Scrap and cardboard make your first campfire.', () => G.stats.searched >= 3],
  ['Build a Campfire', 'Press B to open the build menu.', () => has('campfire')],
  ['Build a Rain Collector', 'Rain fills it with dirty water. Boil or filter before drinking.', () => has('raincol')],
  ['Cook your first ramen', 'Open the campfire, add a ramen pack, and boil it (needs clean water).', () => G.dishes.some(d => d.startsWith('dish:'))],
];
const has = f => G.machines.some(m => mdef(m).fam === f);
function currentGoal() {
  if (G.tut < TUT.length) return [TUT[G.tut][0], TUT[G.tut][1]];
  const p = RR.PATH[G.path]; if (p) return [p[1], p[2]];
  return ['Fix the truck', 'Find the 10 truck parts in the pit and heavy wrecks, then drive out.'];
}
function checkGoals() {
  let ch = false;
  while (G.tut < TUT.length && TUT[G.tut][2]()) { toast('Done: ' + TUT[G.tut][0], 'good'); G.tut++; ch = true; }
  while (G.tut >= TUT.length && RR.PATH[G.path] && RR.PATH[G.path][0].split('|').every(f => has(f) || G.props.some(p => I[p.id].base === f))) { toast('Done: ' + RR.PATH[G.path][1], 'good'); G.path++; ch = true; }
  if (ch) sfx('good');
}

// ---------- death / score ----------
function score() { return G.day * 100 + G.built.length * 15 + G.known.length + G.dishes.length * 10 + G.stats.kills * 5 + (G.escaped ? 5000 : 0); }
function die(why) {
  const p = G.p; p.hp = 0; G.stats.deaths++; state = 'dead';
  const W = { starve: 'You starved.', thirst: 'You died of thirst.', cold: 'You froze in the night.', bite: 'The dogs got you.', toxic: 'The fumes got you.', sick: 'The sickness got you.', fall: 'Bad fall.' };
  document.exitPointerLock && document.exitPointerLock();
  if (G.perma) { G.over = true; const sc = score(); updateBest(sc); $('deathT').textContent = 'Run over'; $('deathMsg').innerHTML = (W[why] || '') + `<br>You survived <b>${G.day}</b> day${G.day > 1 ? 's' : ''}. Score <b>${sc.toLocaleString()}</b>.`; $('respawnBtn').textContent = 'Back to title'; try { localStorage.removeItem('rustramen_v1'); } catch (e) {} }
  else { const loss = D().loss, lost = [];
    if (loss) for (let i = 0; i < INV_N; i++) { const s = G.inv[i]; if (!s) continue; const k = s.n > 1 ? Math.floor(s.n * loss) : (Math.random() < loss ? 1 : 0); if (k) { lost.push(Object.assign({}, s, { n: k })); s.n -= k; if (!s.n) G.inv[i] = null; } }
    if (lost.length) dropAt(P.x, P.z, lost);
    $('deathT').textContent = 'You passed out'; $('deathMsg').innerHTML = (W[why] || '') + (lost.length ? ' Some of your things were left where you fell. Go back for them.' : ' You keep everything you carried.'); $('respawnBtn').textContent = 'Wake up at base'; }
  $('death').classList.remove('hide'); save();
}
function respawn() {
  $('death').classList.add('hide'); if (G.over) { location.reload(); return; }
  const bed = G.props.find(p => I[p.id].s.sleep) || G.machines.find(m => mdef(m).fam === 'shelter');
  const sp = bed ? { x: bed.x + 1.5, z: bed.z + 1.5 } : SPAWN; P.x = sp.x; P.z = sp.z; P.y = groundAt(P.x, P.z, 50); P.vy = 0;
  Object.assign(G.p, { hp: 60, hun: Math.max(G.p.hun, 45), thi: Math.max(G.p.thi, 45), warm: Math.max(G.p.warm, 55), sick: 0, buffs: {} });
  for (const m of [...MOBS]) if (Math.hypot(m.x - P.x, m.z - P.z) < 40) killMob(m);
  state = 'play'; lockPointer(); refreshHot();
}
function updateBest(sc) { try { const b = +localStorage.getItem('rustramen_best') || 0; if (sc > b) localStorage.setItem('rustramen_best', String(sc)); const d = +localStorage.getItem('rustramen_bestday') || 0; if (G.day > d) localStorage.setItem('rustramen_bestday', String(G.day)); } catch (e) {} }

// ---------- save / load (Bloodcoin pattern: one JSON blob, defaults fill gaps in older saves) ----------
const strip = o => { const r = {}; for (const k in o) if (k[0] !== '_') r[k] = o[k]; return r; };
function save() {
  if (!G || G.over) return;
  try { const s = Object.assign({}, G, { machines: G.machines.map(m => strip(m)), props: G.props.map(p => strip(p)), links: G.links.map(l => ({ t: l.t, a: l.a, b: l.b })), p: Object.assign({}, G.p, { x: P.x, z: P.z, yaw: P.yaw, pitch: P.pitch }), _beltT: undefined });
    localStorage.setItem('rustramen_v1', JSON.stringify(s)); updateBest(score()); } catch (e) {}
}
function load() {
  try { const s = JSON.parse(localStorage.getItem('rustramen_v1') || 'null'); if (!s || s.over) return null;
    const d = freshState(s.diff, s.perma); const out = Object.assign(d, s); out.p = Object.assign(d.p, s.p || {}); out.stats = Object.assign(freshState().stats, s.stats || {});
    out.inv = Array.from({ length: INV_N }, (_, i) => (s.inv || [])[i] && I[s.inv[i].id] ? s.inv[i] : null);
    out.machines = (s.machines || []).filter(m => RR.MACH[m.id]); out.props = (s.props || []).filter(p => I[p.id]);
    out.known = [...new Set([...(s.known || []), ...RR.START_KNOWN])].filter(id => RR.RECIPE[id]);
    for (const k in out.eq) if (out.eq[k] && !I[out.eq[k].id]) out.eq[k] = null;
    return out; } catch (e) { return null; }
}

// ---------- toasts & banners ----------
function toast(msg, cls) { const t = document.createElement('div'); t.className = 'toast ' + (cls || ''); t.textContent = msg; $('toasts').appendChild(t); setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = 0; setTimeout(() => t.remove(), 400); }, 4200); while ($('toasts').children.length > 5) $('toasts').firstChild.remove(); }
let banT = 0; function banner(a, b) { $('banA').textContent = a; $('banB').textContent = b || ''; $('banner').classList.add('on'); banT = 3; }
const AFTER = []; function after(s, f) { AFTER.push([s, f]); }

// ---------- main update ----------
let last = performance.now(), saveT = 0, crankSnd = 0;
function update(dt) {
  if (ZIP) { ZIP.t += dt * 9 / ZIP.d; const t = Math.min(1, ZIP.t); P.x = lerp(ZIP.ax, ZIP.bx, t); P.z = lerp(ZIP.az, ZIP.bz, t); P.y = Math.max(groundAt(P.x, P.z, 50), height(P.x, P.z) + 2.5 - Math.sin(t * Math.PI) * 1.5); P.camY = P.y; camera.position.set(P.x, P.y + 1.62, P.z); camera.rotation.set(P.pitch, P.yaw, 0); if (t >= 1) ZIP = null; }
  else playerUpdate(dt);
  metersUpdate(dt); weatherUpdate(dt);
  tickAcc += dt; while (tickAcc >= TICK) { tickAcc -= TICK; machineTick(TICK); }
  threatTick(dt); toxicFx(dt);
  P.atkT -= dt; P.hurtT -= dt;
  for (let i = AFTER.length - 1; i >= 0; i--) { AFTER[i][0] -= dt; if (AFTER[i][0] <= 0) { const f = AFTER[i][1]; AFTER.splice(i, 1); f(); } }
  // interaction target & hold-E
  TARGET = BUILD ? null : findTarget();
  const held = (keys.KeyQ || keys.RMB || TJ.e) && !panelOpen;
  for (const m of G.machines) if (m._crank > 0) m._crank -= dt;
  if (held && TARGET && (TARGET.k === 'node' || TARGET.k === 'mach')) {
    if (TARGET.k === 'node') { const n = TARGET.o; if (nodeLeft(n) > 0 && (n.type !== 'heavy' || heavyLifted(n))) { const tool = bestTool(NODE_TOOL[n.type]); const need = RR.LOOT[n.type][1] / (tool ? I[tool.id].s.p * 1.4 : 1); holdT += dt; setProg(holdT / need); if (holdT >= need) { holdT = 0; searchNode(n); } } }
    else { const m = TARGET.o, d = mdef(m); if (d.s.manual && m.cond > 0) { m._crank = .3; exhaust(dt * .15); crankSnd -= dt; if (crankSnd <= 0) { crankSnd = .35; sfx('click'); } if (d.s.proc === 'sort') { holdT += dt; setProg(holdT / (3 / d.s.rate)); if (holdT >= 3 / d.s.rate) { holdT = 0; if (invCount('junk')) { invTake('junk', 1); const got = []; for (const [i, p] of RR.PROC.sort[0][3]) if (Math.random() < p) { invAdd(i, 1); got.push(I[i].n); } toast('Sorted junk: ' + (got.join(', ') || 'nothing useful'), 'rust'); } else { toast('Bring Mixed Junk to sort', 'warn'); holdT = 0; } } } } }
  } else { holdT = 0; setProg(0); }
  if (P.hurtT > 0) $('vign').style.boxShadow = 'inset 0 0 160px rgba(216,68,58,.55)'; else $('vign').style.boxShadow = G.p.hp < 25 ? 'inset 0 0 160px rgba(216,68,58,.3)' : 'inset 0 0 160px rgba(216,68,58,0)';
  // flashlight
  const L = G.eq.light && G.p.light; flash.intensity = L ? 1.6 : 0; if (L) { flash.position.copy(camera.position); const d = lookDir(); flash.target.position.set(P.x + d.x * 10, camera.position.y + d.y * 10, P.z + d.z * 10); flash.distance = I[G.eq.light.id].s.light * 2.4; }
  buildUpdate();
  saveT += dt; if (saveT > 30) { saveT = 0; save(); }
  if (banT > 0) { banT -= dt; if (banT <= 0) $('banner').classList.remove('on'); }
  G.playT = (G.playT || 0) + dt;
}
function setProg(f) { const p = $('prog'); if (f <= 0) { p.style.display = 'none'; return; } p.style.display = 'block'; $('progC').style.strokeDashoffset = 163.4 * (1 - clamp(f, 0, 1)); }
function frame() {
  requestAnimationFrame(frame); const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  if (state === 'play' && !paused) { update(dt); animate(dt, now); if (typeof hudUpdate === 'function') hudUpdate(dt); }
  else if (state === 'menu') { const t = now * .00004; camera.position.set(Math.cos(t) * 50, 22, Math.sin(t) * 50); camera.lookAt(0, 2, 0); }
  renderer.render(scene, camera);
}

// ---------- start ----------
function startGame(g) {
  G = g; for (let i = G.inv.length; i < INV_N; i++) G.inv[i] = G.inv[i] || null;
  buildWorld();
  for (const m of G.machines) spawnMachine(m); for (const p of G.props) spawnProp(p); rebuildLinks();
  P.x = G.p.x; P.z = G.p.z; P.yaw = G.p.yaw; P.pitch = G.p.pitch; P.y = groundAt(P.x, P.z, 60); P.camY = P.y;
  if (!G.inv.some(Boolean) && G.day === 1 && G.t < .3) for (const [id, n] of [['bottled_water', 3], ['ramen_pack', 2], ['crackers', 1], ['cardboard', 2], ['pipeclub.0', 1], ['flashlight.0', 1], ['hammer.0', 1]]) invAdd(id, n);
  if (!G.eq.light && invCount('flashlight.0')) equip(G.inv.findIndex(s => s && s.id === 'flashlight.0'));
  $('menu').classList.add('hide'); $('hud').classList.remove('hide'); state = 'play'; document.body.classList.add('playing');
  refreshHot(); checkGoals(); banner('Day ' + G.day, G.day === 1 ? 'Find food, water and something to burn' : 'Welcome back'); lockPointer(); save();
}
