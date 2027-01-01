/* ================= THE BIOMES =================
   A 3 by 3 map, every biome is 180 by 180 meters. x grows to the east, z grows to the south.
   To change a biome: height() is the shape of its ground, build() puts things on it. */
const SIZE = 180, HALF = 270, WATER = -0.6;
const noiseHash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
function noise(x, z) { // smooth random bumps from -1 to 1
  const i = Math.floor(x), j = Math.floor(z), s = smooth(0, 1, x - i), t = smooth(0, 1, z - j);
  return mix(mix(noiseHash(i, j), noiseHash(i + 1, j), s), mix(noiseHash(i, j + 1), noiseHash(i + 1, j + 1), s), t) * 2 - 1;
}
let natureSeed = 4242;
const R = () => (natureSeed = (natureSeed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(R() * a.length)];
const toCenter = (x, z, c) => Math.hypot(x - c[0], z - c[1]);

const PONDS = [[-48, 34, 14], [42, -44, 12], [54, 46, 16], [-42, -52, 10]];
const ISLANDS = [[46, -52, 14], [44, 44, 11], [-56, 56, 16]], SHIP = [-22, -12];
const HOLES = [[2, -42, 9], [-32, 46, 8], [46, 34, 10]]; // where you can drop down into the caves
const RIVERS = [0.3, 1.9, 3.6, 5.1];
const SANDS = [[1.5, 0], [-1.5, 0], [0, 1.6], [-1.5, 0], [1.5, 0], [0, -1.6]]; // how each band of desert sand moves
function lavaShape(x, z) { // in volcano numbers: 1 = lava
  const r = Math.hypot(x, z); let m = smooth(17, 15, r);
  if (r > 15 && r < 88) { const a = Math.atan2(z, x); for (const c of RIVERS) { let d = a - c - 0.35 * Math.sin(r * 0.06); d -= Math.round(d / 6.2832) * 6.2832; m = Math.max(m, smooth(4.6, 2.6, Math.abs(d) * r) * smooth(88, 80, r)); } }
  return Math.max(m, smooth(0.2, 0.32, noise(x * 0.035 + 9, z * 0.035)) * smooth(40, 52, r));
}
const chasm = (x, z) => smooth(0.13, 0.055, Math.abs(noise(x * 0.017 + 3.3, z * 0.017 + 8.1))) * smooth(84, 66, Math.max(Math.abs(x), Math.abs(z)));
const BIOMES = {
  swamp: { at: [-1, -1], color: '#a3d633', height: (x, z) => -0.75 + 1.5 * noise(x * 0.05, z * 0.05 + 40) + 0.5 * noise(x * 0.13, z * 0.13), wet: true },
  forest: { at: [0, -1], color: '#1fd15f', height: (x, z) => { const r = Math.hypot(x, z); return mix(2 * noise(x * 0.022, z * 0.022 + 7) + 1, 0.6, smooth(44, 32, r)) + 9 * smooth(20, 3, r); } },
  desert: { at: [1, -1], color: '#ff9f52', height: (x, z) => 2.6 + 2.1 * Math.sin(x * 0.06 + 1.2 * Math.sin(z * 0.025)) + 1.1 * Math.sin(z * 0.05 + x * 0.02) },
  ocean: { at: [-1, 0], color: '#5a63ff', wet: true, height: (x, z) => {
    let h = -15 + 4 * noise(x * 0.025, z * 0.025 + 20) + 1.2 * noise(x * 0.09, z * 0.09);
    h = mix(h, -9, smooth(44, 28, toCenter(x, z, SHIP)));
    for (const i of ISLANDS) h = mix(h, 2.4, smooth(i[2] + 13, i[2] * 0.5, toCenter(x, z, i)));
    return h; } },
  plains: { at: [0, 0], color: '#4dffa0', height: (x, z) => {
    let h = 1.1 + 1.7 * noise(x * 0.02, z * 0.02) + 0.4 * noise(x * 0.07, z * 0.07);
    for (const p of PONDS) { const d = toCenter(x, z, p); h = mix(h, 0.1, smooth(p[2] + 14, p[2] + 3, d)); h = mix(h, -3.6, smooth(p[2], p[2] * 0.45, d)); }
    return mix(h, 0, smooth(26, 13, Math.hypot(x, z))); } },
  caves: { at: [1, 0], color: '#c65bff', height: (x, z) => 1 + 2 * noise(x * 0.03, z * 0.03 + 11) },
  beach: { at: [-1, 1], color: '#ffd07a', wet: true, height: (x, z) => -5 + 8.2 * smooth(-90, 10, z + 10 * noise(x * 0.03, 5)) + 0.7 * noise(x * 0.05, z * 0.05) },
  mountains: { at: [0, 1], color: '#9a8cff', height: (x, z) => mix(3 + 36 * Math.pow(1 - Math.abs(noise(x * 0.021 + 1.7, z * 0.021)), 2.4) * smooth(95, 60, Math.max(Math.abs(x), Math.abs(z))) + 3.4 * noise(x * 0.07, z * 0.07), -26 + 2 * noise(x * 0.06, z * 0.06), chasm(x, z)) },
  volcano: { at: [1, 1], color: '#ff4f4f', height: (x, z) => { const r = Math.hypot(x, z); let h = 1.5 + 50 * Math.pow(Math.max(0, 1 - r / 80), 1.3) + 1.8 * noise(x * 0.06, z * 0.06); h = mix(h, 33, smooth(21, 17, r)); return h - 1.1 * lavaShape(x, z); } },
};
const MAP = [[], [], []];
for (const k in BIOMES) { const b = BIOMES[k]; b.name = k; b.x = b.at[0] * SIZE; b.z = b.at[1] * SIZE; MAP[b.at[1] + 1][b.at[0] + 1] = b; }
const wobble = a => 7 * Math.sin(a * 0.045) + 4 * Math.sin(a * 0.11 + 2);
const wx = [0, 0, 0], wz = [0, 0, 0];
function weigh(x, z) { // how much of each biome is at this spot (borders blend)
  wx[2] = smooth(-13, 13, x - 90 + wobble(z)); wx[0] = smooth(-13, 13, -x - 90 + wobble(z + 50)); wx[1] = 1 - wx[0] - wx[2];
  wz[2] = smooth(-13, 13, z - 90 + wobble(x + 20)); wz[0] = smooth(-13, 13, -z - 90 + wobble(x + 90)); wz[1] = 1 - wz[0] - wz[2];
}
const weightOf = (b, x, z) => { weigh(x, z); return wx[b.at[0] + 1] * wz[b.at[1] + 1]; };
function biomeAt(x, z) { weigh(x, z); return MAP[wz[0] > 0.5 ? 0 : wz[2] > 0.5 ? 2 : 1][wx[0] > 0.5 ? 0 : wx[2] > 0.5 ? 2 : 1]; }
const isWet = (x, z) => { weigh(x, z); return wx[0] > 0.04 || PONDS.some(p => toCenter(x, z, p) < p[2] + 2); };
const waterAt = p => p.y < WATER && p.x < 1000 && !!land && isWet(p.x, p.z);
function surface(x, z) { // the top of the world, before the caves are dug out
  weigh(x, z); const a = [...wx], b = [...wz]; let h = 0;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const w = a[i] * b[j]; if (w > 0) h += w * MAP[j][i].height(x - (i - 1) * SIZE, z - (j - 1) * SIZE); }
  return h + 30 * smooth(257, 269, Math.max(Math.abs(x), Math.abs(z)));
}
function dug(x, z) { // the real ground: the caves are about 30 meters deep, with a ramp going in from the plains
  const top = surface(x, z), w = weightOf(BIOMES.caves, x, z); if (w <= 0) return top;
  const deep = -29 + 3 * noise(x * 0.06, z * 0.06 + 3), slope = smooth(11, 7, Math.abs(z)) * (x < 156 ? 1 : 0);
  return top + (deep - top) * mix(w, Math.min(1, Math.max(0, (x - 90) / 66)), slope) * smooth(269, 262, Math.max(Math.abs(x), Math.abs(z)));
}
function roofUnder(x, z) {
  const w = weightOf(BIOMES.caves, x, z), top = surface(x, z); let open = 1;
  for (const h of HOLES) open = Math.min(open, smooth(h[2], h[2] + 7, toCenter(x - BIOMES.caves.x, z, h)));
  open = Math.min(open, smooth(0, 6, Math.hypot(Math.max(0, Math.abs(x - 100) - 18), Math.max(0, Math.abs(z) - 8))));
  return top - Math.min(4.6 + 1.6 * noise(x * 0.08, z * 0.08), w * 40) * open + 0.8 * (1 - open);
}
land = new Field(-HALF, -HALF, HALF, HALF, 2, dug);
roofTop = new Field(76, -116, 97, 116, 2, surface); roofLow = new Field(76, -116, 97, 116, 2, roofUnder);
const lavaMap = new Field(-HALF, -HALF, HALF, HALF, 2, (x, z) => { const w = weightOf(BIOMES.volcano, x, z); return w > 0.5 ? lavaShape(x - SIZE, z - SIZE) * smooth(0.6, 0.85, w) : 0; });
const H = (x, z) => land.at(x, z);
const inLava = p => p.x < 1000 && p.x > 60 && p.z > 60 && lavaMap.at(p.x, p.z) > 0.5 && p.y - H(p.x, p.z) < 0.3;
function sandAt(p, out) {
  if (p.x > 1000 || p.x < 80 || p.z > -80 || p.x > 256 || p.z < -256 || weightOf(BIOMES.desert, p.x, p.z) < 0.6) return false;
  const s = SANDS[Math.min(5, Math.max(0, Math.floor((p.z + HALF) / 30)))]; out.set(s[0], 0, s[1]); return true;
}
const inCave = p => p.x > 92 && p.x < 1000 && Math.abs(p.z) < 104 && p.y < surface(p.x, p.z) - 3 && weightOf(BIOMES.caves, p.x, p.z) > 0.4;
const pulls = []; // big crystals that change gravity: where, how far, how strong
function gravityAt(p) {
  if (!inCave(p)) return 1;
  let g = 0.62; for (const c of pulls) { const k = smooth(c.r, c.r * 0.5, c.p.distanceTo(p)); if (k > 0) g = mix(g, c.g, k); } return g;
}

