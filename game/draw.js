/* ================= DRAWING ================= */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const clock = { value: 0 };
const FOG = { fogColor: { value: new THREE.Color() }, fogRange: { value: new THREE.Vector2(60, 240) } }; // far things fade into this color
const trainingGroup = new THREE.Group(), natureGroup = new THREE.Group(); scene.add(trainingGroup, natureGroup);

// The neon paint: dark shapes with glowing outlines. One paint for the whole world keeps the headset fast.
const neon = new THREE.ShaderMaterial({
  uniforms: { time: clock, ...FOG },
  vertexShader: `
    attribute vec4 tint; attribute vec4 shape;
    varying vec3 vP, vN, vC; varying vec4 vS; varying float vG;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vP = w.xyz; vN = mat3(modelMatrix) * normal; vC = tint.rgb; vS = shape; vG = tint.a * 255.0;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `
    uniform float time; uniform vec3 fogColor; uniform vec2 fogRange;
    varying vec3 vP, vN, vC; varying vec4 vS; varying float vG;
    void main() {
      vec4 wS = fwidth(vS); vec3 wP = fwidth(vP);
      vec3 N = normalize(vN), E = cameraPosition - vP; float far = length(E); E /= far;
      float f = abs(dot(N, E)); bool isGrab = vG > 0.5 && vG < 1.5; vec3 c, night = vec3(0.028, 0.05, 0.115);
      if (vS.w > 0.0) {                                   // boxes: glowing edges
        vec2 h = vS.zw, e = h - abs(vS.xy);
        float w = min(0.022, 0.3 * min(h.x, h.y)), d = min(e.x, e.y);
        vec2 l = (1.0 - smoothstep(vec2(w), w + max(wS.xy * 1.5, 0.004), e)) * clamp(2.5 * w / max(wS.xy, 0.0001), 0.35, 1.0);
        float line = max(l.x, l.y), glow = exp(-max(d, 0.0) * 9.0) * 0.36;
        if (vG > 1.5) c = night * 0.55 + vC * line * 0.6;
        else if (isGrab) c = vC * (0.45 + 0.2 * f) + vC * glow + line * vec3(0.8);
        else {
          c = (night + vC * 0.06) * (1.15 + 0.55 * N.y) + vC * glow + line * mix(vC, vec3(1.0), 0.3);
          if (min(h.x, h.y) > 0.7) {                      // a faint grid on big sides
            vec2 q = 0.5 - abs(fract(vS.xy) - 0.5);
            vec2 g = (1.0 - smoothstep(vec2(0.008), 0.008 + wS.xy * 1.5, q)) * clamp(0.04 / max(wS.xy, 0.0001), 0.0, 1.0);
            c += vC * max(g.x, g.y) * 0.22;
          }
        }
      } else if (vS.w > -1.5) c = mix(vC * 0.7, mix(vC, vec3(1.0), 0.62), pow(f, 3.0)); // bars: neon tubes
      else if (vS.w > -2.5) {                             // trunks: dark with a glowing rim and rings
        float q = 0.5 - abs(fract(vP.y * 1.5) - 0.5);
        float ring = (1.0 - smoothstep(0.02, 0.02 + wP.y * 2.0, q)) * clamp(0.06 / max(wP.y, 0.0001), 0.0, 1.0);
        c = night * 1.4 + vC * (0.1 + pow(1.0 - f, 2.0) * 0.95 + ring * 0.4);
      } else if (vS.w > -3.5) {                           // balls: glowing wires
        vec3 k = 1.0 - smoothstep(vec3(0.0), wS.xyz * 1.4 + 0.02, vS.xyz);
        float line = max(k.x, max(k.y, k.z));
        if (isGrab) c = vC * (0.5 + 0.35 * f) + line * 0.3;
        else c = night * 1.1 + vC * (0.09 + line * 0.55 + pow(1.0 - f, 3.0) * 0.5);
      } else if (vS.w < -4.5) {                           // natural things: soft shapes that glow at the edges
        vec3 F = vS.w < -5.5 ? normalize(cross(dFdx(vP), dFdy(vP))) : N; F *= sign(dot(F, E) + 0.0001);
        float sun = max(dot(F, normalize(vec3(0.5, 0.75, 0.35))), 0.0), g = abs(dot(F, E)), rim = pow(1.0 - g, 2.0);
        if (vS.w > -5.5) c = night * 0.9 + vC * (0.16 + 0.3 * sun + 0.55 * rim);                     // bark and stems
        else if (vS.w > -6.5) c = night * 0.7 + vC * (0.15 + 0.52 * sun * sun + 0.12 * max(F.y, 0.0) + 0.3 * rim); // leaves and rocks
        else { vec3 k = 1.0 - smoothstep(vec3(0.0), wS.xyz * 1.6 + 0.01, vS.xyz);                     // crystals
          c = vC * (0.32 + 0.45 * sun + 0.25 * abs(F.x) + 0.12 * sin(time * 1.2 + vP.y * 0.7 + vP.x)) + vec3(1.0) * pow(max(dot(reflect(-E, F), normalize(vec3(0.3, 0.9, 0.2))), 0.0), 10.0) * 0.5 + mix(vC, vec3(1.0), 0.4) * max(k.x, 0.0) * 0.25; }
      } else {                                            // the ground
        vec2 q = 0.5 - abs(fract(vP.xz) - 0.5);
        vec2 g = (1.0 - smoothstep(vec2(0.012), 0.012 + wP.xz * 1.5, q)) * clamp(0.05 / max(wP.xz, 0.0001), 0.0, 1.0);
        c = night * 0.9 + vC * (0.05 + max(g.x, g.y) * 0.5 + 0.12 * exp(-min(q.x, q.y) * 16.0) * clamp(1.0 - far / 25.0, 0.0, 1.0));
      }
      if (isGrab) c *= 1.0 + 0.1 * sin(time * 2.6);
      c = mix(c, fogColor, smoothstep(fogRange.x, fogRange.y, far));
      gl_FragColor = vec4(c, 1.0);
    }`,
});
function toMesh(m) {
  const g = new THREE.BufferGeometry(), n = m.n;
  g.setAttribute('position', new THREE.BufferAttribute(m.pos.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor.slice(0, n * 4), 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(m.tint.slice(0, n * 4), 4, true)); g.setAttribute('shape', new THREE.BufferAttribute(m.shape.slice(0, n * 4), 4));
  return new THREE.Mesh(g, neon);
}
// a small thing that is only drawn, not touched (enemies, swords...)
function model(build) { const a = into, x = OX, y = OY, z = OZ; into = newMesh(); OX = OY = OZ = 0; build(); const m = toMesh(into); into = a; OX = x; OY = y; OZ = z; return m; }
const drawBall = (x, y, z, r, color, look = LEAF, sx = 1, sy = 1, sz = 1, detail = 2) => draw(new THREE.IcosahedronGeometry(r, detail), new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z), color, look, color === GRAB ? 1 : 0);
const drawBar = (a, b, r, color, look = SOFT) => bar(a, b, r, color, look, false);
let oldSky, newSky;
{ // night sky with a big fading sun
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; void main() {
      vec3 d = normalize(vD); float h = max(d.y, 0.0);
      vec3 c = mix(vec3(0.075, 0.13, 0.30), vec3(0.039, 0.086, 0.188), smoothstep(0.0, 0.28, h)); c = mix(c, vec3(0.016, 0.031, 0.078), smoothstep(0.25, 0.9, h));
      c += vec3(0.30, 0.02, 0.26) * exp(-h * 9.0) * 0.55;
      vec3 s = normalize(vec3(0.55, 0.42, -0.85)); float a = acos(clamp(dot(d, s), -1.0, 1.0));
      float disc = 1.0 - smoothstep(0.170, 0.173, a), fade = clamp((d.y - s.y) / 0.32 + 0.52, 0.0, 1.0);
      c = mix(c, mix(vec3(0.24, 0.05, 0.36), vec3(1.0, 0.10, 0.52), fade), disc * (0.15 + 0.8 * fade));
      c += vec3(0.8, 0.05, 0.45) * exp(-max(a - 0.17, 0.0) * 9.0) * 0.16 * (1.0 - disc);
      gl_FragColor = vec4(c, 1.0); }`,
  });
  oldSky = new THREE.Group(); oldSky.add(new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), m)); scene.add(oldSky);
  const p = [], c = [], v = v3();
  for (let i = 0; i < 700; i++) {
    v.set(Math.random() * 2 - 1, Math.random() * 0.98 + 0.04, Math.random() * 2 - 1).normalize();
    if (v.dot(v3(0.55, 0.42, -0.85).normalize()) > 0.98) continue;
    p.push(v.x * 280, v.y * 280, v.z * 280); const b = 0.3 + Math.random() * 0.7; c.push(b, b, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  oldSky.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, depthWrite: false })));
}


