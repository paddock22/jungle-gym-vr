/* ================= ONE STEP OF THE GAME ================= */
const EDGE = 262;
function keepInside() {
  const P = player; toWorld(P.headLocal, P.head); const t = P.head.x > 1000, cx = t ? TX : 0, edge = t ? 130 : EDGE;
  for (const [k, c] of [['x', cx], ['z', 0]]) { const over = Math.abs(P.head[k] - c) - edge; if (over > 0) { const s = Math.sign(P.head[k] - c); P.pos[k] -= s * over; if (P.vel[k] * s > 0) P.vel[k] = 0; } }
  if (!isFinite(P.head.y) || P.head.y < -80) return placePlayer(HOME_START, 0);
  if (!t) { const h = H(P.head.x, P.head.z); if (P.head.y < h - 0.6) { P.pos.y += h + 0.7 - P.head.y; P.vel.set(0, 0, 0); for (const q of P.hands) { q.fresh = true; q.grip = null; } } } // never stay under the ground
}
let wasWet = false, onSplash = () => {};
function step(dt, hands) {
  const P = player; toWorld(P.headLocal, P.head); gather(P.head, 3.2);
  const chestAt = cq0.copy(P.head).setY(P.head.y - 0.25); P.inWater = waterAt(chestAt); P.gravity = P.inWater ? 0.04 : gravityAt(P.head); if (P.inWater !== wasWet) { wasWet = P.inWater; onSplash(P.vel.length()); }
  if (P.head.x > 1000) moveThings(dt); else moveTime += dt;
  moveBody(dt); if (P.grounded && P.groundThing === null && !P.hands.some(h => h.touching) && sandAt(P.head, sandV)) P.pos.addScaledVector(sandV, dt);
  if (hands) moveHands(dt); if (hands) swim(dt); else if (P.inWater) P.vel.multiplyScalar(Math.exp(-SWIM.drag * dt));
  keepInside(); dashStep(dt); useButtons(dt); openChest(dt); stepEnemies(dt); keepHealth(dt); collectOrbs(dt, hands);
}
const stepVR = dt => step(dt, true);

// what you can see from where you are: hides far away things, and sets the color of the air
let lookTimer = 0; const airNow = new THREE.Color(), airWant = new THREE.Color(); let inOld = null;
const airColor = hex => airWant.setHex(hex, THREE.LinearSRGBColorSpace); airNow.copy(airColor(0x123049));
function lookAround(dt, eye) {
  oldSky.position.copy(eye); newSky.position.copy(eye);
  const old = eye.x > 1000, under = waterAt(eye), cave = !old && inCave(eye);
  if (old !== inOld) { inOld = old; trainingGroup.visible = oldSky.visible = old; natureGroup.visible = newSky.visible = !old; lookTimer = 0; }
  airColor(old ? 0x0e1330 : under ? 0x0d3a86 : cave ? 0x1c0f3c : 0x123049); if (!old && !under && !cave) { const b = biomeAt(eye.x, eye.z).name; if (b === 'volcano') airColor(0x3a1422); else if (b === 'swamp') airColor(0x1d3526); else if (b === 'desert') airColor(0x3a2434); }
  airNow.lerp(airWant, under ? 1 : Math.min(1, dt * 2.5)); FOG.fogColor.value.copy(airNow);
  const r = old ? [40, 300] : under ? [10, 62] : cave ? [14, 120] : [55, 195]; FOG.fogRange.value.set(...r);
  lookTimer -= dt; if (lookTimer > 0 || old) return; lookTimer = 0.25;
  for (const s of natureShow) s.mesh.visible = Math.hypot(s.c.x - eye.x, s.c.z - eye.z) - s.r < Math.min(s.near || 999, r[1] + 5);
  for (const s of orbSets) for (const m of s.set) m.visible = Math.max(Math.abs(eye.x - s.b.x), Math.abs(eye.z - s.b.z)) < 190;
}

