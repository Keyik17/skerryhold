// The opponents. `Policy` is a quick planner; `Search` plays thousands of imagined games with it and keeps the move that wins most.
import { Game, COST, PIPS, sum, imagine, hash, USED } from './engine.js';
// turns played before the win estimate takes over
export let CAP = 20;
export const setCap = c => { CAP = c; };
const STEP = [0, 1, 2, 3, 4, 6, 8, 11, 15, 20, 28, 40], five = () => [0, 0, 0, 0, 0];
export const P = { vp: 7.085, prod: 30, lag: 2.5, card: 5.2, spread: 2.2, harb: 1.09 }; // these and W: tuned by test/fit.mjs
// rolls until `cost` is affordable, swapping spares with the bank
export function eta(h, cost, inc, rate) {
  for (const t of STEP) { let need = 0, spare = 0; for (let r = 0; r < 5; r++) { const a = h[r] + inc[r] * t - cost[r]; if (a < 0) need -= a; else spare += t ? a / rate[r] : Math.floor(a / rate[r]); } if (need <= spare + (t ? .15 : 0)) return t; }
  return 60;
}
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k, a[3] + b[3] * k, a[4] + b[4] * k];
export const W = [.776, 1.127, 1.378, 1, 1.412];
// how useful extra income from a corner is, given what the seat already makes
function worth(g, p, v, m = 1) { let s = 0; const inc = g.inc[p]; for (const h of g.T.vH[v]) { const r = g.b.res[h]; if (r >= 0) s += W[r] * PIPS[g.b.num[h]] / 36 * m * (inc[r] < .05 ? 1.7 : inc[r] < .14 ? 1.25 : 1); } const t = g.b.vh[v]; if (t >= 0 && !g.vt[v]) s += t === 5 ? .03 : .01 + inc[t] * .25; return s; }
// everything a seat could aim for, given what is built (kept until the map changes)
function plan(g, p) {
  if (g.plan[p]) return g.plan[p]; const out = [], T = g.T, L = g.left[p];
  if (L.town) for (let v = 0; v < T.v.length; v++) if (g.vo[v] === p && !g.vt[v]) out.push({ kind: 'town', at: v, k: 0, prod: worth(g, p, v), path: null });
  if (L.trail || L.hamlet) { // spread out over free edges from the seat's own network
    const D = new Int8Array(T.v.length).fill(-1), via = new Int16Array(T.v.length).fill(-1), Q = [];
    for (let v = 0; v < T.v.length; v++) if (g.vo[v] === p || (g.vo[v] < 0 && g.touches(p, v))) { D[v] = 0; Q.push(v); }
    for (let i = 0; i < Q.length; i++) {
      const v = Q[i]; if (L.hamlet && g.vo[v] < 0 && D[v] <= L.trail && g.open(v)) { const path = []; let u = v; while (D[u] > 0) { path.push(via[u]); const [a, b] = T.e[via[u]]; u = a === u ? b : a; } out.push({ kind: 'hamlet', at: v, k: D[v], prod: worth(g, p, v), path: path.reverse() }); }
      if (D[v] < 3 && (g.vo[v] < 0 || g.vo[v] === p)) for (const e of T.vE[v]) if (g.eo[e] < 0) { const u = T.e[e][0] === v ? T.e[e][1] : T.e[e][0]; if (D[u] < 0) { D[u] = D[v] + 1; via[u] = e; Q.push(u); } }
    }
    const need = g.way === p ? 0 : g.way < 0 ? 5 : g.len[g.way] + 1, k = need - g.len[p];
    if (k > 0 && k <= 3 && k <= L.trail) { const e = extend(g, p); if (e >= 0) out.push({ kind: 'trail', at: e, k, prod: 0, path: [e] }); }
  }
  // past the best few corners at each distance, more choices only cost time
  const n = [0, 0, 0, 0]; return g.plan[p] = out.sort((a, b) => b.prod - a.prod).filter(x => x.kind !== 'hamlet' || n[x.k]++ < 3);
}
const HAM = [0, 1, 2, 3].map(k => plus(COST.hamlet, COST.trail, k)), TRL = [0, 1, 2, 3, 4].map(k => plus(five(), COST.trail, k));
export function goals(g, p, h = g.h[p]) {
  const out = [], inc = g.inc[p].slice(), rate = g.rate[p], T = g.T, pts = g.score(p), late = Math.max(.15, 1 - pts / g.goal), S = g.storm, sr = S >= 0 ? g.b.res[S] : -1, sp = sr >= 0 ? PIPS[g.b.num[S]] / 36 : 0, w = g.watch(p), memo = new Map();
  if (sr >= 0) for (const v of T.hV[S]) if (g.vo[v] === p) inc[sr] -= .6 * sp * (1 + g.vt[v]);
  for (const x of plan(g, p)) {
    const k = Math.max(0, x.k - g.free), cost = x.kind === 'hamlet' ? HAM[k] : x.kind === 'trail' ? TRL[k] : COST[x.kind]; let t = memo.get(cost), vp = 1, extra = 0; if (t === undefined) memo.set(cost, t = eta(h, cost, inc, rate));
    if (x.kind === 'hamlet') extra = -k * 1.2; else if (x.kind === 'trail') { vp = 2; extra = -k * 1.5; }
    out.push({ kind: x.kind, at: x.at, cost, t, vp, path: x.path, s: pts + vp >= g.goal ? 1e3 / (t + 1) : (P.vp * vp + P.prod * late * x.prod + extra) / (t + P.lag) });
  }
  if (g.deck.length) { const t = eta(h, COST.card, inc, rate); out.push({ kind: 'card', at: 0, cost: COST.card, t, vp: 0, s: (P.card + (g.guard === p ? 0 : w >= 1 ? 1.6 : .6)) / (t + P.lag) }); }
  return out.sort((a, b) => b.s - a.s);
}
// the trail that lengthens our longest run the most (near enough: runs out of each end, joined)
function extend(g, p) {
  const base = g.len[p]; let best = -1, bs = 0; USED.fill(0);
  for (const e of g.spots(p, 'trail')) { const [a, b] = g.T.e[e]; let s = 1; if (g.touches(p, a)) s += g.walk(p, a, 0, 0); if (g.touches(p, b)) s += g.walk(p, b, 0, 0); s += (g.vo[a] < 0 || g.vo[a] === p) && (g.vo[b] < 0 || g.vo[b] === p) ? .1 : 0; if (s > bs && s > base) { bs = s; best = e; } } return best;
}