/* ---- drawing the land ---- */
const landPaint = new THREE.ShaderMaterial({
  uniforms: { time: clock, ...FOG }, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 tint; attribute vec2 flow; varying vec3 vP, vC; varying float vL; varying vec2 vF;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vC = tint.rgb; vL = tint.a; vF = flow; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float time; uniform vec3 fogColor; uniform vec2 fogRange; varying vec3 vP, vC; varying float vL; varying vec2 vF;
    float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    float bumps(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec3 N = normalize(cross(dFdx(vP), dFdy(vP))); N *= sign(N.y + 0.0001); float far = length(cameraPosition - vP);
      float light = 0.4 + 0.75 * max(dot(N, normalize(vec3(0.5, 0.75, 0.35))), 0.0);
      vec3 c = (vec3(0.018, 0.026, 0.065) + vC * 0.34) * light * (0.75 + 0.5 * bumps(vP.xz * 0.35));
      float w = fwidth(vP.y), q = abs(fract(vP.y) - 0.5);                            // glowing height lines, like a map
      c += vC * (1.0 - smoothstep(w * 0.8, w * 2.0 + 0.002, q)) * 0.5 * (1.0 - smoothstep(0.08, 0.35, w)) * (1.0 - smoothstep(256.0, 261.0, max(abs(vP.x), abs(vP.z))));
      float close = 1.0 - smoothstep(10.0, 34.0, far);                                     // little glowing specks near you
      if (close > 0.0) { vec2 g = vP.xz * 2.4, i = floor(g), o = vec2(hash(i), hash(i + 7.7)) * 0.6 + 0.2; float d = length(fract(g) - o), b = hash(i + 3.1);
        c += vC * (1.0 - smoothstep(0.03, 0.065, d)) * step(0.55, b) * (0.5 + 0.4 * sin(time * 1.5 + b * 40.0)) * close * max(N.y, 0.0); }
      float move = length(vF);
      if (move > 0.3) { vec2 d = vF / move; float s = fract(dot(vP.xz, d) * 0.16 - time * move * 0.16 + 0.10 * sin(dot(vP.xz, vec2(-d.y, d.x)) * 0.8) + 0.25 * bumps(vP.xz * 0.12)); // sand waves that roll the way they carry you
        c += vC * smoothstep(0.55, 0.96, s) * (1.0 - smoothstep(0.96, 1.0, s)) * 0.3 * (1.0 - smoothstep(25.0, 90.0, far)) * smoothstep(1.2, 1.45, move); }
      if (vL > 0.02) { float n = bumps(vP.xz * 0.45 + vec2(time * 0.12, -time * 0.07)) * 0.6 + bumps(vP.xz * 1.3 - time * 0.15) * 0.4;
        vec3 hot = mix(vec3(0.85, 0.10, 0.02), vec3(1.0, 0.78, 0.22), smoothstep(0.45, 0.8, n)); float l = smoothstep(0.44, 0.52, vL);
        c = mix(c + vec3(1.0, 0.25, 0.05) * smoothstep(0.0, 0.5, vL) * 0.5, hot, l); }
      gl_FragColor = vec4(mix(c, fogColor, smoothstep(fogRange.x, fogRange.y, far)), 1.0); }`,
});
const natureShow = []; // pieces of the world that are hidden when they are far away
function addNature(mesh) { mesh.geometry.computeBoundingSphere(); mesh.matrixAutoUpdate = false; natureShow.push({ mesh, c: mesh.geometry.boundingSphere.center, r: mesh.geometry.boundingSphere.radius }); natureGroup.add(mesh); return mesh; }
const tintAt = (() => { const t = {}; for (const k in BIOMES) t[k] = rgb(BIOMES[k].color); return (x, z, out) => { weigh(x, z); out[0] = out[1] = out[2] = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const w = wx[i] * wz[j]; if (w > 0) { const c = t[MAP[j][i].name]; for (let k = 0; k < 3; k++) out[k] += c[k] * w; } } }; })();
function drawField(f, i0, j0, n, m, keep, shade = 1) {
  const pos = new Float32Array((n + 1) * (m + 1) * 3), tint = new Uint8Array((n + 1) * (m + 1) * 4), flow = new Float32Array((n + 1) * (m + 1) * 2), ids = [], c = [0, 0, 0], s = v3(), p = v3();
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const k = j * (n + 1) + i, x = f.x0 + (i0 + i) * f.step, z = f.z0 + (j0 + j) * f.step, y = f === roofLow ? Math.min(f.get(i0 + i, j0 + j), roofTop.get(i0 + i, j0 + j)) : f.get(i0 + i, j0 + j);
    pos.set([x, y, z], k * 3); tintAt(x, z, c);
    const l = f === land ? lavaMap.get(i0 + i, j0 + j) : 0; tint.set([c[0] * 255 * shade, c[1] * 255 * shade, c[2] * 255 * shade, l * 255], k * 4);
    if (f === land && sandAt(p.set(x, y, z), s)) flow.set([s.x, s.z], k * 2);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (keep && !keep(i0 + i, j0 + j)) continue; const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; ids.push(a, e, b, a, d, e); }
  if (!ids.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tint', new THREE.BufferAttribute(tint, 4, true)); g.setAttribute('flow', new THREE.BufferAttribute(flow, 2)); g.setIndex(ids);
  addNature(new THREE.Mesh(g, landPaint));
}
for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) drawField(land, i * 45, j * 45, 45, 45);
{ const solid = (i, j) => { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (roofTop.get(i + a, j + b) - roofLow.get(i + a, j + b) > 0.02) return true; return false; };
  for (const f of [roofTop, roofLow]) for (const [i, n] of [[0, 48], [48, 49]]) for (const j of [0, 58]) drawField(f, i, j, n, 58, solid, f === roofTop ? 0.8 : 0.7); }
{ // the water
  const pos = [], s = 6, deep = (x, z) => isWet(x, z) && H(x, z) < WATER + 0.5;
  for (let z = -HALF; z < HALF; z += s) for (let x = -HALF; x < 90; x += s) if (deep(x, z) || deep(x + s, z) || deep(x, z + s) || deep(x + s, z + s) || deep(x + s / 2, z + s / 2)) pos.push(x, WATER, z, x, WATER, z + s, x + s, WATER, z + s, x, WATER, z, x + s, WATER, z + s, x + s, WATER, z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { time: clock, ...FOG }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; uniform vec3 fogColor; uniform vec2 fogRange; varying vec3 vP; void main() {
      vec3 E = cameraPosition - vP; float far = length(E), f = abs(E.y) / far; vec2 p = vP.xz;
      float a = sin(p.x * 0.55 + time * 0.9 + 2.0 * sin(p.y * 0.23 + time * 0.3)) + sin(p.y * 0.7 - time * 0.7 + 1.7 * sin(p.x * 0.31));
      float line = (1.0 - smoothstep(0.02, 0.14, abs(a))) * (1.0 - smoothstep(20.0, 90.0, far));
      vec3 c = mix(vec3(0.16, 0.20, 0.62), vec3(0.03, 0.09, 0.34), f) + vec3(0.45, 0.42, 1.0) * line * 0.45;
      gl_FragColor = vec4(mix(c, fogColor, smoothstep(fogRange.x, fogRange.y, far)), mix(0.86, 0.5, f)); }` }));
  m.frustumCulled = false; m.renderOrder = 2; natureGroup.add(m);
}

