// Is this answer allowed right now? The server checks everything a browser sends with this.
import { COST, sum } from './engine.js';
const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
export const isBag = (c, max = 20) => Array.isArray(c) && c.length === 5 && c.every(x => int(x, 0, max));
const isDeal = o => isBag(o.give) && isBag(o.get) && sum(o.give) > 0 && sum(o.get) > 0 && sum(o.give) < 13 && sum(o.get) < 13 && o.give.every((x, i) => !(x && o.get[i]));
const storm = (g, p, a) => {
  if (!g.stormSpots().includes(a.h)) return false; const V = g.victims(p, a.h); return V.length ? V.includes(a.q) : a.q === -1;
};
export function legal(g, p, kind, a, d = {}) {
  if (kind === 'offer') return typeof a === 'boolean' || !!a && typeof a === 'object' && isDeal(a) && g.can(p, a.give);
  if (kind === 'choose') return int(a, -1, g.n - 1) && a !== p;
  if (kind === 'discard') return isBag(a) && sum(a) === d.n && g.can(p, a);
  if (a === null) return kind === 'pre' || kind === 'main';
  if (!a || typeof a !== 'object') return false;
  if (kind === 'setup') return int(a.v, 0, g.T.v.length - 1) && g.open(a.v) && g.T.vE[a.v].includes(a.e) && g.eo[a.e] < 0;
  if (kind === 'storm') return storm(g, p, a);
  if (kind === 'pre' && !['warden', 'blaze', 'windfall', 'levy'].includes(a.t)) return false; // any one card may come before the roll
  if (kind !== 'main' && kind !== 'pre') return false;
  if (g.free) return a.t === 'trail' && g.spots(p, 'trail').includes(a.at);
  switch (a.t) {
    case 'trail': case 'hamlet': case 'town': return g.can(p, COST[a.t]) && g.spots(p, a.t).includes(a.at);
    case 'buy': return g.deck.length > 0 && g.can(p, COST.card);
    case 'swap': return int(a.give, 0, 4) && int(a.get, 0, 4) && a.give !== a.get && int(a.n, 1, 6) && g.h[p][a.give] >= g.rate[p][a.give] * a.n && g.bank[a.get] >= a.n;
    case 'warden': return g.playable(p, 0) && storm(g, p, a);
    case 'blaze': return g.playable(p, 2) && g.left[p].trail > 0;
    case 'windfall': return g.playable(p, 3) && isBag(a.c, 2) && sum(a.c) === 2 && a.c.every((x, r) => x <= g.bank[r]);
    case 'levy': return g.playable(p, 4) && int(a.r, 0, 4);
    case 'offer': return isDeal(a) && g.can(p, a.give);
  }
  return false;
}
// keep only the fields the rules read, so nothing else a browser sends travels further
export function clean(kind, a) {
  if (a === null || typeof a !== 'object') return a; if (kind === 'discard') return a.slice(0, 5);
  const o = {}; for (const k of ['t', 'v', 'e', 'h', 'q', 'at', 'give', 'get', 'n', 'c', 'r']) if (k in a) o[k] = a[k]; return o;
}
