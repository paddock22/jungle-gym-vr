/* The training area: the old parkour world, packed close together. No orbs here.
   A "path" remembers every hop of a course, so tests can try each jump. */
const parts = [], routes = [], orb = () => {}, orbRing = () => {};
function part(x, z, build, where = 'training') { OX = x + (where === 'training' ? TX : 0); OZ = z; into = newMesh(); build(); parts.push({ shape: into, where }); OX = OZ = 0; }
const path = (name, dash = 0) => routes.push({ name, dash, pts: [] });
const hop = (x, y, z, kind, dash) => routes[routes.length - 1].pts.push({ p: v3(x + OX, y, z + OZ), kind, dash });

function tree(x, z, h, r = 0.34) {
  bar(v3(x, 0, z), v3(x, h, z), r, C.violet, RIM);
  let turn = rnd() * 6.28;
  for (let y = 2; y < h - 1; y += 1.15) {
    turn += 2.2;
    const L = 1.5 + rnd() * 0.7;
    bar(v3(x, y, z), v3(x + Math.cos(turn) * L, y + 0.45, z + Math.sin(turn) * L), 0.14, C.violet, RIM);
  }
  ball(x, h + 0.7, z, 1.7, C.emerald);
  for (let i = 0; i < 4; i++) {
    const a = turn + i * 1.57;
    ball(x + Math.cos(a) * 1.4, h + 0.1 + rnd() * 0.6, z + Math.sin(a) * 1.4, 1.05 + rnd() * 0.35, i % 2 ? C.emerald : C.green);
  }
  orb(x, h + 2.85, z);
}
// a square floor with a square hole in one corner, so you can climb up through it
function floorWithHole(cx, y, cz, half, hole, sx, sz, color) {
  const keep = half * 2 - hole;
  box(cx, y - 0.1, cz - sz * hole / 2, half * 2, 0.2, keep, color);
  box(cx - sx * hole / 2, y - 0.1, cz + sz * keep / 2, keep, 0.2, hole, color);
}

// a giant tree: a thick trunk with long branches to jump between
function bigTree(x, z, h, king) {
  bar(v3(x, 0, z), v3(x, h, z), 0.5, C.violet, RIM);
  let turn = rnd() * 6.28;
  for (let y = 1.9; y < h - 1.2; y += 1.0) {
    turn += 2.2; const L = 2.1 + rnd() * 0.9;
    bar(v3(x, y, z), v3(x + Math.cos(turn) * L, y + 0.4, z + Math.sin(turn) * L), 0.13, C.violet, RIM);
    if (rnd() < 0.2) orb(x + Math.cos(turn) * L, y + 1.0, z + Math.sin(turn) * L);
  }
  if (king) { for (let i = 0; i < 5; i++) ball(x + Math.cos(i * 1.257) * 3.4, h - 4 + (i % 2), z + Math.sin(i * 1.257) * 3.4, 1.4, i % 2 ? C.emerald : C.green); return; }
  ball(x, h + 0.9, z, 2.2, C.emerald);
  for (let i = 0; i < 5; i++) { const a = turn + i * 1.257; ball(x + Math.cos(a) * 1.9, h + 0.1 + rnd() * 0.7, z + Math.sin(a) * 1.9, 1.3 + rnd() * 0.4, i % 2 ? C.emerald : C.green); }
  orb(x, h + 3.7, z); orb(x + 0.5, h + 3.6, z); orb(x - 0.5, h + 3.6, z);
}


