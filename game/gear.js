/* ================= GEAR =================
   ITEMS: panels you can carry. cls is the class: upgrade (works on your right arm), weapon (works on the back of
   your right hand) or armor (works on the back of your left hand). To add a new one, add it here, give it a symbol in
   icon() and, if it is a weapon or armor, say what it does in useGear(). The shop, panels and arms do the rest.
   PERMANENT: always on once you buy them, shown on your left arm. */
const ITEMS = [
  { id: 'dash', cls: 'upgrade', name: 'DASH', icon: 'dash', color: '#ff4da3', price: [50, 150, 400, 900, 2000], tiers: ['1 small dash', '1 stronger dash', '2 stronger dashes', '2 powerful dashes', '3 powerful dashes'] },
  { id: 'speed', cls: 'upgrade', name: 'SPEED BOOST', icon: 'speed', color: '#39ff14', price: [25, 75, 200, 500, 1200], tiers: ['5% faster', '10% faster', '15% faster', '20% faster', '25% faster'] },
  { id: 'sword', cls: 'weapon', name: 'SWORD', icon: 'sword', color: '#ff9d4d', price: [40, 150, 400, 1000, 2500], tiers: ['20 damage', '20 damage, bigger', '30 damage', '35 damage, large', '45 damage, huge'], damage: [20, 20, 30, 35, 45], size: [0.55, 0.7, 0.7, 0.9, 1.15] },
  { id: 'ball', cls: 'weapon', name: 'ENERGY BALL', icon: 'ball', color: '#d58bff', price: [100, 250, 700, 1800, 8000], tiers: ['up to 10 damage', 'up to 10, faster', 'up to 20 damage', 'up to 25, very fast', 'up to 60 damage!'], damage: [10, 10, 20, 25, 60], speed: [10, 14, 14, 22, 26] },
  { id: 'armor', cls: 'armor', name: 'ARMOR', icon: 'armor', color: '#ffd24d', price: [60, 200, 500, 1200, 3000], tiers: ['+1 defense', '+3 defense', '+5 defense', '+7 defense', '+10 defense'], defense: [1, 3, 5, 7, 10] },
  { id: 'shield', cls: 'armor', name: 'SHIELD', icon: 'shield', color: '#ff7a5c', price: [80, 250, 600, 1500, 4000], tiers: ['blocks 50%, small', 'blocks 50%, medium', 'blocks 60%, medium', 'blocks 60%, large', 'blocks 75%, large'], block: [0.5, 0.5, 0.6, 0.6, 0.75], size: [0.2, 0.28, 0.28, 0.38, 0.38] },
];
const PERMANENT = [
  { id: 'speedForever', name: 'SPEED BOOST', icon: 'speed', color: '#39ff14', price: [500, 1500, 4500, 13500, 40000], tiers: ['5% faster', '10% faster', '15% faster', '20% faster', '25% faster'] },
  { id: 'defenseForever', name: 'DEFENSE', icon: 'defense', color: '#ffd24d', price: [350, 1000, 3000, 9000, 27000], tiers: ['+1 defense', '+3 defense', '+5 defense', '+10 defense', '+20 defense'], defense: [1, 3, 5, 10, 20] },
];
const ALL = [...ITEMS, ...PERMANENT], find = id => ALL.find(u => u.id === id);
const DASH = [{ n: 0, v: 0 }, { n: 1, v: 8 }, { n: 1, v: 11 }, { n: 2, v: 11 }, { n: 2, v: 14 }, { n: 3, v: 14 }]; // how many, how fast (meters per second)
const SPEED = 0.05; // every speed tier adds this much
const own = {}, spots = [null, null, null], pads = { left: null, right: null }; // what you bought, your 3 spots, the backs of your hands
const padFor = { weapon: 'right', armor: 'left' };
for (const u of ALL) own[u.id] = 0;
try {
  const s = JSON.parse(localStorage.getItem('neon-strider-vr-gear')) || {}, taken = new Set();
  for (const u of ALL) own[u.id] = Math.min(5, Math.max(0, Math.floor(s.own && s.own[u.id]) || 0));
  const good = id => { const u = ITEMS.find(u => u.id === id); if (!u || !own[id] || taken.has(id)) return null; taken.add(id); return id; };
  for (const p of ['left', 'right']) { const id = s.pads && s.pads[p]; if (id && find(id) && padFor[find(id).cls] === p) pads[p] = good(id); }
  (Array.isArray(s.spots) ? s.spots : []).slice(0, 3).forEach((id, i) => { spots[i] = good(id); });
} catch (e) {}
const equipped = id => spots.includes(id) ? own[id] : 0;
const inHand = (p, id) => pads[p] === id ? own[id] : 0;
const defense = () => { const a = inHand('left', 'armor'), b = own.defenseForever; return (a ? find('armor').defense[a - 1] : 0) + (b ? find('defenseForever').defense[b - 1] : 0); };
function useUpgrades() {
  player.boost = SPEED * (equipped('speed') + own.speedForever);
  const n = DASH[equipped('dash')].n; if (n !== player.dashMax) player.dashes = n; player.dashMax = n;
}
useUpgrades();
const saveAll = () => { try { localStorage.setItem('neon-strider-vr-gems', gems); localStorage.setItem('neon-strider-vr-gear', JSON.stringify({ own, spots, pads })); } catch (e) {} };

