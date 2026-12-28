/* The polish of an oxide floor: the house is drawn once more, small, as seen in a mirror lying at floor height, and the floor shows that
   picture on top of its own colour, faint from above and strong at a low angle. Only done while an oxide floor is chosen. */
export function makeGloss({ T, y }) {
  const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  const uniforms = { uGlossMap: { value: target.texture }, uGlossMat: { value: new T.Matrix4() }, uGloss: { value: 0 } };
  const eye = new T.PerspectiveCamera(), size = new T.Vector2(), at = new T.Vector3(), to = new T.Vector3(), up = new T.Vector3(), plane = new T.Plane(), clip = new T.Vector4(), q = new T.Vector4();
  eye.layers.set(2); let lights = null;

  const inject = sh => { Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uGlossMat; varying vec4 vGloss;').replace('#include <project_vertex>', '#include <project_vertex>\n vGloss = uGlossMat * modelMatrix * vec4(transformed, 1.);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGlossMap; uniform float uGloss; varying vec4 vGloss;').replace('#include <opaque_fragment>', `if (uGloss > 0.) {
        vec2 g = vGloss.xy / vGloss.w + (vec2(diffuseColor.r + diffuseColor.g) - .12) * .012;
        vec3 r = textureLod(uGlossMap, g, 2.).rgb * .28;
        for (int i = 0; i < 6; i++) r += textureLod(uGlossMap, g + vec2(i < 2 ? (i == 0 ? -.008 : .008) : 0., i < 2 ? 0. : (i < 4 ? (i == 2 ? -.014 : .014) : (i == 4 ? -.032 : .032))), 3.).rgb * .12;
        float f = uGloss * (.035 + .34 * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.));
        outgoingLight = outgoingLight * (1. - f) + r * f + max(r - .75, 0.) * .3 * uGloss;      // bright openings stand out, as on a polished floor
      }
      #include <opaque_fragment>`); };

  /* house: the group that holds the house; also: other things to be seen in the floor */
  const draw = (renderer, scene, cam, house, also) => {
    if (!uniforms.uGloss.value || !house.visible || cam.position.y > 14 || cam.position.y < y + .2) return;
    for (const g of house.children) if (g.userData.house) g.traverse(o => o.layers.enable(2));
    if (also) also.traverse(o => o.layers.enable(2));
    if (!lights) { lights = []; scene.traverse(o => o.isLight && lights.push(o)); } for (const l of lights) l.layers.enable(2);
    renderer.getDrawingBufferSize(size); const w = Math.max(64, size.x >> 1), h = Math.max(64, size.y >> 1); if (target.width !== w || target.height !== h) target.setSize(w, h);

    at.setFromMatrixPosition(cam.matrixWorld); to.set(0, 0, -1).transformDirection(cam.matrixWorld).add(at); up.set(0, 1, 0).transformDirection(cam.matrixWorld);
    eye.position.set(at.x, 2 * y - at.y, at.z); eye.up.set(up.x, -up.y, up.z); eye.lookAt(to.x, 2 * y - to.y, to.z); eye.far = cam.far; eye.updateMatrixWorld(); eye.projectionMatrix.copy(cam.projectionMatrix);
    uniforms.uGlossMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    /* cut away whatever is under the floor, by tilting the near side of the view onto the floor */
    plane.setFromNormalAndCoplanarPoint(to.set(0, 1, 0), at.set(0, y + .01, 0)).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const P = eye.projectionMatrix.elements; q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); clip.multiplyScalar(2 / clip.dot(q)); P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1; P[14] = clip.w;

    const map = renderer.shadowMap, need = map.needsUpdate, auto = map.autoUpdate, strength = uniforms.uGloss.value; map.needsUpdate = map.autoUpdate = false; uniforms.uGloss.value = 0;
    uniforms.uGlossMap.value = null; renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, eye); renderer.setRenderTarget(null); uniforms.uGlossMap.value = target.texture;
    map.needsUpdate = need; map.autoUpdate = auto; uniforms.uGloss.value = strength;
  };
  return { inject, draw, set: v => { uniforms.uGloss.value = v; } };
}
