// Every sound is made here, on the spot. Nothing to download.
let ac, sea, out; export const mix = { on: true };
const noise = (len, f) => { const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); f(d, ac.sampleRate); return b; };
const play = (b, v, type, freq, q = 1, at = 0, to) => { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; n.buffer = b; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + b.duration); f.Q.value = q; g.gain.value = v; n.connect(f).connect(g).connect(out); n.start(t); };
const tone = (f, v, len, at = 0, type = 'sine', to) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0003, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); };
const ready = () => ac && mix.on;
export const snd = {
  start() { if (!ac) { try { ac = new AudioContext(); } catch { return; } out = ac.createDynamicsCompressor(); out.connect(ac.destination); const n = ac.createBufferSource(), f = ac.createBiquadFilter(), o = ac.createOscillator(), og = ac.createGain(); sea = ac.createGain(); n.buffer = noise(6, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .025 * (Math.random() * 2 - 1)) / 1.025; d[i] = l * 3.2 * Math.min(1, i / 9000, (d.length - i) / 9000); } }); n.loop = true; f.type = 'lowpass'; f.frequency.value = 620; o.frequency.value = .11; og.gain.value = .018; o.connect(og).connect(sea.gain); sea.gain.value = .045; n.connect(f).connect(sea).connect(out); n.start(); o.start(); } this.mute(); },
  mute() { if (ac) mix.on ? ac.resume() : ac.suspend(); },
  hit(f = 1, v = .3, len = .09) { if (!ready()) return; play(noise(len, (d, r) => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / r * 60); }), v, 'bandpass', 1100 * f); tone(230 * f, v * .7, .14, 0, 'sine', 90 * f); },
  bell(ns, v = .07) { if (ready()) ns.forEach((f, i) => { for (const [m, a] of [[1, 1], [2.01, .3], [3.9, .1]]) tone(f * m, v * a, 1.1 / m, i * .11); }); },
  good(r, v = .05) { if (!ready()) return; const f = [392, 440, 523, 587, 659][r]; tone(f * 1.5, v, .22, 0, 'triangle'); tone(f * 3, v * .3, .12); },
  whoosh() { if (ready()) play(noise(.35, d => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(i / d.length * Math.PI); }), .09, 'bandpass', 500, .8, 0, 1700); },
  tick() { if (ready()) tone(880, .025, .05, 0, 'square'); },
  build() { this.hit(.8, .35); setTimeout(() => this.hit(1.1, .22), 110); setTimeout(() => this.hit(.95, .16), 200); },
  thunder() { if (!ready()) return; play(noise(2, (d, r) => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .04 * (Math.random() * 2 - 1)) / 1.04; d[i] = l * 5 * Math.exp(-i / r * 2.4); } }), .5, 'lowpass', 260); },
  boom() { if (!ready()) return; play(noise(.7, (d, r) => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / r * 7); }), .14, 'lowpass', 900, 1, 0, 200); },
  no() { if (ready()) { tone(220, .06, .16, 0, 'triangle'); tone(174, .06, .22, .1, 'triangle'); } },
};
