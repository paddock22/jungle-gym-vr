/* ================= ORBS AND GEMS =================
   kind: how many gems it gives, how many seconds until it comes back, its color and its glow */
const ORB_KINDS = {
  yellow: { gems: 1, back: 30, color: '#fbbf24', glow: '#ff9d1e' }, green: { gems: 3, back: 45, color: '#2dff62', glow: '#19d94a' },
  blue: { gems: 5, back: 60, color: '#2c5bff', glow: '#3a52ff' }, red: { gems: 7, back: 90, color: '#ff2f45', glow: '#ff2038' },
  black: { gems: 10, back: 150, color: '#08060f', glow: '#a24dff' }, white: { gems: 100, back: 1800, color: '#ffffff', glow: '#fff3d6' },
};
const ORB = { size: 0.13 };
let gems = 0;
try { gems = Math.max(0, parseInt(localStorage.getItem('neon-strider-vr-gems')) || 0); } catch (e) {}
const num = n => n.toLocaleString('en-US');
const orbMove = 'vec3 at = instanceMatrix[3].xyz; float big = length(instanceMatrix[0].xyz); at.y += sin(time * 2.0 + at.x * 3.0 + at.z) * 0.035;';
const orbPaint = new THREE.ShaderMaterial({ uniforms: { time: clock },
  // every orb is a flat square that always faces you and is painted as a perfect ball. That is 100 times lighter than a real ball
  vertexShader: `uniform float time; attribute vec3 hue; varying vec3 vE, vS, vT, vC; varying vec2 vQ; void main() { ${orbMove} vE = normalize(cameraPosition - at); vS = normalize(cross(vec3(0.0, 1.0, 0.0001), vE)); vT = cross(vE, vS); vQ = position.xy; vC = hue; gl_Position = projectionMatrix * viewMatrix * vec4(at + (vS * vQ.x + vT * vQ.y) * big, 1.0); }`,
  fragmentShader: `varying vec3 vE, vS, vT, vC; varying vec2 vQ; void main() { float q = dot(vQ, vQ); if (q > 1.0) discard; float f = sqrt(1.0 - q), dark = 1.0 - step(0.1, max(vC.r, max(vC.g, vC.b)));
    vec3 N = vS * vQ.x + vT * vQ.y + vE * f, c = vC * (0.62 + 0.3 * f + 0.15 * N.y) + dark * vec3(0.66, 0.32, 1.0) * pow(1.0 - f, 2.0) * 1.3;
    float shine = smoothstep(0.30, 0.20, length(vQ - vec2(-0.33, 0.38))); gl_FragColor = vec4(mix(c, vec3(1.0), shine * 0.95), 1.0); }` });