/* Things that move: light blue handles you can ride. */
const zips = [], movers = [];
function handle(across, half) {
  const keep = into, x = OX, z = OZ; OX = OZ = 0; into = newMesh();
  const a = across.clone().multiplyScalar(-half), m = { s: null, half: a, shape: into, mesh: null };
  m.s = bar(a, a.clone().negate(), 0.045, GRAB, TUBE, false); loose.push(m.s);
  into = keep; OX = x; OZ = z;
  return m;
}
function zipLine(from, to) {
  const lift = v3(0, 0.32, 0), way = to.clone().sub(from).setY(0).normalize();
  bar(from.clone().add(lift).addScaledVector(way, -0.5), to.clone().add(lift).addScaledVector(way, 0.8), 0.02, C.lilac, TUBE, false);
  bar(from.clone().add(lift).addScaledVector(way, -0.5).setY(from.y - 1.2), from.clone().add(lift).addScaledVector(way, -0.5), 0.06, C.pink);
  const end = to.clone().addScaledVector(way, 0.8); bar(end.clone().setY(0), end.clone().setY(to.y + 0.3), 0.1, C.pink);
  const z = handle(v3(way.z, 0, -way.x), 0.32), off = v3(OX, 0, OZ);
  Object.assign(z, { from: from.clone().add(off), to: to.clone().add(off), at: 0, speed: 0 }); z.L = z.from.distanceTo(z.to);
  zips.push(z);
}
// a light blue bar that follows a path: way(time, out) sets where its middle is
function mover(across, half, way) { const m = handle(across, half), off = v3(OX, 0, OZ); m.way = (t, out) => { way(t, out); out.add(off); }; movers.push(m); }
let moveTime = 0;
const putHandle = m => { m.s.a.copy(m.s.c).add(m.half); if (m.mesh) m.mesh.position.copy(m.s.c); };
function moveThings(dt) {
  moveTime += dt;
  for (const z of zips) {
    if (player.hands.some(h => h.grip && h.grip.s === z.s)) {
      z.speed = Math.min(z.speed + (z.L > 30 ? 5 : 2.6) * dt, z.L > 30 ? 15 : 8, Math.sqrt(2 * 14 * Math.max(0, z.L - z.at)) + 0.02); // brakes near the end
      z.at = Math.min(z.L, z.at + z.speed * dt);
    } else { z.speed = 0; z.at = Math.max(0, z.at - Math.max(5, z.L / 4) * dt); }
    z.s.c.copy(z.from).lerp(z.to, z.at / z.L); putHandle(z);
  }
  for (const m of movers) { m.way(moveTime, m.s.c); putHandle(m); }
}

