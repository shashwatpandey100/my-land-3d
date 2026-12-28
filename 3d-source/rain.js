/* Rain: a few thousand short streaks that fall round the viewer. Nothing falls under our own roofs. All the moving happens on the graphics chip. */
import * as T from 'three';

export function makeRain(scene, count) {
  const BOX = 80, TOP = 55, base = new Float32Array(count * 6), tip = new Float32Array(count * 2);
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) { const p = [r(), r(), r()]; base.set(p, i * 6); base.set(p, i * 6 + 3); tip[i * 2 + 1] = 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(base, 3)); g.setAttribute('tip', new T.BufferAttribute(tip, 1));
  const uniforms = { time: { value: 0 }, centre: { value: new T.Vector2() }, roof: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, roofY: { value: [0, 0, 0, 0] }, colour: { value: new T.Color() } };
  const mat = new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, vertexShader: `
    attribute float tip; uniform float time; uniform vec2 centre; uniform vec4 roof[4]; uniform float roofY[4]; varying float vA;
    void main() {
      vec3 p; p.x = mod(position.x * ${BOX}. - centre.x + ${BOX / 2}., ${BOX}.) + centre.x - ${BOX / 2}.; p.z = mod(position.z * ${BOX}. - centre.y + ${BOX / 2}., ${BOX}.) + centre.y - ${BOX / 2}.;
      p.y = mod(position.y * ${TOP}. - time * (34. + 10. * fract(position.x * 91.)), ${TOP}.) + tip * 2.2; p.x += tip * .2;
      vA = .25 + tip * .65;
      for (int i = 0; i < 4; i++) if (p.x - tip * .2 > roof[i].x && p.x - tip * .2 < roof[i].y && p.z > roof[i].z && p.z < roof[i].w && p.y - tip * 2.2 < roofY[i]) { gl_Position = vec4(2., 2., 2., 1.); return; }
      vec4 v = viewMatrix * vec4(p, 1.); vA *= smoothstep(1.5, 6., -v.z); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform vec3 colour; varying float vA; void main() { gl_FragColor = vec4(colour, vA); }' });
  const lines = new T.LineSegments(g, mat); lines.frustumCulled = false; lines.visible = false; lines.raycast = () => {}; lines.renderOrder = 5; scene.add(lines);
  return {
    get on() { return lines.visible; }, set(on) { lines.visible = on; },
    /* roofs: [x0, x1, z0, z1, height] of what keeps the rain off; light: the colour of the sky */
    move(t, x, z, roofs, light) { uniforms.time.value = t % 1000; uniforms.centre.value.set(x, z); uniforms.colour.value.copy(light).lerp(new T.Color('#ffffff'), .75);
      for (let i = 0; i < 4; i++) { const q = roofs[i] || [0, 0, 0, 0, 0]; uniforms.roof.value[i].set(q[0], q[1], q[2], q[3]); uniforms.roofY.value[i] = q[4]; } }
  };
}