const orbHalo = new THREE.ShaderMaterial({ uniforms: { time: clock }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float time; attribute vec3 hue; varying vec2 vQ; varying vec3 vC; void main() { ${orbMove} vQ = position.xy; vC = hue; vec4 v = viewMatrix * vec4(at, 1.0); v.xy += position.xy * big * 3.2; gl_Position = projectionMatrix * v; }`,
  fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main() { float a = pow(max(1.0 - length(vQ), 0.0), 2.2) * 0.8; gl_FragColor = vec4(vC * a, a); }' });
function orbMeshes(list) { // one set of meshes for a list of orbs
  const set = [[new THREE.PlaneGeometry(2, 2), orbPaint, 'color'], [new THREE.PlaneGeometry(2, 2), orbHalo, 'glow']].map(([g, m, k]) => {
    const I = new THREE.InstancedMesh(g, m, list.length), hue = new Float32Array(list.length * 3); list.forEach((o, i) => hue.set(rgb(ORB_KINDS[o.kind][k]), i * 3));
    g.setAttribute('hue', new THREE.InstancedBufferAttribute(hue, 3)); I.frustumCulled = false; scene.add(I); return I; });
  list.forEach((o, i) => { o.set = set; o.i = i; }); return set;
}
const orbM = new THREE.Matrix4();
function setOrb(o, size) { orbM.makeScale(size, size, size).setPosition(o.p.x, o.p.y, o.p.z); for (const m of o.set) { m.setMatrixAt(o.i, orbM); m.instanceMatrix.needsUpdate = true; } }
const sizeOf = o => o.locked ? 0 : ORB.size * (o.kind === 'white' ? 1.5 : 1);
const orbs = orbSpots.filter(o => { gather(o.p, 2); return o.kind === 'white' || distance(o.p) > 0.1; }).map(o => ({ ...o, wait: 0, pop: 0 }));
if (chest) chest.orb = orbs.find(o => o.locked);
const orbSets = Object.values(BIOMES).map(b => { const list = orbs.filter(o => o.biome === b); return { b, list, set: orbMeshes(list) }; });
orbs.forEach(o => setOrb(o, sizeOf(o)));
// white orbs remember when you took them, also after you close the game
const whites = orbs.filter(o => o.kind === 'white'), whiteKey = o => o.biome.name; let whiteTaken = {};
try { whiteTaken = JSON.parse(localStorage.getItem('neon-strider-vr-white')) || {}; } catch (e) {}
for (const o of whites) { const left = ORB_KINDS.white.back - (Date.now() - (whiteTaken[whiteKey(o)] || 0)) / 1000; if (left > 0) { o.wait = Math.min(left, ORB_KINDS.white.back); setOrb(o, 0); } }
// orbs that fall out of enemies
const drops = Array.from({ length: 40 }, () => ({ p: v3(0, -99, 0), v: v3(), kind: 'yellow', life: 0, pop: 0 })); orbMeshes(drops); drops.forEach(o => setOrb(o, 0));
function dropOrbs(p, kind, n) {
  for (let i = 0; i < n; i++) { const o = drops.reduce((a, b) => a.life < b.life ? a : b); o.kind = kind; o.life = 90; o.age = 0; o.pop = 0; o.p.copy(p); o.v.set(Math.cos(i * 6.283 / n + 0.5) * 1.8, 3.2, Math.sin(i * 6.283 / n + 0.5) * 1.8);
    o.set.forEach((m, k) => { const h = m.geometry.attributes.hue, c = rgb(ORB_KINDS[kind][k ? 'glow' : 'color']); h.setXYZ(o.i, ...c); h.needsUpdate = true; }); }
}
const near2 = (a, b, r) => a.distanceToSquared(b) < r * r;
let onOrb = () => {};
function touchesOrb(p, handsToo) { // which hand, 2 = body, -1 = nothing
  const head = player.head; if (Math.abs(p.x - head.x) > 2 || Math.abs(p.z - head.z) > 2) return -1;
  if (handsToo) for (let k = 0; k < 2; k++) if (player.hands[k].on && near2(p, player.hands[k].last, 0.23)) return k;
  return near2(p, head, 0.42) || (Math.abs(p.y - head.y + 0.35) < 0.42 && Math.hypot(p.x - head.x, p.z - head.z) < 0.4) ? 2 : -1;
}
function takeOrb(o, who) { gems += ORB_KINDS[o.kind].gems; o.pop = 1; saveAll(); drawLeft(); onOrb(who, o.kind); }
function collectOrbs(dt, handsToo) {
  const grow = o => { if (o.pop > 0) { o.pop = Math.max(0, o.pop - dt * 6); setOrb(o, o.pop > 0 ? ORB.size * (1 + (1 - o.pop) * 0.9) * o.pop : 0); } };
  for (const s of orbSets) for (const o of s.list) {
    grow(o);
    if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0) { if (near2(o.p, player.head, 3)) o.wait = 1; else { o.wait = 0; setOrb(o, sizeOf(o)); } } continue; }
    if (o.locked) continue;
    const who = touchesOrb(o.p, handsToo); if (who < 0) continue;
    o.wait = ORB_KINDS[o.kind].back; if (o.kind === 'white') { whiteTaken[whiteKey(o)] = Date.now(); try { localStorage.setItem('neon-strider-vr-white', JSON.stringify(whiteTaken)); } catch (e) {} if (chest && o === chest.orb) chest.shut = o.wait; }
    takeOrb(o, who);
  }
  for (const o of drops) {
    grow(o); if (o.life <= 0) continue;
    o.life -= dt; o.age += dt; if (o.life <= 0) { o.life = 0; o.pop = 0.5; continue; }
    const floor = (o.p.x > 1000 ? 0 : H(o.p.x, o.p.z)) + 0.45; if (o.p.y > floor || o.v.y > 0) { o.v.y -= 9 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < floor) o.p.y = floor; } 
    setOrb(o, ORB.size); const who = o.age > 0.4 ? touchesOrb(o.p, handsToo) : -1; if (who >= 0) { o.life = 0; takeOrb(o, who); }
  }
}
// the treasure chest: touch the lid and it swings open
const lid = chest && model(() => { box(0, 0.11, 0.31, 0.94, 0.22, 0.66, '#ffc45c', { ghost: true }); box(0, 0.1, 0.66, 0.16, 0.18, 0.06, GRAB, { ghost: true }); });
if (lid) { lid.position.copy(chest.p).add(v3(0, 0, -0.31)); scene.add(lid); }
let onChest = () => {};
function openChest(dt) {
  if (!chest) return; const o = chest.orb;
  if (chest.open < 1 && (chest.opening || (near2(chest.p, player.head, 1.5) && (player.hands.some(h => h.on && near2(h.last, chest.p, 0.6)) || near2(chest.p, player.head, 0.95))))) { if (!chest.opening) { chest.opening = true; onChest(); } chest.open = Math.min(1, chest.open + dt * 1.6); if (chest.open === 1) { o.locked = false; if (o.wait <= 0) setOrb(o, sizeOf(o)); } }
  if (chest.open === 1 && !near2(chest.p, player.head, 30)) { chest.open = 0; chest.opening = false; o.locked = true; setOrb(o, 0); } // it closes again when you leave
  lid.rotation.x = -1.9 * smooth(0, 1, chest.open);
}
