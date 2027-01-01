/* ================= ENEMIES =================
   To add one: copy a block in ENEMIES and say how many live in each biome in LIVES.
   build() makes its parts, pose() moves them, body() lists the balls you can hit: x forward, y up, size. */
const ENEMIES = {
  blob: { health: 20, damage: 5, drop: ['red', 1], speed: 2.3, sees: 13, reach: 1.1, rest: 1.3, tall: 1.25, body: () => [[0, 0.45, 0.52]],
    build: e => { const c = pick(['#5dff7e', '#ff6fd0', '#b98bff']); e.skin = model(() => { drawBall(0, 0.42, 0, 0.55, c, LEAF, 1.05, 0.85, 1.05); for (let i = 0; i < 5; i++) drawBall(Math.cos(i * 1.26) * 0.42, 0.12, Math.sin(i * 1.26) * 0.42, 0.2, c, LEAF, 1, 0.7, 1, 1); for (const s of [-1, 1]) { drawBall(s * 0.2, 0.58, -0.42, 0.13, '#ffffff', TUBE, 1, 1, 1, 1); drawBall(s * 0.19, 0.58, -0.53, 0.065, '#0a0612', LEAF, 1, 1, 1, 1); } }); e.group.add(e.skin); },
    pose: (e, t) => { const b = e.going ? Math.abs(Math.sin(t * 5)) : 0.15 + 0.1 * Math.sin(t * 2.5); e.skin.position.y = e.going ? b * 0.45 : 0; e.skin.scale.set(1.12 - b * 0.22, 0.82 + b * 0.36, 1.12 - b * 0.22); } },
  snake: { health: 30, damage: 12, drop: ['green', 4], speed: 3.5, sees: 16, reach: 1.15, rest: 1.5, tall: 1.1, swims: true, body: e => [[0, 0.35, 0.36], ...e.tail.filter((_, i) => i % 2).map(s => [s, 0.3])],
    build: e => { const a = pick(['#ffd23d', '#ff8a3d', '#a6ff3d']), b = '#ff3d7f';
      e.head = model(() => { drawBall(0, 0, 0, 0.3, a, LEAF, 0.95, 0.72, 1.3); for (const s of [-1, 1]) { drawBall(s * 0.16, 0.13, -0.2, 0.075, '#ffffff', TUBE, 1, 1, 1, 1); drawBall(s * 0.165, 0.14, -0.26, 0.04, '#0a0612', LEAF, 1, 1, 1, 1); drawBar(v3(s * 0.02, -0.04, -0.36), v3(s * 0.07, -0.05, -0.56), 0.012, b, TUBE); } }); scene.add(e.head);
      const even = model(() => drawBall(0, 0, 0, 0.25, a, LEAF, 1, 1, 1, 1)), odd = model(() => drawBall(0, 0, 0, 0.25, b, LEAF, 1, 1, 1, 1)); e.segs = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh((i % 3 === 2 ? odd : even).geometry, neon); m.scale.setScalar(1.1 - i * 0.06); scene.add(m); return m; }); e.loose = [e.head, ...e.segs]; },
    start: e => { e.tail = e.segs.map((_, i) => e.p.clone().add(v3(0, 0.25, (i + 1) * 0.34))); },
    pose: (e, t) => { const side = e.going ? Math.sin(t * 6) * 0.28 : 0; e.head.position.set(e.p.x + Math.cos(e.face) * side, e.p.y + 0.36 + 0.05 * Math.sin(t * 3), e.p.z - Math.sin(e.face) * side); e.head.rotation.y = e.face + side; let prev = e.head.position;
      e.tail.forEach((s, i) => { const d = s.distanceTo(prev), gap = 0.34 - i * 0.008; if (d > gap) s.lerp(prev, (d - gap) / d); if (!(e.p.y + 0.5 < WATER && isWet(s.x, s.z))) s.y += (H(s.x, s.z) + 0.22 - s.y) * 0.25; e.segs[i].position.copy(s); prev = s; }); } },
  ogre: { health: 100, damage: 25, drop: ['black', 5], speed: 2.5, sees: 19, reach: 2.5, rest: 1.7, tall: 3.5, windUp: 0.75, body: () => [[0, 0.9, 0.62], [0, 1.75, 0.78], [-0.1, 2.65, 0.5]],
    build: e => { const c = '#e0563f', d = '#8a3f6b', g = e.group, part = (x, y, f) => { const m = model(f); m.position.set(x, y, 0); g.add(m); return m; };
      part(0, 0, () => { drawBall(0, 1.7, 0, 0.78, c, LEAF, 1.05, 1.05, 0.9); drawBall(0, 1.15, 0, 0.66, d, LEAF, 1.05, 0.7, 0.95); drawBar(v3(-0.68, 1.22, 0), v3(0.68, 1.22, 0), 0.1, '#ffd24d'); drawBall(0, 2.68, -0.1, 0.46, c); drawBall(0, 2.5, -0.34, 0.27, c, LEAF, 1.25, 0.7, 1);
        for (const s of [-1, 1]) { drawBall(s * 0.18, 2.78, -0.46, 0.09, '#fff3a0', TUBE, 1, 1, 1, 1); drawBall(s * 0.18, 2.78, -0.53, 0.045, '#0a0612', LEAF, 1, 1, 1, 1); drawBar(v3(s * 0.13, 2.42, -0.55), v3(s * 0.15, 2.62, -0.62), 0.035, '#fff8e0', TUBE); drawBar(v3(s * 0.34, 2.98, -0.05), v3(s * 0.58, 3.3, -0.05), 0.08, '#ffe0b0'); drawBar(v3(s * 0.06, 2.95, -0.47), v3(s * 0.3, 2.9, -0.45), 0.035, d); } });
      e.legs = [-1, 1].map(s => part(s * 0.34, 0.85, () => { drawBar(v3(0, 0, 0), v3(0, -0.6, 0), 0.24, d); drawBall(0, -0.72, -0.1, 0.25, c, LEAF, 1, 0.6, 1.4, 1); }));
      e.arms = [-1, 1].map(s => part(s * 0.88, 2.15, () => { drawBall(0, 0, 0, 0.3, c, LEAF, 1, 1, 1, 1); drawBar(v3(0, 0, 0), v3(s * 0.12, -0.75, -0.1), 0.19, c); drawBall(s * 0.12, -0.9, -0.14, 0.23, c, LEAF, 1, 1, 1, 1); if (s > 0) { drawBar(v3(0.12, -0.9, 0.1), v3(0.12, -0.9, -1.2), 0.09, '#c9744a'); drawBall(0.12, -0.9, -1.35, 0.3, '#9b6bd6', WIRE, 1, 1, 1.2, 1); } })); },
    pose: (e, t) => { const w = e.going ? Math.sin(t * 4.5) : 0; e.legs[0].rotation.x = w * 0.6; e.legs[1].rotation.x = -w * 0.6; e.arms[0].rotation.x = -w * 0.5; e.group.position.y += Math.abs(w) * 0.08; const k = e.wind > 0 ? 1 - e.wind / 0.75 : 0; e.arms[1].rotation.x = e.wind > 0 ? 2.5 * smooth(0, 0.7, k) : e.slam > 0 ? 2.5 - 2.9 * smooth(0.3, 0.12, e.slam) : w * 0.5; } },
};
const LIVES = { // harder biomes have harder enemies
  plains: { blob: 9 }, forest: { blob: 8, snake: 3 }, beach: { blob: 6, snake: 3 }, ocean: { snake: 7 }, swamp: { blob: 4, snake: 7, ogre: 1 },
  desert: { blob: 2, snake: 8, ogre: 2 }, mountains: { blob: 2, snake: 4, ogre: 4 }, caves: { blob: 3, snake: 5, ogre: 4 }, volcano: { snake: 4, ogre: 8 },
};
const SAFE = 17; // enemies never come this close to home
const enemies = [];
function goodSpot(x, z, kind) { const h = H(x, z); if (land.steep[land.cell] || Math.hypot(x, z) < SAFE + 9) return false; if (h < WATER - 0.5 && isWet(x, z) && !ENEMIES[kind].swims) return false; return lavaMap.at(x, z) < 0.05; }
for (const k in LIVES) for (const kind in LIVES[k]) for (let i = 0; i < LIVES[k][kind]; i++) {
  const b = BIOMES[k]; let x, z, n = 0; do { x = b.x + R() * 156 - 78; z = b.z + R() * 156 - 78; } while (n++ < 300 && !(goodSpot(x, z, kind) && weightOf(b, x, z) > 0.8 && !enemies.some(e => Math.hypot(e.home.x - x, e.home.z - z) < 14)));
  if (n < 300) enemies.push({ kind, def: ENEMIES[kind], home: v3(x, 0, z), p: v3(), face: 0, hp: 0, active: false, dead: 0, wait: 0, swordWait: 0, wind: 0, slam: 0, turnIn: 0, push: v3(), flash: 0, dying: 0, built: false, going: false });
}
const e1v = v3(), e2v = v3(), e3v = v3();
function blockedAt(p, r) { // is something solid at p? (works anywhere, not just near you)
  if (ground(p) < r) return true;
  const c = cells.get(Math.floor(p.x / CELL) * 4096 + Math.floor(p.z / CELL)); if (c) for (const s of c) { const k = s.R + r; if (s.c.distanceToSquared(p) < k * k && apart(s, p) < r) return true; } return false;
}
function segmentDistance(a, b, p) { const d = e1v.copy(b).sub(a), L = d.lengthSq(), t = L ? Math.min(1, Math.max(0, e2v.copy(p).sub(a).dot(d) / L)) : 0; return e2v.copy(a).addScaledVector(d, t).distanceTo(p); }
function hitsEnemy(e, a, b, r) { // does a line from a to b touch the enemy?
  for (const s of e.def.body(e)) { if (s[0] && s[0].isVector3) e3v.copy(s[0]); else e3v.set(e.p.x - Math.sin(e.face) * -s[0], e.p.y + s[1] + (e.skin ? e.skin.position.y : 0), e.p.z - Math.cos(e.face) * -s[0]); if (segmentDistance(a, b, e3v) < r + (s.length === 2 ? s[1] : s[2])) return true; } return false;
}
const barBack = new THREE.MeshBasicMaterial({ color: '#1b2138' }), barGeo = new THREE.PlaneGeometry(1, 0.12), barPaint = ['#2dd35f', '#ffb02e', '#ff3b4e'].map(color => new THREE.MeshBasicMaterial({ color }));
function wake(e) {
  if (!e.built) { e.built = true; e.group = new THREE.Group(); scene.add(e.group); e.def.build(e); e.bar = new THREE.Group(); const a = new THREE.Mesh(barGeo, barBack); a.scale.set(1.06, 1.5, 1); e.fill = new THREE.Mesh(barGeo, barPaint[0]); e.fill.position.z = 0.01; e.bar.add(a, e.fill); scene.add(e.bar); }
  e.p.copy(e.home); e.p.y = H(e.p.x, e.p.z); e.hp = e.def.health; e.active = true; e.wind = e.slam = e.wait = e.dying = 0; e.push.set(0, 0, 0); if (e.def.start) e.def.start(e); show3D(e, true);
}
function show3D(e, on) { if (!e.built) return; e.group.visible = e.bar.visible = on; if (e.loose) for (const m of e.loose) m.visible = on; }
let onHit = () => {}, onKill = () => {}, onHurt = () => {}, onBlock = () => {}, onOut = () => {};
function damageEnemy(e, n, way) {
  if (!e.active || e.dying) return; e.hp -= n; e.flash = 0.18; e.seen = 6; e.push.copy(way).setY(0); if (e.push.length() > 0.01) e.push.setLength(e.kind === 'ogre' ? 1.5 : 5); onHit(e.kind);
  if (e.hp <= 0) { e.hp = 0; e.dying = 0.3; dropOrbs(e1v.copy(e.p).setY(e.p.y + 0.7).clone(), e.def.drop[0], e.def.drop[1]); onKill(e.kind); }
}
// you get hurt. Shield first, then defense takes some off (at least 1 always gets through)
function hurt(n, from, thing) {
  const P = player; if (P.health <= 0) return;
  if (from) { const chest3 = e1v.copy(P.head).setY(P.head.y - 0.3).clone(); let k = 1;
    if (shield && shield.on && e2v.copy(from).sub(chest3).dot(e3v.copy(shield.p).sub(chest3)) > 0 && segmentDistance(from, chest3, shield.p) < shield.r + 0.16) { k = 1 - find('shield').block[shield.t - 1]; onBlock(); }
    n = Math.max(1, Math.round(n * k - defense()));
    e2v.copy(P.head).sub(from).setY(0).normalize().multiplyScalar(k < 1 ? 1.5 : 3.5).setY(k < 1 ? 0.8 : 2.2); if (!P.hands.some(h => h.grip)) P.vel.add(e2v); }
  P.health = Math.max(0, P.health - n); P.hurtAgo = 0; drawLeft(); onHurt(n, thing);
  if (P.health <= 0) { onOut(); P.health = 100; travelWait = 0; if (P.head.x < 1000) travel('home'); drawLeft(); tell('You got knocked out! You still have all your gems.'); }
}
let lavaTick = 0;
function keepHealth(dt) {
  const P = player; P.hurtAgo += dt; travelWait = Math.max(0, travelWait - dt);
  const body = e1v.copy(P.head).setY(P.head.y - FEEL.bodyDrop - FEEL.bodySize), burning = inLava(body) || P.hands.some(h => h.on && h.touching && !h.hit && inLava(h.last));
  lavaTick = burning ? lavaTick + dt : 0; // 50 damage for every second in lava, in small bites. Armor does not help
  while (lavaTick >= 0.1) { lavaTick -= 0.1; hurt(5, null, 'lava'); }
  if (P.health < 100 && P.hurtAgo > 6) { const a = Math.ceil(P.health); P.health = Math.min(100, P.health + 4 * dt); if (Math.ceil(P.health) !== a) drawLeft(); }
}
function stepEnemy(e, dt) {
  const P = player, d = e.def, dx = P.head.x - e.p.x, dz = P.head.z - e.p.z, far = Math.hypot(dx, dz);
  if (e.dying > 0) { e.dying -= dt; const s = Math.max(0.01, e.dying / 0.3); e.group.scale.setScalar(s); if (e.loose) e.loose.forEach((m, i) => m.scale.setScalar(s * (i ? 1.1 - i * 0.06 : 1))); if (e.dying <= 0) { e.active = false; e.dead = 75; show3D(e, false); e.group.scale.setScalar(1); if (e.loose) e.loose.forEach((m, i) => m.scale.setScalar(i ? 1.1 - (i - 1) * 0.06 : 1)); } return; }
  e.wait -= dt; e.swordWait -= dt; e.slam -= dt; e.flash -= dt; e.seen = Math.max(0, (e.seen || 0) - dt);
  const feet = P.head.y - 0.56, gap = Math.max(0, feet - (e.p.y + d.tall * 0.8), e.p.y - P.head.y), safe = Math.hypot(P.head.x, P.head.z) < SAFE, hunting = (far < d.sees || e.seen > 0) && gap < 7 && !safe;
  let want = e.face, speed = 0;
  if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.slam = 0.4; e.wait = d.rest; if (far < d.reach + 0.5 && gap < 0.9) hurt(d.damage, e2v.copy(e.p).setY(e.p.y + 1.7).clone(), e.kind); else onPop(); } }
  else if (hunting) { want = Math.atan2(-dx, -dz); speed = far > d.reach * 0.75 ? d.speed : 0;
    if (far < d.reach && gap < 0.5 && e.wait <= 0) { if (d.windUp) e.wind = d.windUp; else { e.wait = d.rest; hurt(d.damage, e2v.copy(e.p).setY(e.p.y + 0.5).clone(), e.kind); e.push.set(-dx, 0, -dz).setLength(4); } } }
  else { e.turnIn -= dt; if (e.turnIn <= 0) { e.turnIn = 2 + Math.random() * 3; e.walk = Math.random() < 0.65; e.aim = Math.hypot(e.p.x - e.home.x, e.p.z - e.home.z) > 12 ? Math.atan2(e.p.x - e.home.x, e.p.z - e.home.z) : Math.random() * 6.3; } want = e.aim; speed = e.walk ? d.speed * 0.4 : 0; }
  let turn = want - e.face; turn -= Math.round(turn / 6.2832) * 6.2832; e.face += Math.max(-4 * dt, Math.min(4 * dt, turn));
  e.going = speed > 0; const swim = d.swims && isWet(e.p.x, e.p.z) && H(e.p.x, e.p.z) < WATER - 0.7;
  const go = (x, z) => { const X = e.p.x + x, Z = e.p.z + z, h = H(X, Z); if (Math.hypot(X, Z) < SAFE || Math.max(Math.abs(X), Math.abs(Z)) > 256 || lavaMap.at(X, Z) > 0.3 || (!swim && Math.abs(h - H(e.p.x, e.p.z)) > Math.hypot(x, z) * 1.3 + 0.01) || (!d.swims && h < WATER - 0.7 && isWet(X, Z))) return false; if (blockedAt(e1v.set(X, e.p.y + d.tall * 0.55, Z), d.tall * 0.2)) return false; e.p.x = X; e.p.z = Z; return true; };
  if (speed) { const k = speed * dt; let ok = false; for (const a of [0, 0.7, -0.7, 1.4, -1.4]) if (go(-Math.sin(e.face + a) * k, -Math.cos(e.face + a) * k)) { ok = true; break; } if (!ok) { e.going = false; e.turnIn = 0; } }
  if (e.push.lengthSq() > 0.05) { go(e.push.x * dt, e.push.z * dt); e.push.multiplyScalar(Math.exp(-6 * dt)); }
  const h = H(e.p.x, e.p.z); if (swim) { const y = hunting ? Math.min(WATER - 0.4, P.head.y - 0.5) : h + 0.8; e.p.y += Math.max(-2.2 * dt, Math.min(2.2 * dt, Math.max(h, y) - e.p.y)); } else e.p.y = h;
  e.group.position.copy(e.p); e.group.rotation.y = e.face; const s = e.flash > 0 ? 1.1 : 1; e.group.scale.setScalar(s); d.pose(e, moveTime + e.home.x);
  const k = e.hp / d.health; e.bar.visible = far < 14 || e.seen > 0; if (e.bar.visible) { e.bar.position.set(e.p.x, e.p.y + d.tall + 0.35, e.p.z); e.bar.lookAt(P.head); e.fill.scale.x = Math.max(0.001, k); e.fill.position.x = (k - 1) / 2; e.fill.material = barPaint[k > 0.5 ? 0 : k > 0.25 ? 1 : 2]; }
}
function stepEnemies(dt) {
  const P = player; if (P.head.x > 1000) { for (const e of enemies) if (e.active) { e.active = false; show3D(e, false); } return; }
  for (const e of enemies) { const far = Math.hypot(P.head.x - e.home.x, P.head.z - e.home.z);
    if (e.active) { if (far > 75 && !e.dying) { e.active = false; show3D(e, false); } else stepEnemy(e, dt); } else if (e.dead > 0) { if (far > 20 || e.dead > 1) e.dead -= dt; } else if (far < 62 && far > 16) wake(e); }
}
