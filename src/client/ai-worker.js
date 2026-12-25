import { search } from '../game/bots.js';
onmessage = ({ data: d }) => { let r = null; try { r = search(d.v, d.kind, d.d, { ms: d.ms, seed: d.seed }); } catch (e) { console.error(e); } postMessage({ id: d.id, r }); };
