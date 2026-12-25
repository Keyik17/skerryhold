// Real 3D things on top of the board: the goods in your hand, the pieces you can build, driftwood planks behind the text,
// and goods that fly between lands, players and hands. Each thing sits where a page element with data-m says it should.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as K from './models.js'; import { TINT } from './icons.js';
const box = new THREE.BoxGeometry(1, 1, 1), cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), ss = t => t * t * (3 - 2 * t), clamp = x => Math.min(1, Math.max(0, x));

// ---- cards: a rounded slab with a painted face on one side and the compass on the other
const NAME = { r0: 'Wood', r1: 'Mud', r2: 'Barley', r3: 'Goat', r4: 'Stone', t0: 'Knight', t1: 'Victory Point', t2: 'Trail Builder', t3: 'Harvest', t4: 'Monopoly' }, ART = { r0: 'r-wood', r1: 'r-mud', r2: 'r-barley', r3: 'r-goat', r4: 'r-stone', t0: 't-knight', t1: 't-victory', t2: 't-trail', t3: 't-windfall', t4: 't-levy', card: 'card-back' };
const isCard = m => m[0] === 't' && m in ART, CW = .74, CD = .035, faces = {};
function face(m) { // painted once, filled in when its picture arrives
  if (faces[m]) return faces[m]; const c = document.createElement('canvas'); c.width = 384; c.height = 519; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const tint = m[0] === 'r' ? TINT[+m[1]] : '#17404c', paint = im => {
    g.fillStyle = m === 'card' ? '#0d333b' : '#f6ecd4'; g.fillRect(0, 0, 384, 519); g.save(); g.beginPath(); g.roundRect(16, 16, 352, 487, 26); g.clip(); g.fillStyle = tint; g.fillRect(0, 0, 384, 519); if (im) g.drawImage(im, 8, 8, 368, 490); g.restore();
    if (m !== 'card') { const y = 408; g.fillStyle = tint; g.beginPath(); g.roundRect(16, y, 352, 95, [0, 0, 26, 26]); g.fill(); g.fillStyle = '#f6ecd4'; g.fillRect(16, y - 7, 352, 7); g.fillStyle = '#fff8e6'; g.font = `700 ${NAME[m].length > 8 ? 50 : 66}px Cabin, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#0007'; g.shadowBlur = 6; g.fillText(NAME[m], 192, y + 49); g.shadowBlur = 0; }
    else { g.strokeStyle = '#e2b95c'; g.lineWidth = 9; g.beginPath(); g.roundRect(18, 18, 348, 483, 24); g.stroke(); } t.needsUpdate = true;
  }; paint(); const im = new Image(); im.onload = () => paint(im); im.src = `/a/${ART[m]}.webp`; document.fonts?.ready.then(() => im.complete && im.naturalWidth && paint(im)); return faces[m] = t;
}
let slabG, faceG; const rounded = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
function cardGeo() { if (slabG) return; const s = rounded(CW, 1, .07); slabG = new THREE.ExtrudeGeometry(s, { depth: CD, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -CD / 2); faceG = new THREE.ShapeGeometry(s, 6); const p = faceG.attributes.position, u = faceG.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / CW + .5, p.getY(i) + .5); }
const cardM = {}; const cm = (m, dim) => cardM[m + dim] ??= new THREE.MeshStandardMaterial({ map: face(m), roughness: .5, metalness: 0, envMapIntensity: .5, ...(dim ? { color: '#5b6467', transparent: true, opacity: .42 } : { color: '#c9c6c0' }) }), edgeM = dim => cardM['edge' + dim] ??= new THREE.MeshStandardMaterial({ color: dim ? '#5b6467' : '#e9d9b2', roughness: .6, ...(dim ? { transparent: true, opacity: .42 } : {}) });
function cardMesh(m, i) { cardGeo(); const b = new THREE.Mesh(slabG, edgeM(false)), f = new THREE.Mesh(faceG, cm(m, false)), k = new THREE.Mesh(faceG, cm('card', false)); f.position.z = CD / 2 + .002; k.position.z = -CD / 2 - .002; k.rotation.y = Math.PI; b.userData.c = 'edge'; f.userData.c = m; k.userData.c = 'card'; i.add(b, f, k); }

// ---- goods and the card deck: soft 3D pictures that stand upright. One, a few or many of a good each have their own.
const picOf = m => m[0] === 'q' ? m : m === 'card' ? 'q-card-1' : /^r\d$/.test(m) ? `q-${m[1]}-1` : null, flat = new THREE.PlaneGeometry(1, 1), picT = {}, picM = {}, GROW = [0, .84, .98, 1.16];
const pic = (n, dim) => picM[n + dim] ??= new THREE.MeshBasicMaterial({ map: picT[n] ??= (() => { const t = new THREE.TextureLoader().load(`/a/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })(), transparent: true, depthWrite: false, toneMapped: false, ...(dim ? { color: '#8a8f90', opacity: .32 } : {}) });
let shadeM; const shade = () => shadeM ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#000c'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, opacity: .55 }); })();
const loadPics = () => { for (let r = 0; r < 5; r++) { face('t' + r); for (const k of [1, 2, 3]) pic(`q-${r}-${k}`, false); } };