export const Policy = {
  spotScore(g, p, v) {
    let s = 0; const seen = g.inc[p], had = new Set(); for (const h of g.T.vH[v]) { const r = g.b.res[h]; if (r < 0) continue; s += W[r] * PIPS[g.b.num[h]]; if (seen[r] < .01 && !had.has(r)) s += P.spread * (r === 1 ? 1.3 : 1); had.add(r); }
    const t = g.b.vh[v]; if (t >= 0) s += P.harb * (t === 5 ? 1 : seen[t] > .1 || had.has(t) ? 1.5 : .3); return s;
  },
  setupV(g, p) { return this.setupList(g, p)[0]; },
  setupList(g, p) { const o = []; for (let v = 0; v < g.T.v.length; v++) if (g.open(v)) o.push([this.spotScore(g, p, v), v]); return o.sort((a, b) => b[0] - a[0]).map(x => x[1]); },
  setupE(g, p, v) { return this.setupEs(g, p, v)[0]; },
  setupEs(g, p, v) { const o = []; for (const e of g.T.vE[v]) if (g.eo[e] < 0) { const u = g.T.e[e][0] === v ? g.T.e[e][1] : g.T.e[e][0]; let s = 0; for (const w of g.T.vN[u]) if (w !== v && g.open(w)) s = Math.max(s, this.spotScore(g, p, w)); o.push([s, e]); } return o.sort((a, b) => b[0] - a[0]).map(x => x[1]); },
  storms(g, p) { // [score, hex, victim], best first
    const o = [], me = g.score(p, true); for (const h of g.stormSpots()) { let s = 0, q = -1, qs = -1; for (const v of g.T.hV[h]) { const w = g.vo[v]; if (w < 0) continue; const k = PIPS[g.b.num[h]] * (1 + g.vt[v]); if (w === p) { s -= k * 2.2; continue; } const danger = 1 + Math.max(0, g.score(w, false) - 4) * .28 + (g.score(w, false) > me ? .3 : 0); s += k * danger; const n = sum(g.h[w]); if (n && danger * Math.min(n, 5) > qs) { qs = danger * Math.min(n, 5); q = w; } } o.push([s + (q >= 0 ? 3 + qs * .3 : 0), h, q]); }
    return o.sort((a, b) => b[0] - a[0]);
  },
  discard(g, p, n = g.owes(p)) { const h = g.h[p].slice(), c = five(), G = goals(g, p).slice(0, 2); while (n--) { let b = -1, bs = -1e9; for (let r = 0; r < 5; r++) if (h[r]) { let s = h[r] * .2 + g.inc[p][r] * 3; if (G[0]) s += h[r] > G[0].cost[r] ? 4 : 0; if (G[1]) s += h[r] > G[1].cost[r] ? 1.5 : 0; if (s > bs) { bs = s; b = r; } } h[b]--; c[b]++; } return c; },
  // before rolling: play a knight if the storm sits on our land or it wins the game
  early(g, p) { if (!g.playable(p, 0)) return null; const hurt = g.storm >= 0 && g.T.hV[g.storm].some(v => g.vo[v] === p) && g.b.res[g.storm] >= 0, w = g.watch(p) + 1, wins = g.guard !== p && w >= 3 && (g.guard < 0 || w > g.watch(g.guard)); if (!hurt && !(wins && g.score(p) + 2 >= g.goal)) return null; const [, h, q] = this.storms(g, p)[0]; return { t: 'warden', h, q }; },
  build(g, p, x) { if (x.kind === 'hamlet') return x.path.length ? { t: 'trail', at: x.path[0] } : { t: 'hamlet', at: x.at }; if (x.kind === 'card') return { t: 'buy' }; return { t: x.kind, at: x.at }; },
  // the bank swap that gets closest to `cost`
  swapFor(g, p, cost) { const h = g.h[p]; let lack = -1, bl = 0, give = -1, bg = 0; for (let r = 0; r < 5; r++) { const d = cost[r] - h[r]; if (d > bl && g.bank[r]) { bl = d; lack = r; } const s = h[r] - cost[r] - g.rate[p][r]; if (s >= 0 && s + 5 - g.rate[p][r] > bg) { bg = s + 5 - g.rate[p][r]; give = r; } } return lack >= 0 && give >= 0 ? { t: 'swap', give, get: lack, n: 1 } : null; },
  // one step of the main phase; null ends the turn
  next(g, p) {
    if (g.over) return null;
    if (g.free) { const G = goals(g, p).find(x => x.path?.length && g.edgeOk(p, x.path[0])), e = G ? G.path[0] : extend(g, p); if (e >= 0) return { t: 'trail', at: e }; const s = g.spots(p, 'trail'); if (s.length) return { t: 'trail', at: s[0] }; g.free = 0; }
    const G = goals(g, p); if (!G.length) return null; const top = G[0], h = g.h[p];
    if (!g.played) {
      if (g.playable(p, 3)) { const c = five(); let n = 0; for (let r = 0; r < 5; r++) while (h[r] + c[r] < top.cost[r] && n < 3) { if (n < 2) c[r]++; n++; } if (n && n <= 2) { let r = 0; while (n < 2) { r = g.inc[p].indexOf(Math.min(...g.inc[p])); c[r]++; n++; } if (c.every((x, i) => x <= g.bank[i])) return { t: 'windfall', c }; } }
      if (g.playable(p, 4)) { let b = -1, bn = 0; for (let r = 0; r < 5; r++) { let n = 0; for (let q = 0; q < g.n; q++) if (q !== p) n += g.h[q][r]; n *= h[r] < top.cost[r] ? 1.5 : .8; if (n > bn) { bn = n; b = r; } } if (bn >= 4) return { t: 'levy', r: b }; }
      if (g.playable(p, 2) && g.left[p].trail >= 2 && G.slice(0, 3).some(x => x.path?.length)) return { t: 'blaze' };
      if (g.playable(p, 0)) { const w = g.watch(p) + 1; if (w >= 3 && g.guard !== p && (g.guard < 0 || w > g.watch(g.guard)) || g.cards[p][0] > 1) { const [, x, q] = this.storms(g, p)[0]; return { t: 'warden', h: x, q }; } }
    }
    const safe = g.owes(p) === 0;
    for (let i = 0; i < Math.min(G.length, 6); i++) {
      const x = G[i], step = x.path?.length ? COST.trail : x.cost; if (i && x.s < top.s * (safe ? .35 : .1)) break;
      if (i && safe) { const after = plus(h, step, -1); if (Math.min(...after) >= 0) { const t = eta(after, top.cost, g.inc[p], g.rate[p]); if (t > top.t + 1 && !(x.s > top.s * .8)) continue; } else continue; }
      if (g.can(p, step)) return this.build(g, p, x);
      if (x.t === 0 || (i === 0 && eta(h, step, five(), g.rate[p]) === 0 && x.path?.length)) { const s = this.swapFor(g, p, x.t === 0 ? x.cost : step); if (s) return s; }
    }
    if (!safe) { const s = this.swapFor(g, p, top.cost); if (s) return s; } return null;
  },
};
export function act(g, p, a) {
  switch (a.t) {
    case 'trail': return g.trail(p, a.at, g.free > 0); case 'hamlet': return g.hamlet(p, a.at); case 'town': return g.town(p, a.at); case 'buy': return void g.buy(p);
    case 'swap': return g.swap(p, a.give, a.get, a.n); case 'warden': return g.warden(p, a.h, a.q); case 'blaze': return g.blaze(p); case 'windfall': return g.windfall(p, a.c); case 'levy': return g.levy(p, a.r);
    case 'trade': return g.trade(p, a.q, a.give, a.get);
  }
}
export function finishTurn(g) { const p = g.p; if (!g.rolled) { while (g.free) { const a = Policy.next(g, p); if (!a || a.t !== 'trail') break; act(g, p, a); } g.free = 0; if (g.over) return; if (g.roll() === 7) seven(g); } for (let i = 0; i < 25 && !g.over; i++) { const a = Policy.next(g, p); if (!a) break; act(g, p, a); } if (!g.over) g.end(); }
export function seven(g) { for (let q = 0; q < g.n; q++) if (g.owes(q)) g.discard(q, Policy.discard(g, q)); const [, h, q] = Policy.storms(g, g.p)[0]; g.moveStorm(g.p, h, q); }
export function playTurn(g) { if (!g.rolled) { const e = Policy.early(g, g.p); if (e) act(g, g.p, e); if (g.over) return; } finishTurn(g); }
export function playout(g, cap) { const stop = g.tn + cap; while (!g.over && g.tn < stop) playTurn(g); return g; }
export function setupFrom(g, i) { for (; i < 2 * g.n; i++) { const p = g.setupSeat(i), v = Policy.setupV(g, p); g.setup(p, v, Policy.setupE(g, p, v), i >= g.n); } g.begin(); }

