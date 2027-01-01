/* Neon Strider VR: the building blocks, the land, touching, and how you move. */
const $ = id => document.getElementById(id);
const V3 = THREE.Vector3;
const v3 = (x, y, z) => new V3(x, y, z);

/* ================= NUMBERS TO TUNE =================
   These decide how moving feels. */
const FEEL = {
  gravity: 9.8,
  jumpPower: 1.1,     // your push gets multiplied by this when you let go
  maxJump: 6.5,       // fastest a push can throw you (meters per second)
  minPush: 0.4,       // slower pushes than this do not throw you
  pushMemory: 0.09,   // seconds of movement that count as "your push"
  handSlip: 0.03,     // how much hands slide on things (0 = glued)
  handSize: 0.05,
  armLength: 1.4,
  unstick: 1.0,       // a stuck hand lets go when your real hand is this far away
  headSize: 0.13,
  bodySize: 0.20,
  bodyDrop: 0.36,     // how far the body is under the head
  groundDrag: 4,
  slideDrag: 0.25,
  turn: Math.PI / 4,
  grabReach: 0.13,    // how close your hand must be to something light blue
  grabEarly: 0.35,    // you may squeeze this many seconds before you touch it
  grabBreak: 0.8,     // you lose your grip if your real hand is this far away
  dashTime: 0.18,     // how long a dash lasts
  dashBack: 0.8,      // touching something gives your dashes back this many seconds after a dash
};
/* ================= BUILDING BLOCKS =================
   Every box, bar and ball is added once and is used both for
   drawing and for touching, so they always match.
   Rule: light blue (GRAB) is only for things you can grab. */
const solids = [], loose = []; // loose: things that move around
const CELL = 12, cells = new Map(); // solids sorted into squares on the map, so finding the near ones is quick
function addSolid(s) {
  solids.push(s);
  for (let i = Math.floor((s.c.x - s.R) / CELL); i <= Math.floor((s.c.x + s.R) / CELL); i++) for (let j = Math.floor((s.c.z - s.R) / CELL); j <= Math.floor((s.c.z + s.R) / CELL); j++) {
    const k = i * 4096 + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s);
  }
  return s;
}
const GRAB = '#5cf0ff';
const C = { pink: '#ff007f', violet: '#a855f7', lilac: '#e879f9', green: '#39ff14', emerald: '#10b981', orange: '#f97316', red: '#f43f5e' };
const TUBE = -1, RIM = -2, WIRE = -3, GROUND = -4, SOFT = -5, LEAF = -6, GLASS = -7; // how the neon paint draws a shape (boxes use their size instead)
// the points of everything that gets drawn, packed small so the headset can load it fast
class Shape {
  constructor() { this.n = 0; this.room(600); }
  room(size) { for (const [k, T, w] of [['pos', Float32Array, 3], ['nor', Int8Array, 4], ['tint', Uint8Array, 4], ['shape', Float32Array, 4]]) { const a = new T(size * w); if (this[k]) a.set(this[k]); this[k] = a; } this.size = size; }
  need(n) { if (this.n + n > this.size) this.room(Math.max(this.size * 2, this.n + n)); }
  add(x, y, z, nx, ny, nz, c, grab, a, b, d, e) { const i = this.n++, k = i * 4; this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.nor[k] = nx * 127; this.nor[k + 1] = ny * 127; this.nor[k + 2] = nz * 127; this.tint[k] = c[0] * 255; this.tint[k + 1] = c[1] * 255; this.tint[k + 2] = c[2] * 255; this.tint[k + 3] = grab; this.shape[k] = a; this.shape[k + 1] = b; this.shape[k + 2] = d; this.shape[k + 3] = e; }
}
const newMesh = () => new Shape();
let into = newMesh(), OX = 0, OY = 0, OZ = 0; // OX, OZ: where the part being built stands
const rgb = c => { const h = parseInt(c.slice(1), 16); return [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; };

function draw(geo, matrix, color, kind, grab = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.applyMatrix4(matrix).translate(OX, OY, OZ);
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = rgb(color); into.need(p.length / 3);
  for (let i = 0; i < p.length; i += 3) { const k = i / 3 % 3; into.add(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2], c, grab, +(k === 0), +(k === 1), +(k === 2), kind); }
}
// balls and bars are copied from a ready made one, that is much faster than making each one new
const ready = {};
const readyShape = (name, make) => ready[name] || (ready[name] = (g => ({ p: g.attributes.position.array, n: g.attributes.normal.array }))((g => g.index ? g.toNonIndexed() : g)(make())));
function stamp(t, cx, cy, cz, q, r, half, color, kind, grab) { // half: a bar is this much longer on both sides
  const { p, n } = t, c = rgb(color), v = stampV, w = stampW; into.need(p.length / 3);
  for (let i = 0; i < p.length; i += 3) { v.set(p[i] * r, half === null ? p[i + 1] * r : p[i + 1] > 0 ? (p[i + 1] - 1) * r + half : (p[i + 1] + 1) * r - half, p[i + 2] * r); w.set(n[i], n[i + 1], n[i + 2]); if (q) { v.applyQuaternion(q); w.applyQuaternion(q); }
    const k = i / 3 % 3; into.add(v.x + cx, v.y + cy, v.z + cz, w.x, w.y, w.z, c, grab, +(k === 0), +(k === 1), +(k === 2), kind); }
}
const stampV = v3(), stampW = v3();
const ONE = v3(1, 1, 1), UP = v3(0, 1, 0);