{ // the sky over the biomes: northern lights, a big moon and stars
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { time: clock, ...FOG },
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; uniform vec3 fogColor; varying vec3 vD;
      float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      void main() {
        vec3 d = normalize(vD); float h = max(d.y, 0.0), a = atan(d.z, d.x);
        vec3 c = mix(fogColor, vec3(0.020, 0.035, 0.105), smoothstep(0.02, 0.42, h));
        for (int i = 0; i < 3; i++) { float k = float(i), y = 0.24 + k * 0.13 + 0.05 * sin(a * (2.0 + k) + time * 0.05 + k * 2.0) + 0.025 * sin(a * 7.0 - time * 0.09 + k);
          float up = (h - y) / (0.20 + 0.05 * k), veil = smoothstep(-0.07, 0.02, up) * exp(-max(up, 0.0) * 3.2), rays = 0.6 + 0.4 * sin(a * 46.0 + 5.0 * sin(a * 5.0 + time * 0.1) + k * 3.0);
          c += mix(vec3(0.10, 0.85, 0.50), vec3(0.62, 0.22, 0.95), clamp(up * 1.3 + 0.25 * k, 0.0, 1.0)) * veil * rays * (0.26 - 0.05 * k) * (0.6 + 0.4 * sin(a * 2.0 + k * 2.0 + time * 0.03)); }
        vec3 M = normalize(vec3(-0.55, 0.50, -0.67)); float q = acos(clamp(dot(d, M), -1.0, 1.0));
        float disc = 1.0 - smoothstep(0.088, 0.091, q); vec3 L = d - M;
        float craters = smoothstep(0.022, 0.018, length(L - vec3(0.03, 0.02, 0.0))) + smoothstep(0.014, 0.011, length(L - vec3(-0.03, 0.035, 0.0))) + smoothstep(0.018, 0.014, length(L - vec3(-0.01, -0.035, 0.0)));
        c = mix(c, mix(vec3(1.0, 0.93, 0.80), vec3(0.86, 0.76, 0.72), clamp(craters, 0.0, 1.0)), disc); c += vec3(0.9, 0.75, 0.6) * exp(-max(q - 0.09, 0.0) * 12.0) * 0.22 * (1.0 - disc);
        vec2 g = vec2(a * 60.0, d.y * 90.0), id = floor(g); float s = hash(id); if (s > 0.965 && disc < 0.5) c += vec3(0.9) * smoothstep(0.16, 0.0, length(fract(g) - 0.5)) * smoothstep(0.1, 0.4, h) * (0.5 + 0.5 * sin(time * 2.0 + s * 900.0));
        gl_FragColor = vec4(c, 1.0); }` });
  newSky = new THREE.Mesh(new THREE.SphereGeometry(330, 40, 24), m); newSky.renderOrder = -1; scene.add(newSky);
}