// Player-to-player deals: worth it if it speeds our best plans up more than it helps them.
export function outlook(g, p, h) { const G = goals(g, p, h); return (G[0]?.s || 0) + .35 * (G[1]?.s || 0); }
export function fair(g, me, them, give, get) { // `give` leaves me, `get` reaches me
  if (!g.can(me, give) || g.score(them, false) >= g.goal - 2) return -1; const h = g.h[me], d = outlook(g, me, plus(plus(h, give, -1), get)) - outlook(g, me, h), lead = g.score(them, false) - g.score(me); return d / (.5 + outlook(g, me, h)) - Math.max(0, lead) * .025 + (sum(get) - sum(give)) * .04 + (g.owes(me) ? .05 : 0);
}
export function proposal(g, p, tried) {
  const G = goals(g, p), h = g.h[p]; for (const x of G.slice(0, 2)) { if (x.t === 0) return null; const step = x.cost; let lack = -1, n = 0; for (let r = 0; r < 5; r++) if (h[r] < step[r]) { n += step[r] - h[r]; if (lack < 0 || g.inc[p][r] < g.inc[p][lack]) lack = r; } if (!n || n > 2) continue;
    const sp = [0, 1, 2, 3, 4].filter(r => r !== lack && h[r] > step[r]).sort((a, b) => (h[b] - step[b]) - (h[a] - step[a])); for (const r of sp) for (let k = 1; k <= Math.min(2, h[r] - step[r]); k++) { const give = five(), get = five(); give[r] = k; get[lack] = 1; const id = give + '|' + get; if (tried.has(id) || k >= g.rate[p][r]) continue; tried.add(id); return { give, get }; } } return null;
}