// what: 'grab' = light blue, 'city' = far away buildings
function box(x, y, z, w, h, d, color, o = {}) {
  const q = o.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0));
  const c = v3(x + OX, y + OY, z + OZ), H = [w / 2, h / 2, d / 2], col = rgb(color), g = color === GRAB ? 1 : o.city ? 2 : 0, p = v3();
  into.need(36);
  for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, quad = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    if (s < 0) quad.reverse();
    for (const [i, j] of quad) {
      p.setComponent(a, s * H[a]); p.setComponent(u, i * H[u]); p.setComponent(v, j * H[v]); p.applyQuaternion(q).add(c);
      const X = p.x, Y = p.y, Z = p.z; p.set(0, 0, 0).setComponent(a, s).applyQuaternion(q);
      if (o.look) into.add(X, Y, Z, p.x, p.y, p.z, col, g, 0, 0, 0, o.look); else into.add(X, Y, Z, p.x, p.y, p.z, col, g, i * H[u], j * H[v], H[u], H[v]);
    }
  }
  if (!o.city && !o.ghost) return addSolid({ kind: 0, c, inv: q.clone().invert(), hx: w / 2, hy: h / 2, hz: d / 2, R: Math.hypot(w, h, d) / 2, slick: !!o.slick, grab: g === 1 });
}
function bar(a, b, r, color, look = TUBE, touch = true) {
  const d = b.clone().sub(a), len = d.length(), c = a.clone().add(b).multiplyScalar(0.5), g = color === GRAB;
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  c.x += OX; c.y += OY; c.z += OZ; const n = r > 0.25 ? 10 : 6;
  stamp(readyShape('bar' + n, () => new THREE.CapsuleGeometry(1, 2, 2, n)), c.x, c.y, c.z, q, r, len / 2, color, look, +g);
  const s = { kind: 1, c, a: v3(a.x + OX, a.y + OY, a.z + OZ), d, dd: d.lengthSq(), r, R: len / 2 + r, grab: g };
  if (touch) addSolid(s);
  return s;
}
function ball(x, y, z, r, color, look = WIRE, detail = r > 0.4 ? 2 : 1) {
  const c = v3(x, y, z), g = color === GRAB;
  c.x += OX; c.y += OY; c.z += OZ;
  stamp(readyShape('ball' + detail, () => new THREE.IcosahedronGeometry(1, detail)), c.x, c.y, c.z, null, r, null, color, look, +g);
  return addSolid({ kind: 2, c, r, R: r, grab: g });
}
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;