/* ---- the symbols, all drawn by hand ---- */
function shapeOf(x, points, fill, line, w) {
  x.beginPath(); points.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath();
  x.lineJoin = 'round'; if (line) { x.strokeStyle = line; x.lineWidth = w; x.stroke(); } x.fillStyle = fill; x.fill();
}
// 0 red X, 1 gray circle, 2 green square, 3 orange diamond, 4 royal blue upside down triangle, 5 silver star
function tierMark(x, tier, cx, cy, r) {
  const edge = '#050712', w = r * 0.5;
  if (tier === 0) {
    x.lineCap = 'round';
    for (const [c, k] of [[edge, 0.75], ['#ff2d46', 0.4]]) { x.strokeStyle = c; x.lineWidth = r * k; x.beginPath(); for (const s of [-1, 1]) { x.moveTo(cx - r * 0.7, cy - s * r * 0.7); x.lineTo(cx + r * 0.7, cy + s * r * 0.7); } x.stroke(); }
  } else if (tier === 1) { x.beginPath(); x.arc(cx, cy, r * 0.88, 0, 7); x.strokeStyle = edge; x.lineWidth = w; x.stroke(); x.fillStyle = '#9aa3b2'; x.fill(); }
  else if (tier === 2) shapeOf(x, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * r * 0.8, cy + b * r * 0.8]), '#22e04a', edge, w);
  else if (tier === 3) shapeOf(x, [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([a, b]) => [cx + a * r * 1.1, cy + b * r * 1.1]), '#ff8a1f', edge, w);
  else if (tier === 4) shapeOf(x, [[-1, -0.75], [1, -0.75], [0, 1]].map(([a, b]) => [cx + a * r * 1.05, cy + b * r * 1.05]), '#2b50ff', edge, w);
  else shapeOf(x, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, k = r * (i % 2 ? 0.52 : 1.22); return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; }), '#e3e9f5', edge, w);
}
const chestPlate = [[-0.78, -0.8], [-0.36, -0.9], [-0.2, -0.56], [0.2, -0.56], [0.36, -0.9], [0.78, -0.8], [0.7, -0.1], [0.56, 0.2], [0.5, 0.86], [-0.5, 0.86], [-0.56, 0.2], [-0.7, -0.1]];
const swordShape = [[0, -1], [0.17, -0.74], [0.17, 0.3], [0.52, 0.3], [0.52, 0.5], [0.13, 0.5], [0.13, 0.95], [-0.13, 0.95], [-0.13, 0.5], [-0.52, 0.5], [-0.52, 0.3], [-0.17, 0.3], [-0.17, -0.74]];
function icon(x, name, cx, cy, r, color) {
  x.save(); x.translate(cx, cy); x.scale(r, r); x.shadowColor = color; x.shadowBlur = 14; x.strokeStyle = color; x.fillStyle = color; x.lineCap = 'round';
  if (name === 'speed') shapeOf(x, [[0.22, -0.95], [-0.62, 0.14], [-0.06, 0.14], [-0.24, 0.95], [0.62, -0.2], [0.06, -0.2]], color);
  else if (name === 'dash') { shapeOf(x, [[0.05, -0.75], [0.95, 0], [0.05, 0.75], [0.3, 0]], color); x.lineWidth = 0.17; for (const [a, y] of [[-0.6, -0.42], [-0.92, 0], [-0.6, 0.42]]) { x.beginPath(); x.moveTo(a, y); x.lineTo(y ? -0.12 : 0.05, y); x.stroke(); } }
  else if (name === 'sword') { x.rotate(0.7); shapeOf(x, swordShape, color); }
  else if (name === 'ball') { x.beginPath(); x.arc(0, 0, 0.5, 0, 7); x.fill(); x.lineWidth = 0.13; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(0, 0, 0.82, i * 2.09, i * 2.09 + 1.15); x.stroke(); } x.shadowBlur = 0; x.fillStyle = '#fff'; x.beginPath(); x.arc(-0.14, -0.14, 0.18, 0, 7); x.fill(); }
  else if (name === 'shield') { x.beginPath(); x.moveTo(0, -0.95); x.quadraticCurveTo(0.4, -0.66, 0.8, -0.66); x.quadraticCurveTo(0.86, 0.5, 0, 0.98); x.quadraticCurveTo(-0.86, 0.5, -0.8, -0.66); x.quadraticCurveTo(-0.4, -0.66, 0, -0.95); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#0d1430'; x.lineWidth = 0.13; x.beginPath(); x.moveTo(0, -0.6); x.lineTo(0, 0.62); x.moveTo(-0.5, -0.12); x.lineTo(0.5, -0.12); x.stroke(); }
  else { shapeOf(x, chestPlate, color); x.shadowBlur = 0; x.strokeStyle = '#0d1430'; x.lineWidth = name === 'defense' ? 0.2 : 0.1; x.beginPath(); if (name === 'defense') { x.moveTo(0, -0.28); x.lineTo(0, 0.48); x.moveTo(-0.37, 0.1); x.lineTo(0.37, 0.1); } else { x.moveTo(0, -0.5); x.lineTo(0, 0.8); x.moveTo(-0.5, 0.2); x.lineTo(0.5, 0.2); } x.stroke(); }
  x.restore();
}
// the class of a panel: up arrow = upgrade, sword = weapon, chest plate = armor
function classMark(x, cls, cx, cy, r) {
  x.save(); x.translate(cx, cy); x.scale(r, r);
  const s = cls === 'upgrade' ? [[0, -1], [0.85, -0.05], [0.34, -0.05], [0.34, 0.95], [-0.34, 0.95], [-0.34, -0.05], [-0.85, -0.05]] : cls === 'weapon' ? swordShape : chestPlate;
  shapeOf(x, s, '#f4f7ff', '#050712', 0.45); x.restore();
}
function gemMark(x, cx, cy, r) { // the money
  x.save(); x.translate(cx, cy); x.scale(r, r); x.shadowColor = '#ff6fe0'; x.shadowBlur = 12;
  shapeOf(x, [[-0.55, -0.75], [0.55, -0.75], [1, -0.2], [0, 1], [-1, -0.2]], '#ff5fd7'); x.shadowBlur = 0;
  shapeOf(x, [[-0.55, -0.75], [0, -0.2], [-1, -0.2]], '#ff9cea'); shapeOf(x, [[0.55, -0.75], [1, -0.2], [0, -0.2]], '#ffb8f1'); shapeOf(x, [[-0.4, -0.2], [0.4, -0.2], [0, 1]], '#ff8ae4'); x.restore();
}
// one gear panel: symbol in the middle, class top left, tier top right
function drawPanel(x, u, cx, cy, s) {
  const isDash = u.id === 'dash', many = isDash && player.dashMax > 1 && spots.includes('dash');
  x.fillStyle = '#101838'; x.strokeStyle = { upgrade: '#ff4da3', weapon: '#ff9d4d', armor: '#ffd24d' }[u.cls]; x.lineWidth = s * 0.045; x.beginPath(); x.roundRect(cx - s / 2, cy - s / 2, s, s, s * 0.16); x.fill(); x.stroke();
  icon(x, u.icon, many ? cx - s * 0.1 : cx, cy + s * 0.09, s * 0.29, isDash && spots.includes('dash') && !player.dashes ? '#6b7280' : u.color);
  if (many) { x.font = `900 ${s * 0.36}px Orbitron, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = s * 0.1; x.strokeStyle = '#080c1c'; x.strokeText(player.dashes, cx + s * 0.3, cy + s * 0.29); x.fillStyle = player.dashes ? '#fff' : '#9aa3b2'; x.fillText(player.dashes, cx + s * 0.3, cy + s * 0.29); }
  classMark(x, u.cls, cx - s * 0.34, cy - s * 0.32, s * 0.105); tierMark(x, own[u.id], cx + s * 0.34, cy - s * 0.33, s * 0.115);
}

/* ---- what your arms show ---- */
function armPanel(w, h, wide) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide * h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.renderOrder = 5; m.visible = false; scene.add(m);
  return { x: c.getContext('2d'), t, m, w, h, wide };
}
const leftArm = armPanel(330 + PERMANENT.length * 126, 206, 0.2), rightArm = armPanel(476, 168, 0.2), SPOT_Y = 84;
function plate(p, color) { p.x.clearRect(0, 0, p.w, p.h); p.x.fillStyle = 'rgba(8,12,28,0.9)'; p.x.strokeStyle = color; p.x.lineWidth = 6; p.x.beginPath(); p.x.roundRect(5, 5, p.w - 10, p.h - 10, 32); p.x.fill(); p.x.stroke(); }
// left: your health on top, under it your gems and every permanent upgrade with its tier
function drawLeft() {
  const { x, t, w } = leftArm, text = num(gems), k = Math.max(0, player.health) / 100, y = 138, full = w - 44; plate(leftArm, '#ff8ae4');
  x.fillStyle = '#1b2138'; x.beginPath(); x.roundRect(22, 20, full, 46, 23); x.fill();
  if (k > 0) { x.fillStyle = k > 0.5 ? '#2dd35f' : k > 0.25 ? '#ffb02e' : '#ff3b4e'; x.beginPath(); x.roundRect(22, 20, Math.max(46, full * k), 46, 23); x.fill(); }
  const hp = Math.ceil(player.health); x.font = '900 36px Orbitron, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = '#080c1c'; x.lineJoin = 'round'; x.strokeText(hp, w / 2, 45); x.fillStyle = '#fff'; x.fillText(hp, w / 2, 45);
  gemMark(x, 64, y - 2, 30); let size = 64; do { x.font = `900 ${size}px Orbitron, sans-serif`; size -= 4; } while (x.measureText(text).width > 200 && size > 20);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(text, 212, y);
  PERMANENT.forEach((u, i) => { const cx = 380 + i * 126; icon(x, u.icon, cx, y + 2, 38, own[u.id] ? u.color : '#64748b'); tierMark(x, own[u.id], cx + 38, y - 34, 17); });
  t.needsUpdate = true; $('gemText').textContent = text; $('healthText').textContent = hp;
}
// right: your 3 spots
function drawRight() {
  const { x, t } = rightArm; plate(rightArm, '#ff4da3');
  for (let i = 0; i < 3; i++) { const cx = 90 + i * 148, u = spots[i] && find(spots[i]); if (u) drawPanel(x, u, cx, SPOT_Y, 134); else { x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 4; x.beginPath(); x.roundRect(cx - 66, SPOT_Y - 66, 132, 132, 22); x.stroke(); } }
  t.needsUpdate = true;
}
const cq = v3();
const spotAt = (i, out) => rightArm.m.localToWorld(out.set(((90 + i * 148) / 476 - 0.5) * rightArm.wide, (0.5 - SPOT_Y / rightArm.h) * rightArm.wide * rightArm.h / rightArm.w, 0));
function placeArms() {
  [leftArm, rightArm].forEach(({ m }, i) => { const g = gloves[i]; m.visible = g.visible; if (!g.visible) return;
    m.position.set(0, 0, 0.125).applyQuaternion(g.quaternion).add(g.position); m.position.addScaledVector(cq.copy(player.head).sub(m.position).normalize(), 0.09); m.lookAt(player.head); m.updateMatrixWorld(); });
}

/* ================= BOARDS =================
   The shop, the gear wall and the sign. Boards can have buttons that you press with your hand. */
const buttons = [];
function makeBoard(x, z, turn, w, h, y, color, px = 600) {
  const c = document.createElement('canvas'); c.width = w * px; c.height = h * px; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const b = { o: v3(x, y, z), right: v3(Math.cos(turn), 0, -Math.sin(turn)), out: v3(Math.sin(turn), 0, Math.cos(turn)), turn, w, h, px, x: c.getContext('2d'), t, paint: new THREE.MeshBasicMaterial({ map: t }), X: u => (u + w / 2) * px, Y: v => (h / 2 - v) * px };
  b.at = (u, v, n) => b.o.clone().addScaledVector(b.right, u).addScaledVector(b.out, n).setY(y + v);
  b.plane = (g, u, v, n) => { const m = new THREE.Mesh(g, b.paint); m.position.copy(b.at(u, v, n)); m.rotation.y = turn; scene.add(m); return m; };
  b.solid = (u, v, n, bw, bh, bd, col) => { const p = b.at(u, v, n); const keep = into; into = newMesh(); box(p.x, p.y, p.z, bw, bh, bd, col, { ry: turn }); scene.add(toMesh(into)); into = keep; };
  b.text = (s, u, v, size, col, align = 'left', max, big) => { const q = b.x; q.font = `${big ? 900 : 700} ${size * px}px ${big ? 'Orbitron' : 'Rajdhani'}, sans-serif`; q.fillStyle = col; q.textAlign = align; q.textBaseline = 'middle'; q.fillText(s, b.X(u), b.Y(v), max ? max * px : undefined); };
  b.clear = () => { b.x.shadowBlur = 0; b.x.fillStyle = '#080c1c'; b.x.fillRect(0, 0, c.width, c.height); };
  b.solid(0, 0, 0, w + 0.14, h + 0.14, 0.14, color); b.plane(new THREE.PlaneGeometry(w, h), 0, 0, 0.072);
  for (const s of [-1, 1]) { const p = b.at(s * w * 0.42, 0, 0), keep = into; into = newMesh(); bar(p.clone().setY(-0.2), p.clone().setY(y - h / 2), 0.05, '#ffb3f0', SOFT); scene.add(toMesh(into)); into = keep; }
  return b;
}
function addButton(b, u, v, w, h, look, press) {
  b.solid(u, v, 0.085, w, h, 0.06, C.violet); const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let k = 0; k < 4; k++) uv.setXY(k, (u + (uv.getX(k) - 0.5) * w + b.w / 2) / b.w, (v + (uv.getY(k) - 0.5) * h + b.h / 2) / b.h);
  buttons.push({ b, u, v, w, h, look, press, face: b.plane(g, u, v, 0.117), down: false });
}
function paintButtons(b) { for (const q of buttons) if (q.b === b) { const [label, back, ink] = q.look(); b.x.fillStyle = back; b.x.fillRect(b.X(q.u - q.w / 2), b.Y(q.v + q.h / 2), q.w * b.px, q.h * b.px); b.text(label, q.u, q.v - 0.003, 0.062, ink, 'center', q.w - 0.05, true); } }
let pressWait = 0;
function useButtons(dt) {
  pressWait = Math.max(0, pressWait - dt); const head = player.head; if (Math.hypot(head.x, head.z) > 9) return;
  for (const q of buttons) {
    let touch = -1, close = false;
    player.hands.forEach((h, i) => { if (!h.on) return; cq.copy(h.last).sub(q.b.o); const u = Math.abs(cq.dot(q.b.right) - q.u), v = Math.abs(cq.y - q.v), n = cq.dot(q.b.out) - 0.115;
      if (u < q.w / 2 + 0.01 && v < q.h / 2 + 0.03 && n > -0.02 && n < 0.065) touch = i; if (u < q.w / 2 + 0.05 && v < q.h / 2 + 0.07 && n > -0.1 && n < 0.12) close = true; });
    if (touch >= 0 && !q.down) { q.down = true; if (!pressWait) { pressWait = 0.35; q.press(); buzz(touch, 0.9, 50); } } else if (!close) q.down = false;
  }
}

/* ---- the shop ---- */
let shopSays = 'Press the buttons with your hand', shopGood = true, onShop = () => {};
const shops = [[-2.42, -3.55, 0.6, ITEMS.slice(0, 4)], [2.42, -3.55, -0.6, [...ITEMS.slice(4), ...PERMANENT]]].map(([x, z, turn, list]) => {
  const b = makeBoard(x, z, turn, 4, 1.24, 0.95, C.pink); b.list = list; const w = 4 / list.length;
  list.forEach((u, i) => { u.left = -2 + i * w + 0.02; u.w = w - 0.04; addButton(b, -2 + (i + 0.5) * w, -0.5, w - 0.16, 0.16, () => { const t = own[u.id], can = t < 5 && gems >= u.price[t]; return t >= 5 ? ['ALL BOUGHT', '#1e293b', '#94a3b8'] : [t ? 'UPGRADE' : 'BUY', can ? '#22c55e' : '#334155', can ? '#04130a' : '#cbd5e1']; }, () => buy(u)); });
  return b;
});
function buy(u) {
  const t = own[u.id], price = u.price[t], name = (padFor[u.cls] || u.cls ? '' : 'permanent ') + u.name.toLowerCase(); shopGood = false;
  if (t >= 5) shopSays = 'You already have the top tier';
  else if (gems < price) shopSays = `You need ${num(price - gems)} more gem${price - gems === 1 ? '' : 's'}`;
  else { gems -= price; own[u.id]++; shopGood = true; shopSays = t ? `You upgraded the ${name}!` : u.cls ? `You got the ${name}! Grab its panel from the gear wall.` : `You got the ${name}! It is always on.`; }
  if (shopGood) gearChanged(); drawShops(); onShop(shopGood);
}
function drawShops() {
  shops.forEach((b, n) => {
    const x = b.x, k = b.px; b.clear();
    if (!n) { gemMark(x, b.X(-1.9), b.Y(0.53), 0.042 * k); b.text(num(gems), -1.82, 0.525, 0.085, '#fff', 'left', 0.8, true); b.text(shopSays, 1.94, 0.53, 0.085, shopGood ? '#e2e8f0' : '#ff8c9a', 'right', 2.9); }
    else { b.text('ARMOR', -1, 0.53, 0.07, '#ffd24d', 'center', 1.8, true); b.text('PERMANENT UPGRADES', 1, 0.53, 0.07, '#ff8ae4', 'center', 1.9, true); }
    for (const u of b.list) {
      const { left, w } = u, t = own[u.id], mid = left + w / 2; x.fillStyle = '#0d1430'; x.strokeStyle = u.cls ? '#ff4da3' : '#ff8ae4'; x.lineWidth = 4; x.beginPath(); x.roundRect(b.X(left), b.Y(0.45), w * k, 1.04 * k, 22); x.fill(); x.stroke();
      icon(x, u.icon, b.X(left + 0.15), b.Y(0.27), 0.1 * k, t ? u.color : '#64748b'); tierMark(x, t, b.X(left + 0.26), b.Y(0.37), 0.04 * k); if (u.cls) classMark(x, u.cls, b.X(left + 0.05), b.Y(0.385), 0.034 * k);
      b.text(u.name, left + 0.34, 0.31, 0.078, '#fff', 'left', w - 0.38, true); b.text(t ? u.tiers[t - 1] : 'Not bought yet', left + 0.34, 0.2, 0.076, t ? '#e2e8f0' : '#94a3b8', 'left', w - 0.38);
      for (let i = 1; i <= 5; i++) { x.globalAlpha = i <= t ? 1 : 0.28; tierMark(x, i, b.X(mid + (i - 3) * 0.165), b.Y(0.07), 0.037 * k); x.globalAlpha = 1; }
      if (t < 5) { b.text('Next: ' + u.tiers[t], mid, -0.08, 0.076, '#fff', 'center', w - 0.08); const p = num(u.price[t]); x.font = `900 ${0.095 * k}px Orbitron, sans-serif`; const pw = x.measureText(p).width / k; gemMark(x, b.X(mid - pw / 2 - 0.04), b.Y(-0.25), 0.042 * k); b.text(p, mid + 0.04, -0.255, 0.095, gems >= u.price[t] ? '#ffb8f1' : '#ff8c9a', 'center', w - 0.2, true); }
      else b.text('Top tier!', mid, -0.16, 0.09, '#e3e9f5', 'center', w - 0.1, true);
    }
    paintButtons(b); b.t.needsUpdate = true;
  });
}

/* ---- the gear wall, and carrying panels ---- */
const wall = makeBoard(-4.35, 0.5, Math.PI / 2, 1.5, 1.2, 0.95, C.orange), wallSpot = i => [(i % 3 - 1) * 0.46, i < 3 ? 0.16 : -0.3];
function drawWall() {
  wall.clear(); wall.text('YOUR GEAR', 0, 0.5, 0.1, '#fff', 'center', 1.4, true); wall.text('Grab a panel with the lower trigger', 0, 0.4, 0.066, '#ffc48a', 'center', 1.42);
  ITEMS.forEach((u, i) => { const [a, b] = wallSpot(i), x = wall.x, s = 0.36 * wall.px; x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 4; x.setLineDash([12, 9]); x.beginPath(); x.roundRect(wall.X(a) - s / 2, wall.Y(b) - s / 2, s, s, 22); x.stroke(); x.setLineDash([]);
    if (!own[u.id]) { x.globalAlpha = 0.3; icon(x, u.icon, wall.X(a), wall.Y(b + 0.04), 0.085 * wall.px, '#94a3b8'); x.globalAlpha = 1; wall.text('Buy it first', a, b - 0.12, 0.052, '#94a3b8', 'center', 0.34); } else wall.text(isOut(u.id) ? 'You have it on' : '', a, b, 0.056, '#94a3b8', 'center', 0.34); });
  wall.text('Right arm: anything.  Right hand: weapon.  Left hand: armor.', 0, -0.545, 0.056, '#e2e8f0', 'center', 1.44); wall.t.needsUpdate = true;
}
const isOut = id => spots.includes(id) || pads.left === id || pads.right === id || player.hands.some(h => h.item === id);
const panels = {}; // the real little panels
for (const u of ITEMS) { const c = document.createElement('canvas'); c.width = c.height = 192; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true })); m.visible = false; m.renderOrder = 6; scene.add(m); panels[u.id] = { u, x: c.getContext('2d'), t, m }; }
function gearChanged() { useUpgrades(); for (const k in panels) { const p = panels[k]; p.x.clearRect(0, 0, 192, 192); if (own[k]) drawPanel(p.x, p.u, 96, 96, 180); p.t.needsUpdate = true; } makeSword(); makeShield(); drawLeft(); drawRight(); drawWall(); saveAll(); }
const handBack = (i, out, far = 0.036) => { const g = gloves[i]; return out.set((i ? 1 : -1) * far, 0.004, -0.004).applyQuaternion(g.quaternion).add(g.position); };
const g1 = v3(), g2 = v3(); let onGear = () => {};
function takeOff(place) { if (place[0] === 'spot') spots[place[1]] = null; else if (place[0] === 'pad') pads[place[1]] = null; }
const fits = (id, place) => place[0] === 'spot' || (place[0] === 'pad' && padFor[find(id).cls] === place[1]);
function putOn(id, place) { if (place[0] === 'spot') spots[place[1]] = id; else if (place[0] === 'pad') pads[place[1]] = id; }
function nearestPlace(i, p, id) { // the spot or hand back that hand i is at
  let best = 0.085, found = null; const test = (place, at) => { const d = at.distanceTo(p); if (d < best && (!id || fits(id, place))) { best = d; found = place; } };
  if (i === 0) { if (player.hands[1].on) { for (let k = 0; k < 3; k++) test(['spot', k], spotAt(k, g2)); test(['pad', 'right'], handBack(1, g2)); } } else if (player.hands[0].on) test(['pad', 'left'], handBack(0, g2));
  return found;
}
function carryGear() {
  const atHome = player.head.x < 1000 && Math.hypot(player.head.x, player.head.z) < 9;
  player.hands.forEach((h, i) => {
    if (!h.on) return; const press = h.squeeze && !h.squeezed; h.squeezed = h.squeeze; g1.copy(h.last);
    if (press && !h.grip && !h.canGrab && !h.item) {
      const place = nearestPlace(i, g1), id = place && (place[0] === 'spot' ? spots[place[1]] : pads[place[1]]);
      if (id) { h.item = id; h.from = place; takeOff(place); }
      else if (atHome) ITEMS.forEach((u, k) => { if (h.item || !own[u.id] || isOut(u.id)) return; const [a, b] = wallSpot(k); if (wall.at(a, b, 0.09).distanceTo(g1) < 0.2) { h.item = u.id; h.from = ['wall']; } });
      if (h.item) { gearChanged(); onGear(i, true); }
    } else if (!h.squeeze && h.item) { // let go: on a spot, or back to where it came from (at home: back on the wall)
      const id = h.item, place = nearestPlace(i, g1, id); h.item = null;
      if (place) { const old = place[0] === 'spot' ? spots[place[1]] : pads[place[1]]; putOn(id, place); if (old && old !== id && h.from[0] !== 'wall' && fits(old, h.from)) putOn(old, h.from); else if (old && old !== id) { const free = spots.indexOf(null); if (free >= 0) spots[free] = old; } }
      else if (!atHome) putOn(id, h.from);
      gearChanged(); onGear(i, !!place);
    }
  });
}
function showPanels() {
  for (const k in panels) { const { m } = panels[k], holder = player.hands.findIndex(h => h.on && h.item === k), pad = pads.left === k ? 0 : pads.right === k ? 1 : -1; m.visible = true;
    if (holder >= 0) { m.position.copy(player.hands[holder].last).addScaledVector(cq.copy(player.head).sub(player.hands[holder].last).normalize(), 0.06); m.lookAt(player.head); m.scale.setScalar(1); }
    else if (pad >= 0) { m.visible = gloves[pad].visible; handBack(pad, m.position); m.quaternion.copy(gloves[pad].quaternion).multiply(q2.setFromAxisAngle(UP, pad ? Math.PI / 2 : -Math.PI / 2)).multiply(q3); m.scale.setScalar(0.62); }
    else if (own[k] && !spots.includes(k)) { const [a, b] = wallSpot(ITEMS.findIndex(u => u.id === k)); m.position.copy(wall.at(a, b, 0.09)); m.rotation.set(0, wall.turn, 0); m.scale.setScalar(3.4); } else m.visible = false; }
}
const q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();

/* ================= WEAPONS AND SHIELD ================= */
const TIER_COLORS = ['', '#b9c2d3', '#3dff6e', '#ff9a3d', '#5470ff', '#f4f7ff'];
let sword = null, shield = null;
const swordTilt = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), 0.35);
function makeSword() {
  const t = own.sword; if (!t || (sword && sword.t === t)) return; if (sword) scene.remove(sword.m); const L = find('sword').size[t - 1], w = 0.028 + t * 0.005;
  const m = model(() => { const q = new THREE.Quaternion().setFromUnitVectors(UP, v3(0, 0, -1)), flat = v3(1, 1, 0.34), put = (g, z) => { g = g.toNonIndexed(); g.computeVertexNormals(); draw(g, new THREE.Matrix4().compose(v3(0, 0, -z), q, flat), TIER_COLORS[t], GLASS); };
    put(new THREE.CylinderGeometry(w * 0.85, w, L * 0.8, 4), 0.1 + L * 0.4); put(new THREE.ConeGeometry(w * 0.85, L * 0.2, 4), 0.1 + L * 0.9);
    drawBar(v3(0, 0, 0.09), v3(0, 0, -0.09), 0.016, '#c9744a'); drawBar(v3(-0.07 - t * 0.008, 0, -0.1), v3(0.07 + t * 0.008, 0, -0.1), 0.014, '#ffd24d', TUBE); drawBall(0, 0, 0.11, 0.024, '#ffd24d', LEAF, 1, 1, 1, 1); });
  m.visible = false; m.frustumCulled = false; scene.add(m); sword = { m, t, L: L + 0.1, tip: v3(), last: v3(), fresh: true };
}
function makeShield() {
  const t = own.shield; if (!t || (shield && shield.t === t)) return; if (shield) scene.remove(shield.m); const r = find('shield').size[t - 1];
  const m = model(() => { const g = new THREE.SphereGeometry(r * 1.6, 8, 2, 0, 6.2832, 0, Math.asin(1 / 1.6)).toNonIndexed(); g.computeVertexNormals(); g.translate(0, -r * 1.6 * Math.cos(Math.asin(1 / 1.6)), 0); draw(g, new THREE.Matrix4(), TIER_COLORS[t], GLASS); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0, b = a + 0.7854; drawBar(v3(Math.sin(a) * r, 0, Math.cos(a) * r), v3(Math.sin(b) * r, 0, Math.cos(b) * r), 0.014, '#ffd24d', TUBE); } for (let i = 0; i < 4; i++) { const a = i * 0.7854; drawBar(v3(Math.sin(a) * r, 0, Math.cos(a) * r), v3(-Math.sin(a) * r, 0, -Math.cos(a) * r), 0.007, TIER_COLORS[t], TUBE); } });
  const glass = new THREE.Mesh(new THREE.CircleGeometry(r, 8).rotateX(-Math.PI / 2).rotateY(0), new THREE.MeshBasicMaterial({ color: TIER_COLORS[t], transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); m.add(glass); // you can look through it
  m.visible = false; m.frustumCulled = false; scene.add(m); shield = { m, t, r, on: false, p: v3() };
}
const bolts = Array.from({ length: 8 }, () => { const m = model(() => drawBall(0, 0, 0, 1, '#e7b3ff', TUBE)); m.visible = false; scene.add(m); return { m, v: v3(), life: 0, damage: 0, r: 0.1 }; });
const charge = { k: 0, m: model(() => drawBall(0, 0, 0, 1, '#e7b3ff', TUBE)) }; charge.m.visible = false; scene.add(charge.m);
let onShoot = () => {}, onSwing = () => {}, onPop = () => {};
// where a weapon is held: your right hand in VR, in front of you on a computer
function useGear(dt, trigger, block, from, aim, hold) {
  const t = own[pads.right] || 0, isSword = trigger && pads.right === 'sword' && t > 0;
  if (sword) {
    sword.m.visible = isSword;
    if (isSword) {
      sword.m.position.copy(from); sword.m.quaternion.copy(hold).multiply(swordTilt); sword.tip.set(0, 0, -sword.L).applyQuaternion(sword.m.quaternion).add(from);
      const fast = sword.fresh ? 0 : sword.tip.distanceTo(sword.last) / dt; sword.last.copy(sword.tip); if (sword.fresh) onSwing(); sword.fresh = false;
      if (fast > 1.6) for (const e of enemies) if (e.active && e.swordWait <= 0 && hitsEnemy(e, from, sword.tip, 0.07)) { e.swordWait = 0.4; damageEnemy(e, find('sword').damage[t - 1], cq.copy(e.p).sub(player.head)); buzz(1, 1, 80); }
    } else sword.fresh = true;
  }
  if (pads.right === 'ball' && t) {
    const b = find('ball');
    if (trigger) { charge.k = Math.min(1, charge.k + dt / 1.5); const r = 0.025 + charge.k * (t === 5 ? 0.13 : 0.085); charge.m.visible = true; charge.m.position.copy(from).addScaledVector(aim, 0.17 + r); charge.m.scale.setScalar(r * (1 + 0.06 * Math.sin(clock.value * 30))); if (!charge.hum) { charge.hum = true; onShoot('charge'); } }
    else if (charge.m.visible) { const o = bolts.find(o => o.life <= 0) || bolts[0]; o.r = charge.m.scale.x; o.m.position.copy(charge.m.position); o.m.scale.setScalar(o.r); o.m.visible = true; o.v.copy(aim).setLength(b.speed[t - 1]); o.damage = Math.max(1, Math.round(b.damage[t - 1] * charge.k)); o.life = 5; charge.k = 0; charge.hum = false; charge.m.visible = false; onShoot('shoot'); }
  } else { charge.m.visible = false; charge.k = 0; charge.hum = false; }
  for (const o of bolts) { if (o.life <= 0) continue; o.life -= dt; g1.copy(o.m.position); o.m.position.addScaledVector(o.v, dt);
    const e = enemies.find(e => e.active && hitsEnemy(e, g1, o.m.position, o.r)); if (e) { damageEnemy(e, o.damage, o.v); o.life = 0; } else if (blockedAt(o.m.position, o.r * 0.6)) { o.life = 0; onPop(); } if (o.life <= 0) o.m.visible = false; }
  if (shield) { const on = block && pads.left === 'shield'; if (on && !shield.on) onSwing(); shield.on = shield.m.visible = on; if (on) { handBack(0, shield.p, 0.085); shield.m.position.copy(shield.p); shield.m.quaternion.copy(gloves[0].quaternion).multiply(q2.setFromAxisAngle(v3(0, 0, 1), Math.PI / 2)); } }
}

/* ================= THE SIGN AND THE BUTTONS THAT TAKE YOU PLACES ================= */
const sign = makeBoard(4.35, 0.2, -Math.PI / 2, 2.5, 1.5, 1.05, C.violet, 480);
function drawSign() {
  sign.clear(); sign.text('HOW TO PLAY', -1.17, 0.63, 0.12, '#fff', 'left', 2.3, true);
  [['Move: ', 'slap the ground and push it back', '#ff8cc3'], ['Grab: ', 'squeeze the lower trigger on light blue', GRAB], ['Swim: ', 'pull your hands through the water', '#a5adff'], ['Orbs: ', 'give you gems for the shop', '#fbbf24'], ['Gear: ', 'put panels on your right arm or hand backs', '#ffc48a'], ['Weapon: ', 'hold the right main trigger', '#ff9d4d'], ['Shield: ', 'hold the left main trigger', '#ff7a5c'], ['Dash: ', 'press A, you fly where you look', '#ff8cc3'], ['Turn: ', 'right stick.   Home: hold X', '#e2e8f0']].forEach(([a, b, c], i) => { const y = 0.46 - i * 0.14; sign.text(a, -1.17, y, 0.105, c, 'left'); sign.text(b, -1.17 + sign.x.measureText(a).width / sign.px, y, 0.105, '#e2e8f0', 'left', 1.95); });
  sign.t.needsUpdate = true;
}
const HOME_START = v3(0, 1.1, 2), TRAINING_START = v3(TX, 1.1, 15); let onTravel = () => {}, travelWait = 0;
function travel(where) { if (travelWait > 0) return; travelWait = 1; placePlayer(where === 'home' ? HOME_START : TRAINING_START, 0, player.headYaw || 0); onTravel(); }
const labels = [];
function bigButton(x, z, label, color, go, group) { // a round pillar with a button on top, and a floating name
  into = newMesh(); bar(v3(x, -0.2, z), v3(x, 0.42, z), 0.26, color, SOFT); const s = box(x, 0.74, z, 0.44, 0.14, 0.44, color); s.press = go; group.add(toMesh(into));
  const c = document.createElement('canvas'); c.width = 768; c.height = 160; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.25), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(x, 1.35, z); group.add(m);
  labels.push({ m, draw() { const q = c.getContext('2d'); q.clearRect(0, 0, 768, 160); q.fillStyle = 'rgba(8,12,28,0.88)'; q.strokeStyle = color; q.lineWidth = 7; q.beginPath(); q.roundRect(6, 6, 756, 148, 40); q.fill(); q.stroke(); q.font = '900 74px Orbitron, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText(label, 384, 84, 700); t.needsUpdate = true; } });
}
bigButton(3.0, 3.1, 'TRAINING', '#ff4da3', () => travel('training'), natureGroup);
bigButton(TX + 2.4, 13.2, 'HOME', '#ff4da3', () => travel('home'), trainingGroup);
function drawAll() { drawShops(); drawSign(); labels.forEach(l => l.draw()); gearChanged(); }

/* ================= DASHING ================= */
const lookWay = v3(0, 0, -1);
let onDash = () => {}, onDashBack = () => {};
function dash() {
  const P = player, d = DASH[equipped('dash')];
  if (!d.n) return;
  if (P.dashes < 1 || P.dashWait > 0) return onDash(false);
  P.dashes--; P.dashWait = 0.35; P.dashSince = 0; P.dashTime = FEEL.dashTime;
  const going = Math.max(0, P.vel.dot(lookWay)), v = Math.max(d.v, going + d.v * 0.4);
  P.dashKeep = Math.max(v * 0.62, going);
  P.vel.copy(lookWay).setLength(v);
  for (const h of P.hands) { h.grip = null; h.since = 9; }
  drawRight(); onDash(true);
}
// touching anything gives your dashes back, just like in Neon Strider
function dashStep(dt) {
  const P = player; P.dashWait = Math.max(0, P.dashWait - dt); P.dashSince += dt;
  if (P.dashes < P.dashMax && P.dashSince > FEEL.dashBack && (P.grounded || P.hands.some(h => h.touching))) { P.dashes = P.dashMax; drawRight(); onDashBack(); }
}
// pink streaks that fly past while you dash
const streaks = (() => {
  const p = []; for (let i = 0; i < 36; i++) { const a = i * 2.4, r = 0.55 + (i % 7) * 0.16, z = -2.4 + (i * 0.73 % 3.2); p.push(Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z - 0.9); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ff4da3', transparent: true, opacity: 0.8 })); m.frustumCulled = false; m.visible = false; scene.add(m); return m;
})();
function showStreaks() {
  const t = player.dashTime; streaks.visible = t > 0; if (t <= 0) return;
  streaks.position.copy(player.head).addScaledVector(player.vel, -0.02); streaks.lookAt(cq.copy(player.head).sub(player.vel)); streaks.material.opacity = 0.85 * t / FEEL.dashTime;
}
