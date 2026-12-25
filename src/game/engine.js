// Skerryhold rules. No DOM and no 3D: the page, the bots, the workers and the tests all use this file.
export const RES = ['Wood', 'Mud', 'Barley', 'Goat', 'Stone'];
export const COST = { trail: [1, 1, 0, 0, 0], hamlet: [1, 1, 1, 1, 0], town: [0, 0, 2, 0, 3], card: [0, 0, 1, 1, 1] };
export const CARDS = ['Knight', 'Victory Point', 'Trail Builder', 'Harvest', 'Monopoly'], DECK = [14, 5, 2, 2, 2];
export const NAMES = { trail: 'Trail', hamlet: 'Hut', town: 'Castle', card: 'Fortune' }; // what players read; the code keeps its short names
// four seats play to 10; one against one is longer, with a bigger hand and a storm that spares whoever is still on 2 points
export const GOAL = 10, GOAL2 = 15, LIMIT = 7, LIMIT2 = 9, BANK = 19, PIECES = { trail: 15, hamlet: 5, town: 4 };
export const goalFor = n => n === 2 ? GOAL2 : GOAL;
export const PIPS = [0, 0, 1, 2, 3, 4, 5, 0, 5, 4, 3, 2, 1];
const dist = (a, b) => { const q = a[0] - b[0], r = a[1] - b[1]; return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); };
const disc = R => { const o = []; for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) if (Math.abs(q + r) <= R) o.push([q, r]); return o; };
const row = (r, a, n) => Array.from({ length: n }, (_, i) => [a + i, r]);
export const MAPS = {
  crescent: { name: 'The Crescent', note: 'A long bay with an open mouth. Two horns to race for.', cells: disc(3).filter(h => dist(h, [1, 1]) > 2 && dist(h, [-3, 3]) > 0 && dist(h, [3, -3]) > 0) },
  ring: { name: 'The Lagoon', note: 'One loop of land around still water. Tight and quick to fill.', cells: disc(2).filter(h => h[0] || h[1]) },
  round: { name: 'Round Island', note: 'One full island. The classic place to start.', cells: disc(2) },
  star: { name: 'The Starfish', note: 'Six arms around a crowded middle. Lots of coast, lots of harbours.', cells: [...disc(1), ...[[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].flatMap(([q, r]) => [[2 * q, 2 * r], [3 * q, 3 * r]])] },
  hourglass: { name: 'The Narrows', note: 'Two islands joined by a thin neck. Hold the neck, hold the game.', cells: [...row(-2, -1, 4), ...row(-1, -1, 3), ...row(0, -1, 2), ...row(1, -2, 3), ...row(2, -3, 4)] },
  long: { name: 'Long Skerry', note: 'A narrow spine of rock. Easy to cut a rival off.', cells: [...row(-1, -2, 6), ...row(0, -3, 7), ...row(1, -3, 6)] },
};
const topo = {};
export function topology(key) {
  if (topo[key]) return topo[key];
  const cells = MAPS[key].cells, V = new Map(), E = new Map(), T = { hex: [], v: [], e: [], hV: [], hE: [], vH: [], vE: [], vN: [], eH: [] };
  let cx = 0, cz = 0; for (const [q, r] of cells) { cx += Math.sqrt(3) * (q + r / 2) / cells.length; cz += 1.5 * r / cells.length; }
  cells.forEach(([q, r], h) => {
    const x = Math.sqrt(3) * (q + r / 2) - cx, z = 1.5 * r - cz, vs = []; T.hex.push({ x, z });
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, vx = x + Math.cos(a), vz = z + Math.sin(a), id = Math.round(vx * 50) + ',' + Math.round(vz * 50); if (!V.has(id)) { V.set(id, T.v.length); T.v.push({ x: vx, z: vz }); T.vH.push([]); T.vE.push([]); T.vN.push([]); } vs.push(V.get(id)); T.vH[V.get(id)].push(h); }
    T.hV.push(vs); T.hE.push(vs.map((a, k) => { const b = vs[(k + 1) % 6], id = Math.min(a, b) + ',' + Math.max(a, b); if (!E.has(id)) { E.set(id, T.e.length); T.e.push([a, b]); T.eH.push([]); const e = E.get(id); T.vE[a].push(e); T.vE[b].push(e); T.vN[a].push(b); T.vN[b].push(a); } T.eH[E.get(id)].push(h); return E.get(id); }));
  });
  T.coast = T.vH.map(h => h.length < 3);
  // walk every shoreline and keep the longest one for the harbours
  const seen = new Set(); T.shore = [];
  T.e.forEach((_, s) => { if (T.eH[s].length > 1 || seen.has(s)) return; const loop = []; let e = s, at = T.e[s][1]; while (!seen.has(e)) { seen.add(e); loop.push(e); const nx = T.vE[at].find(x => x !== e && T.eH[x].length === 1); if (nx === undefined) break; at = T.e[nx][0] === at ? T.e[nx][1] : T.e[nx][0]; e = nx; } if (loop.length > T.shore.length) T.shore = loop; });
  return topo[key] = T;
}
export const hash = (a, b) => { let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x3c6ef372, 0xc2b2ae35); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); return (x ^ x >>> 15) >>> 0; };
export function rng(seed) { let i = 0; return () => hash(seed, i++) / 4294967296; }
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };

export function makeBoard(map, seed) {
  const T = topology(map), rnd = rng(seed), n = T.hex.length, dry = n > 21 ? 2 : 1, pool = [...Array(dry).fill(-1)], nums = [6, 8, 5, 9, 4, 10, 3, 11, 6, 8, 5, 9, 4, 10, 3, 11, 2, 12, 5, 9, 4, 10].slice(0, n - dry);
  for (let i = 0; pool.length < n; i++) pool.push([0, 2, 3, 1, 4][i % 5]);
  const near = T.hE.map((es, h) => es.flatMap(e => T.eH[e].filter(x => x !== h)));
  let res, num, best, bad = 1e9;
  for (let k = 0; k < 400 && bad; k++) {
    res = shuffle(pool.slice(), rnd); const q = shuffle(nums.slice(), rnd); num = res.map(r => r < 0 ? 0 : q.pop()); let c = 0;
    for (let h = 0; h < n; h++) for (const m of near[h]) { if (PIPS[num[h]] === 5 && PIPS[num[m]] === 5) c += 5; if (num[h] && num[h] === num[m]) c += 2; if (res[h] === res[m]) c += .5; }
    for (const hs of T.vH) if (hs.reduce((s, h) => s + PIPS[num[h]], 0) > 12) c += 2;
    if (c < bad) { bad = c; best = { res, num }; }
  }
  const types = shuffle([0, 1, 2, 3, 4, 5, 5, 5, 5], rnd), L = T.shore.length, off = Math.floor(rnd() * L);
  return { map, res: best.res, num: best.num, harb: types.map((t, i) => ({ e: T.shore[(off + Math.floor(i * L / 9)) % L], t })) };
}
// A list of rolls, drawn before a game starts. Balanced dice come from a deck of all 36 pairs, reshuffled when 12 are left,
// and a number that just came up is a little less likely to come up again.
export function rolls(below, count, balanced) {
  if (!balanced) return Array.from({ length: count }, () => [1 + below(6), 1 + below(6)]);
  const out = []; let deck = [], last = 0; const draw = () => Math.floor(below(deck.length));
  while (out.length < count) { if (deck.length <= 12) deck = Array.from({ length: 36 }, (_, i) => [1 + i % 6, 1 + Math.floor(i / 6)]); let i = draw(); if (deck[i][0] + deck[i][1] === last && below(10) < 3) i = draw(); const [d] = deck.splice(i, 1); last = d[0] + d[1]; out.push(d); }
  return out;
}
const sum = a => a[0] + a[1] + a[2] + a[3] + a[4], five = () => [0, 0, 0, 0, 0], rows = (n, f) => Array.from({ length: n }, f);
export { sum };