/* ================= THE LAND =================
   A Field is a grid of heights. It is drawn and touched with the same triangles, so they always match. */
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const pA = v3(), pB = v3(), pC = v3(), pAB = v3(), pAC = v3(), pAP = v3();
function triangle2(p, ax, ay, az, bx, by, bz, cx, cy, cz) { // squared distance from p to a triangle
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = p.x - ax, apy = p.y - ay, apz = p.z - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  const out = (x, y, z) => x * x + y * y + z * z;
  if (d1 <= 0 && d2 <= 0) return out(apx, apy, apz);
  const bpx = p.x - bx, bpy = p.y - by, bpz = p.z - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return out(bpx, bpy, bpz);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); return out(apx - abx * t, apy - aby * t, apz - abz * t); }
  const cpx = p.x - cx, cpy = p.y - cy, cpz = p.z - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return out(cpx, cpy, cpz);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); return out(apx - acx * t, apy - acy * t, apz - acz * t); }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const t = (d4 - d3) / (d4 - d3 + d5 - d6); return out(bpx - (cx - bx) * t, bpy - (cy - by) * t, bpz - (cz - bz) * t); }
  const k = 1 / (va + vb + vc), v = vb * k, w = vc * k;
  return out(apx - abx * v - acx * w, apy - aby * v - acy * w, apz - abz * v - acz * w);
}
class Field {
  constructor(x0, z0, n, m, step, height) {
    Object.assign(this, { x0, z0, n, m, step }); this.h = new Float32Array((n + 1) * (m + 1)); this.steep = new Uint8Array(n * m);
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) this.h[j * (n + 1) + i] = height(x0 + i * step, z0 + j * step);
    const hard = new Uint8Array(n * m);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = this.get(i, j), b = this.get(i + 1, j), c = this.get(i, j + 1), d = this.get(i + 1, j + 1); if (Math.max(a, b, c, d) - Math.min(a, b, c, d) > step * 0.55) hard[j * n + i] = 1; }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let s = 0; for (let q = Math.max(0, j - 1); q <= Math.min(m - 1, j + 1); q++) for (let p = Math.max(0, i - 1); p <= Math.min(n - 1, i + 1); p++) s |= hard[q * n + p]; this.steep[j * n + i] = s; }
  }
  get(i, j) { return this.h[j * (this.n + 1) + i]; }
  at(x, z) {
    const u = Math.min(this.n - 1e-4, Math.max(0, (x - this.x0) / this.step)), v = Math.min(this.m - 1e-4, Math.max(0, (z - this.z0) / this.step)), i = u | 0, j = v | 0, s = u - i, t = v - j;
    const a = this.get(i, j), d = this.get(i + 1, j + 1);
    if (s > t) { const b = this.get(i + 1, j); this.sx = b - a; this.sz = d - b; } else { const c = this.get(i, j + 1); this.sx = d - c; this.sz = c - a; }
    this.cell = j * this.n + i; this.i = i; this.j = j;
    return a + this.sx * s + this.sz * t;
  }
  // how far p is above (+) or below (-) the surface, never more than 1.9 so a big step can not jump over a cliff
  dist(p) {
    const up = p.y - this.at(p.x, p.z), k = this.step;
    if (!this.steep[this.cell]) return Math.max(-1.9, Math.min(1.9, up * k / Math.sqrt(k * k + this.sx * this.sx + this.sz * this.sz)));
    let best = 3.61; const ci = this.i, cj = this.j;
    for (let j = Math.max(0, cj - 1); j <= Math.min(this.m - 1, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(this.n - 1, ci + 1); i++) {
      const x = this.x0 + i * k, z = this.z0 + j * k, a = this.get(i, j), b = this.get(i + 1, j), c = this.get(i, j + 1), d = this.get(i + 1, j + 1);
      if (p.y - Math.max(a, b, c, d) > 1.9 || Math.min(a, b, c, d) - p.y > 1.9) continue;
      best = Math.min(best, triangle2(p, x, a, z, x + k, b, z, x + k, d, z + k), triangle2(p, x, a, z, x, c, z + k, x + k, d, z + k));
    }
    return Math.sign(up || 1) * Math.sqrt(best);
  }
}
let land = null, roofTop = null, roofLow = null; // the ground, and the two sides of the cave's roof
const TX = 2000; // the training area is far away from the biomes
const inTraining = p => p.x > 1000;
function ground(p) {
  if (!land || p.x > 1000) return p.y;
  let d = land.dist(p);
  if (p.x > 76 && Math.abs(p.z) < 116) { const r = Math.max(roofTop.dist(p), -roofLow.dist(p)); if (r < d) d = r; }
  return d;
}

