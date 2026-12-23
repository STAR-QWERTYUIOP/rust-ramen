// Rust Ramen · UI: HUD, icons, panels (bag, craft, build, machines, cooking, cookbook, overview, truck), input, touch, menus.
'use strict';
// ---------- canvas item icons (Bloodcoin's cached canvas icons, redrawn for junk) ----------
const ICONS = {};
function icon(id) {
  const it = I[id] || { g: 'junk', c: '#888' }, key = it.g + it.c + (it.addon || '') + (it.size || '');
  if (ICONS[key]) return ICONS[key];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const col = it.c, dk = shade(col, .6), lt = shade(col, 1.3);
  g.lineJoin = g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = '#120f0b'; g.fillStyle = col;
  const P2 = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill || col; g.fill(); g.stroke(); };
  const RR2 = (x, y, w, h, r, f) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fillStyle = f || col; g.fill(); g.stroke(); };
  const C = (x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f || col; g.fill(); g.stroke(); };
  const L = (x1, y1, x2, y2, w, s) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = w || 4; g.strokeStyle = s || '#120f0b'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#120f0b'; };
  switch (it.g) {
    case 'plate': P2([[10, 22], [50, 14], [54, 40], [14, 50]]); L(18, 28, 44, 23, 3, lt); break;
    case 'coil': C(32, 32, 20); C(32, 32, 9, '#120f0b'); L(16, 26, 48, 26, 2, lt); L(15, 36, 49, 36, 2, dk); break;
    case 'tire': C(32, 32, 22, '#2b2826'); C(32, 32, 10, '#6a5a48'); break;
    case 'bottle': RR2(22, 18, 20, 38, 6); RR2(27, 8, 10, 12, 3, dk); L(26, 30, 38, 30, 3, lt); break;
    case 'lens': C(32, 32, 20, '#a8d0cf'); L(22, 24, 30, 18, 4, '#fff'); break;
    case 'battery': RR2(16, 14, 32, 42, 5); RR2(26, 8, 12, 7, 2, '#888'); L(24, 34, 40, 34, 4, '#120f0b'); L(32, 26, 32, 42, 4, '#120f0b'); break;
    case 'chip': RR2(12, 12, 40, 40, 4); for (let i = 0; i < 4; i++) { L(18 + i * 9, 6, 18 + i * 9, 12, 3, '#c9b37a'); L(18 + i * 9, 52, 18 + i * 9, 58, 3, '#c9b37a'); } RR2(24, 24, 16, 16, 2, '#1f2a1f'); break;
    case 'motor': RR2(10, 18, 34, 28, 6); RR2(44, 28, 12, 8, 2, '#888'); L(18, 22, 18, 42, 3, dk); L(26, 22, 26, 42, 3, dk); break;
    case 'cloth': P2([[10, 18], [54, 12], [50, 48], [14, 54]]); L(16, 30, 48, 26, 2, dk); break;
    case 'fuel': RR2(14, 14, 34, 42, 5); RR2(38, 8, 10, 10, 2, '#333'); L(20, 26, 40, 44, 4, dk); break;
    case 'box': case 'crate': P2([[10, 22], [32, 12], [54, 22], [54, 46], [32, 56], [10, 46]]); L(32, 32, 32, 56, 3); L(10, 22, 32, 32, 3); L(54, 22, 32, 32, 3); break;
    case 'plank': P2([[8, 26], [56, 20], [56, 34], [8, 40]]); L(16, 30, 48, 27, 2, dk); break;
    case 'can': RR2(18, 12, 28, 42, 6); L(18, 22, 46, 22, 3, dk); L(18, 44, 46, 44, 3, dk); break;
    case 'bolt': P2([[22, 10], [42, 10], [48, 20], [16, 20]], '#999'); RR2(27, 20, 10, 34, 2, '#888'); break;
    case 'junk': P2([[10, 40], [18, 18], [34, 24], [50, 12], [56, 44], [30, 54]]); C(26, 38, 6, dk); L(38, 28, 48, 40, 3, lt); break;
    case 'jug': RR2(14, 16, 34, 40, 8); RR2(40, 20, 12, 18, 5, dk); RR2(22, 8, 12, 9, 2, '#ddd'); break;
    case 'magnet': g.lineWidth = 12; g.strokeStyle = col; g.beginPath(); g.arc(32, 30, 14, Math.PI, 0); g.lineTo(46, 50); g.moveTo(18, 30); g.lineTo(18, 50); g.stroke(); g.lineWidth = 4; L(12, 50, 24, 50, 6, '#ddd'); L(40, 50, 52, 50, 6, '#ddd'); break;
    case 'shard': P2([[14, 50], [26, 10], [50, 24], [40, 54]]); L(28, 18, 36, 46, 2, '#fff'); break;
    case 'gear': for (let i = 0; i < 8; i++) { const a = i * .785; RR2(32 + Math.cos(a) * 20 - 5, 32 + Math.sin(a) * 20 - 5, 10, 10, 2); } C(32, 32, 17); C(32, 32, 6, '#120f0b'); break;
    case 'paper': RR2(14, 8, 36, 48, 3, '#d8e0f0'); L(20, 20, 44, 20, 3, col); L(20, 30, 44, 30, 3, col); L(20, 40, 36, 40, 3, col); break;
    case 'bag': P2([[14, 22], [50, 22], [54, 54], [10, 54]]); P2([[20, 22], [32, 10], [44, 22]], dk); break;
    case 'seed': for (let i = 0; i < 5; i++) C(18 + (i % 3) * 13, 24 + Math.floor(i / 3) * 16, 6); break;
    case 'engine': RR2(10, 16, 44, 34, 5); for (let i = 0; i < 3; i++) RR2(16 + i * 12, 8, 8, 10, 2, '#555'); break;
    case 'pack': P2([[10, 16], [54, 12], [54, 50], [10, 54]]); L(10, 22, 54, 18, 3, dk); C(32, 36, 8, '#f4ead0'); break;
    case 'cup': P2([[16, 14], [48, 14], [44, 54], [20, 54]]); L(16, 24, 48, 24, 4, '#d4692f'); break;
    case 'bar': RR2(8, 22, 48, 20, 4); L(16, 22, 16, 42, 3, dk); break;
    case 'egg': g.beginPath(); g.ellipse(32, 34, 15, 20, 0, 0, 7); g.fillStyle = col; g.fill(); g.stroke(); break;
    case 'veg': C(32, 36, 17); P2([[30, 20], [24, 8], [36, 12]], '#5a9a3a'); break;
    case 'meat': P2([[12, 30], [30, 14], [52, 22], [48, 46], [20, 50]]); C(46, 44, 6, '#eee'); break;
    case 'fish': P2([[8, 32], [36, 18], [48, 32], [36, 46]]); P2([[46, 32], [58, 20], [58, 44]]); C(18, 30, 2, '#120f0b'); break;
    case 'bowl': P2([[8, 28], [56, 28], [46, 52], [18, 52]], '#e6dccb'); g.beginPath(); g.ellipse(32, 28, 24, 7, 0, 0, 7); g.fillStyle = col; g.fill(); g.stroke(); L(24, 8, 22, 20, 2, '#aaa'); L(34, 6, 34, 20, 2, '#aaa'); break;
    case 'pill': RR2(14, 24, 36, 16, 8); L(32, 24, 32, 40, 3); break;
    case 'filter': C(32, 32, 20); for (let i = 0; i < 3; i++) L(18, 24 + i * 8, 46, 24 + i * 8, 2, dk); break;
    case 'spring': for (let i = 0; i < 5; i++) L(18, 14 + i * 9, 46, 18 + i * 9, 5, col); break;
    case 'pipe': RR2(8, 24, 48, 16, 3); RR2(4, 20, 8, 24, 2, dk); RR2(52, 20, 8, 24, 2, dk); break;
    case 'helmet': g.beginPath(); g.arc(32, 38, 22, Math.PI, 0); g.closePath(); g.fillStyle = col; g.fill(); g.stroke(); L(8, 40, 56, 40, 5, dk); break;
    case 'mask': RR2(14, 16, 36, 30, 12); C(24, 30, 6, '#a8d0cf'); C(40, 30, 6, '#a8d0cf'); RR2(26, 42, 12, 14, 4, '#444'); break;
    case 'vest': P2([[16, 10], [26, 10], [32, 18], [38, 10], [48, 10], [52, 54], [12, 54]]); break;
    case 'pads': RR2(12, 12, 16, 42, 4); RR2(36, 12, 16, 42, 4); break;
    case 'boot': P2([[18, 8], [34, 8], [34, 40], [54, 42], [54, 54], [18, 54]]); break;
    case 'glove': P2([[16, 54], [16, 26], [22, 12], [28, 24], [32, 10], [38, 24], [44, 14], [48, 30], [46, 54]]); break;
    case 'pack': break;
    case 'belt': RR2(6, 26, 52, 12, 3); RR2(26, 22, 12, 20, 2, '#c9b37a'); break;
    case 'locker': RR2(16, 6, 32, 52, 3); L(32, 6, 32, 58, 3); L(24, 16, 28, 16, 3); break;
    case 'barrel': RR2(16, 10, 32, 46, 8); L(16, 22, 48, 22, 3, dk); L(16, 44, 48, 44, 3, dk); break;
    case 'bucket': P2([[14, 18], [50, 18], [44, 54], [20, 54]]); break;
    case 'bed': RR2(6, 30, 52, 18, 4); RR2(8, 22, 14, 10, 3, '#ddd'); break;
    case 'couch': case 'chair': RR2(12, 30, 40, 14, 4); RR2(12, 12, 40, 18, 4, dk); break;
    case 'table': case 'shelf': RR2(6, 18, 52, 8, 2); L(12, 26, 12, 54, 5, dk); L(52, 26, 52, 54, 5, dk); break;
    case 'rug': P2([[6, 30], [58, 26], [58, 44], [6, 48]]); break;
    case 'cart': case 'kart': case 'bike': case 'board': RR2(10, 20, 44, 20, 4); C(18, 46, 7, '#222'); C(46, 46, 7, '#222'); break;
    case 'fuse': RR2(14, 24, 36, 16, 3, '#a8d0cf'); RR2(8, 22, 8, 20, 2, '#999'); RR2(48, 22, 8, 20, 2, '#999'); break;
    case 'torchlight': RR2(8, 26, 34, 14, 4); P2([[42, 22], [56, 16], [56, 50], [42, 44]], '#ffe8a0'); break;
    case 'lantern': case 'lamp': RR2(20, 16, 24, 34, 6, '#ffe8a0'); RR2(16, 10, 32, 8, 3); RR2(16, 48, 32, 8, 3); break;
    case 'spike': for (let i = 0; i < 4; i++) P2([[8 + i * 13, 50], [14 + i * 13, 16], [20 + i * 13, 50]]); break;
    case 'wall': RR2(6, 14, 52, 38, 2); L(6, 30, 58, 30, 3); L(24, 14, 24, 30, 3); L(40, 30, 40, 52, 3); break;
    case 'trap': RR2(8, 36, 48, 14, 3); g.beginPath(); g.arc(32, 36, 16, Math.PI, 0); g.lineWidth = 5; g.strokeStyle = '#999'; g.stroke(); g.lineWidth = 4; break;
    case 'alarm': C(32, 30, 16, '#d8443a'); RR2(22, 44, 20, 12, 3); break;
    case 'sign': case 'flag': RR2(12, 12, 40, 26, 3); L(32, 38, 32, 58, 5, dk); break;
    case 'figure': C(32, 18, 10); RR2(22, 28, 20, 26, 6); break;
    case 'chime': for (let i = 0; i < 4; i++) L(18 + i * 9, 16, 18 + i * 9, 40 + (i % 2) * 10, 5, col); L(12, 14, 52, 14, 4); break;
    case 'fan': for (let i = 0; i < 3; i++) { g.save(); g.translate(32, 32); g.rotate(i * 2.09); P2([[0, 0], [-8, -24], [8, -24]]); g.restore(); } C(32, 32, 6, dk); break;
    case 'solar': P2([[8, 20], [56, 14], [56, 46], [8, 52]], '#1f2a44'); L(32, 17, 32, 49, 2, '#4a5a7a'); L(8, 36, 56, 30, 2, '#4a5a7a'); break;
    case 'piston': RR2(20, 8, 24, 28, 3); RR2(28, 36, 8, 20, 2, '#999'); break;
    case 'valve': RR2(8, 28, 48, 12, 3); C(32, 20, 10, '#d8443a'); L(32, 28, 32, 34, 4); break;
    case 'meter': RR2(10, 12, 44, 40, 6); C(32, 32, 12, '#e6dccb'); L(32, 32, 40, 24, 3, '#d8443a'); break;
    case 'pump': C(28, 34, 16); RR2(40, 28, 18, 10, 2, dk); break;
    case 'gearbox': RR2(10, 14, 44, 36, 4); C(24, 32, 8, dk); C(42, 32, 6, dk); break;
    default: { // tools & weapons: diagonal shaft + head
      const head = { saw: 'saw', cutter: 'cut', pick: 'pick', shovel: 'shovel', axe: 'axe', hammer: 'hammer', wrench: 'wrench' }[it.g];
      L(14, 52, 48, 16, 7, '#5a3a22'); L(14, 52, 48, 16, 3, shade('#8c6239', 1));
      if (it.g === 'blade' || it.g === 'knife') P2([[28, 38], [52, 10], [56, 14], [34, 42]], '#cfd4d8');
      else if (it.g === 'spear') P2([[44, 20], [56, 6], [50, 22]], '#cfd4d8');
      else if (it.g === 'club' || it.g === 'baton') L(28, 38, 52, 12, 11, col);
      else if (it.g === 'chain') for (let i = 0; i < 4; i++) C(30 + i * 6, 32 - i * 6, 4, '#999');
      else if (it.g === 'sling' || it.g === 'bow' || it.g === 'gun') { RR2(20, 22, 30, 10, 3); L(28, 32, 24, 50, 6, dk); }
      else if (head === 'hammer') RR2(36, 8, 22, 14, 3);
      else if (head === 'wrench') { C(48, 16, 10); C(52, 12, 4, '#17140f'); }
      else if (head === 'axe') P2([[40, 12], [56, 18], [50, 34], [38, 26]], '#cfd4d8');
      else if (head === 'pick') { g.beginPath(); g.arc(48, 22, 16, -2.6, .2); g.lineWidth = 6; g.strokeStyle = '#cfd4d8'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#120f0b'; }
      else if (head === 'shovel') P2([[40, 10], [56, 16], [50, 30], [36, 26]], '#9a9a9a');
      else C(48, 16, 8);
    }
  }
  if (it.addon) { const ac = { ins: '#e6dccb', mot: '#7d9cb3', sol: '#e8b437', rei: '#8a8a8a', wat: '#5fb0e0' }[it.addon]; C(52, 52, 8, ac); }
  if (it.size === 's') { g.font = '800 16px Barlow'; g.fillStyle = '#e6dccb'; g.fillText('S', 4, 60); } if (it.size === 'h') { g.font = '800 16px Barlow'; g.fillStyle = '#e8b437'; g.fillText('H', 4, 60); }
  return ICONS[key] = blobURL(c);
}
function blobURL(c) { const d = c.toDataURL(), b = atob(d.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: 'image/png' })); }
function shade(col, f) { const n = parseInt(col.slice(1), 16); const r = Math.min(255, (n >> 16 & 255) * f | 0), g = Math.min(255, (n >> 8 & 255) * f | 0), b = Math.min(255, (n & 255) * f | 0); return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'); }
const mIconCache = {};
function micon(def) { // machine icon: tinted glyph per group
  const k = def.grp + def.mt; if (mIconCache[k]) return mIconCache[k];
  const g = { power: 'battery', water: 'bottle', heat: 'lantern', food: 'bowl', proc: 'gear', auto: 'motor', def: 'spike', trans: 'cart', station: 'table' }[def.grp];
  return mIconCache[k] = icon('__m') && iconFor(g, RR.TIERS[def.mt].c);
}
function iconFor(g, c) { const id = '__' + g + c; if (!I[id]) I[id] = { g, c, n: '' }; return icon(id); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtN = n => n.toLocaleString('en-US');

// ---------- HUD ----------
function slotHTML(s, extra, k) {
  if (!s) return `<div class="slot" ${extra || ''}>${k != null ? `<span class="k">${k}</span>` : ''}</div>`;
  const it = I[s.id], spoil = s.e && G.day + G.t > s.e;
  const dur = s.d != null && it.dur ? `<i class="dur"><i style="width:${Math.round(clamp(s.d / (it.dur * (s.q ? 1.3 : 1)), 0, 1) * 100)}%;background:${s.d / it.dur < .25 ? 'var(--red)' : 'var(--tox)'}"></i></i>` : (it.cat === 'light' && s.d != null ? `<i class="dur"><i style="width:${Math.round(clamp(s.d / 300, 0, 1) * 100)}%;background:var(--haz)"></i></i>` : '');
  return `<div class="slot" ${extra || ''}>${k != null ? `<span class="k">${k}</span>` : ''}<img src="${icon(s.id)}" alt="">${s.n > 1 ? `<span class="n">${s.n}</span>` : ''}${dur}${spoil ? '<span class="sp" title="Spoiled"></span>' : ''}</div>`;
}
function refreshHot() { if (!G) return; $('hotbar').innerHTML = G.inv.slice(0, 9).map((s, i) => slotHTML(s, `data-h="${i}"`, i + 1)).join(''); [...$('hotbar').children].forEach((c, i) => c.classList.toggle('sel', i === HOT)); if (panelOpen === 'inv') renderPanel(); }
function setHot(i) { HOT = (i + 9) % 9; LINKING = null; [...$('hotbar').children].forEach((c, k) => c.classList.toggle('sel', k === HOT)); const s = G.inv[HOT]; if (s) toast(I[s.id].n, ''); }
const MCOL = { hp: ['#d8443a', '#e86a5a'], hun: ['#d4692f', '#e8a040'], thi: ['#5f9ad0', '#7db8e0'], warm: ['#e8b437', '#f0d070'] };
let hudT = 0;
function hudUpdate(dt) {
  hudT -= dt; const tip = tipFor(TARGET); const te = $('tip'); if (te._t !== tip) { te._t = tip; te.innerHTML = tip; te.classList.toggle('on', !!tip); }
  $('cross').classList.toggle('on', !!TARGET);
  if (hudT > 0) return; hudT = .2;
  const p = G.p;
  for (const [id, k] of [['mHp', 'hp'], ['mHun', 'hun'], ['mThi', 'thi'], ['mWarm', 'warm']]) { const e = $(id), v = p[k]; e.querySelector('i').style.width = v + '%'; e.querySelector('i').style.background = `linear-gradient(90deg,${MCOL[k][0]},${MCOL[k][1]})`; e.querySelector('b').textContent = Math.round(v); e.classList.toggle('low', v < 20); }
  const st = []; if (p.sick > 0) st.push('<span style="color:var(--tox)">Sick</span>'); if (p.buffs.hot) st.push('<span style="color:var(--haz)">Warm meal</span>'); if (p.buffs.coffee) st.push('<span>Caffeinated</span>'); if (p.buffs.energy) st.push('<span>Energised</span>'); if (p.buffs.hearty || p.buffs.regen) st.push('<span style="color:var(--tox)">Healing</span>');
  const w = invWeight(), cm = carryMax(); if (w > cm) st.push('<span style="color:var(--red)">Overloaded</span>'); if (inZone()) st.push(gasProof() ? '<span>Mask on</span>' : '<span style="color:var(--tox)">Toxic air</span>'); if (p.warm < 30) st.push('<span style="color:var(--blue)">Freezing</span>');
  $('status').innerHTML = st.join('');
  const h = Math.floor(G.t * 24), mi = Math.floor((G.t * 24 - h) * 60); $('dayN').textContent = 'Day ' + G.day; $('timeN').textContent = String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0') + (isNight() ? ' · night' : '');
  $('wxN').textContent = WX.storm ? 'Storm' : WX.warnT ? 'Storm coming' : WX.rain > .2 ? 'Rain' : '';
  const [g1, g2] = currentGoal(); $('goalG').textContent = g1; $('goalS').textContent = g2;
  $('counts').innerHTML = `<b>${fmtN(G.built.length)}</b> / ${fmtN(RR.COUNTS.machines)} machines built<br><b>${fmtN(G.known.length)}</b> / ${fmtN(RR.COUNTS.recipes)} recipes discovered`;
}

// ---------- panels ----------
let PS = { tab: 'all', q: '', tier: -1, f: '', sel: null, page: 0 }, PANEL_ARG = null, POT = [], DRAG = null;
const panel = $('panel');
function openPanel(kind, arg) {
  if (state !== 'play') return; cancelBuild(); panelOpen = kind; PANEL_ARG = arg || null; if (kind !== PS.kind) { PS = { kind, tab: kind === 'build' ? 'power' : 'all', q: '', tier: -1, f: '', sel: null }; POT = []; }
  document.exitPointerLock && document.exitPointerLock(); for (const k in keys) keys[k] = false; panel.classList.add('on'); renderPanel();
}
function closePanel() { panelOpen = null; panel.classList.remove('on'); panel.innerHTML = ''; $('mtip').style.display = 'none'; lockPointer(); }
function win(title, sub, body, tabs) { return `<div class="win"><div class="wh"><h2>${title}</h2><span class="sub">${sub || ''}</span><button class="x" data-a="close" aria-label="Close">✕</button></div>${tabs || ''}<div class="wb">${body}</div></div>`; }
function tabsHTML(list, cur) { return `<div class="tabs">${list.map(([k, n]) => `<button data-a="tab:${k}" class="${k === cur ? 'on' : ''}">${n}</button>`).join('')}</div>`; }
function needHTML(ins, mult) { return `<div class="need">${ins.map(([i, q]) => { const h = invCount(i), n = q * (mult || 1); return `<div data-tip="${i}"><img src="${icon(i)}" alt="">${esc(I[i].n)}<span class="have ${h < n ? 'no' : ''}">${h} / ${n}</span></div>`; }).join('')}</div>`; }
function itemDesc(id) {
  const it = I[id], s = it.s || {}, out = [];
  if (it.d) out.push(it.d);
  if (it.food) { const f = it.food; out.push(`Food ${f.hun >= 0 ? '+' : ''}${f.hun} · Water ${f.thi >= 0 ? '+' : ''}${f.thi}${f.warm ? ' · Warmth +' + f.warm : ''}${f.spoil ? ' · keeps ' + f.spoil + ' days' : ' · keeps forever'}`); if (f.hot) out.push('Hot meal: keeps you warm for a while.'); if (f.hearty) out.push('Hearty: heals over time.'); if (f.raw) out.push('Raw: risky to eat. Cook it.'); }
  if (it.med) out.push(Object.entries(it.med).map(([k, v]) => ({ heal: 'Heals ' + v, regen: 'Healing over ' + v + 's', cure: 'Cures sickness', tough: 'Tougher for ' + v + 's', antitox: 'Toxic-proof for ' + v + 's', warm: 'Warms you' }[k])).join(' · '));
  if (s.dmg) out.push(`Damage ${s.dmg.toFixed(0)}${s.range ? ' · range ' + s.range + ' m (uses bolts)' : ''}`);
  if (s.tk) out.push({ pry: 'Faster searching in cars and containers', cut: 'Faster on appliances', dig: 'Faster in the pit', search: 'Faster on trash piles and bags', elec: 'Electrical tool', repair: 'Repairs machines', weld: 'Welding', detect: 'Finds rare parts' }[s.tk] + (s.p ? ' (×' + s.p.toFixed(2) + ')' : ''));
  if (s.arm) out.push('Armour ' + Math.round(s.arm * 100) + '%'); if (s.ins) out.push('Warmth +' + Math.round(s.ins)); if (s.rain) out.push('Keeps rain off'); if (s.tox) out.push('Blocks toxic fumes');
  if (s.carry) out.push('Carry +' + s.carry + ' kg'); if (s.spd) out.push('Speed ×' + s.spd.toFixed(2)); if (s.store) out.push('Storage ' + s.store + ' stacks'); if (s.light) out.push('Light radius ' + Math.round(s.light) + ' m');
  if (s.comfort) out.push('Comfort +' + s.comfort); if (s.link) out.push({ wire: 'Connects powered machines', pipe: 'Connects water machines', belt: 'Moves items between machines' }[s.link] + '. Select it, then use it on two machines.');
  if (s.place) out.push('Select and use it to place it.'); if (it.mod) out.push('Fit into a machine to upgrade it.');
  if (it.cat === 'truck') out.push('Fit it to the broken truck by the gate.');
  return out;
}
function showTip(e) {
  const t = e.target.closest('[data-tip],[data-slot]'), tp = $('mtip'); if (!t || IS_TOUCH) { tp.style.display = 'none'; return; }
  let id = t.dataset.tip, s = null; if (t.dataset.slot != null) { s = slotRef(t.dataset.slot); id = s && s.id; } if (!id || !I[id]) { tp.style.display = 'none'; return; }
  const it = I[id]; let h = `<b>${esc(it.n)}</b>${s && s.q ? ' <span class="tag ok">Fine</span>' : ''}<div class="d">${RR.CAT_N[it.cat] || it.cat} · ${it.w} kg</div>`;
  for (const l of itemDesc(id)) h += `<div style="margin-top:4px">${esc(l)}</div>`;
  if (s && s.e) { const d = s.e - G.day - G.t; h += `<div style="margin-top:4px;color:${d < 0 ? 'var(--red)' : d < 1 ? 'var(--haz)' : 'var(--dim)'}">${d < 0 ? 'Spoiled' : 'Spoils in ' + (d < 1 ? Math.round(d * 24) + ' h' : d.toFixed(1) + ' days')}</div>`; }
  if (s && s.d != null && it.dur) h += `<div class="d">Durability ${Math.round(s.d)} / ${Math.round(it.dur * (s.q ? 1.3 : 1))}</div>`;
  tp.innerHTML = h; tp.style.display = 'block'; tp.style.left = Math.min(innerWidth - tp.offsetWidth - 8, e.clientX + 16) + 'px'; tp.style.top = Math.min(innerHeight - tp.offsetHeight - 8, e.clientY + 12) + 'px';
}
panel.addEventListener('mousemove', showTip); panel.addEventListener('mouseleave', () => $('mtip').style.display = 'none');
function slotRef(k) { const [a, i] = k.split(':'); if (a === 'i') return G.inv[+i]; if (a === 'e') return G.eq[i]; if (a === 'm') return PANEL_ARG && PANEL_ARG.inv[+i]; if (a === 'o') return PANEL_ARG && PANEL_ARG.out[+i]; if (a === 'p') return POT[+i] ? { id: POT[+i], n: 1 } : null; return null; }

function renderPanel() {
  if (!panelOpen) return; const fn = { inv: invPanel, craft: craftPanel, build: buildPanel, mach: machPanel, prop: propPanel, truck: truckPanel, cookbook: cookbookPanel, overview: overviewPanel }[panelOpen];
  const sc = panel.querySelector('.lst'), y = sc ? sc.scrollTop : 0; panel.innerHTML = fn(); const sc2 = panel.querySelector('.lst'); if (sc2) sc2.scrollTop = y;
  const q = panel.querySelector('input[type=search]'); if (q && PS.focus) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

// bag
function invPanel() {
  const w = invWeight(), cm = carryMax(), sel = PS.sel != null ? G.inv[PS.sel] : null;
  let grid = `<div class="section">Hotbar</div><div class="grid">${G.inv.slice(0, 9).map((s, i) => slotHTML(s, `data-slot="i:${i}" data-a="sel:${i}" draggable="true"`, i + 1)).join('')}</div>`;
  grid += `<div class="section">Bag</div><div class="grid">${G.inv.slice(9).map((s, i) => slotHTML(s, `data-slot="i:${i + 9}" data-a="sel:${i + 9}" draggable="true"`)).join('')}</div>`;
  grid += `<div class="section">Carry weight</div><div class="wt"><i style="width:${Math.min(100, w / cm * 100)}%;${w > cm ? 'background:var(--red)' : ''}"></i></div><div class="sub" style="color:var(--dim);font-size:13px">${w.toFixed(1)} / ${cm} kg ${w > cm ? '· overloaded: slower, no sprinting at 150%' : ''}</div>`;
  let det = `<div class="section">Worn</div><div class="eq">${EQ_SLOTS.map(k => G.eq[k] ? slotHTML(G.eq[k], `data-slot="e:${k}" data-a="uneq:${k}"`).replace('</div>', `<span class="lbl">${k}</span></div>`) : `<div class="slot empty"><span class="lbl">${k}</span></div>`).join('')}</div>`;
  if (sel) { const it = I[sel.id], s = it.s || {}, A = [];
    if (it.food || it.med || sel.id.startsWith('water_')) A.push(['use', it.med ? 'Use' : sel.id.startsWith('water_') ? 'Drink' : 'Eat']);
    if (s.slot) A.push(['equip', 'Wear']); if (s.place) A.push(['place', 'Place']);
    if (sel.id === 'blueprint' || sel.id === 'mblueprint') A.push(['use', 'Read']);
    if (RR.RECIPE[sel.id] && RR.RECIPE[sel.id].kind === 'craft') A.push(['apart', 'Take apart']);
    if (sel.n > 1) A.push(['split', 'Split']); A.push(['drop', 'Drop']);
    det += `<div class="dt"><h3>${esc(it.n)}</h3>${itemDesc(sel.id).map(l => `<p>${esc(l)}</p>`).join('')}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">${A.map(([a, n]) => `<button class="btn sm ${a === 'drop' ? 'ghost' : ''}" data-a="${a}">${n}</button>`).join('')}</div></div>`; }
  else det += `<p class="hint" style="color:var(--dim)">Click an item to see what it does. Drag items between slots. ${IS_TOUCH ? '' : 'Right-click to eat, drink or wear.'}</p>`;
  return win('Bag', `${G.inv.filter(Boolean).length} / ${INV_N} slots`, `<div class="col lst">${grid}</div><div class="col det">${det}</div>`);
}
// crafting
const CRAFT_TABS = [['all', 'All'], ['fav', 'Favourites'], ['tool', 'Tools'], ['weapon', 'Weapons'], ['armour', 'Armour'], ['container', 'Bags & storage'], ['furniture', 'Furniture'], ['light', 'Lights'], ['defence', 'Defences'], ['wiring', 'Wiring'], ['vehicle', 'Vehicles'], ['component', 'Parts'], ['part', 'Machine parts'], ['stock', 'Materials'], ['medicine', 'Medicine'], ['module', 'Modules'], ['decor', 'Decor']];
function craftList() {
  const q = PS.q.toLowerCase(); let L = G.known.map(id => RR.RECIPE[id]).filter(r => r && r.kind === 'craft');
  if (PS.tab === 'fav') L = L.filter(r => G.fav.includes(r.id)); else if (PS.tab !== 'all') L = L.filter(r => (r.cat === PS.tab));
  if (PS.tier >= 0) L = L.filter(r => (r.t != null ? r.t : -1) === PS.tier);
  if (q) L = L.filter(r => I[r.out].n.toLowerCase().includes(q));
  const ann = L.map(r => ({ r, m: missingN(r.ins), st: stationOK(r) }));
  let A = ann; if (PS.f === 'can') A = ann.filter(a => !a.m && a.st); else if (PS.f === 'm1') A = ann.filter(a => a.m === 1);
  A.sort((a, b) => (!a.m && a.st ? 0 : 1) - (!b.m && b.st ? 0 : 1) || a.m - b.m || (I[a.r.out].n < I[b.r.out].n ? -1 : 1));
  return A;
}
const STN = { workbench: 'Workbench', forge: 'Forge', ebench: 'Electronics Bench', chemstation: 'Chemistry Station', kitchen: 'Kitchen', vbay: 'Vehicle Bay', campfire: 'any cooking fire' };
function craftPanel() {
  const A = craftList(), sel = PS.sel && RR.RECIPE[PS.sel];
  const bar = `<div class="bar2"><input type="search" placeholder="Search ${fmtN(G.known.length)} known recipes" value="${esc(PS.q)}" data-in="q"><button class="chip ${PS.f === 'can' ? 'on' : ''}" data-a="f:can">Can craft now</button><button class="chip ${PS.f === 'm1' ? 'on' : ''}" data-a="f:m1">Missing 1 item</button><select data-in="tier"><option value="-1">All tiers</option>${RR.TIERS.map((t, i) => `<option value="${i}" ${PS.tier === i ? 'selected' : ''}>${t.n}</option>`).join('')}</select><button class="chip" data-a="exp" title="Spend 2 scrap to try working out a new recipe from what you carry">Experiment</button></div>`;
  const rows = A.slice(0, 160).map(({ r, m, st }) => `<div class="row ${PS.sel === r.id ? 'on' : ''}" data-a="pick:${r.id}"><img src="${icon(r.out)}" alt=""><div class="nm"><b>${esc(I[r.out].n)}</b><small>${r.st ? STN[r.st] + (r.stt > 1 ? ' T' + r.stt : '') : 'By hand'}</small></div>${!m && st ? '<span class="tag ok">Ready</span>' : !m ? '<span class="tag no">Station</span>' : m === 1 ? '<span class="tag m1">Missing 1</span>' : `<span class="tag">Need ${m}</span>`}<button class="star ${G.fav.includes(r.id) ? 'on' : ''}" data-a="fav:${r.id}" aria-label="Favourite">★</button></div>`).join('') + (A.length > 160 ? `<p class="hint" style="color:var(--dim)">${A.length - 160} more. Search or filter to narrow it down.</p>` : '') + (!A.length ? '<p class="hint" style="color:var(--dim)">Nothing here yet. Find blueprints, take found items apart, or experiment to learn more recipes.</p>' : '');
  let det = '<p class="hint" style="color:var(--dim)">Pick a recipe to see what it needs.</p>';
  if (sel) { const ok = hasAll(sel.ins) && stationOK(sel);
    det = `<div class="dt"><img src="${icon(sel.out)}" style="width:56px;height:56px" alt=""><h3>${esc(I[sel.out].n)}${sel.q > 1 ? ' ×' + sel.q : ''}</h3>${itemDesc(sel.out).map(l => `<p>${esc(l)}</p>`).join('')}
      <div class="section">Needs</div>${needHTML(sel.ins)}<p>${sel.st ? 'At a ' + STN[sel.st] + (sel.stt > 1 ? ' (tier ' + sel.stt + ' or better)' : '') + (stationOK(sel) ? ' ✓' : ' · <b style="color:#e98a80">not nearby</b>') : 'No station needed'}</p>
      <div style="display:flex;gap:6px"><button class="btn" data-a="craft:1" ${ok ? '' : 'disabled'}>Craft</button><button class="btn ghost" data-a="craft:5" ${hasAll(sel.ins, 5) && stationOK(sel) ? '' : 'disabled'}>×5</button></div>
      <div class="section">Recipe tree</div><div class="tree">${tree(sel.id, 0)}</div></div>`; }
  return win('Crafting', `${fmtN(G.known.length)} / ${fmtN(RR.COUNTS.recipes)} recipes discovered`, `<div class="col lst" style="padding:0">${bar}<div style="padding:8px 10px">${rows}</div></div><div class="col det">${det}</div>`, tabsHTML(CRAFT_TABS, PS.tab));
}
function tree(rid, d) {
  const r = RR.RECIPE[rid]; if (!r || d > 3) return '';
  return '<ul>' + r.ins.map(([i, q]) => { const sub = RR.RECIPE[i] && RR.RECIPE[i].kind === 'craft' && i !== rid ? RR.RECIPE[i] : null; const h = invCount(i); return `<li><span style="color:${h >= q ? 'var(--tox)' : 'var(--dust)'}">${q} × ${esc(I[i].n)}</span> <small style="color:var(--dim)">(have ${h})</small>${sub && h < q ? tree(i, d + 1) : ''}${!sub && h < q && !RR.RECIPE[i] ? ' <small style="color:var(--dim)">· scavenge</small>' : ''}</li>`; }).join('') + '</ul>';
}
// build menu
function buildList() {
  const q = PS.q.toLowerCase(); let L = RR.MACH_LIST.filter(m => (G.mknown[m.fam] || 1) >= m.T);
  if (PS.tab !== 'all') L = L.filter(m => m.grp === PS.tab);
  if (PS.tier >= 0) L = L.filter(m => m.T === PS.tier + 1);
  if (q) L = L.filter(m => m.n.toLowerCase().includes(q));
  let A = L.map(m => ({ m, miss: missingN(m.cost) })); if (PS.f === 'can') A = A.filter(a => !a.miss); else if (PS.f === 'm1') A = A.filter(a => a.miss > 0 && a.miss <= 3);
  return A.sort((a, b) => (a.miss ? 1 : 0) - (b.miss ? 1 : 0) || a.m.T - b.m.T || (a.m.n < b.m.n ? -1 : 1));
}
function buildPanel() {
  const A = buildList(), sel = PS.sel && RR.MACH[PS.sel], unlocked = RR.MACH_LIST.filter(m => (G.mknown[m.fam] || 1) >= m.T).length;
  const bar = `<div class="bar2"><input type="search" placeholder="Search machines" value="${esc(PS.q)}" data-in="q"><button class="chip ${PS.f === 'can' ? 'on' : ''}" data-a="f:can">Can build now</button><button class="chip ${PS.f === 'm1' ? 'on' : ''}" data-a="f:m1">Missing parts</button><select data-in="tier"><option value="-1">All tiers</option>${RR.MT_N.map((t, i) => `<option value="${i}" ${PS.tier === i ? 'selected' : ''}>Tier ${i + 1} · ${t}</option>`).join('')}</select></div>`;
  const rows = A.slice(0, 160).map(({ m, miss }) => `<div class="row ${PS.sel === m.id ? 'on' : ''}" data-a="pick:${m.id}"><img src="${micon(m)}" alt=""><div class="nm"><b>${esc(m.n)}</b><small>${esc(RR.FAM[m.fam].d)}</small></div><span class="tag">T${m.T}</span>${miss ? `<span class="tag ${miss <= 2 ? 'm1' : ''}">Need ${miss}</span>` : '<span class="tag ok">Ready</span>'}${G.built.includes(m.id) ? '<span class="tag ok">✓</span>' : ''}</div>`).join('') || '<p class="hint" style="color:var(--dim)">Nothing matches.</p>';
  let det = `<p class="hint" style="color:var(--dim)">${unlocked} machine designs unlocked. Building a tier 1 machine unlocks its tier 2. Machine blueprints from containers and the pit unlock higher tiers.</p>`;
  if (sel) { const s = sel.s, stat = [];
    if (s.gen) stat.push(['Power', s.gen + ' W' + (sel.fam === 'wind' ? ' in good wind' : sel.fam === 'solar' ? ' in full sun' : s.manual ? ' while you crank' : '')]); if (s.store && sel.grp === 'power') stat.push(['Stores', fmtN(s.store) + ' Wmin']); if (s.use) stat.push(['Uses', s.use + ' W']);
    if (s.cap) stat.push(['Water tank', s.cap + ' L']); if (s.rain) stat.push(['Rain catch', s.rain + ' L/min']); if (s.conv) stat.push(['Cleans', s.conv + ' L/min']); if (s.pump) stat.push(['Pumps', s.pump + ' L/min']);
    if (s.warm) stat.push(['Warmth', '+' + Math.round(s.warm)]); if (s.light) stat.push(['Light', Math.round(s.light) + ' m']); if (s.cook) stat.push(['Cooks', s.cook.replace(' ', ' & ')]); if (s.speed) stat.push(['Cook speed', '×' + s.speed]);
    if (s.proc) stat.push(['Process speed', '×' + s.rate.toFixed(1)]); if (s.store && sel.grp !== 'power') stat.push(['Storage', s.store + ' stacks']); if (s.radius) stat.push(['Radius', s.radius + ' m']); if (s.dmg) stat.push(['Damage', s.dmg + '/s']); if (s.plots) stat.push(['Plots', s.plots]); if (s.heavy) stat.push(['Lift reach', s.heavy + ' m']);
    stat.push(['Wear', ['Fast', 'Average', 'Slow', 'Very slow', 'Minimal'][sel.T - 1]]);
    det = `<div class="dt"><img src="${micon(sel)}" style="width:56px;height:56px" alt=""><h3>${esc(sel.n)}</h3><p>${esc(sel.d)}</p><div class="stats">${stat.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('')}</div>
      <div class="section">Parts</div>${needHTML(sel.cost)}<button class="btn" data-a="build" ${hasAll(sel.cost) ? '' : 'disabled'}>Place it</button>
      <div class="section">Recipe tree</div><div class="tree"><ul>${sel.cost.map(([i, q]) => { const h = invCount(i); return `<li><span style="color:${h >= q ? 'var(--tox)' : 'var(--dust)'}">${q} × ${esc(I[i].n)}</span> <small style="color:var(--dim)">(have ${h})</small>${h < q && RR.RECIPE[i] ? tree(i, 1) + (G.known.includes(i) ? '' : ' <small style="color:var(--haz)">recipe not known yet</small>') : ''}</li>`; }).join('')}</ul></div></div>`; }
  return win('Build', `${fmtN(G.built.length)} / ${fmtN(RR.COUNTS.machines)} machines built`, `<div class="col lst" style="padding:0">${bar}<div style="padding:8px 10px">${rows}</div></div><div class="col det">${det}</div>`, tabsHTML([['all', 'All'], ...Object.entries(RR.GROUPS)], PS.tab));
}
// machine panel
function stacksHTML(arr, pre, n) { let h = '<div class="grid">'; for (let i = 0; i < Math.max(n || 0, arr.length); i++) h += slotHTML(arr[i], `data-slot="${pre}:${i}" data-a="${pre === 'o' ? 'take' : 'back'}:${i}"`); return h + '</div>'; }
function bagPick(filter, act) { const items = G.inv.map((s, i) => [s, i]).filter(([s]) => s && filter(s.id)); return items.length ? `<div class="grid">${items.map(([s, i]) => slotHTML(s, `data-slot="i:${i}" data-a="${act}:${i}"`)).join('')}</div>` : '<p class="hint" style="color:var(--dim)">Nothing suitable in your bag.</p>'; }
function machPanel() {
  const m = PANEL_ARG, d = mdef(m), s = d.s; if (!G.machines.includes(m)) { closePanel(); return ''; }
  let L = `<div class="kv"><span>Condition</span><b style="color:${m.cond < 30 ? 'var(--red)' : 'var(--dust)'}">${Math.round(m.cond)}%</b></div>`;
  const pnet = NETS.wire.get(m._wire); if (isWire(m)) { L += `<div class="kv"><span>Power network</span><b>${pnet && pnet.length > 1 ? pnet.length + ' machines · ' + Math.round(pnet.gen || 0) + ' W made · ' + Math.round(pnet.dem || 0) + ' W used' : 'Not connected: use a Power Cable'}</b></div>`; }
  if (s.use) L += `<div class="kv"><span>Powered</span><b>${Math.round((m._pow || 0) * 100)}%${s.pv === 'sol' ? ' (own solar)' : s.pv === 'fuel' ? ' (burns fuel)' : ''}</b></div>`;
  if (s.gen) L += `<div class="kv"><span>Output now</span><b>${Math.round(m._out || 0)} W</b></div>`;
  if (s.store && d.grp === 'power') L += `<div class="kv"><span>Charge</span><b>${fmtN(Math.round(m.e))} / ${fmtN(mStore(m))} Wmin</b></div><div class="meter2"><i style="width:${m.e / mStore(m) * 100}%;background:var(--tox)"></i></div>`;
  if (isPipe(m) && mCap(m)) L += `<div class="kv"><span>Water</span><b>${m.wc.toFixed(1)} L clean · ${m.wd.toFixed(1)} L dirty / ${mCap(m)} L</b></div><div class="meter2"><i style="width:${(m.wc + m.wd) / mCap(m) * 100}%;background:linear-gradient(90deg,var(--blue) ${m.wc / Math.max(.01, m.wc + m.wd) * 100}%,#8a8a5a 0)"></i></div>`;
  if (s.burn) L += `<div class="kv"><span>Fire</span><b>${m.fuel > 0 ? Math.ceil(m.fuel) + 's left' : 'Out'}</b></div>`;
  const acts = [];
  if (isPipe(m) && m.wc + m.wd >= 1) { if (invCount('bottle')) acts.push(['fill', 'Fill a bottle']); acts.push(['drink', 'Drink']); }
  if (s.burn) acts.push(['fuelin', 'Add fuel']);
  if (d.fam === 'isorter') acts.push(['sortset', 'Sort: ' + (m.sortId ? I[m.sortId].n : 'pick held item')]);
  if (['lamp', 'flood', 'efence', 'turret'].includes(d.fam)) acts.push(['always', m.alwaysOn ? 'Runs day and night' : 'Runs at night only']);
  let body = `<div class="section">Status</div>${L}`;
  // cooking
  if (s.cook) {
    const methods = s.cook.split(' ');
    if (m.cook) { const r = RR.RECIPE[m.cook.rid]; body += `<div class="section">Cooking</div><div class="row"><img src="${icon(r.out)}" alt=""><div class="nm"><b>${esc(I[r.out].n)}</b><div class="meter2"><i style="width:${m.cook.p * 100}%;background:var(--haz)"></i></div></div></div>`; }
    else { const res = resolveCook(POT, methods);
      body += `<div class="section">The pot · ${methods.join(' & ')}</div><p style="color:var(--dim);font-size:13px;margin:0">Drag ingredients from your bag into the pot${IS_TOUCH ? ' (or tap them)' : ''}. A noodle or rice base plus up to 3 add-ons makes a dish.</p>
        <div class="pot">${[0, 1, 2, 3].map(i => slotHTML(POT[i] ? { id: POT[i], n: 1 } : null, `data-slot="p:${i}" data-a="unpot:${i}" data-drop="pot"`)).join('')}</div>
        <p>${res ? (res.junk ? '<b style="color:var(--haz)">Unknown mix: you will get Junk Stew</b>' : 'Makes <b>' + esc(I[res.r.out].n) + '</b>' + (G.dishes.includes(res.r.id) ? '' : ' <span class="tag m1">New</span>')) : POT.length ? '<b style="color:#e98a80">That will not cook here</b>' : ''}${res && res.r.method === 'boil' ? ' · uses 1 clean water' : ''}</p>
        <button class="btn" data-a="cook" ${res ? '' : 'disabled'}>Cook</button>`; }
  }
  if (m.plots) body += `<div class="section">Plots</div><div class="grid">${m.plots.map((p, i) => p ? `<div class="slot" data-a="harv:${i}" title="${I[p.c].n}"><img src="${icon(p.c)}" style="opacity:${.3 + p.g * .7}" alt=""><span class="n">${p.g >= 1 ? '✓' : Math.round(p.g * 100) + '%'}</span></div>` : `<div class="slot" data-a="plant:${i}"><span class="k">Plant</span></div>`).join('')}</div>${m.wd + m.wc < .2 && !sprinklerNear(m) ? '<p style="color:var(--haz)">Dry: pipe water in, add a sprinkler, or water by hand.</p>' : ''}<button class="btn sm ghost" data-a="water">Water by hand (1 clean water)</button>`;
  const hasInv = s.proc && s.proc !== 'sort' || s.store && d.grp !== 'power' || s.burn || s.eggs || s.feed || s.fridge;
  if (hasInv) body += `<div class="section">${s.proc ? 'Input' : s.burn && !s.store ? 'Fuel' : 'Stored'}</div>${stacksHTML(m.inv, 'm', 6)}`;
  if (s.proc && s.proc !== 'sort') { const r = procRecipe(m); body += `<div class="kv"><span>${r ? 'Working' : 'Idle'}</span><b>${r ? Math.round((m.prog || 0) * 100) + '%' : s.proc === 'recycle' ? 'Add a crafted item' : 'Takes: ' + (RR.PROC[s.proc] || []).map(x => I[x[0][0]].n).join(', ')}</b></div>`; }
  if (m.out.length || s.proc || s.cook || s.eggs || s.fish || s.scav) body += `<div class="section">Output</div>${stacksHTML(m.out, 'o', 3)}${m.out.length ? '<button class="btn sm" data-a="takeall">Take all</button>' : ''}`;
  if (acts.length) body += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">${acts.map(([a, n]) => `<button class="btn sm" data-a="${a}">${n}</button>`).join('')}</div>`;
  // right side: upkeep, modules, bag
  const up = upgradeCost(m), nslots = d.size === 'i' ? 3 : 2;
  let R = `<div class="section">Upgrade modules</div><div class="grid">${Array.from({ length: nslots }, (_, i) => m.mods[i] ? slotHTML({ id: m.mods[i], n: 1 }, `data-tip="${m.mods[i]}" data-a="unmod:${i}"`) : '<div class="slot"></div>').join('')}</div>`;
  if (m.mods.length < nslots) R += `<div style="margin-top:6px">${bagPick(id => I[id].cat === 'module', 'mod')}</div>`;
  R += `<div class="section">Upkeep</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" data-a="repair" ${m.cond >= 99 ? 'disabled' : ''}>Repair (${Math.ceil((100 - m.cond) / 25)} scrap)</button><button class="btn sm ghost" data-a="dismantle">Dismantle</button></div>`;
  if (up) R += `<div class="section">Upgrade to ${esc(RR.MACH[up.id].n)}</div>${(G.mknown[d.fam] || 1) > d.T ? needHTML(up.cost) + `<button class="btn sm" data-a="upgrade" ${hasAll(up.cost) ? '' : 'disabled'}>Upgrade in place</button>` : '<p style="color:var(--dim)">Tier ' + (d.T + 1) + ' is locked. A machine blueprint unlocks it.</p>'}`;
  if (hasInv || s.cook || m.plots) R += `<div class="section">Your bag</div>${bagPick(id => true, s.cook && !m.cook ? 'pot' : m.plots ? 'plant2' : 'put')}`;
  return win(d.n, esc(d.d), `<div class="col lst">${body}</div><div class="col det">${R}</div>`);
}
function propPanel() {
  const p = PANEL_ARG, it = I[p.id], s = it.s;
  let body = `<p style="color:var(--dim)">${itemDesc(p.id).join(' ')}</p>`;
  if (s.store || s.traps) body += `<div class="section">${s.traps ? 'Catch' : 'Stored'}</div>${stacksHTML(p.inv, 'm', s.store || 4)}${p.inv.length ? '<button class="btn sm" data-a="ptakeall">Take all</button>' : ''}`;
  if (s.store && !s.seal) body += '<p style="color:var(--haz);font-size:13px">Rats can raid food kept here. Lockers, cabinets and fridges are rat-proof.</p>';
  if (s.rain) body += `<div class="kv"><span>Rainwater</span><b>${(p.w || 0).toFixed(1)} / ${s.rain} L</b></div>${(p.w || 0) >= 1 && invCount('bottle') ? '<button class="btn sm" data-a="pfill">Fill a bottle</button>' : ''}`;
  if (s.traps === 'dog' && p.sprung) body += '<button class="btn sm" data-a="reset">Reset trap</button>';
  let R = s.store ? `<div class="section">Your bag</div>${bagPick(() => true, 'pput')}` : '';
  R += `<div class="section">Pick up</div><button class="btn sm ghost" data-a="pickup">Pick it up</button>`;
  return win(it.n, '', `<div class="col lst">${body}</div><div class="col det">${R}</div>`);
}
function truckPanel() {
  const done = RR.TRUCK.every(([id, , q]) => (G.truck[id] || 0) >= q);
  const rows = RR.TRUCK.map(([id, n, q]) => { const h = G.truck[id] || 0, inv = invCount(id); return `<div class="row"><img src="${icon(id)}" alt=""><div class="nm"><b>${esc(n)}</b><small>${h} / ${q} fitted${inv ? ' · ' + inv + ' in your bag' : ''}</small></div>${h >= q ? '<span class="tag ok">Fitted</span>' : inv ? `<button class="btn sm" data-a="fit:${id}">Fit</button>` : '<span class="tag">Missing</span>'}</div>`; }).join('');
  return win('The truck', 'Your way out', `<div class="col lst">${rows}</div><div class="col det"><p style="color:var(--dim)">Truck parts turn up in heavy wrecks (lift them with a Forklift or Crane) and deep in the landfill pit. Fill the tank with 10 fuel cans.</p><p>Escaping ends the run with a big score bonus. Or stay, and see how long you last.</p><div class="kv"><span>Score if you leave now</span><b>${fmtN(score() + (done ? 5000 : 0))}</b></div><button class="btn" data-a="escape" ${done ? '' : 'disabled'} style="margin-top:12px;width:100%">Drive out</button></div>`);
}
function cookbookPanel() {
  const all = RR.RECIPES.filter(r => r.kind === 'cook' && r.out !== 'junk_stew'), got = all.filter(r => G.dishes.includes(r.id)), q = PS.q.toLowerCase();
  const list = (PS.tab === 'all' ? all : PS.tab === 'got' ? got : all.filter(r => r.special)).filter(r => !q || (G.dishes.includes(r.id) && I[r.out].n.toLowerCase().includes(q)));
  const rows = list.slice(0, 200).map(r => { const k = G.dishes.includes(r.id); return `<div class="row" ${k ? `data-a="pick:${r.id}"` : ''}><img src="${icon(r.out)}" style="${k ? '' : 'filter:brightness(0) opacity(.35)'}" alt=""><div class="nm"><b>${k ? esc(I[r.out].n) : r.special ? 'Secret special' : '???'}</b><small>${k ? r.ins.map(([i]) => i[0] === '@' ? RR.DISH_ADD[i.slice(1)][0] : I[i].n).join(' + ') + ' · ' + r.method : 'Not discovered yet'}</small></div>${k ? `<span class="tag">${I[r.out].food.hun} food</span>` : ''}</div>`; }).join('');
  const sel = PS.sel && RR.RECIPE[PS.sel];
  const det = sel ? `<div class="dt"><img src="${icon(sel.out)}" style="width:56px;height:56px" alt=""><h3>${esc(I[sel.out].n)}</h3>${itemDesc(sel.out).map(l => `<p>${esc(l)}</p>`).join('')}<div class="section">Into the pot</div><p>${sel.ins.map(([i]) => i[0] === '@' ? 'any ' + ({ season: 'seasoning', cheese: 'cheese', hot: 'hot sauce', egg: 'egg', veg: 'vegetable', mush: 'mushroom', pork: 'canned pork', rat: 'rat meat', pigeon: 'pigeon', fish: 'fish or tuna' }[i.slice(1)]) : I[i].n).join(' + ')}</p><p style="color:var(--dim)">Method: ${sel.method}${sel.method === 'boil' ? ' (needs 1 clean water)' : ''}</p></div>` : `<p style="color:var(--dim)">Every dish you cook goes in here. Ten secret specials use three add-ons in the right combination.</p>`;
  return win('Cookbook', `${got.length} / ${all.length} dishes discovered`, `<div class="col lst" style="padding:0"><div class="bar2"><input type="search" placeholder="Search your dishes" value="${esc(PS.q)}" data-in="q"></div><div style="padding:8px 10px">${rows}</div></div><div class="col det">${det}</div>`, tabsHTML([['all', 'All'], ['got', 'Discovered'], ['spec', 'Specials']], PS.tab));
}
function overviewPanel() {
  let pw = '', wt = '', pr = '';
  let ni = 0; for (const net of NETS.wire.values()) { if (!net.some(m => isWire(m))) continue; if (net.length < 2 && !mdef(net[0]).s.gen) continue; ni++;
    pw += `<div class="row" style="cursor:default"><div class="nm"><b>Power grid ${ni}</b><small>${net.length} machine${net.length > 1 ? 's' : ''}</small></div><div style="text-align:right;font-size:13px"><b style="color:var(--tox)">${Math.round(net.gen || 0)} W</b> made · <b style="color:var(--haz)">${Math.round(net.dem || 0)} W</b> used<br>${net.cap ? 'Battery ' + Math.round(net.store / net.cap * 100) + '% · ' : ''}${Math.round((net.ratio ?? 1) * 100)}% supplied</div></div>`; }
  ni = 0; for (const net of NETS.pipe.values()) { const tanks = net.filter(m => mCap(m)); if (!tanks.length) continue; ni++; const c = tanks.reduce((a, m) => a + m.wc, 0), d = tanks.reduce((a, m) => a + m.wd, 0), cap = tanks.reduce((a, m) => a + mCap(m), 0);
    wt += `<div class="row" style="cursor:default"><div class="nm"><b>Water ${ni}</b><small>${tanks.map(m => RR.FAM[mdef(m).fam].n).slice(0, 4).join(', ')}</small></div><div style="text-align:right;font-size:13px"><b style="color:var(--blue)">${c.toFixed(1)} L clean</b> · ${d.toFixed(1)} L dirty<br>of ${cap} L</div></div>`; }
  for (const m of G.machines) { const d = mdef(m); if (!(d.s.proc || d.s.cook || d.s.eggs || d.s.plots || d.s.scav || d.s.fish)) continue; const st = m.cond <= 0 ? '<span class="tag no">Broken</span>' : m._act ? '<span class="tag ok">Working</span>' : (d.s.use && !m._pow && m._work) ? '<span class="tag no">No power</span>' : '<span class="tag">Idle</span>';
    pr += `<div class="row" data-a="goto:${m.uid}"><img src="${micon(d)}" alt=""><div class="nm"><b>${esc(d.n)}</b><small>${m.out.length ? m.out.map(s => s.n + ' ' + I[s.id].n).slice(0, 3).join(', ') + ' ready' : Math.round(m.cond) + '% condition'}</small></div>${st}</div>`; }
  const broken = G.machines.filter(m => m.cond < 30);
  return win('Base overview', `${G.machines.length} machines · day ${G.day}`, `<div class="col lst"><div class="section">Power</div>${pw || '<p style="color:var(--dim)">No power grids yet. Build a Hand Crank or Wind Turbine and link machines with Power Cables.</p>'}<div class="section">Water</div>${wt || '<p style="color:var(--dim)">No water tanks yet.</p>'}</div><div class="col det"><div class="section">Production</div>${pr || '<p style="color:var(--dim)">No production machines yet.</p>'}${broken.length ? `<div class="section">Needs repair</div>${broken.map(m => `<div class="kv"><span>${esc(mdef(m).n)}</span><b style="color:var(--red)">${Math.round(m.cond)}%</b></div>`).join('')}` : ''}<div class="section">Run</div><div class="kv"><span>Score</span><b>${fmtN(score())}</b></div><div class="kv"><span>Searches</span><b>${G.stats.searched}</b></div><div class="kv"><span>Items crafted</span><b>${G.stats.crafted}</b></div><div class="kv"><span>Meals cooked</span><b>${G.stats.cooked}</b></div></div>`);
}

// panel actions (event delegation, like Bloodcoin's data-a slots)
panel.addEventListener('click', e => {
  const a = e.target.closest('[data-a]'); if (!a) { return; } act(a.dataset.a, e); });
panel.addEventListener('contextmenu', e => { const s = e.target.closest('[data-slot^="i:"]'); if (!s) return; e.preventDefault(); const i = +s.dataset.slot.slice(2), st = G.inv[i]; if (!st) return;
  if (panelOpen === 'mach' && mdef(PANEL_ARG).s.cook && !PANEL_ARG.cook) return act('pot:' + i); if (panelOpen === 'mach' || panelOpen === 'prop') return act((panelOpen === 'prop' ? 'pput:' : 'put:') + i, { shiftKey: true });
  const it = I[st.id]; if (it.food || it.med || st.id.startsWith('water_')) eat(st); else if (it.s && it.s.slot) equip(i); renderPanel(); });
panel.addEventListener('input', e => { const k = e.target.dataset.in; if (!k) return; if (k === 'q') { PS.q = e.target.value; PS.focus = true; renderPanel(); } if (k === 'tier') { PS.tier = +e.target.value; PS.focus = false; renderPanel(); } });
panel.addEventListener('keydown', e => e.stopPropagation());
// drag and drop between slots and into the pot
panel.addEventListener('dragstart', e => { const s = e.target.closest('[data-slot]'); if (!s) return; DRAG = s.dataset.slot; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text', DRAG); } catch (x) {} });
panel.addEventListener('dragover', e => { const s = e.target.closest('[data-slot],[data-drop]'); if (s && DRAG) { e.preventDefault(); s.classList.add('drop'); } });
panel.addEventListener('dragleave', e => { const s = e.target.closest('.drop'); if (s) s.classList.remove('drop'); });
panel.addEventListener('drop', e => { e.preventDefault(); const s = e.target.closest('[data-slot],[data-drop]'); if (!s || !DRAG) return; const from = DRAG; DRAG = null;
  if (s.dataset.drop === 'pot' && from.startsWith('i:')) return act('pot:' + from.slice(2));
  const to = s.dataset.slot; if (from.startsWith('i:') && to && to.startsWith('i:')) { const a = +from.slice(2), b = +to.slice(2), A = G.inv[a], B = G.inv[b]; if (A && B && A.id === B.id && stackMax(A.id) > 1) { const k = Math.min(A.n, stackMax(A.id) - B.n); B.n += k; A.n -= k; if (!A.n) G.inv[a] = null; } else { G.inv[a] = B; G.inv[b] = A; } refreshHot(); renderPanel(); }
  else if (from.startsWith('i:') && to && to.startsWith('m:')) act((panelOpen === 'prop' ? 'pput:' : 'put:') + from.slice(2), { shiftKey: true }); });
function act(a, e) {
  const [k, v] = a.split(/:(.*)/); const m = PANEL_ARG; sfx('click'); PS.focus = false;
  switch (k) {
    case 'close': return closePanel();
    case 'tab': PS.tab = v; PS.sel = null; break;
    case 'f': PS.f = PS.f === v ? '' : v; break;
    case 'pick': PS.sel = v; break;
    case 'fav': { const i = G.fav.indexOf(v); i >= 0 ? G.fav.splice(i, 1) : G.fav.push(v); e && e.stopPropagation(); break; }
    case 'craft': craft(PS.sel, +v); break;
    case 'exp': toast(experiment(), 'rust'); break;
    case 'build': startBuild(PS.sel, 'm'); return;
    case 'sel': PS.sel = PS.sel === +v ? null : +v; break;
    case 'use': { const s = G.inv[PS.sel]; if (s) { HOT_TMP(PS.sel); } break; }
    case 'equip': equip(PS.sel); PS.sel = null; break;
    case 'uneq': unequip(v); break;
    case 'place': { const s = G.inv[PS.sel]; if (s) startBuild(s.id, 'p'); return; }
    case 'apart': takeApart(PS.sel); break;
    case 'split': { const s = G.inv[PS.sel], j = G.inv.findIndex((x, i) => !x && i < INV_N); if (s && j >= 0 && s.n > 1) { const h = Math.floor(s.n / 2); s.n -= h; G.inv[j] = Object.assign({}, s, { n: h }); } break; }
    case 'drop': { const s = G.inv[PS.sel]; if (s) { dropAt(P.x - Math.sin(P.yaw) * 1.2, P.z - Math.cos(P.yaw) * 1.2, [s]); G.inv[PS.sel] = null; PS.sel = null; refreshHot(); } break; }
    // machines
    case 'put': { const s = G.inv[+v]; if (!s) break; const n = e && e.shiftKey ? s.n : 1; const d = mdef(m).s; if (d.fridge && !I[s.id].food) { toast('Only food goes in the fridge', 'warn'); break; }
      if (d.burn && !d.store && !d.proc && !d.cook && !RR.BURN[s.id]) { toast('That will not burn', 'warn'); break; }
      const k2 = stAdd(m.inv, s.id, n, 24, Object.assign({}, s.e ? { e: s.e } : {}, s.d != null ? { d: s.d } : {}, s.q ? { q: s.q } : {})); s.n -= k2; if (!s.n) G.inv[+v] = null; refreshHot(); break; }
    case 'back': { const s = m.inv[+v]; if (s) { invAdd(s.id, s.n, Object.assign({}, s.e ? { e: s.e } : {}, s.d != null ? { d: s.d } : {})); m.inv.splice(+v, 1); } break; }
    case 'take': { const s = m.out[+v]; if (s) { invAdd(s.id, s.n, s.q ? { q: s.q } : null); m.out.splice(+v, 1); checkGoals(); } break; }
    case 'takeall': for (const s of m.out) invAdd(s.id, s.n, s.q ? { q: s.q } : null); m.out = []; checkGoals(); break;
    case 'fuelin': { const s = G.inv.find(s => s && RR.BURN[s.id] && (mdef(m).s.burn === 'any' || s.id === 'fuel')); if (!s) toast('You need cardboard, wood, fabric, plastic or fuel', 'warn'); else { stAdd(m.inv, s.id, 1); invTake(s.id, 1); } break; }
    case 'fill': { const c = m.wc >= 1; if (c) m.wc -= 1; else m.wd -= 1; invTake('bottle', 1); invAdd(c ? 'water_clean' : 'water_dirty', 1); break; }
    case 'drink': { const c = m.wc >= 1; if (c) m.wc -= 1; else m.wd -= 1; G.p.thi = Math.min(100, G.p.thi + (c ? 30 : 25)); if (!c && Math.random() < .35) sicken('dirty water'); sfx('eat'); break; }
    case 'always': m.alwaysOn = !m.alwaysOn; break;
    case 'sortset': { const s = G.inv[HOT]; m.sortId = s ? s.id : null; break; }
    case 'pot': { const s = G.inv[+v]; if (s && POT.length < 4 && (I[s.id].food)) { if (POT.filter(x => x === s.id).length < invCount(s.id)) POT.push(s.id); } else if (s && !I[s.id].food) toast('Only food goes in the pot', 'warn'); break; }
    case 'unpot': POT.splice(+v, 1); break;
    case 'cook': { const why = startCook(m, POT.slice()); if (why) toast(why, 'bad'); else POT = []; break; }
    case 'plant': case 'plant2': { const i = k === 'plant' ? +v : m.plots.indexOf(null); const s = k === 'plant' ? G.inv.find(s => s && I[s.id].cat === 'seed') : G.inv[+v]; if (!s || I[s.id].cat !== 'seed') { toast('You need seeds. Look in trash piles and containers.', 'warn'); break; } if (i < 0) { toast('All plots are full', 'warn'); break; } m.plots[i] = { c: I[s.id].crop, g: 0, seed: s.id }; invTake(s.id, 1); break; }
    case 'harv': { const p = m.plots[+v]; if (p && p.g >= 1) { invAdd(p.c, rint(2, 3)); if (Math.random() < .5) invAdd(p.seed, 1); m.plots[+v] = null; toast('Harvested ' + I[p.c].n, 'good'); } break; }
    case 'water': if (invCount('water_clean') || invCount('water_dirty')) { invTake(invCount('water_dirty') ? 'water_dirty' : 'water_clean', 1); invAdd('bottle', 1); m.wd = Math.min(mCap(m) || 20, m.wd + 6); } else toast('You need a bottle of water', 'warn'); break;
    case 'mod': { const s = G.inv[+v]; if (s) { m.mods.push(s.id); invTake(s.id, 1); toast('Fitted ' + I[s.id].n, 'good'); } break; }
    case 'unmod': { const id = m.mods.splice(+v, 1)[0]; if (id) invAdd(id, 1); break; }
    case 'repair': { const w = repairMachine(m); if (w) toast(w, 'bad'); else toast('Repaired', 'good'); break; }
    case 'upgrade': { const w = upgradeMachine(m); if (w) toast(w, 'bad'); break; }
    case 'dismantle': if (confirmT === m) { dismantle(m); confirmT = null; return closePanel(); } else { confirmT = m; toast('Click Dismantle again to take it down (60% of parts back)', 'warn'); } break;
    case 'goto': { const t = MOBJ.get(+v); if (t) { closePanel(); openPanel('mach', t); } return; }
    // props
    case 'pput': { const s = G.inv[+v]; if (!s) break; if (m.inv.length >= (I[m.id].s.store || 4) && !m.inv.some(x => x.id === s.id)) { toast('It is full', 'warn'); break; } const n = e && e.shiftKey ? s.n : 1; const k2 = stAdd(m.inv, s.id, n, I[m.id].s.store, Object.assign({}, s.e ? { e: s.e } : {}, s.d != null ? { d: s.d } : {})); s.n -= k2; if (!s.n) G.inv[+v] = null; refreshHot(); break; }
    case 'ptakeall': for (const s of m.inv) invAdd(s.id, s.n, Object.assign({}, s.e ? { e: s.e } : {}, s.d != null ? { d: s.d } : {})); m.inv = []; break;
    case 'pfill': m.w -= 1; invTake('bottle', 1); invAdd('water_dirty', 1); break;
    case 'reset': m.sprung = 0; break;
    case 'pickup': for (const s of m.inv) invAdd(s.id, s.n); invAdd(m.id, 1); removeProp(m); return closePanel();
    case 'fit': { const q = RR.TRUCK.find(t => t[0] === v)[2], h = G.truck[v] || 0, k2 = Math.min(q - h, invCount(v)); invTake(v, k2); G.truck[v] = h + k2; sfx('build'); break; }
    case 'escape': return escape();
  }
  renderPanel();
}
let confirmT = null;
function HOT_TMP(i) { const s = G.inv[i]; if (!s) return; const it = I[s.id]; if (s.id === 'blueprint') { if (useBlueprint()) invTake('blueprint', 1); else toast('Nothing new to learn yet. Build better stations first.', 'warn'); } else if (s.id === 'mblueprint') { if (useMachineBlueprint()) invTake('mblueprint', 1); } else eat(s); }
function escape() {
  closePanel(); G.escaped = true; const sc = score(); updateBest(sc); G.over = true; try { localStorage.removeItem('rustramen_v1'); } catch (e) {}
  state = 'dead'; document.exitPointerLock && document.exitPointerLock();
  $('deathT').textContent = 'You got out'; $('deathMsg').innerHTML = `The truck coughs, catches and rolls through the gate. Day <b>${G.day}</b>. Score <b>${fmtN(sc)}</b>.`; $('respawnBtn').textContent = 'Back to title'; $('death').classList.remove('hide');
}
// rain barrels fill
setInterval(() => { if (state === 'play' && !paused && G) for (const p of G.props) { const s = I[p.id].s; if (s.rain && WX.rain > .1) p.w = Math.min(s.rain, (p.w || 0) + WX.rain * 1.5); } }, 2000);

// ---------- input (Bloodcoin's pointer-lock + pause pattern) ----------
let locked = false;
function lockPointer() { if (IS_TOUCH || state !== 'play' || paused || panelOpen) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
const canPause = () => state === 'play' && !panelOpen;
function setPause(v) {
  paused = v; $('pause').classList.toggle('hide', !v); if (v) { for (const k in keys) keys[k] = false; save(); $('pauseInfo').textContent = `Day ${G.day} · score ${fmtN(score())} · ${G.diff}${G.perma ? ', permadeath' : ''}`; $('diffIn').value = G.diff; } else lockPointer();
}
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; if (!locked && canPause() && !BUILD) setPause(true); });
document.addEventListener('pointerlockerror', () => { if (canPause()) { setPause(true); $('pauseHint').textContent = 'Click Resume again to grab the mouse'; } });
$('resumeBtn').onclick = () => { $('pauseHint').textContent = 'Press P or click Resume'; setPause(false); };
$('quitBtn').onclick = () => { save(); location.reload(); };
cv.addEventListener('click', () => { if (state === 'play' && !locked && !paused && !panelOpen) lockPointer(); });
document.addEventListener('mousemove', e => { if (!locked || panelOpen) return; if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return; P.yaw -= e.movementX * .0022 * SENS; P.pitch = clamp(P.pitch - e.movementY * .0022 * SENS, -1.55, 1.55); });
document.addEventListener('mousedown', e => { if (!locked || state !== 'play' || panelOpen) return; if (e.button === 0) { if (BUILD) placeBuild(); else attack(); } else if (e.button === 2) { if (BUILD) cancelBuild(); else { keys.RMB = true; if (TARGET) interact(); else useHeld(); } } });
document.addEventListener('mouseup', e => { if (e.button === 2) keys.RMB = false; });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('wheel', e => { if (!locked || panelOpen) return; setHot(HOT + (e.deltaY > 0 ? 1 : -1)); });
const PANEL_KEYS = { Tab: 'inv', KeyI: 'inv', KeyE: 'inv', KeyC: 'craft', KeyB: 'build', KeyO: 'overview', KeyK: 'cookbook' };
document.addEventListener('keydown', e => {
  if (state !== 'play') return;
  if (paused) { if (e.code === 'KeyP' || e.code === 'Escape') setPause(false); return; }
  if (e.code === 'Tab') e.preventDefault();
  if (panelOpen) { if (e.code === 'Escape' || PANEL_KEYS[e.code] === panelOpen || (e.code === 'KeyQ' && panelOpen !== 'craft' && panelOpen !== 'build')) closePanel(); else if (PANEL_KEYS[e.code]) openPanel(PANEL_KEYS[e.code]); return; }
  if (e.code === 'KeyP') { setPause(true); document.exitPointerLock && document.exitPointerLock(); return; }
  if (BUILD) { if (e.code === 'KeyR') BUILD.rot += Math.PI / 2; if (e.code === 'Escape') cancelBuild(); }
  if (PANEL_KEYS[e.code] && !e.repeat) { openPanel(PANEL_KEYS[e.code]); return; }
  keys[e.code] = true;
  if (e.code.startsWith('Digit')) { const n = +e.code.slice(5) - 1; if (n >= 0 && n < 9) setHot(n); }
  if (e.code === 'KeyQ' && !e.repeat) interact();
  if (e.code === 'KeyF') { if (G.eq.light && G.eq.light.d > 0) { G.p.light = !G.p.light; sfx('click'); } else toast('Wear a flashlight, headlamp or lantern first', 'warn'); }
  if (e.code === 'KeyR' && !BUILD) useHeld();
  if (e.code === 'Space') e.preventDefault();
});
document.addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('beforeunload', () => save());
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (canPause()) setPause(true); } });
$('hotbar').addEventListener('click', e => { const s = e.target.closest('[data-h]'); if (s) setHot(+s.dataset.h); });

// ---------- touch controls (Bloodcoin's joystick + hold/tap buttons) ----------
const tHold = new Map(), tLook = new Map(), tJoy = { id: null, x0: 0, y0: 0 }, T_JR = 55, T_LOOK = .0055;
const canCtl = () => state === 'play' && !paused && !panelOpen;
function tRelease(id) { const h = tHold.get(id); tHold.delete(id); tLook.delete(id); if (h) h(); }
function tEnd(e) { for (const t of e.changedTouches) tRelease(t.identifier); if (!e.touches.length) for (const id of [...tHold.keys()]) tRelease(id); }
if (IS_TOUCH) {
  const tl = $('tlayer'), joy = $('tjoy'), knob = $('tknob');
  addEventListener('touchend', tEnd, true); addEventListener('touchcancel', tEnd, true);
  const joyEnd = () => { tJoy.id = null; TJ.f = TJ.s = 0; joy.style.display = 'none'; };
  tl.addEventListener('touchstart', e => { e.preventDefault(); if (!canCtl()) return;
    for (const t of e.changedTouches) { const id = t.identifier;
      if (t.clientX < innerWidth / 2) { if (tJoy.id !== null) continue; tJoy.id = id; tJoy.x0 = t.clientX; tJoy.y0 = t.clientY; joy.style.left = t.clientX + 'px'; joy.style.top = t.clientY + 'px'; knob.style.transform = ''; joy.style.display = 'block'; tHold.set(id, joyEnd); }
      else { tLook.set(id, { x: t.clientX, y: t.clientY, t0: performance.now(), x0: t.clientX, y0: t.clientY }); tHold.set(id, () => { const L = tLook.get(id); }); } } }, { passive: false });
  addEventListener('touchmove', e => { let ours = false;
    for (const t of e.changedTouches) { const id = t.identifier;
      if (id === tJoy.id) { ours = true; let dx = t.clientX - tJoy.x0, dy = t.clientY - tJoy.y0; const d = Math.hypot(dx, dy); if (d > T_JR) { dx = dx / d * T_JR; dy = dy / d * T_JR; } knob.style.transform = `translate(${dx}px,${dy}px)`; const mag = Math.min(1, d / T_JR), m = mag < .15 ? 0 : (mag - .15) / .85; TJ.f = d ? -dy / Math.min(d, T_JR) * m : 0; TJ.s = d ? dx / Math.min(d, T_JR) * m : 0; }
      const L = tLook.get(id); if (L) { ours = true; const dx = t.clientX - L.x, dy = t.clientY - L.y; L.x = t.clientX; L.y = t.clientY; if (canCtl()) { P.yaw -= dx * T_LOOK * SENS; P.pitch = clamp(P.pitch - dy * T_LOOK * SENS, -1.55, 1.55); } } }
    if (ours && e.cancelable) e.preventDefault(); }, { passive: false });
  // a short tap on the look side places the build ghost
  tl.addEventListener('touchend', e => { for (const t of e.changedTouches) { if (BUILD && t.clientX > innerWidth / 2) placeBuild(); } });
  const hold = (el, down, up) => { let n = 0; el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); for (const t of e.changedTouches) { const id = t.identifier; if (tHold.has(id)) continue; n++; el.classList.add('dn'); down(); tHold.set(id, () => { n = Math.max(0, n - 1); up(n); if (!n) el.classList.remove('dn'); }); tLook.set(id, { x: t.clientX, y: t.clientY }); } }, { passive: false }); };
  const tap = (el, fn) => { el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); fn(); }, { passive: false }); el.addEventListener('click', () => { if (!IS_TOUCH) fn(); }); };
  hold($('tbHit'), () => { if (canCtl()) { if (BUILD) placeBuild(); else attack(); } }, () => {});
  hold($('tbUse'), () => { if (canCtl()) { if (BUILD) cancelBuild(); else useHeld(); } }, () => {});
  hold($('tbJump'), () => { keys.Space = true; }, n => { if (!n) keys.Space = false; });
  hold($('tbE'), () => { TJ.e = true; if (canCtl()) interact(); }, n => { if (!n) TJ.e = false; });
  tap($('tbRun'), () => { TJ.run = !TJ.run; $('tbRun').classList.toggle('on', TJ.run); });
  tap($('tbPause'), () => { if (canPause()) setPause(true); });
  tap($('tbInv'), () => { if (canCtl()) openPanel('inv'); else if (panelOpen) closePanel(); });
  tap($('tbCraft'), () => { if (canCtl()) openPanel('craft'); else if (panelOpen) closePanel(); });
  tap($('tbBuild'), () => { if (BUILD) { BUILD.rot += Math.PI / 2; return; } if (canCtl()) openPanel('build'); else if (panelOpen) closePanel(); });
  $('hotbar').addEventListener('touchstart', e => { const s = e.target.closest('[data-h]'); if (s) { e.preventDefault(); const i = +s.dataset.h; if (i === HOT && G.inv[i]) useHeld(); else setHot(i); } }, { passive: false });
  // panels: tapping a bag item inside a cooking station sends it to the pot
}