export const USED = new Uint8Array(128);
export class Game {
  // s: a saved plain state, or nothing for a new game
  constructor(board, seed, s, opt = {}) {
    this.b = board; this.T = topology(board.map); this.ev = null; this.plan = Array(s?.n || opt.seats || 4).fill(null); // plan: the bots' notes per seat, cleared when the map changes
    if (!this.b.vh) { this.b.vh = Array(this.T.v.length).fill(-1); for (const { e, t } of board.harb) for (const v of this.T.e[e]) this.b.vh[v] = t; }
    if (s) { Object.assign(this, s); return; }
    const T = this.T, N = this.n = opt.seats || 4; this.seed = seed; this.k = 0;
    this.bank = Array(5).fill(BANK); this.h = rows(N, five); this.vo = Array(T.v.length).fill(-1); this.vt = Array(T.v.length).fill(0); this.eo = Array(T.e.length).fill(-1); this.net = Array(T.v.length).fill(0);
    this.storm = board.res.indexOf(-1); this.cards = rows(N, five); this.fresh = five(); this.shown = rows(N, five);
    this.deck = shuffle(DECK.flatMap((n, c) => Array(n).fill(c)), rng(hash(seed, 77))); this.len = Array(N).fill(0); this.way = -1; this.guard = -1;
    this.left = rows(N, () => ({ ...PIECES })); this.pts = Array(N).fill(0); this.inc = rows(N, five); this.rate = rows(N, () => [4, 4, 4, 4, 4]);
    this.p = Math.floor(rng(hash(seed, 5))() * N); this.first = this.p; this.tn = 0; this.rolled = false; this.played = false; this.over = false; this.free = 0; this.goal = opt.goal || goalFor(N); this.cap = opt.cap || (N === 2 ? LIMIT2 : LIMIT); this.mercy = opt.mercy ?? N === 2;
  }
  state() { const { b, T, ev, plan, entropy, script, ...s } = this; return s; }
  clone() {
    const g = Object.create(Game.prototype), t = this; g.b = t.b; g.T = t.T; g.ev = null; g.n = t.n; g.cap = t.cap; g.plan = t.plan.slice(); g.seed = t.seed; g.k = t.k; g.bank = t.bank.slice(); g.h = t.h.map(a => a.slice()); g.vo = t.vo.slice(); g.vt = t.vt.slice(); g.eo = t.eo.slice(); g.net = t.net.slice();
    g.storm = t.storm; g.cards = t.cards.map(a => a.slice()); g.fresh = t.fresh.slice(); g.shown = t.shown.map(a => a.slice()); g.deck = t.deck.slice(); g.len = t.len.slice(); g.way = t.way; g.guard = t.guard;
    g.left = t.left.map(a => ({ ...a })); g.pts = t.pts.slice(); g.inc = t.inc.map(a => a.slice()); g.rate = t.rate.map(a => a.slice()); g.p = t.p; g.first = t.first; g.tn = t.tn; g.rolled = t.rolled; g.played = t.played; g.over = t.over; g.free = t.free; g.goal = t.goal; g.mercy = t.mercy; return g;
  }
  rnd() { return this.entropy ? this.entropy() : hash(this.seed, 1e6 + this.k++) / 4294967296; }
  score(p, hidden = true) { return this.pts[p] + (this.way === p ? 2 : 0) + (this.guard === p ? 2 : 0) + (hidden ? this.cards[p][1] : 0); }
  watch(p) { return this.shown[p][0]; } // knights played
  limit() { return this.cap; }
  can(p, c) { const h = this.h[p]; return h[0] >= c[0] && h[1] >= c[1] && h[2] >= c[2] && h[3] >= c[3] && h[4] >= c[4]; }
  pay(p, c) { for (let r = 0; r < 5; r++) { this.h[p][r] -= c[r]; this.bank[r] += c[r]; } this.ev?.push({ t: 'pay', p, c: c.slice() }); }
  gain(p, c, from) { for (let r = 0; r < 5; r++) { this.h[p][r] += c[r]; this.bank[r] -= c[r]; } this.ev?.push({ t: 'gain', p, c: c.slice(), from }); }
  open(v) { if (this.vo[v] >= 0) return false; for (const u of this.T.vN[v]) if (this.vo[u] >= 0) return false; return true; }
  touches(p, v) { return (this.net[v] >> p & 1) === 1; } // net: which seats have a trail at each corner
  edgeOk(p, e) { if (this.eo[e] >= 0) return false; for (const v of this.T.e[e]) { if (this.vo[v] === p) return true; if (this.vo[v] < 0 && this.touches(p, v)) return true; } return false; }
  spots(p, kind) {
    const o = [], T = this.T;
    if (kind === 'trail') { if (this.left[p].trail) for (let e = 0; e < T.e.length; e++) if (this.edgeOk(p, e)) o.push(e); }
    else if (kind === 'hamlet') { if (this.left[p].hamlet) for (let v = 0; v < T.v.length; v++) if (this.vo[v] < 0 && this.touches(p, v) && this.open(v)) o.push(v); }
    else if (kind === 'town') { if (this.left[p].town) for (let v = 0; v < T.v.length; v++) if (this.vo[v] === p && !this.vt[v]) o.push(v); }
    return o;
  }
  // ---- building
  hamlet(p, v, free) {
    if (!free) this.pay(p, COST.hamlet); this.vo[v] = p; this.vt[v] = 0; this.plan.fill(null); this.left[p].hamlet--; this.pts[p]++; this.addInc(p, v);
    const t = this.b.vh[v]; if (t === 5) { for (let r = 0; r < 5; r++) this.rate[p][r] = Math.min(3, this.rate[p][r]); } else if (t >= 0) this.rate[p][t] = 2;
    this.ev?.push({ t: 'hamlet', p, v }); let cut = false; for (const e of this.T.vE[v]) if (this.eo[e] >= 0 && this.eo[e] !== p) cut = true; if (cut) this.longest(); this.check(p);
  }
  addInc(p, v) { for (const h of this.T.vH[v]) { const r = this.b.res[h]; if (r >= 0) this.inc[p][r] += PIPS[this.b.num[h]] / 36; } }
  trail(p, e, free) { if (free) { if (this.free) this.free--; } else this.pay(p, COST.trail); this.eo[e] = p; this.plan.fill(null); this.net[this.T.e[e][0]] |= 1 << p; this.net[this.T.e[e][1]] |= 1 << p; this.left[p].trail--; this.ev?.push({ t: 'trail', p, e }); this.longest(p); this.check(p); }
  town(p, v) { this.pay(p, COST.town); this.vt[v] = 1; this.plan[p] = null; this.left[p].town--; this.left[p].hamlet++; this.pts[p]++; this.addInc(p, v); this.ev?.push({ t: 'town', p, v }); this.check(p); }
  buy(p) { this.pay(p, COST.card); const c = this.deck.pop(); this.cards[p][c]++; this.fresh[c]++; this.ev?.push({ t: 'buy', p, card: c }); this.check(p); return c; }
  watchers(p) { if (this.guard !== p && this.watch(p) >= 3 && (this.guard < 0 || this.watch(p) > this.watch(this.guard))) { this.guard = p; this.ev?.push({ t: 'title', p, which: 'guard' }); } }
  trailLen(p) {
    const { T, eo } = this; let n = 0, best = 0; for (let e = 0; e < eo.length; e++) { USED[e] = 0; if (eo[e] === p) n++; }
    for (let v = 0; v < T.v.length && best < n; v++) if (this.touches(p, v)) best = this.walk(p, v, 0, best); return best;
  }
  walk(p, v, n, best) {
    if (n > best) best = n; if (n && this.vo[v] >= 0 && this.vo[v] !== p) return best; const E = this.T.vE[v];
    for (let i = 0; i < E.length; i++) { const e = E[i]; if (this.eo[e] === p && !USED[e]) { USED[e] = 1; const x = this.T.e[e]; best = this.walk(p, x[0] === v ? x[1] : x[0], n + 1, best); USED[e] = 0; } } return best;
  }
  longest(p) {
    if (p !== undefined) this.len[p] = this.trailLen(p); else for (let q = 0; q < this.n; q++) this.len[q] = this.trailLen(q);
    const top = Math.max(...this.len), was = this.way; if (top < 5) this.way = -1; else if (was < 0 || this.len[was] < top) { const w = []; for (let q = 0; q < this.n; q++) if (this.len[q] === top) w.push(q); this.way = w.length === 1 ? w[0] : -1; }
    if (this.way !== was) this.ev?.push({ t: 'title', p: this.way, which: 'way', was });
  }
  check(p) { if (!this.over && p === this.p && this.tn > 0 && this.score(p) >= this.goal) { this.over = true; this.ev?.push({ t: 'win', p }); } }
  // ---- turn
  // online games roll a list fixed (and sealed with a hash) before the first turn; the tutorial scripts its own
  dice() { if (this.script) return this.script(this); if (this.fate) return this.fate[this.tn % this.fate.length]; const x = hash(this.seed, this.tn * 3 + 1); return [1 + x % 6, 1 + (x >>> 8) % 6]; }
  roll(d = this.dice()) {
    this.rolled = true; const n = d[0] + d[1]; this.ev?.push({ t: 'roll', p: this.p, d }); if (n === 7) return n;
    const { b, T } = this, get = rows(this.n, five), need = five();
    for (let h = 0; h < b.num.length; h++) if (b.num[h] === n && h !== this.storm) for (const v of T.hV[h]) if (this.vo[v] >= 0) { const m = 1 + this.vt[v]; get[this.vo[v]][b.res[h]] += m; need[b.res[h]] += m; }
    for (let r = 0; r < 5; r++) if (need[r] > this.bank[r]) { const w = get.filter(g => g[r]); if (w.length === 1) w[0][r] = this.bank[r]; else for (const g of w) g[r] = 0; } // short bank: nobody is paid unless only one is owed
    for (let p = 0; p < this.n; p++) if (sum(get[p])) this.gain(p, get[p], n); return n;
  }
  owes(p) { const n = sum(this.h[p]); return n > this.limit(p) ? n >> 1 : 0; }
  discard(p, c) { this.pay(p, c); }
  stormSpots() { const o = []; for (let h = 0; h < this.b.res.length; h++) if (h !== this.storm) o.push(h); if (!this.mercy) return o; const kind = o.filter(h => this.T.hV[h].every(v => this.vo[v] < 0 || this.vo[v] === this.p || this.score(this.vo[v], false) > 2)); return kind.length ? kind : o; } // mercy: the storm spares anyone still on 2 points
  victims(p, h) { const o = []; if (h >= 0) for (const v of this.T.hV[h]) { const q = this.vo[v]; if (q >= 0 && q !== p && !o.includes(q) && sum(this.h[q])) o.push(q); } return o; }
  moveStorm(p, h, q) { this.storm = h; this.ev?.push({ t: 'storm', p, h }); if (q >= 0 && sum(this.h[q])) { let k = Math.floor(this.rnd() * sum(this.h[q])), r = 0; while (k >= this.h[q][r]) k -= this.h[q][r++]; this.h[q][r]--; this.h[p][r]++; this.ev?.push({ t: 'steal', p, q, r }); } }
  playable(p, c) { return !this.played && c !== 1 && this.cards[p][c] - (p === this.p ? this.fresh[c] : 0) > 0; }
  use(p, c) { this.played = true; this.cards[p][c]--; this.shown[p][c]++; this.ev?.push({ t: 'play', p, card: c }); }
  warden(p, h, q) { this.use(p, 0); this.moveStorm(p, h, q); this.watchers(p); this.check(p); }
  blaze(p) { this.use(p, 2); this.free = Math.min(2, this.left[p].trail); }
  windfall(p, c) { this.use(p, 3); this.gain(p, c); }
  levy(p, r) { this.use(p, 4); for (let q = 0; q < this.n; q++) if (q !== p) { const n = this.h[q][r]; if (n) { this.h[q][r] -= n; this.h[p][r] += n; this.ev?.push({ t: 'levy', p, q, r, n }); } } }
  swap(p, give, get, n = 1) { const c = five(); c[give] = this.rate[p][give] * n; const g = five(); g[get] = n; this.pay(p, c); this.gain(p, g); this.ev?.push({ t: 'swap', p, give, get, n: c[give], m: n }); }
  trade(p, q, give, get) { for (let r = 0; r < 5; r++) { this.h[p][r] += get[r] - give[r]; this.h[q][r] += give[r] - get[r]; } this.ev?.push({ t: 'trade', p, q, give, get }); }
  end() { this.p = (this.p + 1) % this.n; this.tn++; this.rolled = false; this.played = false; this.free = 0; this.fresh = five(); if (this.score(this.p) >= this.goal) { this.over = true; this.ev?.push({ t: 'win', p: this.p }); } }
  // opening order: 0123 3210 from the first player (01 10 with two); the second hamlet pays one of each neighbour
  setupSeat(i) { return (this.first + (i < this.n ? i : 2 * this.n - 1 - i)) % this.n; }
  setup(p, v, e, second) { this.setupV(p, v, second); this.trail(p, e, true); }
  setupV(p, v, second) { this.hamlet(p, v, true); if (second) { const c = five(); for (const h of this.T.vH[v]) if (this.b.res[h] >= 0) c[this.b.res[h]]++; this.gain(p, c, 0); } }
  begin() { this.p = this.first; this.tn = 1; this.rolled = false; }
}