/* ================= TOUCHING =================
   distance(p) = how far p is from the nearest thing. */
let near = [], nearest = null, gatherId = 0;
function gather(p, reach) {
  near = []; gatherId++;
  const check = s => { if (s.mark === gatherId) return; s.mark = gatherId; const x = s.c.x - p.x, y = s.c.y - p.y, z = s.c.z - p.z, k = reach + s.R; if (x * x + y * y + z * z < k * k) near.push(s); };
  for (let i = Math.floor((p.x - reach) / CELL); i <= Math.floor((p.x + reach) / CELL); i++) for (let j = Math.floor((p.z - reach) / CELL); j <= Math.floor((p.z + reach) / CELL); j++) { const c = cells.get(i * 4096 + j); if (c) for (let k = 0; k < c.length; k++) check(c[k]); }
  for (let i = 0; i < loose.length; i++) check(loose[i]);
}
const tq = v3();
function apart(s, p) {
  const bx = p.x - s.c.x, by = p.y - s.c.y, bz = p.z - s.c.z;
  if (s.kind === 0) {
    tq.set(bx, by, bz).applyQuaternion(s.inv);
    const x = Math.abs(tq.x) - s.hx, y = Math.abs(tq.y) - s.hy, z = Math.abs(tq.z) - s.hz;
    return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0);
  }
  if (s.kind === 1) {
    const ax = p.x - s.a.x, ay = p.y - s.a.y, az = p.z - s.a.z;
    const t = Math.min(1, Math.max(0, (ax * s.d.x + ay * s.d.y + az * s.d.z) / s.dd));
    return Math.hypot(ax - s.d.x * t, ay - s.d.y * t, az - s.d.z * t) - s.r;
  }
  return Math.hypot(bx, by, bz) - s.r;
}
function distance(p) {
  let best = ground(p); nearest = null; // null = the ground itself
  for (const s of near) {
    const lim = best + s.R;
    if (lim > 0 && s.c.distanceToSquared(p) > lim * lim) continue;
    const d = apart(s, p);
    if (d < best) { best = d; nearest = s; }
  }
  return best;
}
// the closest light blue thing your hand can grab
function grabbable(p) {
  let best = FEEL.grabReach, found = null;
  for (const s of near) if (s.grab) { const d = apart(s, p); if (d < best) { best = d; found = s; } }
  return found;
}
const tn = v3();
function normalAt(p, out) {
  const e = 0.002;
  tn.set(p.x + e, p.y, p.z); const x = distance(tn); tn.x = p.x - e; const x2 = distance(tn);
  tn.set(p.x, p.y + e, p.z); const y = distance(tn); tn.y = p.y - e; const y2 = distance(tn);
  tn.set(p.x, p.y, p.z + e); const z = distance(tn); tn.z = p.z - e; const z2 = distance(tn);
  out.set(x - x2, y - y2, z - z2);
  return out.lengthSq() < 1e-12 ? out.set(0, 1, 0) : out.normalize();
}
// moves a ball from `from` by `delta` and stops it at the first thing it hits
const sDir = v3(), sRem = v3(), sN = v3(); let hitThing = null;
function sweep(from, delta, r, slip, out) {
  out.copy(from);
  let d = distance(out) - r, hit = false;
  if (d < 0) out.addScaledVector(normalAt(out, sN), -d);
  sRem.copy(delta);
  for (let pass = 0; pass < 2; pass++) {
    const len = sRem.length();
    if (len < 1e-6) break;
    sDir.copy(sRem).multiplyScalar(1 / len);
    let t = 0, blocked = false;
    for (let i = 0; i < 90 && t < len; i++) {
      d = distance(out) - r;
      if (d < 0.002) { const what = nearest; if (sDir.dot(normalAt(out, sN)) < -0.01) { blocked = hit = true; hitThing = what; break; } }
      const step = Math.min(Math.max(d, 0.004), len - t);
      out.addScaledVector(sDir, step); t += step;
    }
    if (!blocked) break;
    sRem.copy(sDir).multiplyScalar(len - t);
    sRem.addScaledVector(sN, -sRem.dot(sN)).multiplyScalar(slip);
  }
  return hit;
}