// ---------- menus & settings ----------
let newDiff = 'normal';
$('diffOpts').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; newDiff = b.dataset.d; [...$('diffOpts').children].forEach(c => c.classList.toggle('on', c === b)); });
$('newBtn').onclick = () => { sfx('click'); if (load() && !confirm('Start a new run? Your current run will be lost.')) return; try { localStorage.removeItem('rustramen_v1'); } catch (e) {} startGame(freshState(newDiff, $('permaIn').checked)); };
const saved = load();
if (saved) { $('contBox').classList.remove('hide'); $('contInfo').textContent = `Day ${saved.day} · ${saved.machines.length} machines · ${saved.diff}${saved.perma ? ', permadeath' : ''}`; $('contBtn').onclick = () => { sfx('click'); startGame(load()); }; }
try { const b = +localStorage.getItem('rustramen_best') || 0, d = +localStorage.getItem('rustramen_bestday') || 0; if (b) $('bestN').textContent = `Best score ${fmtN(b)} · longest run ${d} day${d === 1 ? '' : 's'}`; } catch (e) {}
(() => { const si = $('sensIn'), sv = $('sensV'), show = () => { si.value = Math.round(SENS * 100); sv.textContent = Math.round(SENS * 100) + '%'; }; show(); si.oninput = () => { SENS = si.value / 100; try { localStorage.setItem('rustramen_sens', SENS); } catch (e) {} show(); };
  const vi = $('volIn'), vv = $('volV'), sh2 = () => { vi.value = Math.round(VOL * 100); vv.textContent = Math.round(VOL * 100) + '%'; }; sh2(); vi.oninput = () => { VOL = vi.value / 100; try { localStorage.setItem('rustramen_vol', VOL); } catch (e) {} sh2(); };
  $('gfxIn').value = GFX; $('gfxIn').onchange = () => { GFX = +$('gfxIn').value; try { localStorage.setItem('rustramen_gfx', GFX); } catch (e) {} renderer.shadowMap.enabled = GFX >= 2; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); };
  $('diffIn').onchange = () => { G.diff = $('diffIn').value; toast('Difficulty set to ' + G.diff, ''); }; })();
$('respawnBtn').onclick = respawn;
// title backdrop: build a preview world
G = freshState(); buildWorld(); G = null;
frame();
if (location.hash === '#auto') startGame(freshState('normal'));