/* ---- putting things on the land ---- */
const buckets = new Map();
let HERE = BIOMES.plains;
function at(x, z, build, y) { // build something standing on the ground at x, z of this biome
  OX = HERE.x + x; OZ = HERE.z + z; OY = y === undefined ? H(OX, OZ) : y;
  const k = Math.floor(OX / 90) + ',' + Math.floor(OZ / 90); if (!buckets.has(k)) buckets.set(k, newMesh()); into = buckets.get(k);
  build(); OX = OY = OZ = 0;
}
const orbSpots = [];
const orbAt = (kind, x, y, z, more) => { orbSpots.push({ p: v3(x + OX, y + OY, z + OZ), kind, biome: HERE, ...more }); return orbSpots[orbSpots.length - 1]; };
const orbKind = () => { let r = R(); for (const k in HERE.orbs) if ((r -= HERE.orbs[k]) < 0) return k; return Object.keys(HERE.orbs)[0]; };
let used = [];
// tries random spots: n things, at least `gap` apart
function scatter(n, gap, build, ok = () => true, y) {
  for (let tries = 0, made = 0; tries < n * 30 && made < n; tries++) {
    const x = R() * 176 - 88, z = R() * 176 - 88, X = HERE.x + x, Z = HERE.z + z;
    if (weightOf(HERE, X, Z) < 0.75 || used.some(u => Math.hypot(u[0] - x, u[1] - z) < Math.max(gap, u[2])) || !ok(x, z, H(X, Z))) continue;
    used.push([x, z, gap]); made++; at(x, z, () => build(x, z, OY), y);
  }
}
const LEAN = a => v3(Math.cos(a), 0, Math.sin(a));
const rock = (x, y, z, r, c) => ball(x, y, z, r, c, LEAF, r > 2.4 ? 2 : 1);
const vine = (x, z, top, low) => { bar(v3(x, low, z), v3(x, top, z), 0.04, GRAB); for (let y = low + 0.2; y < top; y += 1.3) ball(x, y, z, 0.085, GRAB, WIRE, 0); };
function wood(h, r, bark, leaves, big = 1) { // a tree with branches you can jump between
  const lean = LEAN(R() * 6.3).multiplyScalar(R() * 0.8), tip = lean.clone().setY(h); bar(v3(0, -0.6, 0), tip, r, bark, SOFT);
  let a = R() * 6.3;
  for (let y = 2.2; y < h - 1; y += 1.5) { a += 2.3; const o = lean.clone().multiplyScalar(y / h).setY(y), e = o.clone().addScaledVector(LEAN(a), 1.7 + R() * 1.2).setY(y + 0.5); bar(o, e, 0.13, bark, SOFT); if (R() < 0.3) ball(e.x, e.y + 0.2, e.z, 0.7 * big, pick(leaves), LEAF, 1); }
  ball(tip.x, h + 0.6, tip.z, 1.9 * big, pick(leaves), LEAF, 1);
  for (let i = 0; i < 4; i++) { const e = LEAN(a + i * 1.57).multiplyScalar(1.6 * big); ball(tip.x + e.x, h - 0.1 + R() * 0.8, tip.z + e.z, (1.1 + R() * 0.4) * big, pick(leaves), LEAF, 1); }
  return tip;
}
const notes = [0, 2, 4, 7, 9];
function crystal(base, way, len, r, color) { // big crystals have low notes, small ones high notes
  const d = way.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, d), put = (g, t) => { g = g.toNonIndexed(); g.computeVertexNormals(); draw(g, new THREE.Matrix4().compose(base.clone().addScaledVector(d, t), q, ONE), color, GLASS); };
  put(new THREE.CylinderGeometry(r * 0.82, r, len * 0.76, 6), len * 0.38); put(new THREE.ConeGeometry(r * 0.82, len * 0.24, 6), len * 0.88);
  const a = base.clone(), e = d.clone().multiplyScalar(len - r * 0.9), c = a.clone().addScaledVector(e, 0.5); for (const v of [a, c]) v.add(v3(OX, OY, OZ));
  const size = Math.min(1, Math.max(0, Math.log(r / 0.07) / Math.log(3.2 / 0.07))), step = Math.round((1 - size) * 22);
  addSolid({ kind: 1, c, a, d: e, dd: e.lengthSq(), r: r * 0.86, R: len / 2 + r, grab: false, note: 110 * Math.pow(2, Math.floor(step / 5) + notes[step % 5] / 12) });
}
function trail(n) { // a little line of orbs over the ground
  for (let t = 0; t < n; t++) {
    let x = R() * 168 - 84, z = R() * 168 - 84, a = R() * 6.3; const kind = orbKind();
    for (let i = 0; i < 4; i++) { const X = HERE.x + x, Z = HERE.z + z, h = H(X, Z); if (weightOf(HERE, X, Z) > 0.7) { OX = HERE.x; OZ = HERE.z; OY = h; orbAt(kind, x, h < WATER && isWet(X, Z) ? 0.8 + R() * Math.max(0, WATER - h - 1.4) : 0.8 + 0.5 * (i % 2), z); OX = OY = OZ = 0; } a += R() - 0.5; x += Math.cos(a) * 2.4; z += Math.sin(a) * 2.4; }
  }
}
const grassSpots = [];
function grass(n, color, tall, ok = () => true) { for (let i = 0; i < n * 2 && n > 0; i++) { const x = HERE.x + R() * 180 - 90, z = HERE.z + R() * 180 - 90, h = H(x, z); if (weightOf(HERE, x, z) < 0.5 || land.steep[land.cell] || Math.hypot(x, z) < 8 || !ok(x - HERE.x, z - HERE.z, h)) continue; n--; grassSpots.push({ x, y: h - 0.05, z, s: tall * (0.6 + R() * 0.8), a: R() * 6.3, color, biome: HERE }); } }