/* ================= THE PLAYER ================= */
const player = {
  pos: v3(), yaw: 0, vel: v3(), ready: false, grounded: false,
  health: 100, hurtAgo: 99, gravity: 1, inWater: false, boost: 0, dashes: 0, dashMax: 0, dashTime: 0, dashWait: 0, dashSince: 9, dashKeep: 0,
  headLocal: v3(), head: v3(), lastHead: v3(), lastPos: v3(), history: [],
  hands: [0, 1].map(() => ({ on: false, local: v3(), now: v3(), last: v3(), push: v3(), touching: false, was: false, fresh: true, squeeze: false, since: 9, grip: null, canGrab: false, item: null, hit: null, main: 0, wet: v3() })),
};
const toWorld = (local, out) => out.copy(local).applyAxisAngle(UP, player.yaw).add(player.pos);

function placePlayer(at, faceYaw, headYaw = 0) {
  player.yaw = faceYaw - headYaw;
  player.pos.set(0, 0, 0);
  toWorld(player.headLocal, player.head);
  player.pos.copy(at).sub(player.head);
  player.vel.set(0, 0, 0); player.history.length = 0; player.dashTime = 0;
  player.lastPos.copy(player.pos);
  toWorld(player.headLocal, player.head); player.lastHead.copy(player.head);
  for (const h of player.hands) { h.fresh = true; h.touching = h.was = false; h.grip = null; h.wet.copy(h.local); }
  player.ready = true;
}
function turnPlayer(angle) {
  toWorld(player.headLocal, player.head);
  const keep = player.head.clone();
  player.yaw += angle;
  toWorld(player.headLocal, player.head);
  player.pos.add(keep.sub(player.head));
  player.vel.applyAxisAngle(UP, angle);
  for (const s of player.history) s.v.applyAxisAngle(UP, angle);
  // if you are holding on, you turn around the hand that holds
  const held = player.hands.find(h => h.grip);
  if (held) {
    handNow(held);
    const shift = gripPoint(held).sub(held.now);
    player.pos.add(shift); toWorld(player.headLocal, player.head); gather(player.head, 3.2);
    if (distance(player.head) < FEEL.headSize) { player.pos.sub(shift); for (const h of player.hands) h.grip = null; }
    toWorld(player.headLocal, player.head); player.lastHead.copy(player.head);
  }
  player.lastPos.copy(player.pos);
  for (const h of player.hands) if (h !== held) { h.grip = null; h.fresh = true; h.was = false; }
}