function buildTraining() {
  /* ---- the loop: 50 floating things in two rings above each other ---- */
  part(44, -36, () => {
    path('loop');
    for (let i = 0; i < 50; i++) {
      const a = 1.57 + i / 25 * 6.2832, x = Math.cos(a) * 14, z = Math.sin(a) * 14, y = 3 + i * 0.13 + Math.sin(i * 0.7) * 0.8, o = { ry: -a };
      if (i === 50) { hop(routes[routes.length - 1].pts[0].p.x, y, routes[routes.length - 1].pts[0].p.z, 'top'); break; }
      const k = i % 6;
      if (k === 2) { bar(v3(x * 0.952, y + 1.2, z * 0.952), v3(x * 1.048, y + 1.2, z * 1.048), 0.045, GRAB); hop(x, y + 1.2, z, 'hold'); }
      else if (k === 4) { bar(v3(x, y - 0.7, z), v3(x, y + 1.9, z), 0.05, GRAB); hop(x, y + 0.9, z, 'hold'); }
      else if (k === 5) { ball(x, y - 0.45, z, 0.45, C.lilac); hop(x, y, z, 'top'); }
      else { const w = k === 3 ? 0.3 : k === 1 ? 0.6 : 0.8; box(x, y - 0.15, z, w, 0.3, k === 3 ? 2 : w, [C.pink, C.orange, , C.green][k], o); hop(x, y, z, 'top'); }
      if (i % 2) orb(x, y + (k === 5 || k === 3 || k === 1 ? 0.6 : 2.4), z);
    }
    box(0, 0.75, 16.6, 1.4, 1.5, 1.4, C.violet);
  });

  /* ---- west: the pillars, a spiral of small tops up to a high deck ---- */
  part(-38, 4, () => {
    path('pillars');
    let a = 0.35;
    for (let i = 0; i < 24; i++) {
      const r = 12.5 - i * 0.3, h = 1.2 + i * 0.72, w = i < 8 ? 0.9 : 0.66, x = Math.cos(a) * r, z = Math.sin(a) * r;
      box(x, h / 2, z, w, h, w, [C.pink, C.violet, C.orange, C.green][i % 4], { ry: -a }); hop(x, h, z, 'top');
      if (i % 2) orb(x, h + 0.6, z); if (i > 15) orb(x, h + 0.95, z);
      a += (2.75 + i * 0.03) / (r - 0.15);
    }
    bar(v3(0, 0, 0), v3(0, 18, 0), 0.6, C.violet, RIM);
    box(0, 18.2, 0, 4, 0.2, 4, C.pink); hop(Math.cos(a) * 1.8, 18.3, Math.sin(a) * 1.8, 'top');
    orbRing(0, 18.9, 0, 1.4, 14); orb(0, 19.6, 0);
    zipLine(v3(-1.5, 19.75, 1.5), v3(-16, 2.4, 22));
  });

  /* ---- north: the giant cliff with four ways up ---- */
  part(0, -28, () => {
    box(0, 12, -2, 44, 24, 4, C.violet);
    const lane = (name, x, from, to, gap, wide, size, z = 0) => { for (let y = from, i = 0; y < to; y += gap, i++) { const px = x + (i % 2 ? wide : -wide); ball(px, y, z + 0.02, size, GRAB); hop(px, y, z + 0.1, 'hold'); if (i % 3 === 2) orb(px, y, z + 0.75); } };
    const lip = x => { box(x, 24.05, 0.03, 4, 0.13, 0.13, GRAB); hop(x, 24.05, 0.1, 'hold'); };
    for (const [x, c] of [[-15, C.green], [-5, C.orange], [5, C.red]]) box(x, 12, 0.02, 3.6, 23.9, 0.06, c);
    path('cliff green'); lane('', -15, 1.0, 23.7, 0.98, 0.5, 0.1); lip(-15);
    path('cliff orange'); lane('', -5, 1.1, 23.2, 1.7, 0.6, 0.1); lip(-5);
    path('cliff red'); lane('', 5, 1.2, 22.9, 2.1, 0.5, 0.09); lip(5);
    // the roofs: climb upside down under two big ledges
    path('cliff roofs');
    let y0 = 1;
    for (const [y, out] of [[9, 5], [17.4, 7]]) {
      box(15, y, out / 2, 6, 1, out, C.red);
      lane('', 15, y0, y - 0.75, 1.0, 0.35, 0.1);
      for (let z = 0.75, i = 0; z < out - 0.2; z += 0.95, i++) { ball(15 + (i % 2 ? 0.3 : -0.3), y - 0.52, z, 0.1, GRAB); hop(15 + (i % 2 ? 0.3 : -0.3), y - 0.6, z, 'hold'); }
      ball(15, y - 0.52, out - 0.15, 0.1, GRAB); hop(15, y - 0.55, out - 0.15, 'hold');
      box(15, y + 0.1, out + 0.03, 3, 0.12, 0.12, GRAB); hop(15, y + 0.1, out + 0.1, 'hold');
      for (const x of [13.4, 15, 16.6]) orb(x, y + 1.1, out - 1.2);
      hop(15, y + 0.5, 0.9, 'walk'); y0 = y + 1.5;
    }
    lane('', 15, y0, 23.7, 1.0, 0.35, 0.1); lip(15);
    for (let i = 0; i < 20; i++) orb(-9 + (i % 10) * 2, 24.7, -1.2 - (i > 9 ? 1.4 : 0));
    zipLine(v3(-10, 25.5, -3.95), v3(-16, 2.4, -44));
  });

  /* ---- east: three shafts, each one wider, kick from wall to wall ---- */
  part(34, -7, () => {
    const shaft = (x, from, to, gap, c) => {
      path('shaft ' + gap);
      for (const s of [-1, 1]) box(x, (from + to) / 2, s * (gap / 2 + 0.2), 4, to - from, 0.4, s > 0 ? c : C.violet);
      for (let y = from + 1.2, s = 1; y < to - 0.3; y += 0.6, s = -s) hop(x, y, s * gap / 2, 'wall');
      for (let y = from + 1.5; y < to; y += 2) orb(x, y, 0);
    };
    shaft(-5, 0, 8.6, 1.3, C.orange); box(2, 7.9, 0, 10, 0.2, 6, C.pink); orbRing(1, 8.6, 0, 1.2, 5);
    shaft(5, 8, 15.6, 1.9, C.lilac); box(-2, 14.9, 0, 10, 0.2, 6, C.pink); orbRing(-1, 15.6, 0, 1.2, 7);
    shaft(-5, 15, 23.6, 2.5, C.red); box(1, 22.9, 0, 8, 0.2, 6, C.pink); orbRing(1.5, 23.6, -0.5, 1.6, 18);
    for (const [x, z, h] of [[7.2, 2.9, 7.9], [7.2, -2.9, 7.9], [-7.1, 2.9, 14.9], [-7.1, -2.9, 14.9], [5, -2.9, 22.9], [5, 2.9, 22.9]]) bar(v3(x, 0, z), v3(x, h, z), 0.13, C.pink);
    zipLine(v3(4.8, 24.45, 2.6), v3(36, 2.4, 9));
  });

  /* ---- north east: swing from bar to bar, then leap from pole to pole ---- */
  part(-22, 29, () => {
    box(0, 1.5, 0, 2.4, 3, 2.4, C.violet);
    for (let y = 0.6; y < 3; y += 0.6) box(0, y, 1.22, 1.4, 0.09, 0.14, GRAB);
    path('swing bars'); hop(1.0, 3, 0, 'top');
    let x = 1.2, y = 4;
    for (let i = 0; i < 17; i++) {
      x += 2.05 + i * 0.05; y += [0.55, -0.35, 0.65, -0.55][i % 4];
      bar(v3(x, y, -0.7), v3(x, y, 0.7), 0.045, GRAB); hop(x, y, 0, 'hold');
      if (i % 2) orb(x, y - 1, 0); if (i > 9) orb(x - 1.2, y + 0.5, 0);
    }
    const ex = x + 3.4; let py = y - 0.6;
    box(ex, py - 0.1, -1.6, 3, 0.2, 5, C.pink); hop(ex - 1.3, py, 0, 'top'); orbRing(ex, py + 0.6, -1, 0.9, 8);
    path('poles'); hop(ex - 1.2, py, -3.4, 'top');
    let px = ex - 1.2;
    for (let i = 0; i < 9; i++) {
      px -= i ? 3.7 : 3;
      bar(v3(px, py, -3.6), v3(px, py + 2.5, -3.6), 0.05, GRAB);
      hop(px, py + 1.1, -3.6, 'hold'); hop(px, py + 2.3, -3.6, 'hold');
      if (i % 2) orb(px + 1.8, py + 2.3, -3.6); orb(px, py + 3.1, -3.6);
      py += 1.15;
    }
    const dy = py + 0.6;
    box(px - 4, dy - 0.1, -3.6, 4, 0.2, 4, C.pink); hop(px - 2.2, dy, -3.6, 'top'); orbRing(px - 4, dy + 0.6, -3.6, 1.4, 16);
    for (const s of [-1, 1]) bar(v3(px - 4 + s * 1.8, 0, -5.4), v3(px - 4 + s * 1.8, dy - 0.2, -5.4), 0.14, C.violet, RIM);
    zipLine(v3(px - 5.8, dy + 1.45, -1.9), v3(px - 30, 2.4, 7));
  });

  /* ---- north west: the giant forest ---- */
  part(-44, -38, () => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = (i - 1.5) * 7 + rnd() * 1.4, z = (j - 1.5) * 7 + rnd() * 1.4, h = i + j === 3 && i < 2 ? 10.5 : 10 + rnd() * 8;
      bigTree(x, z, h);
    }
    bigTree(0, 0, 24, true);
    floorWithHole(0, 24.2, 0, 2, 1.5, -1, -1, C.pink);
    for (let i = 0; i < 24; i++) orb(-1.1 + (i % 6) * 0.5, 24.8 + (i % 2) * 0.3, 0.2 + Math.floor(i / 6) * 0.45);
    zipLine(v3(-1.8, 25.6, 1.8), v3(-30, 2.4, 30));
  });

  /* ---- south east: the machine, where the handles move ---- */
  part(33, 14, () => {
    for (const z of [-0.95, 0.95]) for (let i = 0; i < 20; i++) {
      const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832;
      bar(v3(Math.cos(a) * 5, 7 + Math.sin(a) * 5, z), v3(Math.cos(b) * 5, 7 + Math.sin(b) * 5, z), 0.05, C.pink, TUBE, false);
      if (i % 4 === 0) bar(v3(0, 7, z), v3(Math.cos(a) * 5, 7 + Math.sin(a) * 5, z), 0.03, C.lilac, TUBE, false);
    }
    for (const s of [-1, 1]) bar(v3(0, 7, s * 1.1), v3(-2.5, 0, s * 2.2), 0.12, C.violet, RIM);
    for (let i = 0; i < 10; i++) mover(v3(0, 0, 1), 0.7, (t, o) => { const a = i / 10 * 6.2832 - t * 0.36; o.set(Math.cos(a) * 5, 7 + Math.sin(a) * 5, 0); });
    orb(0, 7, 0); orbRing(0, 1, 0, 2, 6);
    box(8, 9.9, 0, 3, 0.2, 3.4, C.pink); bar(v3(8, 0, 0), v3(8, 9.8, 0), 0.25, C.violet, RIM); orbRing(8, 10.6, 0, 0.9, 6);
    [[13, 2.0, 1.35], [18.6, 2.1, 1.15], [24.2, 2.1, 1.5], [29.6, 2.0, 1.25]].forEach(([x, far, fast], i) => {
      mover(v3(0, 0, 1), 0.7, (t, o) => o.set(x + Math.sin(t * fast + i * 1.7) * far, 11.5, 0));
      bar(v3(x - far - 0.4, 11.9, -0.85), v3(x + far + 0.4, 11.9, -0.85), 0.03, C.pink, TUBE, false);
      orb(x, 10.4, 0); orb(x, 12.3, 0);
    });
    box(34.6, 10.9, 0, 3, 0.2, 3.4, C.pink); bar(v3(34.6, 0, 0), v3(34.6, 10.8, 0), 0.25, C.violet, RIM); orbRing(34.6, 11.6, 0, 0.9, 8);
    [[4.1, 14, 0.9], [7.4, 17.5, 1.1], [10.7, 21, 1.0]].forEach(([z, y, fast], i) => {
      mover(v3(1, 0, 0), 0.7, (t, o) => o.set(34.6, y + Math.sin(t * fast + i * 2) * 2.4, z));
      bar(v3(35.5, y - 2.8, z), v3(35.5, y + 2.8, z), 0.03, C.pink, TUBE, false);
      orb(34.6, y - 1.6, z); orb(34.6, y + 1.4, z);
    });
    box(34.6, 21.9, 15, 4, 0.2, 4, C.pink); bar(v3(34.6, 0, 15), v3(34.6, 21.8, 15), 0.3, C.violet, RIM); orbRing(34.6, 22.6, 15, 1.4, 22);
    zipLine(v3(33, 23.5, 16.8), v3(4, 2.4, 46));
  });

  /* ---- south west: the dash islands. The number is the dash tier each gap needs ---- */
  part(-32, 44, () => {
    box(0, 4, 0, 3, 8, 3, C.violet);
    for (let y = 0.6; y <= 8; y += 0.6) box(1.52, y, 0, 0.14, 0.09, 1.6, GRAB);
    path('dash islands'); hop(-1.3, 8, 0, 'top');
    let x = 0, z = 0, y = 8, half = 1.5;
    [[-1, 0, 6, 1], [-1, 0, 7, 1], [-1, 0, 7.6, 1], [0, 1, 9.4, 2], [0, 1, 10.3, 2], [1, 0, 14, 3], [0, 1, 15.5, 3], [-1, 0, 20, 4], [0, -1, 27, 5]].forEach(([dx, dz, gap, need], i) => {
      const w = i === 8 ? 2.2 : 1.2, far = half + gap + w;
      hop(x + dx * (half - 0.15), y, z + dz * (half - 0.15), 'walk');
      for (let k = 1; k <= need; k++) orb(x + dx * (half + gap * k / (need + 1)), y + 1.3, z + dz * (half + gap * k / (need + 1)));
      x += dx * far; z += dz * far; y += 0.4; half = w;
      box(x, y - 0.2, z, w * 2, 0.4, w * 2, [C.lilac, C.pink, C.orange, C.red, C.green][need - 1]);
      hop(x - dx * (w - 0.15), y, z - dz * (w - 0.15), 'top', need);
      if (i < 8) orbRing(x, y + 0.6, z, 0.7, 2 + need * 3);
    });
    for (let i = 0; i < 50; i++) orb(x - 1.6 + (i % 10) * 0.35, y + 0.6 + (i % 2) * 0.3, z - 0.9 + Math.floor(i / 10) * 0.5);
    zipLine(v3(x + 1.9, y + 1.4, z), v3(x + 34, 2.4, z + 6));
  });

  /* ---- south: the first jungle gym, now the easy yard ---- */
  part(0, 0, () => {
    box(-20.4, 2.5, -1.7, 0.6, 5, 7.8, C.violet); box(-20.4, 5.05, -1.7, 0.6, 0.1, 7.8, C.pink); // the two rock walls stand on their own now
    box(20.4, 2.5, 9.6, 0.6, 5, 7.4, C.violet); box(20.4, 5.05, 9.6, 0.6, 0.1, 7.4, C.pink);
    // ROCK WALL 1, easy (green): big holds close together, on the left wall
    box(-20.08, 2.45, -1.7, 0.08, 4.7, 7.4, C.green);
    for (let row = 0; row < 7; row++) for (let i = 0; i < 9; i++)
      ball(-20.0, 0.7 + row * 0.62, -4.9 + i * 0.75 + (row % 2) * 0.37 + rnd() * 0.12, 0.13 + rnd() * 0.05, GRAB);
    box(-19.92, 5.14, -1.7, 0.12, 0.16, 7.2, GRAB);
    orb(-19.5, 1.8, -3.4); orb(-19.5, 3.4, -0.3); for (const z of [-3.2, -1.7, -0.2]) orb(-20.4, 5.75, z);

    // ROCK WALL 2, harder (orange): fewer holds that zigzag, on the right wall
    box(20.08, 2.45, 9.6, 0.08, 4.7, 7.0, C.orange);
    for (const lane of [7.9, 11.2]) for (let i = 0; i < 8; i++)
      ball(20.0, 0.85 + i * 0.54, lane + (i % 2 ? -0.38 : 0.38) + (rnd() - 0.5) * 0.12, 0.1, GRAB);
    box(19.92, 5.14, 9.6, 0.12, 0.16, 6.8, GRAB);
    orb(19.5, 2.4, 7.9); orb(19.5, 3.6, 11.2); for (const z of [8.1, 9.6, 11.1]) orb(20.4, 5.75, z);

    // ROCK WALL 3, hardest (red): leans over you, with small holds far apart
    const lean = 0.38, sc = v3(-9, 3.45, -18.2), up = v3(0, Math.cos(lean), Math.sin(lean)), out = v3(0, -Math.sin(lean), Math.cos(lean));
    box(sc.x, sc.y, sc.z, 5.2, 7.4, 0.4, C.red, { rx: lean });
    const onSlab = (u, v, off) => sc.clone().addScaledVector(up, v).addScaledVector(out, off).add(v3(u, 0, 0));
    for (const [lane, gap] of [[-1.35, 0.62], [1.35, 0.78]]) for (let i = 0, v = -2.75; v < 3.3; i++, v += gap) {
      const p = onSlab(lane + (i % 2 ? -0.34 : 0.34) + (rnd() - 0.5) * 0.16, v, 0.25);
      ball(p.x, p.y, p.z, 0.08, GRAB);
    }
    const lip = onSlab(0, 3.66, 0.26); box(lip.x, lip.y, lip.z, 5, 0.13, 0.13, GRAB, { rx: lean });
    box(-9, 6.86, -18.45, 5.2, 0.2, 2.9, C.red);
    for (const x of [-10.6, -9.8, -9, -8.2, -7.4]) orb(x, 7.45, -18.6);

    // the tower
    const tx = 0, tz = -2, H = 2.4;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bar(v3(tx + sx * H, 0, tz + sz * H), v3(tx + sx * H, 8.1, tz + sz * H), 0.12, C.pink);
    floorWithHole(tx, 2.1, tz, H, 1.7, 1, 1, C.violet);
    floorWithHole(tx, 4.2, tz, H, 1.7, -1, 1, C.violet);
    floorWithHole(tx, 6.3, tz, H, 1.7, 1, -1, C.violet);
    for (let y = 0.5; y < 6.2; y += 0.5) box(H + 0.08, y, tz, 0.26, 0.08, 2 * H - 0.2, GRAB);
    for (const y of [2.1, 6.3]) bar(v3(-H, y + 0.55, tz - H), v3(-H, y + 0.55, tz + H), 0.045, C.lilac);
    box(-1.45, 8.75, tz, 3.6, 0.16, 5.8, C.pink, { rz: 0.55 });
    box(1.45, 8.75, tz, 3.6, 0.16, 5.8, C.pink, { rz: -0.55 });
    for (const [x, y, z] of [[-1.2, 2.6, -3.2], [-1.2, 2.6, -1], [1.2, 4.7, -3.2], [1.2, 4.7, -0.8], [-1.2, 6.8, -3.2], [-1.2, 6.8, -0.8], [0, 10.3, -2]]) orb(x, y, z);

    // the slide
    const drop = 4.05, run = 7.4, ang = Math.atan2(drop, run), len = Math.hypot(drop, run), mx = -H - run / 2;
    box(mx, drop / 2 + 0.03, tz, len, 0.16, 1.5, C.orange, { rz: ang, slick: true });
    for (const s of [-1, 1]) box(mx - Math.sin(ang) * 0.15, drop / 2 + 0.17, tz + s * 0.81, len, 0.44, 0.12, C.pink, { rz: ang, slick: true });
    for (const s of [-1, 1]) bar(v3(mx, 0, tz + s * 0.7), v3(mx, drop / 2 - 0.15, tz + s * 0.7), 0.08, C.pink);
    for (const t of [0.25, 0.5, 0.75]) orb(-H - run * t, drop * (1 - t) + 0.7, tz);

    // stepping blocks up to the first floor
    [[-1.6, 9.2, 0.6], [-3.6, 7.6, 1.1], [-4.4, 5.2, 1.6], [-3.2, 3.0, 2.1]].forEach(([x, z, h], i) => {
      box(x, h / 2, z, 1.25, h, 1.25, [C.green, C.orange, C.lilac, C.pink][i], { ry: i * 0.35 }); orb(x, h + 0.5, z);
    });
    orb(0, 0.6, 12.6); orb(0, 0.9, 11.2); orb(0, 0.6, 9.8);

    // the big tree with a deck, and the bridge to it
    const bz = -15.2;
    bar(v3(0, 0, bz), v3(0, 9.5, bz), 0.6, C.violet, RIM);
    for (const s of [-1, 1]) {
      box(s * 1.6, 4.1, bz, 1.9, 0.2, 5.1, C.violet);
      box(0, 4.1, bz + s * 1.6, 1.3, 0.2, 1.9, C.violet);
      orb(s * 1.7, 4.7, bz);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.4, y = 5.2 + i * 0.62;
      bar(v3(0, y, bz), v3(Math.cos(a) * 2.7, y + 0.6, bz + Math.sin(a) * 2.7), 0.18, C.violet, RIM);
    }
    ball(0, 10.8, bz, 2.6, C.emerald);
    for (let i = 0; i < 6; i++) ball(Math.cos(i * 1.05) * 2.6, 9.9 + (i % 2) * 0.7, bz + Math.sin(i * 1.05) * 2.6, 1.6, i % 2 ? C.emerald : C.green);
    orb(0, 13.9, bz);
    const from = tz - H, to = bz + 2.55, N = 14;
    const sag = t => 4.15 - Math.sin(t * Math.PI) * 0.75;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N;
      box(0, sag(t), from + (to - from) * t, 1.5, 0.1, 0.44, i % 2 ? C.lilac : C.violet);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const a = i / 7, b = (i + 1) / 7;
      bar(v3(s * 0.85, sag(a) + 0.75, from + (to - from) * a), v3(s * 0.85, sag(b) + 0.75, from + (to - from) * b), 0.04, C.pink);
    }
    for (const t of [0.2, 0.5, 0.8]) orb(0, sag(t) + 0.6, from + (to - from) * t);

    // the bar cube, a real jungle gym
    const gx = 11, gz = -5.5, S = 1.25;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const a = (i - 1.5) * S, b = (j - 1.5) * S, e = 1.5 * S;
      bar(v3(gx + a, 0, gz + b), v3(gx + a, 3 * S + 0.02, gz + b), 0.05, C.pink);
      if (j) {
        bar(v3(gx - e, j * S, gz + a), v3(gx + e, j * S, gz + a), 0.05, C.violet);
        bar(v3(gx + a, j * S, gz - e), v3(gx + a, j * S, gz + e), 0.05, C.lilac);
      }
    }
    for (const y of [0.65, 1.9, 3.1, 4.35]) orb(gx, y, gz);

    // floating light blue blocks from the top of the cube up to a sky deck
    for (const [x, y, z] of [[12.2, 4.75, -4.0], [12.9, 5.55, -3.2], [13.5, 6.35, -2.4], [13.6, 7.1, -1.5]]) box(x, y, z, 0.42, 0.42, 0.42, GRAB, { ry: 0.5 });
    box(13.6, 7.55, 0.1, 2.5, 0.2, 2.5, C.pink);
    orb(12.5, 5.7, -3.1); orb(13.9, 7.2, -2.5); for (const [a, b] of [[-0.7, -0.5], [0.7, -0.5], [0, 0.7]]) orb(13.6 + a, 8.15, 0.1 + b);

    // the climbing dome
    const dx = -12, dz = 9.5, R = 3.5, sides = 10;
    const spot = (ring, i) => { const e = ring / 4 * Math.PI / 2, a = (i + (ring % 2) / 2) / sides * Math.PI * 2; return v3(dx + Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, dz + Math.sin(a) * Math.cos(e) * R); };
    for (let ring = 0; ring < 4; ring++) for (let i = 0; i < sides; i++) {
      const p = spot(ring, i);
      if (ring) bar(p, spot(ring, i + 1), 0.05, C.orange);
      if (ring < 3) { bar(p, spot(ring + 1, i), 0.05, C.pink); bar(p, spot(ring + 1, i + (ring % 2 ? 1 : -1)), 0.05, C.pink); }
    }
    orb(dx, 0.7, dz); orb(dx, 1.9, dz); orb(dx, 4.0, dz);

    // monkey bars: grab each light blue bar
    const my = 2.35;
    for (const x of [5, 13]) {
      box(x + (x < 9 ? -0.9 : 0.9), 0.6, 5, 1.6, 1.2, 2, C.violet);
      for (const s of [-1, 1]) bar(v3(x, 0, 5 + s * 0.75), v3(x, my, 5 + s * 0.75), 0.08, C.pink);
    }
    for (const s of [-1, 1]) bar(v3(5, my, 5 + s * 0.75), v3(13, my, 5 + s * 0.75), 0.05, C.pink);
    for (let i = 0; i <= 13; i++) bar(v3(5 + i * 8 / 13, my, 4.32), v3(5 + i * 8 / 13, my, 5.68), 0.04, GRAB);
    for (const x of [6.5, 9, 11.5]) orb(x, 1.35, 5);
    orb(7.8, 2.95, 5); orb(10.3, 2.95, 5);

    // two walls close together: push on both to climb
    for (const s of [-1, 1]) box(-11, 2.6, -13.5 + s * 0.78, 5, 5.2, 0.4, s > 0 ? C.pink : C.orange);
    box(-14.6, 5.1, -13.5, 2.2, 0.2, 3, C.violet);
    for (const s of [-1, 1]) bar(v3(-15.4, 0, -13.5 + s * 1.3), v3(-15.4, 5, -13.5 + s * 1.3), 0.1, C.pink);
    for (const y of [1.4, 2.9, 4.4]) orb(-11, y, -13.5);
    orb(-14.6, 5.75, -13.5);

    // climbing ropes
    for (const x of [3.6, 7.0]) bar(v3(x, 0, -11), v3(x, 6, -11), 0.1, C.pink);
    bar(v3(3.6, 6, -11), v3(7.0, 6, -11), 0.1, C.pink);
    for (const x of [4.6, 6.0]) {
      bar(v3(x, 0.7, -11), v3(x, 5.9, -11), 0.035, GRAB);
      for (let y = 0.7; y < 5.8; y += 0.85) ball(x, y, -11, 0.075, GRAB);
    }
    orb(5.3, 1.6, -11); orb(5.3, 3.4, -11); orb(5.3, 5.2, -11); orb(5.3, 6.7, -11);

    // the tunnel
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      box(9.5, 1.02 + Math.sin(a) * 0.95, 11.5 + Math.cos(a) * 0.95, 5.5, 0.88, 0.1, i % 2 ? C.green : C.violet, { rx: -a });
    }
    for (const x of [8, 9.5, 11]) orb(x, 1.0, 11.5);

    [[7, -16.4, 6.5], [15.5, -14.5, 7.5], [17, 3.0, 5.4], [15.5, 16, 7], [-17, -9.5, 6.5], [-6.5, 16, 6], [-6.4, -8.6, 7]].forEach(t => tree(...t));
    [[7.6, 15.5, 0.9], [9, 16.3, 0.6], [-17, 3.6, 1.1], [17, -8.5, 1.2]].forEach(([x, z, r]) => ball(x, r * 0.35, z, r, C.lilac));
    zipLine(v3(1.3, 7.3, 1.05), v3(5.0, 2.5, 18.2));
    for (const t of [0.3, 0.5, 0.7]) orb(1.3 + 3.7 * t, 6.35 - 4.8 * t, 1.05 + 17.15 * t);
  });

  /* ---- the city around it, only to look at ---- */
  part(0, 0, () => {
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 34; i++) {
      const a = (i + ring * 0.4) / 34 * 6.283 + rnd() * 0.1, d = 150 + ring * 32 + rnd() * 14, h = 14 + ring * 11 + rnd() * (18 + ring * 13), w = 14 + rnd() * 12;
      box(Math.cos(a) * d, h / 2, Math.sin(a) * d, w, h, w, (i + ring) % 2 ? C.pink : C.violet, { ry: -a, city: true });
    }
  });
}