/* ---- home ---- */
const HOME = { r: 5.4 };
function buildHome() {
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4, p = LEAN(a).multiplyScalar(HOME.r), n = LEAN(a + Math.PI / 4).multiplyScalar(HOME.r);
    bar(p.clone().setY(-0.3), p.clone().setY(3.1), 0.13, '#ffb3f0', SOFT); bar(p.clone().setY(3.1), n.clone().setY(3.1), 0.1, '#ffd98a', TUBE); bar(p.clone().setY(3.1), v3(0, 5.2, 0), 0.08, '#ffd98a', TUBE);
    const m = a + Math.PI / 8, tilt = Math.atan2(2.1, 5.0), q = new THREE.Quaternion().setFromAxisAngle(UP, -m + Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), tilt));
    for (const [d, w] of [[3.9, 3.5], [2.2, 2.1], [0.9, 1.1]]) { const c = LEAN(m).multiplyScalar(d); box(c.x, 5.2 - d * 0.42, c.z, w, 0.12, 1.75, '#c56bff', { q, look: LEAF }); }
  }
  ball(0, 5.5, 0, 0.45, '#ffd98a', LEAF, 1); orbAt('yellow', 0, 6.4, 0);
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.3; if (Math.abs(Math.sin(a) - 1) > 0.1) orbAt('yellow', Math.cos(a) * 11, 0.8, Math.sin(a) * 11); }
}

