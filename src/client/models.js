// Everything that stands on the islands, built from simple shapes with painted vertices.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COL } from './col.js'; export { COL };
const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = (x, y, z) => new THREE.Vector3(x, y, z);
export const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
// part: [geometry, colour, x, y, z, rx, ry, rz, sx, sy, sz]
export function build(parts, jitter = .05) {
  const gs = parts.map(([g, c, x = 0, y = 0, z = 0, a = 0, b = 0, d = 0, sx = 1, sy = sx, sz = sx], i) => {
    g = g.index ? g.toNonIndexed() : g.clone(); g.deleteAttribute('uv'); g.applyMatrix4(M.compose(V(x, y, z), Q.setFromEuler(E.set(a, b, d)), V(sx, sy, sz))); const n = g.attributes.position.count, col = new Float32Array(n * 3); C.set(c);
    for (let k = 0; k < n; k += 3) { const j = 1 + (hash2(i * 3.1 + k, k * .7) - .5) * 2 * jitter; for (let m = 0; m < 3; m++) { col[(k + m) * 3] = C.r * j; col[(k + m) * 3 + 1] = C.g * j; col[(k + m) * 3 + 2] = C.b * j; } } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
  }); return mergeGeometries(gs);
}
const box = new THREE.BoxGeometry(1, 1, 1), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const rough = (g, k, s = 1) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = v => Math.round(v * 500); const f = 1 + (hash2(q(x) + s * 7, q(y) * 1.3 + q(z) * 2.1) - .5) * k; p.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals(); return g; };
const roof = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.lineTo(w / 2 - .012, -.012); s.lineTo(0, h - .02); s.lineTo(-w / 2 + .012, -.012); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
const gable = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
function house(c, w, h, d, x = 0, z = 0, ry = 0, wall = '#d9cfbb') { // stone footing, limewashed wall, painted roof
  const co = Math.cos(ry), si = Math.sin(ry), at = (px, pz) => [x + px * co + pz * si, z - px * si + pz * co], P = [], W = [], put = (L, g, col, px, y, pz, ...r) => { const [a, b] = at(px, pz); L.push([g, col, a, y, b, r[0] || 0, ry + (r[1] || 0), r[2] || 0, r[3] ?? 1, r[4] ?? r[3] ?? 1, r[5] ?? r[3] ?? 1]); };
  put(P, box, '#77736a', 0, .012, 0, 0, 0, 0, w * 1.06, .045, d * 1.06); put(P, box, wall, 0, h / 2 + .02, 0, 0, 0, 0, w, h, d); put(P, gable(w, w * .52, d), wall, 0, h + .02, 0);
  put(P, roof(w * 1.24, w * .62, d * 1.16), c, 0, h + .008, 0); put(P, box, '#4a3322', 0, h + w * .615, 0, 0, 0, 0, .012, .012, d * 1.18);
  put(P, box, '#6b665d', w * .26, h + w * .5, -d * .25, 0, 0, 0, .03, .09, .03); put(P, box, '#5a3b22', 0, h * .32 + .02, d / 2, 0, 0, 0, w * .24, h * .62, .008);
  for (const s of [-1, 1]) for (const k of [-.25, .2]) { put(W, box, '#ffc46b', s * w / 2, h * .58 + .02, d * k, 0, 0, 0, .006, h * .3, d * .15); put(P, box, '#4a3322', s * (w / 2 + .001), h * .58 + .02 - h * .19, d * k, 0, 0, 0, .012, .008, d * .2); }
  put(W, box, '#ffc46b', 0, h + w * .16, d / 2, 0, 0, 0, w * .13, w * .13, .006); return [P, W];
}
const both = hs => [build(hs.flatMap(h => h[0])), build(hs.flatMap(h => h[1]), 0)];
// every piece stands on a dark footing a little wider than itself, so its edge reads on any land
const INK = '#241a14', plate = (r, h = .03) => [cyl(r, r * 1.04, h, 20), INK, 0, h / 2, 0];
export function hamlet(p) { // a hut: one steep roof in the seat's colour
  const c = COL[p], P = [plate(.17), [box, '#efe4cc', 0, .1, 0, 0, 0, 0, .2, .15, .2], [gable(.2, .15, .2), '#efe4cc', 0, .172, 0], [roof(.31, .235, .29), c, 0, .15, 0], [roof(.31, .235, .29), c, 0, .172, 0], [box, INK, 0, .4, 0, 0, 0, 0, .022, .022, .31], [box, '#8a8278', .08, .34, -.06, 0, 0, 0, .05, .14, .05], [box, INK, .08, .415, -.06, 0, 0, 0, .062, .014, .062], [box, '#5a3b22', 0, .085, .102, 0, 0, 0, .068, .11, .01]];
  for (const s of [-1, 1]) for (const x of [-1, 1]) P.push([box, '#5a3b22', x * .098, .1, s * .098, 0, 0, 0, .018, .15, .018]);
  const W = [[box, '#ffc46b', 0, .225, .102, 0, 0, 0, .042, .042, .006]]; for (const s of [-1, 1]) W.push([box, '#ffc46b', s * .101, .11, 0, 0, 0, 0, .006, .05, .06]); return both([[P, W]]);
}
// a castle, in the order it goes up: [parts, lit parts, x, z]
export function castle(p) {
  const c = COL[p], S = '#d8d0c0', D = '#a79e8d', out = [], crown = (n, r, y, k = .034) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [box, S, Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, 0, .024, .034, k]; });
  const wall = [plate(.255, .035)]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.cos(a) * .155, z = Math.sin(a) * .155; wall.push([box, D, x, .1, z, 0, -a, 0, .04, .15, .3]); for (let k = -2; k < 3; k++) wall.push([box, S, x - Math.sin(a) * k * .058, .19, z + Math.cos(a) * k * .058, 0, -a, 0, .044, .034, .032]); }
  wall.push([box, INK, 0, .08, .177, 0, 0, 0, .075, .11, .006], [cyl(.0375, .0375, .006, 14), INK, 0, .135, .177, Math.PI / 2], [box, c, 0, .185, .18, 0, 0, 0, .1, .02, .008]); out.push([wall, [], 0, 0]);
  for (const [x, z] of [[.155, .155], [-.155, .155], [-.155, -.155], [.155, -.155]]) out.push([[[cyl(.056, .066, .27, 12), S, 0, .16, 0], [cyl(.068, .058, .03, 12), D, 0, .3, 0], [cone(.088, .15, 12), c, 0, .39, 0], [ball(.012, 0), '#ffcf5a', 0, .47, 0]], [[box, '#ffc46b', x > 0 ? .06 : -.06, .22, 0, 0, 0, 0, .008, .045, .02], [box, '#ffc46b', 0, .22, z > 0 ? .06 : -.06, 0, 0, 0, .02, .045, .008]], x, z]);
  out.push([[[cyl(.098, .112, .4, 14), S, 0, .22, 0], [cyl(.12, .1, .035, 14), D, 0, .435, 0], ...crown(10, .106, .468), [cone(.098, .2, 14), c, 0, .56, 0], [cyl(.0055, .0055, .17, 6), INK, 0, .72, 0], [box, c, .062, .765, 0, 0, 0, 0, .12, .07, .008], [ball(.014, 0), '#ffcf5a', 0, .81, 0]], [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + .4; return [box, '#ffc46b', Math.cos(a) * .103, .33, Math.sin(a) * .103, 0, -a, 0, .008, .06, .028]; }), 0, 0]);
  return out;
}
const moved = (L, x, z) => L.map(([g, c, a = 0, y = 0, b = 0, ...r]) => [g, c, a + x, y, b + z, ...r]);
export const town = p => both(castle(p).map(([P, W, x, z]) => [moved(P, x, z), moved(W, x, z)]));
export const stages = p => castle(p).map(([P, W, x, z]) => ({ g: build(P), w: W.length ? build(W, 0) : null, x, z }));
export function trail(p) { // a solid painted road with dark kerbs, along +x
  const c = COL[p], P = [[box, INK, 0, .018, 0, 0, 0, 0, .655, .036, .185]]; for (let i = 0; i < 9; i++) P.push([box, c, -.28 + i * .07, .043 + (hash2(i, p) - .5) * .004, 0, 0, 0, 0, .064, .034, .15]);
  for (const s of [-1, 1]) for (const x of [-.29, 0, .29]) P.push([cyl(.015, .017, .085, 8), INK, x, .045, s * .083], [ball(.019, 1), c, x, .094, s * .083]);
  return [build(P, .03), null];
}
// marks an edge or a corner where nothing stands yet
export const slotE = () => { const s = new THREE.Shape(), h = new THREE.Path(), R = (o, w, d, r) => { o.moveTo(-w + r, -d); o.lineTo(w - r, -d); o.absarc(w - r, -d + r, r, -Math.PI / 2, 0); o.lineTo(w, d - r); o.absarc(w - r, d - r, r, 0, Math.PI / 2); o.lineTo(-w + r, d); o.absarc(-w + r, d - r, r, Math.PI / 2, Math.PI); o.lineTo(-w, -d + r); o.absarc(-w + r, -d + r, r, Math.PI, Math.PI * 1.5); }; R(s, .3, .066, .05); R(h, .284, .05, .036); s.holes.push(h); return new THREE.ShapeGeometry(s, 5).rotateX(-Math.PI / 2); };
export const slotV = () => new THREE.RingGeometry(.062, .08, 24).rotateX(-Math.PI / 2);
export const pine = v => { const P = [[cyl(.008, .014, .1, 6), '#5a3d26', 0, .04]], n = 5; for (let i = 0; i < n; i++) { const t = i / n, g = rough(cone(.088 * (1 - t * .78), .1, 9), .22, i + v * 9); P.push([g, new THREE.Color('#1d4a30').lerp(new THREE.Color(v ? '#4f8a45' : '#2f6d44'), t), 0, .085 + i * .05, 0, 0, i * 1.3]); } return build(P, .1); };
export const birch = () => { const P = [[cyl(.006, .01, .15, 6), '#e6e0d2', 0, .07]]; for (const [x, y, z, r] of [[0, .19, 0, .06], [.035, .16, .02, .042], [-.03, .165, -.02, .045]]) P.push([rough(ball(r, 1), .25, r * 99), '#8faa3c', x, y, z]); return build(P, .12); };
export const barley = () => { const P = []; for (let i = 0; i < 7; i++) { const a = hash2(i, 1) * 6.3, r = hash2(i, 2) * .02, l = .055 + hash2(i, 3) * .02, x = Math.cos(a) * r, z = Math.sin(a) * r; P.push([cone(.0028, l, 3), '#b99a35', x, l / 2, z, Math.sin(a) * .18, 0, -Math.cos(a) * .18], [cone(.0075, .032, 4), '#ecc552', x * 1.5, l + .006, z * 1.5, Math.sin(a) * .3, a, -Math.cos(a) * .3]); } return build(P, .14); };
export const heather = () => { const P = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, r = i ? .024 : 0; P.push([rough(cone(.014, .045, 5), .3, i), i % 3 ? '#a24fa0' : '#c97bbd', Math.cos(a) * r, .024, Math.sin(a) * r, Math.sin(a) * .5, 0, -Math.cos(a) * .5]); } P.push([ball(.024, 0), '#4d6a34', 0, .004, 0, 0, 0, 0, 1, .5, 1]); return build(P, .15); };
export const tuft = () => { const P = []; for (let i = 0; i < 5; i++) { const a = i * 1.26; P.push([cone(.004, .04, 3), i % 2 ? '#7f9d45' : '#66883a', Math.cos(a) * .009, .017, Math.sin(a) * .009, Math.sin(a) * .5, 0, -Math.cos(a) * .5]); } return build(P, .1); };
export const goat = () => { const w = '#f1ebdf', d = '#d8cdb9', P = [[rough(ball(.03, 2), .12, 2), w, 0, .062, 0, 0, 0, 0, 1.55, 1, .95], [rough(ball(.021, 1), .1, 3), w, .043, .086, 0, 0, 0, -.5, 1, 1.35, .85], [rough(ball(.0165, 1), .08, 4), w, .064, .108, 0, 0, 0, -.35, 1.45, .95, .85], [cone(.0055, .02, 5), d, .072, .09, 0, 0, 0, Math.PI], [cone(.006, .018, 4), d, -.047, .078, 0, 0, 0, .9], [ball(.003, 0), '#241a12', .071, .113, .0125], [ball(.003, 0), '#241a12', .071, .113, -.0125]]; for (const s of [-1, 1]) { P.push([cone(.0045, .034, 5), '#8b7355', .05, .134, s * .008, s * .2, 0, .55], [box, d, .053, .113, s * .02, 0, s * .4, 0, .008, .005, .018]); for (const x of [-.026, .026]) P.push([cyl(.0058, .0045, .046, 5), d, x, .022, s * .015], [cyl(.0052, .0056, .008, 5), '#4a3b2c', x, .003, s * .015]); } return build(P, .04); };
export const rock = s => build([[rough(ball(.05, 1), .42, s), '#ffffff', 0, .015, 0, 0, s, 0, 1, .7, .9]], .08);
export const bricks = () => { const P = []; for (let y = 0; y < 4; y++) for (let i = 0; i < 4 - (y > 1 ? 1 : 0); i++) P.push([box, ['#b4552f', '#c46a3f', '#a14826'][(i + y) % 3], y % 2 ? 0 : -.054 + i * .036, .014 + y * .021, y % 2 ? -.054 + i * .036 : 0, 0, y % 2 ? 0 : Math.PI / 2, 0, .1, .018, .031]); return build(P, .08); };
export const crane = () => build([[box, '#7a5532', 0, .13, 0, 0, 0, 0, .016, .27, .016], [box, '#7a5532', .06, .25, 0, 0, 0, .35, .19, .013, .013], [box, '#5f4126', -.03, .06, 0, 0, 0, -.5, .012, .15, .012], [box, '#5f4126', 0, .06, .03, -.5, 0, 0, .012, .15, .012], [box, '#5f4126', 0, .06, -.03, .5, 0, 0, .012, .15, .012], [cyl(.0018, .0018, .13, 4), '#d8c79c', .135, .21, 0], [box, '#b4552f', .135, .14, 0, 0, .4, 0, .05, .024, .04]]);
export const mine = () => { const P = [[rough(ball(.13, 2), .3, 4), '#7b8085', 0, .02, -.06, 0, 0, 0, 1, .95, .8], [box, '#120c08', 0, .052, .031, 0, 0, 0, .075, .095, .02], [box, '#7a5532', -.044, .055, .042, 0, 0, .06, .015, .115, .018], [box, '#7a5532', .044, .055, .042, 0, 0, -.06, .015, .115, .018], [box, '#8a6238', 0, .112, .042, 0, 0, 0, .115, .017, .022]]; for (const s of [-1, 1]) P.push([box, '#5d5a57', s * .018, .012, .12, 0, 0, 0, .005, .006, .17]); for (let i = 0; i < 6; i++) P.push([box, '#5a3d26', 0, .008, .055 + i * .028, 0, 0, 0, .06, .006, .01]); P.push([box, '#4d4540', 0, .037, .15, 0, 0, 0, .045, .032, .06], [rough(ball(.024, 1), .4), '#a4adb3', 0, .056, .15], [rough(ball(.014, 0), .4), '#c6cdd1', .008, .068, .165]); for (const s of [-1, 1]) for (const t of [.13, .17]) P.push([cyl(.009, .009, .005, 8), '#2b2826', s * .024, .018, t, 0, 0, Math.PI / 2]); return build(P); };
export const pier = () => { const P = []; for (let i = 0; i < 15; i++) P.push([box, i % 3 ? '#8b6a47' : '#7b5b3b', 0, .06, .03 + i * .046, 0, (hash2(i, 8) - .5) * .08, 0, .15, .012, .04]); for (const z of [.08, .35, .63]) for (const s of [-1, 1]) P.push([cyl(.011, .013, .34, 7), '#5a4029', s * .07, -.05, z]); return build(P); };
export function boat(sail) {
  const hull = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), p = hull.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) * (1 - Math.abs(x) ** 3 * .75)); p.setY(i, p.getY(i) + Math.abs(x) ** 3 * .5); } hull.computeVertexNormals();
  const sh = new THREE.PlaneGeometry(.2, .19, 10, 8), q = sh.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, .045 * Math.cos(q.getX(i) / .2 * Math.PI) * (1 - (q.getY(i) / .19) ** 2)); sh.computeVertexNormals();
  const P = [[hull, '#7b4a28', 0, .035, 0, 0, 0, 0, .19, .065, .07], [box, '#a97c4c', 0, .033, 0, 0, 0, 0, .27, .008, .085], [cyl(.005, .007, .34, 7), '#5a3d26', 0, .2, 0], [cyl(.004, .004, .23, 6), '#5a3d26', 0, .335, 0, Math.PI / 2, 0, 0]]; for (let k = 0; k < 2; k++) P.push([sh, k ? sail : '#f4eddc', .004 + k * .0015, .24, 0, 0, Math.PI / 2, 0, k ? .34 : 1, 1, 1]);
  return build(P, .03);
}
export const raft = () => { const P = [[cyl(.62, .6, .07, 40), '#6d4a2c', 0, 0]]; for (let i = 0; i < 9; i++) { const z = -.5 + i * .125, w = 2 * Math.sqrt(Math.max(.02, .58 ** 2 - z * z)); P.push([box, i % 2 ? '#9a7146' : '#8a633c', 0, .04, z, 0, 0, 0, w, .016, .118]); } P.push([new THREE.TorusGeometry(.605, .03, 8, 48), '#c9b07c', 0, .05, 0, Math.PI / 2]); return build(P, .07); };
