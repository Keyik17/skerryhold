// Runs one game: asks each seat for decisions, applies them, and reports every event.
// The page runs one for solo games; the server runs one per online room.
import { Belief, view, hash, sum } from './engine.js';
import { act, fair } from './bots.js';

const same = (a, b) => a.every((x, i) => x === b[i]);

export class Table {
  // seats: one async (view, kind, data) functions. A person's seat also has live = true and cancel().
  // show(events): awaited, so a page can animate.
  constructor(g, seats, show, saved) {
    this.g = g; this.seats = seats; this.show = show || (() => { });
    this.all = Array.from({ length: g.n }, (_, p) => p); this.bel = this.all.map(p => new Belief(p, hash(g.seed, 900 + p), saved?.bel[p], g.n));
    this.i = saved?.i ?? 0; this.asks = saved?.asks ?? 0; this.dead = false;
  }
  save() { return { b: this.g.b, s: this.g.state(), i: this.i, asks: this.asks, bel: this.bel.map(b => ({ i: b.i, w: b.w })) }; }
  stop() { this.dead = true; }
  alive() { if (this.dead) throw new Error('stopped'); }
  async ask(p, kind, d = {}) {
    const a = await this.seats[p](view(this.g, p, this.bel[p]), kind, { ...d, seed: hash(this.g.seed, 5e5 + this.asks++) });
    this.alive(); return a;
  }
  async do(f) {
    const g = this.g; g.ev = []; const r = f(g), ev = g.ev; g.ev = null;
    for (const e of ev) for (const b of this.bel) b.see(e, g);
    await this.show(ev); this.alive(); return r;
  }
  async play() {
    const g = this.g;
    for (; this.i < 2 * g.n; this.i++) {
      const p = g.setupSeat(this.i); g.p = p; await this.show([{ t: 'turn', p }]); this.alive();
      const a = await this.ask(p, 'setup', { i: this.i });
      if (g.vo[a.v] < 0) await this.do(() => g.setupV(p, a.v, this.i >= g.n));
      await this.do(() => g.trail(p, a.e, true));
    }
    if (!g.tn) g.begin();
    while (!g.over && g.tn < 400) {
      const p = g.p; await this.show([{ t: 'turn', p }]); this.alive();
      if (!g.rolled) {
        if (!g.free) { const a = await this.ask(p, 'pre'); if (a) await this.do(() => act(g, p, a)); }
        while (g.free && !g.over) { const a = await this.ask(p, 'main', { offers: 10 }); if (a) await this.do(() => act(g, p, a)); else g.free = 0; } // free roads laid before the roll
        if (g.over) break;
        if (await this.do(() => g.roll()) === 7) await this.seven(p);
      }
      const tried = new Set(); let deals = 0, offers = 0;
      for (let n = 0; n < 90 && !g.over; n++) {
        const a = await this.ask(p, 'main', { offers });
        if (a?.t === 'offer') { if (offers++ < 10) await this.offer(p, a.give, a.get); continue; }
        if (!a) {
          if (!this.seats[p].live && deals < 2) {
            const o = await this.ask(p, 'propose', { tried });
            if (o) { deals++; if (await this.offer(p, o.give, o.get)) continue; if (deals < 2) { n--; continue; } }
          }
          break;
        }
        await this.do(() => act(g, p, a));
      }
      if (!g.over) await this.do(() => g.end());
    }
    return g;
  }
  async seven(p) {
    const g = this.g, owing = this.all.filter(q => g.owes(q)).map(q => [q, g.owes(q)]);
    // everyone chooses at the same time, so nobody waits for anybody
    const lost = await Promise.all(owing.map(async ([q, n]) => [q, await this.ask(q, 'discard', { n })]));
    for (const [q, c] of lost) { if (sum(c) !== g.owes(q) || !g.can(q, c)) throw new Error('bad discard'); await this.do(() => g.discard(q, c)); }
    const s = await this.ask(p, 'storm'); await this.do(() => g.moveStorm(p, s.h, s.q));
  }
  // What the seat that offered would give and get, or null. Answers: true, false, or a counter offer { give, get } as the answering seat sees it.
  terms(q, give, get, r) {
    const g = this.g; if (r === true) return g.can(q, get) ? { give, get } : null;
    if (!r || typeof r !== 'object' || !g.can(q, r.give) || !sum(r.give) || !sum(r.get)) return null;
    return same(r.get, give) && same(r.give, get) ? { give, get } : { give: r.get, get: r.give, counter: true };
  }
  // Everyone is asked at once. A person may close the deal as soon as somebody says yes.
  async offer(p, give, get) {
    const g = this.g; if (!g.can(p, give)) return false;
    const me = this.seats[p], R = {}; let open = true;
    await this.show([{ t: 'offer', p, give, get }]); this.alive();
    const all = Promise.all(this.all.filter(q => q !== p).map(async q => {
      const bother = this.seats[q].live && me.live || g.can(q, get);
      const r = this.terms(q, give, get, bother ? await this.ask(q, 'offer', { them: p, give: get, get: give }) : false);
      if (!open) return; R[q] = r; await this.show([{ t: 'reply', p, q, r }]);
    }));
    all.catch(() => { }); let q = -1;
    if (me.live) {
      const mine = this.ask(p, 'choose', { give, get }); mine.catch(() => { });
      q = await Promise.race([mine, all.then(() => { if (Object.values(R).some(r => r && g.can(p, r.give))) return mine; me.cancel?.(); return -1; })]);
    } else {
      await all; const yes = Object.keys(R).map(Number).filter(q => R[q] && !R[q].counter);
      if (yes.length) q = yes.sort((a, b) => g.score(a, false) - g.score(b, false))[0];
      else { let best = .04; for (const k in R) if (R[k]) { const f = fair(g, p, +k, R[k].give, R[k].get); if (f > best) { best = f; q = +k; } } }
    }
    open = false; this.alive(); for (const q of this.all) if (q !== p) this.seats[q].cancel?.();
    const d = R[q]; if (!d || !g.can(p, d.give) || !g.can(q, d.get)) q = -1;
    await this.show([{ t: 'answered', p, q }]); this.alive(); if (q < 0) return false;
    await this.do(() => g.trade(p, q, d.give, d.get)); return true;
  }
}