function wood() { // one plank texture, 512 px a tile
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#6f4d32'; g.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 4; p++) { const y = p * 128, k = K.hash2(p, 4); g.fillStyle = `rgba(${k > .5 ? '255,220,170' : '30,14,4'},${.05 + Math.abs(k - .5) * .14})`; g.fillRect(0, y, 512, 128); for (let i = 0; i < 46; i++) { const yy = y + 4 + K.hash2(i, p) * 120, w = 2 + K.hash2(p, i) * 5; g.strokeStyle = `rgba(${i % 3 ? '34,17,6' : '214,168,116'},${.07 + K.hash2(i, 9 + p) * .16})`; g.lineWidth = .6 + K.hash2(i, 5) * 1.4; g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, yy + Math.sin(x / 512 * 6.283 * Math.ceil(K.hash2(i, 7) * 2) + i) * w); g.stroke(); } g.fillStyle = '#23120799'; g.fillRect(0, y, 512, 3); g.fillStyle = '#ffdfb030'; g.fillRect(0, y + 3, 512, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export class Hud {
  constructor(world, root) {
    this.w = world; this.root = root; this.s = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -900, 900); this.on = new Map(); this.planks = new Map(); this.fl = new Set(); this.geo = {};
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }); this.dim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, color: '#69757a', transparent: true, opacity: .38 }); this.lit = new THREE.MeshBasicMaterial({ vertexColors: true });
    const t = wood(); this.wood = new THREE.MeshStandardMaterial({ map: t, roughness: .78 }); this.pit = new THREE.MeshStandardMaterial({ map: t, roughness: .95, color: '#5d4a3c' }); const sun = new THREE.DirectionalLight('#fff0d8', 2.7); sun.position.set(-.5, 1, .9); this.s.add(sun, new THREE.HemisphereLight('#cfe4f2', '#6a5540', 1.5)); this.t = 0;
    loadPics(); world.after = dt => this.frame(dt);
  }
  shape(m) { return this.geo[m] ??= (() => { const g = K[m.split('-')[0]](+m.split('-')[1] || 0); const o = g.filter(Boolean); o[0].computeBoundingBox(); const b = o[0].boundingBox, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); for (const x of o) x.translate(-c.x, -c.y, -c.z); return { g: o, k: 1 / Math.max(s.x * .92, s.y * 1.02, s.z * .8), long: s.x > s.y * 2 }; })(); }
  make(m, ground) { const o = new THREE.Group(), i = new THREE.Group(), P = picOf(m); if (P) { if (ground) { const s = new THREE.Mesh(flat, shade()); s.position.set(0, -.44, -1); s.scale.set(.86, .2, 1); o.add(s); } i.add(new THREE.Mesh(flat, pic(P, false))); o.add(i); o.userData = { m, i, P, grow: GROW[+P.at(-1)] || 1, turn: 0, rest: 0 }; return o; } if (isCard(m)) { cardMesh(m, i); i.rotation.set(-.1, .16, 0); o.add(i); o.userData = { m, i, turn: .16, rest: .16, card: true }; return o; } const f = this.shape(m); f.g.forEach((g, k) => i.add(new THREE.Mesh(g, k ? this.lit : this.mat))); i.scale.setScalar(f.k); i.rotation.set(.42, -.62, 0, 'XYZ'); o.add(i); o.userData = { m, i, turn: -.62, rest: -.62 }; return o; }
  // match the 3D things to the elements on the page
  sync() {
    const seen = new Set(), W = innerWidth, H = innerHeight; this.cam.right = W; this.cam.top = H; this.cam.updateProjectionMatrix(); this.H = H;
    for (const el of this.root.querySelectorAll('[data-m]')) {
      const r = el.getBoundingClientRect(); if (!r.width) continue; const k = el.dataset.k || el.dataset.m; seen.add(k); let o = this.on.get(k), was; if (o && o.userData.m !== el.dataset.m) { this.s.remove(o); was = o; o = null; }
      const x = r.left + r.width / 2, y = H - r.top - r.height / 2, z = +(el.dataset.z || 80); if (!o) { o = this.make(el.dataset.m, true); o.position.set(x, y, z); if (was) { o.position.copy(was.position); o.scale.copy(was.scale); o.userData.hop = was.userData.hop; o.userData.over = was.userData.over; } else o.userData.pop = 1; this.on.set(k, o); this.s.add(o); }
      const d = o.userData; d.x = x; d.y = y; d.z = z; d.size = d.card ? Math.min(r.height, r.width / CW) : Math.min(r.width, r.height) * (d.grow || 1); d.tilt = +(el.dataset.tilt || 0); const dim = el.dataset.dim === '1'; d.i.children.forEach((c, n) => { c.material = d.P ? pic(d.P, dim) : d.card ? (c.userData.c === 'edge' ? edgeM(dim) : cm(c.userData.c, dim)) : dim ? this.dim : n ? this.lit : this.mat; }); d.hot = el.dataset.hot === '1';
    }
    for (const [k, o] of this.on) if (!seen.has(k)) { this.s.remove(o); this.on.delete(k); }
    const pl = new Set(); for (const el of this.root.querySelectorAll('[data-plank]')) { const r = el.getBoundingClientRect(); if (!r.width || el.closest('[hidden]')) continue; const k = el.id || el.dataset.plank; pl.add(k); const w = Math.round(r.width), h = Math.round(r.height); let o = this.planks.get(k); if (!o || o.userData.w !== w || o.userData.h !== h) { if (o) { this.s.remove(o); o.geometry.dispose(); } const g = new RoundedBoxGeometry(w, h, 18, 3, Math.min(9, h / 4)), p = g.attributes.position, u = g.attributes.uv, off = K.hash2(k.length, w); for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 420 + off, (p.getY(i) - h / 2) / 300); o = new THREE.Mesh(g, 'dark' in el.dataset ? this.pit : this.wood); o.userData = { w, h }; this.planks.set(k, o); this.s.add(o); } o.position.set(r.left + r.width / 2, H - r.top - r.height / 2, el.dataset.pz ? +el.dataset.pz : 0); }
    for (const [k, o] of this.planks) if (!pl.has(k)) { this.s.remove(o); o.geometry.dispose(); this.planks.delete(k); }
  }
  hop(k, n = 1) { const o = this.on.get(k); if (o) o.userData.hop = Math.min(1.4, (o.userData.hop || 0) + n); }
  hover(k, on) { const o = this.on.get(k); if (o) o.userData.over = on; }
  // a good travels through screen points [[x, y], ...]; the last one may be a key in the hand
  fly(m, pts, { size = 46, wait = 0, ms = 620, to } = {}) {
    return new Promise(ok => { const o = this.make(m); o.visible = false; this.s.add(o); const f = { o, pts, size, ms: ms * (this.w.speed || 1), t: -wait * (this.w.speed || 1), to, ok, spin: Math.random() * 3 }; this.fl.add(f); setTimeout(() => { if (this.fl.delete(f)) { this.s.remove(o); ok(); } }, wait + ms * pts.length + 1500); });
  }
  frame(dt) {
    this.t += dt; const H = this.H || innerHeight; if (this.hidden) return;
    for (const o of this.on.values()) { const d = o.userData, k = 1 - Math.exp(-dt * 16); d.pop = Math.max(0, (d.pop || 0) - dt * 4); d.hop = Math.max(0, (d.hop || 0) - dt * 2.4); const h = Math.sin(Math.min(1, d.hop) * Math.PI) * d.size * .32, lift = d.over ? d.size * .1 : 0; o.position.x += (d.x - o.position.x) * k; o.position.y += (d.y + h + lift - o.position.y) * k; o.position.z = d.z; const s = d.size * (1 - d.pop * .5) * (d.over ? 1.1 : 1); o.scale.setScalar(o.scale.x === 1 ? s : o.scale.x + (s - o.scale.x) * k); const spin = d.hot || d.over ? this.t * 1.3 : 0; d.turn += ((spin ? d.rest + Math.sin(spin * (d.card ? 2 : 1)) * (d.card ? .3 : .45) : d.rest) - d.turn) * k; if (d.P) { const b = Math.sin(Math.min(1, d.hop) * Math.PI); d.i.rotation.z = d.over ? Math.sin(this.t * 7) * .07 : d.i.rotation.z * (1 - k); d.i.scale.set(1 - b * .1, 1 + b * .14, 1); continue; } d.i.rotation.y = d.turn + (d.card ? Math.sin(Math.min(1, d.hop) * Math.PI) * .7 : d.hop * 1.6); if (d.card) d.i.rotation.z += ((d.tilt || 0) - d.i.rotation.z) * k; }
    for (const f of [...this.fl]) {
      f.t += dt * 1000; if (f.t < 0) continue; const n = f.pts.length - 1, T = f.t / f.ms, i = Math.min(n - 1, Math.floor(T)), t = ss(clamp(T - i)), a = f.pts[i], b = i === n - 1 && f.to && this.on.get(f.to) ? [this.on.get(f.to).userData.x, H - this.on.get(f.to).userData.y] : f.pts[i + 1]; if (T >= n) { this.fl.delete(f); this.s.remove(f.o); if (f.to) this.hop(f.to); f.ok(); continue; }
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]), arc = Math.sin(t * Math.PI) * Math.min(120, d * .28); f.o.visible = true; f.o.position.set(a[0] + (b[0] - a[0]) * t, H - (a[1] + (b[1] - a[1]) * t) + arc, 300); const s = f.size * Math.min(1, T * 6 + .2) * (T > n - .15 ? .7 + (n - T) * 2 : 1); f.o.scale.setScalar(s); if (f.o.userData.P) { f.o.userData.i.rotation.z = Math.sin(f.t * .011 + f.spin) * .28; continue; } f.o.userData.card ? f.o.userData.i.rotation.set(-.15, .16 + (1 - clamp(T / n)) * Math.PI * 4, Math.sin(f.t * .008) * .3) : f.o.userData.i.rotation.set(.42, f.spin + f.t * .006, Math.sin(f.t * .009) * .25);
    }
    const r = this.w.r; r.autoClear = false; r.setRenderTarget(null); r.clearDepth(); this.s.environment = this.w.s.environment; this.s.environmentIntensity = .5; const ex = r.toneMappingExposure; r.toneMappingExposure = 1; r.render(this.s, this.cam); r.toneMappingExposure = ex; r.autoClear = true;
  }
}