const pc = v3(), pn = v3();
function moveBody(dt) {
  const P = player, vel = P.vel;
  const dashing = P.dashTime > 0; // a dash flies straight, then slows down
  if (dashing) { P.dashTime -= dt; if (P.dashTime <= 0) { P.dashTime = 0; if (vel.length() > P.dashKeep) vel.setLength(P.dashKeep); } }
  else vel.y -= FEEL.gravity * P.gravity * dt;
  if (vel.length() > 16) vel.setLength(16);
  const n = Math.max(1, Math.ceil(vel.length() * dt / 0.05));
  P.grounded = false; P.groundThing = undefined; let slick = false;
  for (let i = 0; i < n; i++) {
    P.pos.addScaledVector(vel, dt / n);
    for (let k = 0; k < 2; k++) for (const part of [0, 1]) {
      const r = part ? FEEL.bodySize : FEEL.headSize;
      toWorld(P.headLocal, pc); if (part) pc.y -= FEEL.bodyDrop;
      const d = distance(pc) - r;
      if (d >= 0) continue;
      const what = nearest;
      normalAt(pc, pn);
      P.pos.addScaledVector(pn, -d);
      const into = vel.dot(pn);
      if (into < 0) vel.addScaledVector(pn, -into);
      if (part && pn.y > 0.5) { P.grounded = true; P.groundThing = what; slick = !!(what && what.slick); }
    }
  }
  if (P.grounded && !dashing) vel.multiplyScalar(Math.exp(-(slick ? FEEL.slideDrag : P.inWater ? 0.6 : FEEL.groundDrag) * dt));
}