// Candidate moves for the main phase; the first is the planner's own choice (null = end turn).
export function options(g, p) {
  const out = [], seen = new Set(), add = a => { const k = JSON.stringify(a); if (!seen.has(k)) { seen.add(k); out.push(a); } }; add(Policy.next(g, p)); if (g.free) { for (const e of g.spots(p, 'trail').slice(0, 9)) add({ t: 'trail', at: e }); return out; }
  add(null); const G = goals(g, p); let hs = 0, sw = 0;
  for (const x of G) { const a = Policy.build(g, p, x), c = a.t === 'buy' ? COST.card : COST[a.t]; if (a.t === 'trail' && hs++ > 3) continue; if (g.can(p, c)) add(a); else if (x.t === 0 && sw++ < 2) { const s = Policy.swapFor(g, p, x.cost); if (s) add(s); } if (out.length > 9) break; }
  if (g.playable(p, 0)) for (const [, h, q] of Policy.storms(g, p).slice(0, 2)) add({ t: 'warden', h, q });
  if (g.playable(p, 2) && g.left[p].trail) add({ t: 'blaze' }); if (g.playable(p, 4)) { let b = 0, bn = -1; for (let r = 0; r < 5; r++) { let n = 0; for (let q = 0; q < g.n; q++) if (q !== p) n += g.h[q][r]; if (n > bn) { bn = n; b = r; } } add({ t: 'levy', r: b }); }
  if (g.playable(p, 3)) for (const x of G.slice(0, 2)) { const c = five(); let n = 0; for (let r = 0; r < 5; r++) while (g.h[p][r] + c[r] < x.cost[r] && n < 2) { c[r]++; n++; } if (n) { while (n < 2) { c[4]++; n++; } if (c.every((y, i) => y <= g.bank[i])) add({ t: 'windfall', c }); } }
  return out;
}
// kind: setup {i}, pre, storm {}, main, offer {them,give,get}
export function candidates(g, p, kind, d) {
  if (kind === 'setup') return Policy.setupList(g, p).slice(0, 14).flatMap((v, i) => Policy.setupEs(g, p, v).slice(0, i < 6 ? 2 : 1).map(e => ({ v, e })));
  if (kind === 'pre') { const o = [Policy.early(g, p)]; if (o[0]) o.push(null); if (g.playable(p, 0)) for (const [, h, q] of Policy.storms(g, p).slice(0, 3)) o.push({ t: 'warden', h, q }); return o.filter((a, i) => o.findIndex(b => JSON.stringify(a) === JSON.stringify(b)) === i); }
  if (kind === 'storm') return Policy.storms(g, p).slice(0, 7).map(([, h, q]) => ({ h, q }));
  if (kind === 'offer') return fair(g, p, d.them, d.give, d.get) > .04 ? [true, false] : [false, true];
  return options(g, p);
}
function run(g, p, kind, d, a) {
  if (kind === 'setup') { g.setup(p, a.v, a.e, d.i >= g.n); setupFrom(g, d.i + 1); }
  else if (kind === 'pre') { if (a) act(g, p, a); if (!g.over) finishTurn(g); }
  else if (kind === 'storm') { g.moveStorm(p, a.h, a.q); finishTurn(g); }
  else if (kind === 'offer') { if (a) { if (!g.can(d.them, d.get)) return null; g.trade(p, d.them, d.give, d.get); } finishTurn(g); }
  else { if (a) act(g, p, a); if (!g.over) a ? finishTurn(g) : g.end(); }
  playout(g, CAP); return g.over ? (g.p === p ? 1 : 0) : chance(g, p);
}
// Every candidate meets the same imagined games, and weak ones are dropped as evidence comes in.
export function search(v, kind, d, { ms = 600, max = 1e9, seed = 1 } = {}) {
  const C = candidates(imagine(v, 0, hash(seed, 1)), v.me, kind, d), n = C.map(() => 0), s = C.map(() => 0), q = C.map(() => 0), end = performance.now() + ms; let live = C.map((_, i) => i), games = 0;
  if (C.length > 1) for (let w = 0; games < max && performance.now() < end; w++) {
    const base = imagine(v, w, hash(seed, w + 10)), r = live.map(i => run(base.clone(), v.me, kind, d, C[i])); games += live.length; if (r.includes(null)) continue;
    const ref = r[0]; live.forEach((i, k) => { n[i]++; s[i] += r[k]; q[i] += (r[k] - ref) ** 2; });
    if (w % 40 === 39 && live.length > 2) { const m = live.map(i => s[i] / n[i]), top = Math.max(...m.slice(1), m[0]); live = live.filter((i, k) => i === 0 || m[k] > top - 1.6 * Math.sqrt(.36 / n[i])); }
  }
  return { C, n, s, q, games };
}
export function merge(rs) { const o = rs[0]; for (const r of rs.slice(1)) r.C.forEach((_, i) => { o.n[i] += r.n[i]; o.s[i] += r.s[i]; o.q[i] += r.q[i]; o.games += i ? 0 : r.games; }); return o; }
// leave the planner's move only when another is better by more than luck
export function pick(o, z = 1) { let b = 0, bm = o.n[0] ? o.s[0] / o.n[0] : 0; const m0 = bm; const most = Math.max(...o.n); for (let i = 1; i < o.C.length; i++) { if (o.n[i] < most * .5 || !o.n[i]) continue; const m = o.s[i] / o.n[i], se = Math.sqrt(Math.max(.01, o.q[i] / o.n[i] - (m - m0) ** 2) / o.n[i]); if (m > bm && m - m0 > z * se) { b = i; bm = m; } } return { move: o.C[b], i: b, win: bm }; }

