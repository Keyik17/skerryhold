// The line to a room: reconnects by itself, and hands messages over one at a time and in order.
export const key = () => { try { let k = localStorage.getItem('sk-key'); if (!k) localStorage.setItem('sk-key', k = crypto.randomUUID()); return k; } catch { return crypto.randomUUID(); } };
export const post = async (path, body = {}) => { const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'The server did not answer. Try again.'); return d; };
export class Line {
  // on: { now(m) for things to show at once, play(m) awaited in order, state(text) }
  constructor(code, name, a, on) { this.code = code; this.a = a; this.name = name; this.on = on; this.q = []; this.tries = 0; this.k = key(); this.open(); this.beat = setInterval(() => this.send({ t: 'ping' }), 20e3); }
  open() {
    if (this.dead) return; const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.code}`); let got = false;
    ws.onopen = () => { ws.send(JSON.stringify({ t: 'hello', key: this.k, name: this.name, a: this.a })); };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (!got) { got = true; this.tries = 0; this.on.state(''); } if (m.t === 'pong') return; if (['room', 'say', 'chat', 'past', 'hush', 'rank', 'clock', 'kicked', 'moved'].includes(m.t)) return this.on.now(m); if (m.t === 'snap') this.q = []; this.q.push(m); this.pump(); };
    ws.onclose = e => { if (this.dead || ws !== this.ws) return; if (!got && !this.ever && this.tries > 1) { this.close(); return this.on.state('gone'); } if (got) this.ever = true; this.on.state('lost'); this.tries++; this.tm = setTimeout(() => this.open(), Math.min(8000, 500 * 2 ** Math.min(4, this.tries))); };
  }
  async pump() { if (this.busy) return; this.busy = true; while (this.q.length && !this.dead) { try { await this.on.play(this.q.shift(), this.q.length); } catch (e) { console.error(e); } } this.busy = false; }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  close() { this.dead = true; clearInterval(this.beat); clearTimeout(this.tm); this.ws?.close(); }
}
// Visit counts: no cookies, no names. The id lasts for this tab only.
let list = [], tm; const sid = crypto.randomUUID();
const flush = () => { clearTimeout(tm); tm = 0; if (!list.length) return; const body = JSON.stringify({ sid, list }); list = []; fetch('/api/e', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => { }); };
export const track = (n, p = {}) => { if (navigator.webdriver && !window.TRACK_TESTS) return; list.push({ n, p }); tm ||= setTimeout(flush, 2500); };
addEventListener('pagehide', flush);
