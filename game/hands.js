/* ================= YOUR GLOVES AND ARMS ================= */
const gloves = [0, 1].map(i => {
  const g = new THREE.Group(), side = i ? -1 : 1;
  const glow = { value: 0 }; // 1 = brighter, because you can grab this
  const m = new THREE.ShaderMaterial({
    uniforms: { glow, tint: { value: new THREE.Vector3(...rgb(GRAB)) } },
    vertexShader: 'varying vec3 vN, vE; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vE = -v.xyz; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float glow; uniform vec3 tint; varying vec3 vN, vE; void main() {
      float f = abs(dot(normalize(vN), normalize(vE))); vec3 t = mix(tint, vec3(0.75, 1.0, 1.0), glow);
      gl_FragColor = vec4(vec3(0.05, 0.07, 0.15) + t * (0.24 + 0.34 * glow + pow(1.0 - f, 1.5) * 1.1), 1.0); }`,
  });
  const part = (geo, to, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; to.add(o); return o; };
  const joint = (to, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); to.add(o); return o; };
  part(new THREE.SphereGeometry(0.05, 16, 12), g, 0, 0, 0).scale.set(0.55, 0.95, 1.05);
  const bone = new THREE.CapsuleGeometry(0.0125, 0.022, 4, 10), fingers = [];
  for (let f = 0; f < 4; f++) {
    const a = joint(g, 0, 0.034 - f * 0.0235, -0.042); part(bone, a, 0, 0, -0.018, Math.PI / 2);
    const b = joint(a, 0, 0, -0.036); part(bone, b, 0, 0, -0.016, Math.PI / 2);
    fingers.push([a, b]);
  }
  const thumb = joint(g, side * 0.016, 0.036, 0.006); part(bone, thumb, 0, 0.006, -0.02, Math.PI / 2.6); part(bone, thumb, 0, 0.016, -0.046, Math.PI / 2.4);
  part(new THREE.CylinderGeometry(0.031, 0.043, 0.2, 16), g, 0, 0, 0.145, Math.PI / 2);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.044, 0.03, 20), new THREE.MeshBasicMaterial({ color: i ? '#ff4da3' : '#fbbf24' }));
  band.position.z = 0.115; band.rotation.x = Math.PI / 2; g.add(band);
  g.visible = false; scene.add(g);
  g.pose = (curl, blue, dt) => {
    const k = Math.min(1, dt * 22);
    g.curl = (g.curl || 0) + (curl - (g.curl || 0)) * k; glow.value += (blue - glow.value) * k;
    for (const [a, b] of fingers) { a.rotation.y = -side * (0.08 + g.curl * 1.35); b.rotation.y = -side * (0.08 + g.curl * 1.45); }
    thumb.rotation.y = -side * g.curl * 0.9;
  };
  g.pose(0, 0, 1);
  return g;
});