// An agent answers one question at a time from a view. level 0 easy, 1 strong, 2 master
export function agent(level, think) {
  return async (v, kind, d = {}) => {
    const g = imagine(v, 0, d.seed || 1), p = v.me;
    if (kind === 'discard') return Policy.discard(g, p);
    if (kind === 'propose') return proposal(g, p, d.tried);
    if (level === 2 && (kind !== 'offer' || fair(g, p, d.them, d.give, d.get) > -.03)) { const C = candidates(g, p, kind, d); if (C.length < 2) return C[0]; const m = pick(await think(v, kind, d)).move; return kind === 'offer' && !m ? counter(g, p, d) : m; }
    const C = candidates(g, p, kind, d);
    if (level === 0) { const x = hash(d.seed || 1, 5) / 4294967296; if (kind === 'setup') return C[Math.floor(x * C.length)]; if (kind === 'storm') return C[Math.floor(x * Math.min(4, C.length))]; if (kind === 'main' && x < .4) return null; }
    if (kind === 'offer' && !C[0]) return counter(g, p, d);
    return C[0];
  };
}
// "No, but throw in a goat": ask for one more good when that would make a poor deal a good one.
function counter(g, p, d) {
  if (hash(d.seed || 1, 8) % 5 > 2 || !g.can(p, d.give) || sum(d.get) > 3) return false; let best = null, bs = 9;
  for (let r = 0; r < 5; r++) if (!d.give[r]) { const get = d.get.slice(); get[r]++; const f = fair(g, p, d.them, d.give, get); if (f > .06 && f < bs && g.can(d.them, get)) { bs = f; best = { give: d.give, get }; } }
  return best || false;
}
// Win estimate for a cut-off rollout, fitted by test/fit.mjs on self-play.
export function feats(g, q) {
  const s = g.score(q), i = g.inc[q], n = sum(g.h[q]), kinds = i.reduce((a, x) => a + Math.min(x, .14), 0); let top = 0; for (let v = 0; v < g.n; v++) if (v !== q) top = Math.max(top, g.score(v));
  return [s, Math.max(0, 5 - g.goal + s), Math.max(0, 3 - g.goal + s), sum(i), kinds, Math.min(n, 9), g.cards[q][0], g.way === q ? 1 : 0, g.guard === q ? 1 : 0, g.len[q], (q - g.p + g.n) % g.n / g.n];
}
const WT4 = [.633, .153, .369, .96, 4.302, .111, .583, -1.205, -.451, .115, -.095], WT2 = [.357, .252, .331, 1.695, 4.054, .106, .533, -.607, -.16, .124, -.067];
export function chance(g, p) { const WT = g.n === 2 ? WT2 : WT4; let t = 0, m = 0; for (let q = 0; q < g.n; q++) { const f = feats(g, q); let e = 0; for (let i = 0; i < f.length; i++) e += f[i] * WT[i]; e = Math.exp(e); t += e; if (q === p) m = e; } return m / t; }