/* ---- every biome ---- */
BIOMES.plains.orbs = { yellow: 0.8, green: 0.2 };
BIOMES.plains.build = () => {
  used = [[0, 0, 18], ...PONDS.map(p => [p[0], p[1], p[2] + 3])];
  at(0, 0, buildHome, 0);
  scatter(16, 17, () => { const t = wood(5 + R() * 3, 0.3, '#ff9be0', ['#ff6fc8', '#ff9be0', '#c98bff']); orbAt('green', t.x, t.y + 3.1, t.z); });
  scatter(20, 8, () => { const r = 0.7 + R() * 1.3; rock(0, r * 0.35, 0, r, '#7fb8a0'); if (r > 1.2) orbAt('yellow', 0, r * 1.35 + 0.5, 0); });
  for (let k = 0; k < 3; k++) scatter(1, 20, () => { const a = R() * 3.1; for (let i = 0; i <= 8; i++) { const t = i / 8 * 3.14, p = LEAN(a).multiplyScalar(Math.cos(t) * 5); rock(p.x, Math.sin(t) * 5.2, p.z, 1.15, '#7fb8a0'); } orbAt('green', 0, 7, 0); orbAt('green', 0, 2, 0); }); // stone arches
  PONDS.forEach(([x, z, r]) => { for (let i = 0; i < 12; i++) { const a = i * 0.52 + R() * 0.3; at(x + Math.cos(a) * r * 0.92, z + Math.sin(a) * r * 0.92, () => { for (let k = 0; k < 2; k++) bar(v3(R() * 0.6, -0.2, R() * 0.6), v3(R() * 0.8, 1.2 + R(), R() * 0.8), 0.03, '#9dff6b', TUBE, false); }); } at(x, z, () => { for (let i = 0; i < 4; i++) orbAt('green', Math.cos(i * 1.57) * 2, 1, Math.sin(i * 1.57) * 2); }); });
  trail(20); grass(900, '#4dffa0', 0.5); grass(120, '#ff8ad4', 0.7);
};
BIOMES.forest.orbs = { yellow: 0.35, green: 0.45, blue: 0.2 };
BIOMES.forest.build = () => {
  used = [[0, 0, 36]];
  const greens = ['#1fd15f', '#0fa86a', '#7be34a'];
  scatter(95, 9.5, () => { const h = 8 + R() * 8, t = wood(h, 0.42, '#8a6bff', greens, 1.15); if (R() < 0.5) orbAt(orbKind(), t.x, h + 3.4, t.z); if (R() < 0.45) { const a = R() * 6.3; vine(Math.cos(a) * 1.5, Math.sin(a) * 1.5, h - 0.6, 1.2); } });
  scatter(14, 5, () => { const a = R() * 6.3, d = LEAN(a).multiplyScalar(3.4); bar(d.clone().setY(0.5), d.clone().negate().setY(1.1), 0.5, '#6d54d6', SOFT); orbAt(orbKind(), 0, 1.9, 0); }); // fallen trunks
  scatter(22, 4, () => { const h = 0.9 + R() * 2.2; bar(v3(0, -0.2, 0), v3(0, h, 0), 0.14, '#ffe0f4', SOFT); ball(0, h + 0.1, 0, 0.45 + h * 0.16, pick(['#ff6f91', '#ffb04d']), LEAF, 1); }); // mushrooms
  // the hill of rocks in the clearing
  at(0, 0, () => {
    const c = ['#7a8fb8', '#8f86c9', '#6fa39b'];
    for (const [y, r] of [[3, 6.6], [8.5, 4.9], [13, 3.4], [16.4, 2.3]]) rock(0, y - 9, 0, r, c[0]);
    for (let i = 0; i < 64; i++) { const t = i / 64, a = i * 2.4, d = (1 - t) * 14 + 2.1, y = -8.5 + 18 * Math.pow(t, 0.85); rock(Math.cos(a) * d, y + (1 - t) * 1.5, Math.sin(a) * d, 2.3 - 1.3 * t, c[i % 3]); if (i % 7 === 3) orbAt(t > 0.5 ? 'blue' : 'green', Math.cos(a) * (d + 0.4), y + 4.4 - 1.6 * t, Math.sin(a) * (d + 0.4)); }
    for (let i = 0; i < 6; i++) { if (i === 2) continue; const a = i * 1.047; bar(v3(Math.cos(a) * 1.25, 8.4, Math.sin(a) * 1.25), v3(Math.cos(a) * 0.95, 11.2, Math.sin(a) * 0.95), 0.5, c[i % 3], SOFT); }
    orbAt('white', 0, 10.2, 0);
  }, H(HERE.x, HERE.z));
  trail(18); grass(700, '#1fd15f', 0.55);
};
BIOMES.desert.orbs = { green: 0.3, blue: 0.45, red: 0.25 };
BIOMES.desert.build = () => {
  used = [[40, -35, 16], [-45, 40, 14]];
  scatter(26, 11, () => { const h = 2.4 + R() * 3; bar(v3(0, -0.3, 0), v3(0, h, 0), 0.32, '#58e06a', SOFT); for (const s of [-1, 1]) if (R() < 0.75) { const d = LEAN(R() * 6.3).multiplyScalar(0.95), y = 1 + R() * (h - 2); bar(v3(0, y, 0), d.clone().setY(y + 0.2), 0.2, '#58e06a', SOFT); bar(d.clone().setY(y + 0.2), d.clone().setY(y + 1.2), 0.2, '#58e06a', SOFT); } ball(0, h + 0.35, 0, 0.18, '#ff5ec4', LEAF, 1); if (R() < 0.4) orbAt(orbKind(), 0, h + 1, 0); });
  scatter(20, 9, () => { const r = 0.8 + R() * 1.8; rock(0, r * 0.3, 0, r, '#d9784f'); if (R() < 0.5) orbAt(orbKind(), 0, r * 1.3 + 0.6, 0); });
  // the tall needle: small holds far apart, white orb on top
  at(40, -35, () => { const c = ['#d9784f', '#ff9f52']; for (let i = 0; i < 7; i++) rock(Math.sin(i * 2) * 0.4, 1 + i * 2.1, Math.cos(i * 2) * 0.4, 2.1 - i * 0.14, c[i % 2]); rock(0, 16.2, 0, 2.7, c[0]);
    for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.16, y = 1.6 + i * 1.75, d = i > 6 ? 2.75 : 2.35 - i * 0.1; ball(Math.cos(a) * d, y, Math.sin(a) * d, 0.13, GRAB); } orbAt('white', 0, 19.6, 0); for (let i = 0; i < 3; i++) orbAt('red', Math.cos(i * 2.1) * 1.3, 19.4, Math.sin(i * 2.1) * 1.3); });
  // old stones in a ring
  at(-45, 40, () => { for (let i = 0; i < 9; i++) { const a = i * 0.698, h = 3 + (i * 7 % 4); box(Math.cos(a) * 8, h / 2 - 0.4, Math.sin(a) * 8, 1.5, h, 1, '#ffb27a', { ry: -a, look: LEAF }); if (i % 2) orbAt('blue', Math.cos(a) * 8, h + 0.3, Math.sin(a) * 8); } for (let i = 0; i < 4; i++) orbAt('red', Math.cos(i * 1.57), 1, Math.sin(i * 1.57)); });
  trail(18);
};
BIOMES.swamp.orbs = { green: 0.45, blue: 0.4, red: 0.15 };
BIOMES.swamp.build = () => {
  used = [[30, -25, 14]];
  const moss = ['#a3d633', '#5f9e2e', '#d0e84a'];
  scatter(44, 12, () => { const h = 6 + R() * 4, n = 5, a0 = R() * 6.3; for (let i = 0; i < n; i++) { const d = LEAN(a0 + i * 6.283 / n); bar(v3(0, 2.6, 0), d.clone().multiplyScalar(1.5).setY(1.9), 0.17, '#b08bd9', SOFT); bar(d.clone().multiplyScalar(1.5).setY(1.9), d.clone().multiplyScalar(2.5).setY(-1.2), 0.17, '#b08bd9', SOFT); } bar(v3(0, 2.4, 0), v3(0, h, 0), 0.4, '#b08bd9', SOFT);
    for (let i = 0; i < 4; i++) { const d = LEAN(a0 + i * 1.57).multiplyScalar(2.3); bar(v3(0, h - 1.2, 0), d.clone().setY(h - 0.4), 0.14, '#b08bd9', SOFT); ball(d.x, h, d.z, 1.3, pick(moss), LEAF, 1); if (i < 2 && R() < 0.6) vine(d.x * 1.15, d.z * 1.15, h - 1, 0.6); } ball(0, h + 0.7, 0, 1.7, pick(moss), LEAF, 1); if (R() < 0.6) orbAt(orbKind(), 0, h + 3, 0); });
  scatter(70, 3.4, () => { const r = 0.7 + R() * 0.7; draw(new THREE.CylinderGeometry(r, r * 0.9, 0.12, 9).toNonIndexed(), new THREE.Matrix4().makeTranslation(0, 0, 0), pick(['#6bff5e', '#b6ff4a']), LEAF); addSolid({ kind: 0, c: v3(OX, OY, OZ), inv: new THREE.Quaternion(), hx: r * 0.85, hy: 0.06, hz: r * 0.85, R: r * 1.3, slick: false, grab: false }); if (R() < 0.35) orbAt(orbKind(), 0, 0.7, 0); }, (x, z, h) => h < WATER - 0.35, WATER + 0.04); // lily pads
  scatter(26, 5, () => { const h = 1.4 + R() * 3.4; bar(v3(0, -0.6, 0), v3(0, h, 0), 0.2, '#f5d9ff', SOFT); ball(0, h + 0.15, 0, 0.7 + h * 0.18, pick(['#ff5ecb', '#8f6bff', '#ff9d4d']), LEAF, 1); if (R() < 0.4) orbAt(orbKind(), 0, h + 2, 0); }); // giant mushrooms
  // the hollow tree: the only way in is over the top
  at(30, -25, () => { for (let i = 0; i < 12; i++) { const a = i * 0.5236; bar(v3(Math.cos(a) * 2.5, -1.5, Math.sin(a) * 2.5), v3(Math.cos(a) * 2.2, 9 + (i % 3) * 0.5, Math.sin(a) * 2.2), 0.72, i % 2 ? '#a07bd0' : '#8a66bd', SOFT); } for (let i = 0; i < 7; i++) { const a = i * 0.9; bar(v3(Math.cos(a) * 2.6, 2.2 + i * 1.05, Math.sin(a) * 2.6), v3(Math.cos(a) * 4.9, 2.7 + i * 1.05, Math.sin(a) * 4.9), 0.2, '#b08bd9', SOFT); } vine(1.25, 0, 9.4, 0.7); orbAt('white', -0.4, 0.9, 0); orbAt('red', 0, 11, 0); });
  trail(16); grass(600, '#a3d633', 0.8, (x, z, h) => h > WATER - 0.3);
};
BIOMES.ocean.orbs = { green: 0.35, blue: 0.5, red: 0.15 };
let chest = null;
BIOMES.ocean.build = () => {
  used = [[SHIP[0], SHIP[1], 32], ...ISLANDS.map(i => [i[0], i[1], i[2]])];
  const reds = ['#ff4f8b', '#ff8a3d', '#ffd23d', '#b04dff', '#7dff5a', '#ff5ef0'], deep = (x, z, h) => h < -5;
  scatter(60, 6, () => { const c = pick(reds), n = 5 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { const d = LEAN(i * 6.283 / n + R()), a = d.clone().multiplyScalar(0.2).setY(-0.3), b = d.clone().multiplyScalar(0.7 + R() * 0.8).setY(1.2 + R() * 1.8), e = b.clone().addScaledVector(LEAN(R() * 6.3), 0.7).setY(b.y + 0.7 + R()); bar(a, b, 0.13, c, TUBE); bar(b, e, 0.09, c, TUBE); ball(e.x, e.y, e.z, 0.16, '#fff0c8', TUBE, 1); } }, deep); // branching coral
  scatter(34, 5, () => { const r = 0.7 + R() * 1.6; ball(0, r * 0.3, 0, r, pick(reds), WIRE, 2); if (R() < 0.3) orbAt(orbKind(), 0, r * 1.3 + 0.5, 0); }, deep); // round coral
  scatter(26, 5, () => { const c = pick(reds), q = R() * 3; for (let i = 0; i < 3; i++) box(0, 1 + i * 0.9, 0, 2.6 - i * 0.5, 0.8, 0.12, c, { ry: q + i * 0.25 }); }, deep); // fan coral
  scatter(20, 6, () => { const h = WATER - OY - 1; if (h > 3) vine(0, 0, h, 0.2); }, deep); // kelp you can grab
  scatter(9, 14, () => { const a = R() * 3.1; for (let i = 0; i <= 8; i++) { const t = i / 8 * 3.14, p = LEAN(a).multiplyScalar(Math.cos(t) * 4.6); rock(p.x, Math.sin(t) * 5, p.z, 1.1, '#7d74d9'); } for (let i = 0; i < 3; i++) orbAt(orbKind(), (i - 1) * 0.9, 2.4, 0); }, deep); // arches to swim through
  scatter(12, 9, () => { const top = WATER - OY + 1.5 + R() * 3; for (let y = 0; y < top; y += 1.9) rock(R() * 0.5, y, R() * 0.5, 1.9 - y / top * 0.7, '#8b86c9'); orbAt(orbKind(), 0, top + 1.4, 0); }, deep); // rocks that stick out of the sea
  ISLANDS.forEach(([x, z, r]) => { for (let i = 0; i < 4; i++) at(x + Math.cos(i * 1.7) * r * 0.4, z + Math.sin(i * 1.7) * r * 0.4, palm); at(x, z, () => { for (let i = 0; i < 5; i++) orbAt('blue', Math.cos(i * 1.26) * 2, 0.9, Math.sin(i * 1.26) * 2); }); });
  at(SHIP[0], SHIP[1], buildShip, -9.3);
  trail(26);
};
function palm() {
  let p = v3(0, -0.4, 0); const d = LEAN(R() * 6.3), h = 6 + R() * 2.5;
  for (let i = 1; i <= 5; i++) { const t = i / 5, n = d.clone().multiplyScalar(t * t * 2.2).setY(h * t); bar(p, n, 0.24 - t * 0.07, '#ffb27a', SOFT); p = n; }
  for (let i = 0; i < 7; i++) { const a = i * 0.9, q = new THREE.Quaternion().setFromAxisAngle(UP, -a).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), -0.32)), e = LEAN(a).multiplyScalar(1.4); box(p.x + e.x, p.y - 0.25, p.z + e.z, 2.8, 0.08, 0.6, i % 2 ? '#3dff8f' : '#1fd15f', { q, look: LEAF }); }
  orbAt(orbKind(), p.x, p.y + 0.8, p.z);
}
// the broken ship. Its bottom front has a closed room, and one way in that is easy to miss
const WOOD = { look: LEAF };
function buildShip() {
  const woodA = '#ff9a5c', woodB = '#c9744a', wide = x => 5 * (x > 2 ? 1 - Math.pow((x - 2) / 20, 2) * 0.93 : x < -12 ? 1 - (-12 - x) * 0.022 : 1), lv = [[0.2, 0.3], [2.2, 0.74], [4.6, 0.93], [7, 1], [9.2, 1.03]];
  const P3 = (x, j, s) => v3(x, lv[j][0], s * wide(x) * lv[j][1]);
  const board = (a, b, c, d, color, ghost) => { // a plank between 4 corners
    const X = b.clone().sub(a).add(d).sub(c).normalize(), m = c.clone().add(d).sub(a).sub(b).multiplyScalar(0.5), hh = m.length(), Z = X.clone().cross(m).normalize(), Y = Z.clone().cross(X), mid = a.clone().add(b).add(c).add(d).multiplyScalar(0.25);
    box(mid.x, mid.y, mid.z, b.distanceTo(a) + 0.08, hh + 0.05, 0.2, color, { q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)), ghost, look: LEAF }); };
  for (let k = 0; k < 14; k++) { const x = -20 + k * 3; for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
    const room = x >= 10 && j < 2, secret = k === 11 && s === 1 && j === 0; if (secret) continue;
    if (!room && (R() < 0.16 || (s === -1 && (k === 4 || k === 5) && j > 0 && j < 3))) continue; // holes
    board(P3(x, j, s), P3(x + 3, j, s), P3(x, j + 1, s), P3(x + 3, j + 1, s), (k + j) % 2 ? woodA : woodB); } }
  for (let x = -20; x <= 20; x += 5) for (const s of [-1, 1]) for (let j = 0; j < 4; j++) bar(P3(x, j, s * 0.97), P3(x, j + 1, s * 0.97), 0.14, '#ffc48a', SOFT); // ribs
  for (let j = 0; j < 4; j++) box(-20, (lv[j][0] + lv[j + 1][0]) / 2, 0, 0.2, lv[j + 1][0] - lv[j][0] + 0.05, wide(-20) * lv[j + 1][1] * 2, j % 2 ? woodA : woodB, WOOD);
  for (let x = -18.5; x < 20; x += 3) { const w = wide(x + 1.4) * 1.9; if (x > 8.9 || R() > 0.22) box(x, 4.6, 0, 2.95, 0.16, w, woodB, WOOD); if (x > 15 || (R() > 0.2 && Math.abs(x - 2.5) > 2)) box(x, 9.2, 0, 2.95, 0.16, w * 1.06, woodA, WOOD); } // two decks with holes
  box(10, 2.4, 0, 0.2, 4.5, wide(10) * 1.9, woodB, WOOD); // the wall of the closed room
  for (const s of [-1, 1]) box(-15.4, 11, s * 4.2, 8.4, 3.6, 0.18, woodA, WOOD); box(-19.5, 11, 0, 0.18, 3.6, 8.4, woodB, WOOD); box(-15.4, 12.9, 0, 9, 0.18, 9, woodB, WOOD); for (const s of [-1, 1]) box(-11.2, 11, s * 2.9, 0.18, 3.6, 2.6, woodB, WOOD); // the captain's cabin
  for (const [x, h, lean] of [[-7, 22, 0], [5, 17, 2.5], [15, 12, -3]]) { bar(v3(x, 0.4, 0), v3(x + lean, h, 0), 0.3, '#ffc48a', SOFT); const y = h * 0.72, X = x + lean * 0.72; bar(v3(X, y, -4), v3(X, y, 4), 0.14, '#ffc48a', SOFT); for (const s of [-1, 1]) vine(X, s * 3.2, y - 0.2, 9.9); for (let i = 0; i < 2; i++) box(X + 0.15, y - 1.3 - i * 1.5, -1.6 + i * 1.2, 0.06, 1.5, 3.2 - i, '#ffe6f7', { look: LEAF, ghost: true }); orbAt('red', x + lean, h + 0.8, 0); }
  vine(-7, 4.8, 15, 1); vine(2.6, 0, 9, 1); box(-7, 20.2, 0, 2, 0.14, 2, woodA, WOOD); orbAt('black', -6.2, 21, 0);
  for (let i = 0; i < 6; i++) orbAt(i % 2 ? 'blue' : 'red', -16 + i * 4, 6.2, 0.8); for (let i = 0; i < 5; i++) orbAt('blue', -15 + i * 5, 1.6, 0);
  for (let i = 0; i < 16; i++) bar(v3(12.6 + i * 0.24, -0.4, 2.9 + (i % 3) * 0.25), v3(12.5 + i * 0.26, 3.4 + (i % 4) * 0.4, 3.3 + (i % 2) * 0.3), 0.07, i % 2 ? '#7dff5a' : '#3ddb6e', SOFT, false); // weeds in front of the way in: you can swim through them
  ball(18.2, 0.6, 4.2, 1.1, '#ff5ef0', WIRE, 2); ball(10.6, 0.5, 5.6, 1.2, '#ffd23d', WIRE, 2);
  const cx = 16.4, cy = 0.35; box(cx, cy + 0.28, -0.3, 0.9, 0.56, 0.62, '#ffb347');
  chest = { p: v3(OX + cx, OY + cy + 0.56, OZ - 0.3), open: 0, orb: orbAt('white', cx, cy + 0.72, -0.3, { locked: true }) };
}
BIOMES.beach.orbs = { yellow: 0.3, green: 0.45, blue: 0.25 };
BIOMES.beach.build = () => {
  used = [[-20, -48, 14]];
  scatter(26, 11, palm, (x, z, h) => h > 0.4);
  scatter(22, 7, () => { const r = 0.8 + R() * 2; rock(0, r * 0.3, 0, r, '#d6a184'); if (R() < 0.6) orbAt(orbKind(), 0, r * 1.3 + 0.6, 0); });
  scatter(14, 7, () => { const d = LEAN(R() * 6.3).multiplyScalar(2.6); bar(d.clone().setY(0.25), d.clone().negate().setY(0.7), 0.28, '#e0b7ff', SOFT); orbAt(orbKind(), 0, 1.4, 0); }); // driftwood
  scatter(12, 11, () => { const top = 5 + R() * 7; for (let y = 0; y < top; y += 1.7) rock(Math.sin(y) * 0.4, y, Math.cos(y * 2) * 0.4, 1.7 - y / top * 0.6, y % 2 ? '#d6a184' : '#ff9d7a'); orbAt('blue', 0, top + 1.5, 0); }, (x, z, h) => h < 0); // sea stacks
  // the closed ring of boulders in the water, with one gap at the bottom
  at(-20, -48, () => { for (let k = 0; k < 4; k++) { const n = [9, 9, 7, 3][k], d = [5, 4.8, 3.5, 1.3][k]; for (let i = 0; i < n; i++) { if (!k && i === 6) continue; const a = (i + k * 0.5) * 6.2832 / n; rock(Math.cos(a) * d, 0.6 + k * 2.1 - (k === 3 ? 0.5 : 0), Math.sin(a) * d, 2.05, k % 2 ? '#d6a184' : '#c48a8f'); } } orbAt('white', 0, 1.4, 0); });
  scatter(10, 4, () => { for (let i = 0; i < 5; i++) { const d = LEAN(i * 1.257).multiplyScalar(0.5); bar(v3(0, 0.1, 0), d.setY(0.1), 0.09, '#ff6f91', SOFT); } }, (x, z, h) => h > -1); // starfish
  trail(20); grass(160, '#9dff6b', 0.9, (x, z, h) => h > 1);
};
BIOMES.mountains.orbs = { blue: 0.35, red: 0.55, black: 0.1 };
BIOMES.mountains.build = () => {
  used = []; const c = ['#8b82d6', '#6f78b8', '#b08bff'];
  const drop = (x, z, d) => { let low = 99, a = 0; for (let i = 0; i < 8; i++) { const e = LEAN(i * 0.785), h = H(HERE.x + x + e.x * d, HERE.z + z + e.z * d); if (h < low) { low = h; a = i * 0.785; } } return [low, a]; };
  // the needle inside a chasm, far from every wall, white orb on top
  let best = [0, 0, 1]; for (let i = 0; i < 1500; i++) { const x = R() * 130 - 65, z = R() * 130 - 65; if (chasm(x, z) < 1) continue; let n = 0; for (let k = 0; k < 8; k++) for (const d of [4, 6, 8]) n += chasm(x + Math.cos(k * 0.785) * d, z + Math.sin(k * 0.785) * d); if (n > best[2]) best = [x, z, n]; }
  used.push([best[0], best[1], 5]); HERE.needle = best;
  at(best[0], best[1], () => { for (let y = 0; y < 32; y += 2) rock(Math.sin(y) * 0.3, y, Math.cos(y) * 0.3, 1.9 - y * 0.03, c[y / 2 % 3]); orbAt('white', 0, 33, 0); for (let i = 0; i < 3; i++) orbAt('black', Math.cos(i * 2.1) * 2, 1.4, Math.sin(i * 2.1) * 2); });
  scatter(34, 7, (x, z, y) => { const [low, a] = drop(x, z, 4), d = LEAN(a).multiplyScalar(2.2); bar(v3(0, 0.3, 0), d.clone().setY(0.7), 0.12, '#ffc48a', SOFT); vine(d.x, d.z, 0.65, Math.max(-20, low - y + 1.2)); }, (x, z, h) => h > -4 && drop(x, z, 4)[0] < h - 9); // vines hanging into the chasms
  scatter(70, 4, (x, z, y) => { const [, a] = drop(x, z, 2.5), d = LEAN(a).multiplyScalar(0.8); box(d.x, 0.3, d.z, 2, 0.45, 1.6, pick(c), { ry: -a, look: LEAF }); if (R() < 0.4) orbAt(orbKind(), d.x, 1.2, d.z); }, (x, z, h) => h - drop(x, z, 2.5)[0] > 3.5); // ledges on steep walls
  scatter(40, 7, () => { const r = 1 + R() * 2.2; rock(0, r * 0.3, 0, r, pick(c)); if (R() < 0.35) orbAt(orbKind(), 0, r * 1.3 + 0.6, 0); }, (x, z, h) => h > -5);
  scatter(12, 10, () => { const top = 5 + R() * 6; for (let y = 0; y < top; y += 1.5) rock(Math.sin(y * 2) * 0.35, y, Math.cos(y) * 0.35, 1.3 - y / top * 0.5, pick(c)); orbAt('red', 0, top + 1.1, 0); }, (x, z, h) => h > -5); // stone towers
  let made = 0; for (let i = 0; i < 4000 && made < 7; i++) { // long logs over the chasms
    const x = R() * 130 - 65, z = R() * 130 - 65; if (chasm(x, z) < 1 || used.some(u => Math.hypot(u[0] - x, u[1] - z) < 12)) continue;
    for (let k = 0; k < 8; k++) { const e = LEAN(k * 0.3927), a = [7, 9, 11].find(d => chasm(x + e.x * d, z + e.z * d) < 0.02), b = [7, 9, 11].find(d => chasm(x - e.x * d, z - e.z * d) < 0.02); if (!a || !b) continue; const A = v3(x + e.x * a, 0, z + e.z * a), Bq = v3(x - e.x * b, 0, z - e.z * b); A.y = H(HERE.x + A.x, HERE.z + A.z) + 0.1; Bq.y = H(HERE.x + Bq.x, HERE.z + Bq.z) + 0.1; if (Math.abs(A.y - Bq.y) > 9) continue; used.push([x, z, 5]); made++; at(0, 0, () => { bar(A, Bq, 0.35, '#d99a6c', SOFT); for (const t of [0.3, 0.5, 0.7]) orbAt('red', mix(A.x, Bq.x, t), mix(A.y, Bq.y, t) + 1.1, mix(A.z, Bq.z, t)); }, 0); break; } }
  scatter(8, 12, () => wood(4 + R() * 2, 0.22, '#6f78b8', ['#9a8cff', '#c9b8ff'], 0.7), (x, z, h) => h > 0 && h < 14);
  trail(26);
};
BIOMES.volcano.orbs = { red: 0.28, black: 0.72 };
BIOMES.volcano.build = () => {
  used = [[0, 0, 24]]; const c = ['#6b4a66', '#8a4a5c', '#54466b'], hot = (x, z) => lavaMap.at(HERE.x + x, HERE.z + z);
  scatter(150, 2.5, () => { const h = 1 + R() * 2.2, w = 0.8 + R() * 0.5; box(0, h / 2 - 0.5, 0, w, h + 1, w, pick(c), { ry: R() * 3 }); if (R() < 0.38) orbAt(orbKind(), 0, h + 0.7, 0); }, (x, z) => hot(x, z) > 0.8 && Math.hypot(x, z) > 24); // stones to hop on, in the lava
  scatter(40, 7, () => { const h = 4 + R() * 7, d = LEAN(R() * 6.3).multiplyScalar(h * 0.2); bar(v3(0, -0.5, 0), d.clone().setY(h), 0.45, '#4d3b5c', SOFT); for (let y = 1.4; y < h; y += 1.35) { const a = y * 1.1; ball(d.x * y / h + Math.cos(a) * 0.48, y, d.z * y / h + Math.sin(a) * 0.48, 0.11, GRAB); } orbAt('black', d.x, h + 1.1, d.z); }, (x, z) => hot(x, z) < 0.1); // black spikes
  scatter(34, 6, () => { const r = 0.9 + R() * 1.9; rock(0, r * 0.3, 0, r, pick(c)); if (R() < 0.4) orbAt(orbKind(), 0, r * 1.3 + 0.6, 0); }, (x, z) => hot(x, z) < 0.1);
  // inside the crater: small stones over the lava lake, and the white orb in the middle
  at(0, 0, () => { rock(0, 0.6, 0, 2, c[0]); rock(0, 2.8, 0, 1.3, c[1]); orbAt('white', 0, 5, 0); for (const [d, a] of [[13, 0.2], [9.7, 0.45], [6.4, 0.2], [13, 3.4], [9.6, 3.1], [6.3, 3.5]]) { box(Math.cos(a) * d, 0.6, Math.sin(a) * d, 0.9, 2.6, 0.9, c[2], { ry: a }); orbAt('black', Math.cos(a) * d, 2.8, Math.sin(a) * d); } });
  trail(24);
};
BIOMES.caves.orbs = { blue: 0.3, red: 0.45, black: 0.25 };
BIOMES.caves.build = () => {
  used = HOLES.map(h => [h[0], h[1], h[2] + 2]); const violet = ['#b66bff', '#8f5bff', '#e07bff'], warm = ['#ff8a3d', '#ffb03d'], pink = ['#ff5ecb', '#ff8ad4'];
  // the giant ones change gravity: violet = light, orange = heavy
  [[-20, -20, 0.16, 3.2, 21], [38, -58, 0.3, 2.6, 15], [20, 12, 1.7, 2.8, 13], [-52, -50, 0.22, 2.4, 14], [62, 4, 0.2, 3, 18], [-10, 66, 1.6, 2.4, 12], [22, 62, 0.3, 2.7, 16], [-58, 24, 1.5, 2.2, 11], [64, -28, 1.6, 2, 10]].forEach(([x, z, g, r, len], i) => { used.push([x, z, 8]); at(x, z, () => {
    const col = g > 1 ? warm : violet; crystal(v3(0, -1, 0), v3(R() * 0.25 - 0.12, 1, R() * 0.25 - 0.12), len, r, col[0]); for (let k = 0; k < 6; k++) { const d = LEAN(k * 1.05); crystal(d.clone().multiplyScalar(r * 0.8).setY(-0.5), d.clone().setY(0.8 + R()), len * (0.2 + R() * 0.25), r * (0.18 + R() * 0.2), pick(col)); }
    pulls.push({ p: v3(OX, OY + len * 0.5, OZ), r: 24, g }); for (let k = 0; k < 4; k++) orbAt(g > 1 ? 'black' : 'red', Math.cos(k * 1.57) * (r + 2), 2 + (g < 1 ? k * 2.2 : 0), Math.sin(k * 1.57) * (r + 2)); if (!i) orbAt('white', 0.3, len + 0.9, 0.3); }); });
  scatter(75, 4.5, () => { const r = 0.07 * Math.pow(18, R()), n = 3 + Math.floor(R() * 4), col = pick([violet, pink, warm]); for (let k = 0; k < n; k++) { const d = LEAN(R() * 6.3); crystal(d.clone().multiplyScalar(r * 1.6).setY(-0.1), d.clone().multiplyScalar(0.7).setY(0.6 + R()), r * (5 + R() * 4), r * (0.5 + R() * 0.6), pick(col)); } if (R() < 0.3) orbAt(orbKind(), 0, r * 9 + 0.8, 0); });
  const under = (x, z) => roofLow.at(HERE.x + x, HERE.z + z), covered = (x, z) => roofTop.at(HERE.x + x, HERE.z + z) - under(x, z) > 2.5;
  scatter(55, 5, (x, z) => { const r = 0.12 * Math.pow(10, R()); crystal(v3(0, under(x, z) + 0.3, 0), v3(R() * 0.5 - 0.25, -1, R() * 0.5 - 0.25), r * (6 + R() * 5), r, pick(pick([violet, pink]))); }, covered, 0); // hanging from the roof
  scatter(13, 11, (x, z) => { const top = under(x, z) - OY + 1, r = 1 + R(); bar(v3(0, -1, 0), v3(0, top, 0), r, '#7a63b5', SOFT); for (let y = 2.5; y < top - 2; y += 2.6) { const a = y * 1.3, d = LEAN(a).multiplyScalar(r + 0.5); box(d.x, y, d.z, 1.5, 0.3, 1.3, '#9a7be0', { ry: -a, look: LEAF }); if (R() < 0.4) orbAt(orbKind(), d.x * 1.3, y + 0.9, d.z * 1.3); } }, covered); // pillars with ledges
  HOLES.forEach(([x, z, r]) => { for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4, px = x + Math.cos(a) * (r + 1.2), pz = z + Math.sin(a) * (r + 1.2); at(px, pz, () => { const top = surface(OX, OZ), g = LEAN(a + Math.PI).multiplyScalar(2.6); bar(v3(0, top + 0.1, 0), v3(g.x, top + 0.5, g.z), 0.13, '#ffc48a', SOFT); vine(g.x, g.z, top + 0.4, H(OX + g.x, OZ + g.z) + 1); }, 0); } at(x, z, () => { for (let i = 0; i < 5; i++) orbAt('red', Math.cos(i * 1.26) * 2, 1.2 + i, Math.sin(i * 1.26) * 2); }); });
  for (let t = 0; t < 14; t++) { const x = R() * 150 - 75, z = R() * 150 - 75, k = orbKind(); at(x, z, () => { if (OY > -15) return; for (let i = 0; i < 4; i++) orbAt(k, i * 1.4, 1.2 + i * 1.3, Math.sin(i) * 1.5); }); } // orb stairs in the air
  trail(14);
  // on top of the caves: a few rocks around the holes
  scatter(14, 9, (x, z) => { const r = 0.8 + R() * 1.4; OY = surface(OX, OZ); rock(0, r * 0.3, 0, r, '#9a7be0'); }, (x, z) => covered(x, z));
};
const buildTimes = {};
for (const k in BIOMES) { const t = performance.now(); HERE = BIOMES[k]; HERE.build(); for (const m of buckets.values()) if (m.n) { addNature(toMesh(m)); natureShow[natureShow.length - 1].near = 160; } buckets.clear(); buildTimes[k] = Math.round(performance.now() - t); }

