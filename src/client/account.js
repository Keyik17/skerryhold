// Optional accounts: ask for a link by email, come back signed in, and carry name, record and rating between devices.
import { post, track, key } from './net.js'; import { CAST, cleanName } from '../game/names.js'; import { MAPS } from '../game/engine.js';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), $ = id => document.getElementById(id), int = (x, a, b) => Math.min(b, Math.max(a, Math.round(+x) || 0));
export function makeAccount({ set, keep, store, sheet, hideSheet, redraw }) {
  let who = store.get('acct'), tm = 0, quiet = false, asked = null; // who: { email } on this device only
  const bundle = () => ({ set: { name: set.name, face: set.face, level: set.level, map: set.map, seats: set.seats, fast: set.fast }, stats: store.get('stats'), learned: store.get('learned'), daily: store.get('daily'), badges: store.get('badges') });
  const push = () => { if (!who || quiet) return; clearTimeout(tm); tm = setTimeout(() => post('/api/account/save', { data: bundle() }).then(r => { if (!r.in) gone(); }).catch(() => { }), 1500); };
  // bring the account's things in; what this device already has is only replaced when the account has more
  function take(d = {}, fresh) {
    quiet = true; const s = d.set || {}, n = cleanName(String(s.name || '')); if (n) set.name = n; if (CAST[s.face]) set.face = +s.face; if (n) { if (MAPS[s.map]) set.map = s.map; set.level = int(s.level, 0, 2); set.seats = [2, 3].includes(s.seats) ? s.seats : 4; set.fast = !!s.fast; } keep();
    const a = d.stats, b = store.get('stats') || { w: 0, n: 0 }, x = { w: int(a?.w, 0, 1e6), n: int(a?.n, 0, 1e6) }; if (fresh ? x.n || b.n : x.n > b.n) store.set('stats', fresh && !store.get('merged') ? { w: x.w + b.w, n: x.n + b.n } : x.n > b.n ? x : b);
    if (d.learned) store.set('learned', 1); const o = store.get('daily'), y = d.daily; if (y && Number.isFinite(y.n) && (!o || y.n >= o.n)) store.set('daily', { n: y.n, won: !!y.won, rounds: int(y.rounds, 0, 999), pts: int(y.pts, 0, 99) });
    if (d.badges && typeof d.badges === 'object') { const o = { ...store.get('badges') }; for (const [k, v] of Object.entries(d.badges)) if (/^[a-z]{2,12}$/.test(k) && /^\d{4}-\d\d-\d\d$/.test(v) && !(o[k] < v)) o[k] = v; store.set('badges', o); } quiet = false;
  }
  function gone() { who = null; store.set('acct', null); }
  function forget() { gone(); for (const k of ['stats', 'daily', 'badges', 'merged']) store.set(k, null); try { localStorage.removeItem('sk-key'); } catch { } key(); redraw(); } // signing out leaves a clean device: a new key, no record
  async function finish(body, email) { const r = await post('/api/account/finish', { ...body, key: key() }); done(r, email); }
  function form(err = '') {
    sheet(`<h2>Sign in</h2><p>No password. We email you a link and a code. New here? This makes your account too.</p><form id="acF"><label for="acE">Email</label><input type="email" id="acE" autocomplete="email" maxlength="254" required value="${esc(store.get('ask')?.email || '')}"><p class="note err" id="acM" role="alert">${esc(err)}</p><div class="row"><button class="go">Email me a link</button><button type="button" data-x>Not now</button></div></form><p class="note">You never need an account to play. We don't keep your address, only a scrambled version of it. <a href="/privacy/">Privacy</a></p>`, e => { if (e.target.closest('[data-x]')) hideSheet(); });
    $('acF').onsubmit = async e => { e.preventDefault(); const email = $('acE').value.trim(), b = e.target.querySelector('.go'); b.disabled = true; try { asked = { email, id: (await post('/api/account/start', { email })).id }; store.set('ask', { email }); code(); } catch (x) { b.disabled = false; $('acM').textContent = x.message; } }; $('acE').focus();
  }
  function code() {
    sheet(`<h2>Check your email</h2><p>We sent a link and a 6-digit code to <b>${esc(asked.email)}</b>. Open the link, or type the code here.</p><form id="acF"><label for="acC">Code</label><input type="text" id="acC" class="code6" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required><p class="note err" id="acM" role="alert"></p><div class="row"><button class="go">Sign in</button><button type="button" data-again>Use another email</button></div></form><p class="note">Nothing there? Look in spam. Both work for 15 minutes.</p>`, e => { if (e.target.closest('[data-again]')) form(); });
    $('acF').onsubmit = async e => { e.preventDefault(); const c = $('acC').value.replace(/\D/g, ''); if (c.length !== 6) { $('acM').textContent = 'The code has 6 digits.'; return; } const b = e.target.querySelector('.go'); b.disabled = true; const { id, email } = asked;
      try { await finish({ id, code: c }, email); } catch (x) { b.disabled = false; $('acM').textContent = x.message; } }; $('acC').focus();
  }
  function done(r, email) { try { localStorage.setItem('sk-key', r.key); } catch { } take(r.data, true); store.set('merged', 1); who = { email: email || '' }; store.set('acct', who); store.set('ask', null); push(); track('signin'); redraw(); sheet(`<h2>You're in</h2><p>Your name, record and rating now follow you to any device you sign in on.</p><div class="row"><button class="go" data-x>Play</button></div>`, e => { if (e.target.closest('[data-x]')) hideSheet(); }); }
  function mine(msg = '') {
    sheet(`<h2>Your account</h2><p>Signed in${who.email ? ` as <b>${esc(who.email)}</b>` : ''}. Your name, record and rating follow you.</p><p class="note err" role="alert">${esc(msg)}</p><div class="stack"><button data-a="out">Sign out</button><button data-a="del">Delete my account</button></div><div class="row"><button class="go" data-a="x">Done</button></div>`, async e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return; if (a === 'x') return hideSheet(); if (a === 'del') return sheet(`<h2>Delete your account?</h2><p>This erases your account, your badges, your online rating and your place on the leaderboard. It cannot be undone.</p><div class="row"><button class="go" data-a="no">Keep it</button><button data-a="yes">Delete it</button></div>`, async e => { const y = e.target.closest('button')?.dataset.a; if (y === 'no') mine(); if (y === 'yes') end('delete'); }); end('out');
    });
  }
  async function end(how) { clearTimeout(tm); try { await post('/api/account/' + how); forget(); hideSheet(); } catch (e) { mine(e.message); } }
  return {
    push, in: () => !!who, email: () => who?.email, open: () => who ? mine() : form(),
    // a link from the email: a tap is needed, so a mail program that opens links by itself can't use it up
    arrive(token) { const email = store.get('ask')?.email; sheet(`<h2>Sign in on this device?</h2><p>One tap and you are signed in${email ? ` as <b>${esc(email)}</b>` : ''}.</p><div class="row"><button class="go" data-in>Sign in</button><button data-x>Not now</button></div>`, e => { if (e.target.closest('[data-in]')) finish({ token }, email).catch(x => form(x.message)); else if (e.target.closest('[data-x]')) hideSheet(); }); },
    async check() { if (!who) return; try { const r = await post('/api/account/me'); if (!r.in) { gone(); redraw(); } else { take(r.data); push(); redraw(); } } catch { } },
  };
}