const move = v3(), delta = v3(), end = v3(), avg = v3();
let onTouch = () => {}, onGrab = () => {};
const gp = v3();
const gripPoint = h => gp.copy(h.grip.s.c).add(h.grip.off); // moves along with the thing you hold
function handNow(h) {
  toWorld(h.local, h.now);
  delta.copy(h.now).sub(player.head);
  if (delta.length() > FEEL.armLength) h.now.copy(player.head).add(delta.setLength(FEEL.armLength));
}
function moveHands(dt) {
  const P = player;
  toWorld(P.headLocal, P.head);
  for (const h of P.hands) {
    h.push.set(0, 0, 0); h.touching = false;
    h.since = h.squeeze ? h.since + dt : 0;
    if (!h.on) { h.fresh = true; h.was = false; h.grip = null; continue; }
    handNow(h);
    if (P.dashTime > 0 && !h.grip) { sweep(P.head, delta.copy(h.now).sub(P.head), FEEL.handSize, 0, end); h.last.copy(end); h.was = false; continue; } // hands do not brake a dash
    if (h.grip && (!h.squeeze || h.now.distanceTo(gripPoint(h)) > FEEL.grabBreak)) h.grip = null;
    if (h.grip) {
      h.last.copy(gripPoint(h)); h.push.copy(h.last).sub(h.now);
      P.vel.set(0, 0, 0); h.touching = true; h.fresh = false;
      continue;
    }
    if (h.fresh) { // a hand that just appeared starts at the head, so it can never start behind a wall
      sweep(P.head, delta.copy(h.now).sub(P.head), FEEL.handSize, 0, end);
      h.last.copy(end); h.fresh = false;
    }
    if (h.was && !h.hit && sandAt(h.last, sandV)) h.last.addScaledVector(sandV, dt); // the sand carries your hand along
    delta.copy(h.now).sub(h.last); delta.y -= 2 * FEEL.gravity * P.gravity * dt * dt;
    if (sweep(h.last, delta, FEEL.handSize, FEEL.handSlip, end)) {
      h.push.copy(h.was ? h.last : end).sub(h.now);
      h.hitSpeed = P.vel.length() + delta.length() / dt * 0.25;
      P.vel.set(0, 0, 0); h.touching = true; h.hit = hitThing;
    }
  }
  const [L, R] = P.hands;
  const both = (L.touching || L.was) && (R.touching || R.was);
  move.copy(L.push).add(R.push); if (both) move.multiplyScalar(0.5);
  if (L.grip || R.grip) { // a hand that holds on decides where you are
    move.set(0, 0, 0); let n = 0;
    for (const h of P.hands) if (h.grip) { move.add(h.push); n++; }
    move.multiplyScalar(1 / n);
  }

  // the head may not be pushed through things
  delta.copy(P.head).add(move).sub(P.lastHead);
  if (sweep(P.lastHead, delta, FEEL.headSize, FEEL.handSlip, end)) move.copy(end).sub(P.head);
  P.pos.add(move);
  toWorld(P.headLocal, P.head); P.lastHead.copy(P.head);

  for (const h of P.hands) {
    if (!h.on) continue;
    handNow(h);
    if (h.grip) { h.touching = true; continue; }
    if (P.dashTime > 0) h.canGrab = !!grabbable(h.last);
    delta.copy(h.now).sub(h.last);
    if (P.dashTime > 0) {} else if (sweep(h.last, delta, FEEL.handSize, both ? 0 : FEEL.handSlip, end)) { h.last.copy(end); h.touching = true; h.hit = hitThing; }
    else h.last.copy(h.now);
    const thing = grabbable(h.last);
    h.canGrab = !!thing;
    if (thing && h.squeeze && !h.item && h.since < FEEL.grabEarly) {
      h.grip = { s: thing, off: h.last.clone().sub(thing.c) };
      h.touching = h.was = true; P.dashTime = 0; onGrab(P.hands.indexOf(h));
    }
  }

  // remember how fast we moved, and throw the player when they push off
  P.history.push({ v: P.pos.clone().sub(P.lastPos).multiplyScalar(1 / dt), dt });
  P.lastPos.copy(P.pos);
  let total = 0; for (const s of P.history) total += s.dt;
  while (P.history.length > 2 && total - P.history[0].dt > FEEL.pushMemory) total -= P.history.shift().dt;
  avg.set(0, 0, 0); for (const s of P.history) avg.addScaledVector(s.v, s.dt / total);
  if (L.touching || R.touching) {
    const speed = avg.length();
    if (speed > FEEL.minPush) P.vel.copy(avg).setLength(Math.min(speed * FEEL.jumpPower * (1 + P.boost / 2), FEEL.maxJump * (1 + P.boost)));
  }

  P.hands.forEach((h, i) => {
    if (!h.on) return;
    if (h.touching && !h.grip && h.now.distanceTo(h.last) > FEEL.unstick) {
      delta.copy(h.now).sub(P.head);
      if (!sweep(P.head, delta, FEEL.handSize, 0, end)) { h.last.copy(h.now); h.touching = false; }
    }
    if (h.touching && !h.was) onTouch(i, h.hitSpeed || 1, h.hit);
    h.was = h.touching;
  });
}
// swimming: pulling your hands through the water pushes you the other way
const SWIM = { push: 2.6, reach: 0.2, drag: 1.1, top: 5.5 }, sv = v3();
function swim(dt) {
  const P = player;
  for (const h of P.hands) {
    if (!h.on) continue;
    sv.copy(h.local).sub(h.wet).sub(cq0.copy(P.headLocal).sub(P.headWet || P.headLocal)).multiplyScalar(1 / dt); h.wet.copy(h.local);
    if (!waterAt(h.last) || h.touching) continue;
    const speed = Math.min(5, sv.length()); if (speed < 0.25) continue;
    sv.applyAxisAngle(UP, P.yaw).normalize(); const reach = sv.dot(lookWay) > 0.15 ? SWIM.reach : 1; // reaching forward hardly slows you down, pulling back is the strong part
    P.vel.addScaledVector(sv, -speed * speed * SWIM.push * reach * dt);
  }
  (P.headWet = P.headWet || v3()).copy(P.headLocal);
  if (P.inWater) { P.vel.multiplyScalar(Math.exp(-SWIM.drag * dt)); if (P.dashTime <= 0 && P.vel.length() > SWIM.top) P.vel.setLength(SWIM.top); }
}
const cq0 = v3(), sandV = v3();
