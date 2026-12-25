// Names, the short things players and bots say, and the filter that every typed chat message goes through.
// The eight islanders. A person picks one; the bots play as the others.
export const CAST = [['captain', 'Marit', 'Ferry captain'], ['fisher', 'Oskar', 'Fisherman'], ['shepherd', 'Tove', 'Shepherd'], ['mason', 'Idris', 'Stonemason'], ['keeper', 'Halvard', 'Storm watcher'], ['farmer', 'Mei', 'Barley farmer'], ['trader', 'Zadie', 'Harbour trader'], ['builder', 'Leif', 'Carpenter']];
export const BOTS = CAST.map(c => c[1]);
export const SAY = ['Hello!', 'Nice roll!', 'Ouch!', 'Anyone trading?', 'I need Wood', 'I need Mud', 'I need Barley', 'I need Goat', 'I need Stone', 'Well played', 'Not the storm!', 'Good game'];
const BAD = /f+u+c+k|sh[i1]t|c+u+n+t|n[i1]gg|f[a4]gg?[o0]t|r[a4]p[e3]|n[a4]z[i1]|h[i1]tl[e3]r|p[o0]rn|wh[o0]r[e3]|b[i1]tch|d[i1]ck|p[e3]n[i1]s|v[a4]g[i1]na|sl[u]t|k[i1]ke|ch[i1]nk|sp[i1]c\b|tr[a4]nn/i;
export function cleanName(s) {
  const n = String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} '._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  return !n || BAD.test(n.replace(/[ '._-]/g, '')) ? '' : n;
}
// One chat message: a single short line, no links or contact details, and rude words starred out.
const LINK = /(https?:|www\.|\b[\w-]+\s*(\.|\bdot\b)\s*(com|net|org|io|gg|me|co|app|xyz|ru|tv|link|info|dev)\b)\S*/gi, MAILS = /\S+@\S+/g, PHONE = /(\+?\d[\s().-]*){7,}/g, BADS = new RegExp(`(?<!\\p{L})(?:${BAD.source})(?!ens|son|ins)|f+u+c+k|(?<!s)c+u+n+t|bitch|nigg`, 'giu');
// letters spelled out one by one, with spaces or dots between them
const SPELL = /(?<![\p{L}\p{N}])(?:[\p{L}\p{N}][\s._*-]+){2,}[\p{L}\p{N}](?![\p{L}\p{N}])/gu;
export function cleanChat(s) {
  let t = String(s ?? '').normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\p{M}{3,}/gu, '').replace(/\s+/g, ' ').trim().slice(0, 140); t = t.replace(MAILS, '…').replace(LINK, '…').replace(PHONE, '…').replace(SPELL, m => BAD.test(m.replace(/[^\p{L}\p{N}]/gu, '')) ? '***' : m).replace(BADS, m => '*'.repeat(m.length));
  return t.replace(/^[….*\s]+$/, '');
}
// what a bot blurts out after an event: [seat, index into SAY] or null
export function quip(e, bots, r = Math.random()) {
  const b = p => bots.includes(p);
  if (e.t === 'steal' && b(e.q) && r < .45) return [e.q, r < .2 ? 10 : 2];
  if (e.t === 'levy' && b(e.q) && r < .3) return [e.q, 2];
  if (e.t === 'trade' && b(e.q) && r < .25) return [e.q, 9];
  if (e.t === 'title' && e.p >= 0 && r < .4) { const o = bots.filter(p => p !== e.p); if (o.length) return [o[Math.floor(r * 100) % o.length], 9]; }
  if (e.t === 'win' && bots.length) return [bots[0], 11];
  return null;
}