// What one seat can work out about the others' hands from public events: 24 guesses kept in step with the game.
export class Belief {
  constructor(p, seed, s, n = 4) { this.p = p; this.r = seed; this.i = 0; this.w = rows(24, () => rows(n, five)); if (s) Object.assign(this, s); }
  rnd() { return this.entropy ? this.entropy() : hash(this.r, this.i++) / 4294967296; }
  see(e, g) {
    const add = (q, c, s) => { for (const w of this.w) for (let r = 0; r < 5; r++) w[q][r] += s * c[r]; };
    if (e.t === 'gain') add(e.p, e.c, 1); else if (e.t === 'pay') add(e.p, e.c, -1);
    else if (e.t === 'trade') { add(e.p, e.get, 1); add(e.p, e.give, -1); add(e.q, e.give, 1); add(e.q, e.get, -1); }
    else if (e.t === 'levy') { const c = five(); c[e.r] = e.n; add(e.q, c, -1); add(e.p, c, 1); }
    else if (e.t === 'steal') for (const w of this.w) { let r = e.r; if (e.p !== this.p && e.q !== this.p) { const n = sum(w[e.q]); if (n <= 0) continue; let k = Math.floor(this.rnd() * n); r = 0; while (r < 4 && k >= w[e.q][r]) k -= w[e.q][r++]; } w[e.q][r]--; w[e.p][r]++; }
    else return; this.fix(g);
  }
  fix(g) {
    const ok = this.w.filter(w => w.every(h => h.every(x => x >= 0)));
    if (!ok.length) return; // may be mid-event; the search deals a fresh guess if none fit
    if (ok.length < this.w.length) this.w = this.w.map((w, i) => ok.includes(w) ? w : ok[Math.floor(this.rnd() * ok.length)].map(h => h.slice()));
  }
}
// The game as one seat may see it: rivals' goods and hidden cards are only counts.
export function view(g, p, belief) {
  const s = structuredClone(g.state()), n = s.h.map(sum), held = s.cards.map(sum); s.h = s.h.map((h, q) => q === p ? h : null); s.cards = s.cards.map((c, q) => q === p ? c : null); if (g.p !== p) s.fresh = null; s.deck = s.deck.length; delete s.seed; delete s.k; delete s.fate;
  return { b: { map: g.b.map, res: g.b.res, num: g.b.num, harb: g.b.harb }, me: p, s, n, held, guess: belief ? belief.w.map(w => w.map(h => h.slice())) : null };
}
// One full deal that fits everything the seat can see.
export function imagine(v, i, seed) {
  const rnd = rng(hash(seed, 9)), s = structuredClone(v.s), me = v.me; let w = null;
  if (v.guess) for (let k = 0; k < v.guess.length && !w; k++) { const c = v.guess[(i + k) % v.guess.length]; if (c.every((h, q) => (q === me || sum(h) === v.n[q]) && h.every(x => x >= 0)) && [0, 1, 2, 3, 4].every(r => s.bank[r] + s.h[me][r] + c.reduce((a, h, q) => a + (q === me ? 0 : h[r]), 0) === BANK)) w = c; }
  if (w) s.h = s.h.map((h, q) => h || w[q].slice()); else { const pool = shuffle(s.bank.flatMap((b, r) => Array(Math.max(0, BANK - b - s.h[me][r])).fill(r)), rnd); s.h = s.h.map((h, q) => { if (h) return h; h = five(); for (let k = 0; k < v.n[q]; k++) h[pool.pop()]++; return h; }); }
  const unseen = DECK.slice(); for (let c = 0; c < 5; c++) { unseen[c] -= s.cards[me][c]; for (const o of s.shown) unseen[c] -= o[c]; }
  const deck = shuffle(unseen.flatMap((n, c) => Array(n).fill(c)), rnd); s.cards = s.cards.map((c, q) => { if (c) return c; c = five(); for (let k = 0; k < v.held[q]; k++) c[deck.pop()]++; return c; });
  s.deck = deck; s.fresh = s.fresh || five(); s.seed = hash(seed, 3); s.k = 0; return new Game(v.b, 0, s);
}
