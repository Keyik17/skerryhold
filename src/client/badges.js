// Badges: earned on this device, kept with the account when there is one. Ranks: the six medals of ranked play.
// x: what the finished game looked like from your seat
export const BADGES = [
  ['first', 'n-trophy-b', 'First win', 'Win a game', x => x.won],
  ['learned', 'n-learn-b', 'Island school', 'Finish the guided game', x => x.mode === 'tutor'],
  ['ten', 'n-play-b', 'Regular', 'Finish 10 games', x => x.games >= 10],
  ['crown', 'j-crown', 'Old hand', 'Win 10 games against bots', x => x.wins >= 10],
  ['company', 'j-friends', 'Good company', 'Finish a game with another person', x => x.people > 1],
  ['table', 'n-rooms-b', 'Head of the table', 'Win a game against another person', x => x.won && x.people > 1],
  ['trail', 'j-trail', 'Trailblazer', 'Win with Longest Trail', x => x.won && x.g.way === x.me],
  ['army', 'j-knight', 'Commander', 'Win with Largest Army', x => x.won && x.g.guard === x.me],
  ['castles', 'j-castle', 'Castle keeper', 'Own 4 castles in one game', x => x.castles >= 4],
  ['storm', 'j-storm', 'Storm caller', 'Move the storm 5 times in one game', x => x.rec.storms >= 5],
  ['trader', 'j-free', 'Haggler', 'Make 6 deals in one game', x => x.rec.deals[x.me] >= 6],
  ['harbour', 'j-lighthouse', 'Harbour master', 'Live at 3 harbours in one game', x => x.harbours >= 3],
  ['herd', 'q-3-3', 'Goat herder', 'Hold 6 goats at once', x => x.rec.goats >= 6],
  ['close', 'j-clock', 'By a whisker', 'Win with a rival one point behind', x => x.won && x.behind === 1],
  ['daily', 'j-daily', 'Islander of the day', 'Win today\'s island on your first try', x => x.mode === 'daily' && x.won && x.first],
  ['master', 'j-bots', 'Beat the machine', 'Win against Master bots', x => x.won && x.mode === 'solo' && x.level === 2],
];
export function award(store, x) {
  const { g, me } = x, own = g.vo.map((o, v) => o === me ? v : -1).filter(v => v >= 0), at = new Set(own); x.castles = own.filter(v => g.vt[v]).length; x.harbours = g.b.harb.filter(h => g.T.e[h.e].some(v => at.has(v))).length; x.behind = Math.min(...g.h.map((_, p) => p).filter(p => p !== me).map(p => g.score(me) - g.score(p)));
  const had = { ...store.get('badges') }, day = new Date().toISOString().slice(0, 10), fresh = BADGES.filter(b => !had[b[0]] && b[4](x)); if (fresh.length) { for (const b of fresh) had[b[0]] = day; store.set('badges', had); } return fresh;
}
export const PLACING = 10, RANKS = [[0, 'Driftwood'], [900, 'Bronze'], [1050, 'Silver'], [1200, 'Gold'], [1350, 'Sea Glass'], [1500, 'Crown']], rankOf = r => RANKS.findLastIndex(x => r >= x[0]);
export const medal = (r, games, s = 44) => games < PLACING ? `<img class="un" src="/a/b-0-s.webp" alt="Not ranked yet" width="${s}" height="${s}">` : `<img src="/a/b-${rankOf(r)}${s > 60 ? '' : '-s'}.webp" alt="${RANKS[rankOf(r)][1]}" title="${RANKS[rankOf(r)][1]}" width="${s}" height="${s}">`;
