// The guided first game. It is a real game on a real board: the coach only picks the dice, hands out gifts and says what to try next.
import { COST, PIPS, RES, sum } from '../game/engine.js'; import { Policy, agent } from '../game/bots.js';
const five = () => [0, 0, 0, 0, 0];
export function tutorial(a) { // a: { g, me, table, coach(text, opts), hush(), point(kind, i), human, only(list), step(n), free() }
  const { g, me } = a, T = { stage: 0, turn: 0, traded: false, done: false }, strong = agent(0);
  g.goal = 99; let want = null; g.script = () => want || [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
  const split = n => { const a = Math.max(1, n - 6), b = Math.min(6, n - 1), x = a + Math.floor(Math.random() * (b - a + 1)); return [x, n - x]; };
  const mine = () => { let b = 0, bp = -1; g.b.num.forEach((n, h) => { if (n && h !== g.storm) { const k = g.T.hV[h].filter(v => g.vo[v] === me).length * PIPS[n]; if (k > bp) { bp = k; b = n; } } }); return b; };
  const other = () => { for (const n of [2, 12, 3, 11, 4, 10]) if (!g.b.num.some((m, h) => m === n && g.T.hV[h].some(v => g.vo[v] === me))) return n; return 12; };
  const gift = async (c, all) => { const need = c.map((x, r) => Math.max(0, x - g.h[me][r])).map((x, r) => Math.min(x, g.bank[r])); await a.table().do(() => { if (sum(need)) g.gain(me, need, 0); if (all) for (let q = 0; q < 4; q++) if (q !== me) { const e = five().map((_, r) => g.h[q][r] || !g.bank[r] ? 0 : 1); if (sum(e)) g.gain(q, e, 0); } }); };
  const until = async (view, kind, d, ok, nag) => { for (; ;) { const x = await a.human(view, kind, d); if (ok(x)) return x; a.coach(nag); } };

  const player = async (view, kind, d) => {
    if (T.done) return a.human(view, kind, d);
    if (kind === 'setup') {
      const v = Policy.setupV(g, me); a.point('v', v); a.step(d.i >= g.n ? 2 : 1);
      a.coach(d.i >= g.n ? 'Your <b>second hut</b> pays you straight away: one good for each land it touches. Try to reach goods you don\'t have yet.' : 'Welcome to the skerries! Put your first <b>hut</b> on a glowing corner. The best corners touch lands numbered close to 6 and 8, because those are rolled most. My pick has the gold ring.'); const r = await a.human(view, kind, d); a.hush(); return r;
    }
    if (kind === 'pre') {
      T.turn++; want = T.turn === 2 ? split(7) : split(mine()); a.step(T.turn === 1 ? 3 : T.turn === 2 ? 6 : 9); a.only(['go']);
      a.coach(T.turn === 1 ? 'Your turn! <b>Roll the dice.</b> Every land with that number pays everyone who lives beside it, even when it isn\'t their turn.' : T.turn === 2 ? 'Roll again. Something is brewing out there…' : 'Roll once more.'); const r = await a.human(view, kind, d); a.only(null); a.hush(); if (r === null) { want ||= null; } return r;
    }
    if (kind === 'storm') { a.coach('A <b>7</b>! Nobody is paid. You steer the <b>storm</b>: the land under it pays nothing until it moves, and you take a good from someone who lives there. Send it to a rival.'); const r = await a.human(view, kind, d); a.hush(); return r; }
    if (kind === 'choose') { a.coach('They are thinking it over. When someone says yes, tap <b>Deal</b> to swap.'); const r = await a.human(view, kind, d); if (r >= 0) T.traded = true; a.hush(); return r; }
    if (kind !== 'main') return a.human(view, kind, d);
    if (g.free) return a.human(view, kind, d);
    if (T.stage === 0) { a.step(4); await gift(COST.trail); a.only(['trail']); a.coach('The goods landed in your hand. <b>Trails</b> join your land together, and you need them to reach new corners. Tap <b>Trail</b>, then a glowing edge.'); const r = await a.human(view, kind, d); T.stage = 1; a.only(null); a.hush(); return r; }
    if (T.stage === 1) {
      if (!T.traded) { a.step(5); const give = five(); give[1] = 1; await gift(give, true); a.only(['trade']); a.coach('Now a <b>trade</b>. Tap <b>Trade</b>, put one Mud on your side, pick something you want, then <b>Ask everyone</b>.'); return until(view, kind, d, x => x?.t === 'offer', 'Try asking the others first.'); }
      T.stage = 2; a.only(['go']); a.coach('Good deal. You can also swap <b>4 of a kind for 1</b> with the bank any time, or cheaper if you live at a harbour. Now <b>end your turn</b>.'); const r = await a.human(view, kind, d); a.only(null); a.hush(); return r;
    }
    if (T.stage === 2) { a.step(7); await gift(COST.town); a.only(['town']); a.coach('Time to grow. Turn a hut into a <b>Castle</b>: 2 points instead of 1, and it collects double. It costs 3 stone and 2 barley, which you now have.'); T.stage = 3; const r = await a.human(view, kind, d); a.only(null); a.hush(); return r; }
    if (T.stage === 3) { a.step(8); await gift(COST.card); a.only(['card']); a.coach('<b>Fortune cards</b> are secret: a Knight moves the storm, others lay free trails, take goods or hide a point. Buy one. You can play it from your next turn.'); T.stage = 4; const r = await a.human(view, kind, d); a.only(null); return r; }
    if (T.stage === 4) { T.stage = 5; a.only(['go']); a.coach('Your card waits just above your goods until you play it. End your turn.'); const r = await a.human(view, kind, d); a.only(null); a.hush(); return r; }
    if (T.stage === 5) { a.step(10); await gift(COST.hamlet); const k = g.spots(me, 'hamlet').length ? 'hamlet' : 'trail'; a.only([k]); T.stage = 6; a.coach(k === 'hamlet' ? 'Last lesson. Your trails reach a free corner, so build a new <b>Hut</b> there: another point, and more goods every round.' : 'Last lesson. New huts must stand two edges away from any other. Lay one more <b>Trail</b> to reach a free corner.'); const r = await a.human(view, kind, d); a.only(null); a.hush(); return r; }
    T.done = true; g.script = null; g.goal = 7; a.free(); a.coach('That\'s the whole game! Two bonuses to chase: <b>Longest Trail</b> (5 in a row) and <b>Largest Army</b> (3 Knights played), 2 points each. Now win this one: <b>first to 7 points</b>. Tap <b>Hint</b> whenever you like.', { ok: 'Let\'s go' });
    return a.human(view, kind, d);
  };
  const rival = p => async (view, kind, d) => {
    if (T.done || kind === 'setup' || kind === 'storm' || kind === 'discard') return strong(view, kind, d);
    if (kind === 'offer') { await new Promise(r => setTimeout(r, 500 + p * 350)); return p !== (me + 1) % 4; }
    if (kind === 'pre') want = split(other()); return null;
  };
  return { player, rival, total: 10 };
}