// grass that waves a little. One blade shape, drawn many times
{
  const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 3; i++) { const a = i * 2.1, c = Math.cos(a), s = Math.sin(a); p.push(c * 0.09, 0, s * 0.09, -c * 0.09, 0, -s * 0.09, s * 0.35, 1, c * 0.35); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ uniforms: { time: clock, ...FOG }, side: THREE.DoubleSide,
    vertexShader: 'uniform float time; varying vec3 vC, vP; varying float vY; void main() { vec3 q = position; vec4 w = instanceMatrix * vec4(q, 1.0); w.x += sin(time * 1.3 + w.x * 0.4 + w.z * 0.3) * 0.12 * q.y; vC = instanceColor; vY = q.y; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 fogColor; uniform vec2 fogRange; varying vec3 vC, vP; varying float vY; void main() { vec3 c = vC * (0.08 + vY * vY * 0.85); gl_FragColor = vec4(mix(c, fogColor, smoothstep(fogRange.x, fogRange.y, length(cameraPosition - vP))), 1.0); }' });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  for (const k in BIOMES) for (const qx of [0, 1]) for (const qz of [0, 1]) { const b = BIOMES[k], list = grassSpots.filter(s => s.biome === b && +(s.x > b.x) === qx && +(s.z > b.z) === qz); if (!list.length) continue; const I = new THREE.InstancedMesh(g, m, list.length);
    list.forEach((s, i) => { I.setMatrixAt(i, M.compose(v3(s.x, s.y, s.z), q.setFromAxisAngle(UP, s.a), v3(s.s * 1.4, s.s, s.s * 1.4))); const c = rgb(s.color); I.setColorAt(i, col.setRGB(c[0], c[1], c[2])); });
    I.computeBoundingSphere(); I.matrixAutoUpdate = false; natureShow.push({ mesh: I, c: I.boundingSphere.center, r: I.boundingSphere.radius, near: 80 }); natureGroup.add(I); }
}