// a message that floats in front of you for a few seconds
const note = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.234), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false })); m.renderOrder = 20; m.visible = false; scene.add(m); return { c, t, m, left: 0 }; })();
function tell(text) { const x = note.c.getContext('2d'); x.clearRect(0, 0, 1024, 160); x.fillStyle = 'rgba(8,12,28,0.9)'; x.strokeStyle = '#ff8ae4'; x.lineWidth = 6; x.beginPath(); x.roundRect(5, 5, 1014, 150, 44); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.font = '700 50px Rajdhani, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 512, 84, 960); note.t.needsUpdate = true; note.left = 4; }
function showNote(dt) { note.left -= dt; note.m.visible = note.left > 0; if (note.left <= 0) return; note.m.position.copy(player.head).addScaledVector(lookWay, 1.5); note.m.position.y -= 0.15; note.m.lookAt(player.head); }

/* ================= SOUND AND BUZZ ================= */
let audio = null; const padsNow = [null, null];
function startAudio() { try { audio = audio || new (window.AudioContext || webkitAudioContext)(); audio.resume(); } catch (e) { audio = null; } }
function buzz(i, power, ms) { const b = padsNow[i] && padsNow[i].hapticActuators && padsNow[i].hapticActuators[0]; if (b && b.pulse) try { const r = b.pulse(power, ms); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
function tone(type, from, to, loud, seconds, wait = 0) {
  if (!audio) return; const t = audio.currentTime + wait, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + seconds * 0.8); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + seconds + 0.01);
}
// a crystal: like a tink on a little piece of metal, but musical
function ring(f, loud) { const long = 0.7 + 260 / f; for (const [k, l, s] of [[1, 0.5, 1], [2.76, 0.28, 0.55], [5.4, 0.16, 0.28], [8.93, 0.08, 0.14]]) if (f * k < 15000) tone('sine', f * k, f * k * 0.999, l * loud, long * s); tone('triangle', 5200, 3800, 0.06 * loud, 0.03); }
const ding = (...list) => list.forEach((f, i) => tone('triangle', f, f * 1.01, 0.24, 0.16 + i * 0.07, i * 0.08));
onGrab = i => { buzz(i, 0.8, 45); tone('square', 320, 520, 0.09, 0.08); };
onOrb = (i, kind) => { if (i >= 0 && i < 2) buzz(i, 0.5, 60); const k = { yellow: 880, green: 990, blue: 1175, red: 1320, black: 660, white: 1047 }[kind]; tone('sine', k, k * 1.02, 0.2, 0.12); tone('sine', k * 1.5, k * 1.52, 0.2, 0.22, 0.07); if (kind === 'white') { ding(1047, 1319, 1568, 2093, 2637); tell('A white orb! 100 gems!'); } };
onTouch = (i, speed, thing) => {
  if (thing && thing.press) { buzz(i, 1, 80); tone('square', 300, 200, 0.12, 0.08); pressed = thing.press; return; }
  const power = Math.min(1, 0.25 + speed / 9); buzz(i, power * 0.6, 35);
  if (thing && thing.note) ring(thing.note, Math.min(1, 0.35 + speed / 8)); else tone('triangle', 190 + Math.random() * 60, 70, power * 0.35, 0.12);
};
let pressed = null;
onShop = good => good ? ding(520, 780, 1040) : tone('square', 170, 120, 0.12, 0.18);
onDash = good => { if (!good) return tone('square', 150, 110, 0.08, 0.1); buzz(1, 1, 90); tone('sawtooth', 700, 120, 0.16, 0.26); tone('sine', 300, 900, 0.18, 0.2); };
onDashBack = () => tone('sine', 660, 990, 0.07, 0.12);
onGear = (i, good) => { buzz(i, 0.7, 50); tone('triangle', good ? 440 : 300, good ? 660 : 240, 0.2, 0.1); };
onShoot = what => { if (what === 'charge') tone('sine', 180, 760, 0.1, 1.5); else { buzz(1, 1, 90); tone('sawtooth', 900, 160, 0.14, 0.3); tone('sine', 1400, 300, 0.16, 0.25); } };
onSwing = () => tone('sawtooth', 260, 640, 0.06, 0.16); onPop = () => tone('triangle', 240, 60, 0.25, 0.18);
onHit = () => { tone('square', 220, 90, 0.18, 0.12); tone('sawtooth', 700, 200, 0.1, 0.1); }; onKill = () => ding(392, 523, 784);
onHurt = (n, what) => { buzz(0, 1, 120); buzz(1, 1, 120); tone('sawtooth', what === 'lava' ? 420 : 200, 70, 0.2, 0.18); }; onBlock = () => { buzz(0, 1, 100); ring(620, 0.7); };
onOut = () => { tone('sawtooth', 300, 50, 0.25, 0.8); }; onTravel = () => { tone('sine', 300, 1200, 0.2, 0.45); tone('sine', 450, 1800, 0.12, 0.45, 0.05); };
onSplash = v => tone('triangle', 420, 110, Math.min(0.3, 0.06 + v * 0.03), 0.28); onChest = () => ding(523, 659, 784, 1047);

/* ================= VR ================= */
let inVR = false, turned = false, holdHome = 0, dashHeld = false;
const ea = new THREE.Euler(), qa = new THREE.Quaternion(), qYaw = new THREE.Quaternion(), rayWay = v3(0, 0, -1);
function frameVR(frame, dt) {
  const space = renderer.xr.getReferenceSpace(), pose = space && frame.getViewerPose(space); if (!pose) return;
  const p = pose.transform.position, o = pose.transform.orientation; player.headLocal.set(p.x, p.y, p.z); player.headYaw = ea.setFromQuaternion(qa.set(o.x, o.y, o.z, o.w), 'YXZ').y;
  if (!player.ready) placePlayer(HOME_START, 0, player.headYaw);
  for (const h of player.hands) h.seen = false;
  let home = false, wantDash = false; rayWay.set(0, 0, -1);
  for (const src of frame.session.inputSources) {
    const i = src.handedness === 'left' ? 0 : src.handedness === 'right' ? 1 : -1; if (i < 0) continue;
    const pad = src.gamepad, me = player.hands[i], pull = k => pad && pad.buttons[k] ? Math.max(pad.buttons[k].value, pad.buttons[k].pressed ? 1 : 0) : 0; padsNow[i] = pad || null;
    me.main = pull(0); me.pull = pull(1); me.squeeze = me.squeeze ? me.pull > 0.3 : me.pull > 0.5; // main trigger = weapon or shield, lower trigger = grab
    if (pad) {
      const low = pull(4) > 0.5; if (i === 0) home = low; else { wantDash = low && !dashHeld; dashHeld = low; } // the lower button: X on the left, A on the right
      if (i === 1) { const x = pad.axes.length > 2 ? pad.axes[2] : pad.axes[0] || 0; if (Math.abs(x) > 0.7 && !turned) { turned = true; turnPlayer(-Math.sign(x) * FEEL.turn); } if (Math.abs(x) < 0.3) turned = false; }
    }
    const grip = frame.getPose(src.gripSpace || src.targetRaySpace, space); if (!grip) continue;
    const a = grip.transform.position, b = grip.transform.orientation; me.local.set(a.x, a.y, a.z); me.seen = true; gloves[i].quaternion.set(b.x, b.y, b.z, b.w);
    if (i === 1) { const ray = frame.getPose(src.targetRaySpace, space), r = ray ? ray.transform.orientation : b; rayWay.set(0, 0, -1).applyQuaternion(qa.set(r.x, r.y, r.z, r.w)); }
  }
  for (const h of player.hands) { h.on = h.seen; if (!h.seen) { h.squeeze = false; h.main = 0; } }
  holdHome = home ? holdHome + dt : 0; if (holdHome > 0.6) { travelWait = 0; travel('home'); holdHome = -1e9; }
  lookWay.set(0, 0, -1).applyQuaternion(qa.set(o.x, o.y, o.z, o.w)).applyAxisAngle(UP, player.yaw); if (wantDash) dash();
  stepVR(dt); if (pressed) { const go = pressed; pressed = null; go(); }
  showStreaks(); rig.position.copy(player.pos); rig.rotation.y = player.yaw; qYaw.setFromAxisAngle(UP, player.yaw);
  player.hands.forEach((h, i) => { const g = gloves[i], use = h.main > 0.5 && (i ? pads.right : pads.left === 'shield'); g.visible = h.on; g.position.copy(h.last); g.quaternion.premultiply(qYaw); g.pose(h.grip || h.item || (use && !(i && pads.right === 'ball')) ? 1 : Math.max(h.pull || 0, h.main * 0.6), h.grip || h.canGrab ? 1 : 0, dt); });
  placeArms(); carryGear(); useGear(dt, gloves[1].visible && player.hands[1].main > 0.5, gloves[0].visible && player.hands[0].main > 0.5, gloves[1].position, rayWay.applyAxisAngle(UP, player.yaw), gloves[1].quaternion); showPanels(); showNote(dt);
  lookAround(dt, player.head);
}
function leaveVR() { inVR = false; player.ready = false; for (const h of player.hands) { if (h.item) { putOn(h.item, h.from); h.item = null; } h.on = false; h.grip = null; } gloves.forEach(g => { g.visible = false; }); placeArms(); gearChanged(); showPanels(); streaks.visible = false; note.m.visible = false; if (sword) sword.m.visible = false; if (shield) shield.m.visible = shield.on = false; charge.m.visible = false; show('menu'); }
async function enterVR(auto) {
  startAudio(); let session = null;
  try {
    session = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); session.addEventListener('end', leaveVR); await renderer.xr.setSession(session);
    if (session.supportedFrameRates && [...session.supportedFrameRates].includes(90) && session.updateTargetFrameRate) session.updateTargetFrameRate(90).catch(() => {});
    camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0); player.ready = false; inVR = true; show('vr');
  } catch (e) { if (session) session.end().catch(() => {}); if (auto !== true) say('VR did not start: ' + (e && e.message || e)); }
}
const say = t => { $('status').textContent = t; };
async function checkVR() {
  const rules = document.featurePolicy, no = 'This website does not let pages go into VR. The game itself is fine, it needs a different link.';
  if (rules && rules.allowsFeature && rules.features().includes('xr-spatial-tracking') && !rules.allowsFeature('xr-spatial-tracking')) return say(no);
  if (!navigator.xr) return say('No VR in this browser. Open this page in the browser on your Quest.');
  try { const ok = await navigator.xr.isSessionSupported('immersive-vr'); $('enter').disabled = !ok; say(ok ? 'Headset found. Make sure you have room to swing your arms.' : 'No headset found. Open this page in the browser on your Quest.'); } catch (e) { say(no); }
}
$('enter').onclick = () => enterVR();
if (navigator.xr && navigator.xr.addEventListener) navigator.xr.addEventListener('devicechange', checkVR);
// opened as an app from the library: go straight into VR (if the headset says no, the menu stays)
const isApp = matchMedia('(display-mode: standalone)').matches || window.getDigitalGoodsService !== undefined;
checkVR().then(() => { if (isApp && !$('enter').disabled) enterVR(true); });
// keep a copy on the device, only on the game's own website
if (window.top === window && 'serviceWorker' in navigator && (location.hostname.endsWith('.github.io') || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ================= PLAYING ON A COMPUTER ================= */
let mode = 'menu', lookX = 0, lookY = 0, mouseDown = false, slash = 0; const keys = {};
function show(m) { mode = m; $('menu').hidden = m !== 'menu'; $('keys').hidden = m !== 'walk'; }
$('look').onclick = () => { startAudio(); player.headLocal.set(0, 0, 0); player.headYaw = 0; placePlayer(HOME_START, 0); lookX = lookY = 0; show('walk'); $('look').blur(); try { const l = renderer.domElement.requestPointerLock(); if (l && l.catch) l.catch(() => {}); } catch (e) {} };
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Escape' && mode === 'walk') show('menu'); if (mode !== 'walk') return; if (e.code === 'Space') e.preventDefault(); if (e.repeat) return; if (e.code.startsWith('Shift')) dash(); if (e.code === 'KeyH') { travelWait = 0; travel('home'); } });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseDown = false; });
let wasLocked = false;
document.addEventListener('pointerlockchange', () => { const l = !!document.pointerLockElement; if (wasLocked && !l && mode === 'walk') show('menu'); wasLocked = l; });
addEventListener('pointermove', e => { if (mode !== 'walk' || !(document.pointerLockElement || e.buttons)) return; lookX -= e.movementX * 0.003; lookY = Math.max(-1.5, Math.min(1.5, lookY - e.movementY * 0.003)); });
function lookedAt(b, u, v, w, h) { const k = lookWay.dot(b.out); if (k > -0.05) return false; const t = cq.copy(b.o).sub(player.head).dot(b.out) / k; if (t < 0 || t > 4) return false; cq.copy(player.head).addScaledVector(lookWay, t).sub(b.o); return Math.abs(cq.dot(b.right) - u) < w / 2 && Math.abs(cq.y - v) < h / 2; }
addEventListener('pointerdown', () => { // on a computer: click what you look at, or use your weapon
  if (mode !== 'walk') return; const b = buttons.find(b => lookedAt(b.b, b.u, b.v, b.w, b.h)); if (b) return b.press();
  const g = ITEMS.find((u, i) => own[u.id] && lookedAt(wall, ...wallSpot(i), 0.36, 0.36)); // gear: click to put it on or take it off
  if (g) { if (isOut(g.id)) { const i = spots.indexOf(g.id); if (i >= 0) spots[i] = null; for (const p in pads) if (pads[p] === g.id) pads[p] = null; } else if (padFor[g.cls]) pads[padFor[g.cls]] = g.id; else { const i = spots.indexOf(null); spots[i < 0 ? 2 : i] = g.id; } gearChanged(); return onGear(0, true); }
  for (const s of near) if (s.press && s.c.distanceTo(cq.copy(player.head).addScaledVector(lookWay, 1.4)) < 1.1) return s.press();
  mouseDown = true; if (pads.right === 'sword') slash = 0.32;
});
addEventListener('pointerup', () => { mouseDown = false; });
const walkFrom = v3(), walkHold = new THREE.Quaternion(), walkTurn = new THREE.Quaternion();
function frameWalk(dt) {
  const P = player, f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  lookWay.set(0, 0, -1).applyEuler(ea.set(lookY, lookX, 0, 'YXZ'));
  if ((f || s) && P.dashTime <= 0) { const want = v3(s, 0, -f).normalize().multiplyScalar((P.inWater ? 4 : 6) * (1 + P.boost)); if (P.inWater) want.applyEuler(ea.set(lookY, lookX, 0, 'YXZ')); else want.applyAxisAngle(UP, lookX); if (P.grounded || P.inWater || Math.hypot(P.vel.x, P.vel.z) < 6.5) { const k = Math.min(1, dt * (P.inWater ? 4 : 10)); P.vel.x += (want.x - P.vel.x) * k; P.vel.z += (want.z - P.vel.z) * k; if (P.inWater) P.vel.y += (want.y - P.vel.y) * k; } }
  if (keys.Space) { if (P.inWater) P.vel.y += (3.4 - P.vel.y) * Math.min(1, dt * 5); else if (P.grounded) P.vel.y = 6.5; }
  for (const h of P.hands) { h.touching = false; h.on = false; }
  step(dt, false); toWorld(P.headLocal, P.head); showStreaks();
  walkTurn.setFromEuler(ea.set(lookY, lookX, 0, 'YXZ')); slash = Math.max(0, slash - dt); const k = slash / 0.32, isSword = pads.right === 'sword';
  walkFrom.set(0.32 - (isSword ? 0.55 * (1 - k) * (slash > 0) : 0), -0.28, -0.45).applyQuaternion(walkTurn).add(P.head); walkHold.copy(walkTurn).multiply(qa.setFromEuler(ea.set(0.3 - (slash > 0 ? 0.5 * (1 - k) : 0), slash > 0 ? 1.1 - 2.2 * (1 - k) * 1.0 : 0, 0)));
  useGear(dt, isSword ? true : mouseDown, false, walkFrom, lookWay, walkHold); showPanels(); showNote(dt);
  rig.position.copy(P.head); rig.rotation.y = 0; camera.position.set(0, 0, 0); camera.rotation.set(lookY, lookX, 0, 'YXZ'); lookAround(dt, P.head);
}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function frameMenu(time, dt) {
  const a = 0.6 + (calm ? 0 : time * 0.00005); rig.position.set(0, 0, 0); rig.rotation.y = 0;
  camera.position.set(Math.sin(a) * 42, 17, Math.cos(a) * 42); camera.lookAt(-Math.sin(a) * 30, 2, -Math.cos(a) * 30); moveTime += dt; lookAround(dt, camera.position);
}
function size() { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / Math.max(1, innerHeight); camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();

/* ================= START ================= */
buildTraining();
for (const m of parts) { const mesh = toMesh(m.shape); m.shape = null; trainingGroup.add(mesh); }
{ into = newMesh(); const mat = (x, z, r, c, y) => draw(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(TX + x, y, z), c, GROUND); mat(0, 0, 280, '#7c3aed', 0); mat(0, 15, 2.6, C.pink, 0.02); trainingGroup.add(toMesh(into)); }
for (const h of [...zips, ...movers]) { h.mesh = toMesh(h.shape); h.shape = null; h.mesh.frustumCulled = false; trainingGroup.add(h.mesh); }
moveThings(0); drawAll(); showPanels();
if (document.fonts) Promise.all(['900 76px Orbitron', '700 58px Rajdhani', '600 18px Rajdhani'].map(f => document.fonts.load(f))).then(drawAll).catch(() => {});
let before = 0;
renderer.setAnimationLoop((time, frame) => {
  const dt = Math.min(1 / 30, Math.max(0.001, (time - before) / 1000)); before = time; clock.value = time / 1000 % 6283;
  if (inVR && frame) frameVR(frame, dt); else if (mode === 'walk') { frameWalk(dt); if (pressed) { const go = pressed; pressed = null; go(); } } else if (mode === 'menu') frameMenu(time, dt);
  renderer.render(scene, camera);
});
