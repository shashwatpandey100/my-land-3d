/* The entrance at the road, after the user's photos: a black iron gate with a diamond lattice that slides along the inside of the front wall,
   an arch of thin iron wire from pillar to pillar with a creeper on it (mostly leaves, white flowers), and grey slabs in front.
   Feet; the opening runs from x = 1.3 to 13.4 between the two pillars of the front wall. It opens by itself when somebody walks up to it. */
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function buildGate({ T, plain, parent }) {
  let s = 77; const R = (a, b) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const up = new T.Vector3(0, 1, 0), V = (x, y, z) => new T.Vector3(x, y, z), o = new T.Object3D(), c = new T.Color();
  const box = (x0, y0, z0, x1, y1, z1) => new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const rod = (a, b, r) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), 5, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  const whole = (list, m, to) => { const mesh = new T.Mesh(mergeGeometries(list), m); mesh.castShadow = mesh.receiveShadow = true; mesh.raycast = () => {}; to.add(mesh); return mesh; };
  const here = new T.Group(); here.name = 'gate'; parent.add(here);
  const iron = plain('#17181a', { roughness: .45, metalness: .55 }), slab = plain('#b7b1a6', { roughness: .93 });

  /* ----- the sliding leaf: a frame, a second upright where the smaller part begins, and a diamond lattice in both ----- */
  const X0 = 1.0, X1 = 13.7, XM = 9.2, Y0 = .42, Y1 = 6.3, Z = 1.43, leaf = [];
  for (const x of [X0, XM, XM + .2, X1 - .18]) leaf.push(box(x, Y0, Z - .07, x + .18, Y1, Z + .07));
  for (const [y, h] of [[Y0, .2], [Y1 - .2, .2]]) leaf.push(box(X0, y, Z - .06, X1, y + h, Z + .06));
  for (const [a, b] of [[X0 + .18, XM], [XM + .38, X1 - .18]]) { const y0 = Y0 + .2, y1 = Y1 - .2, H = y1 - y0, run = H * .55, step = .62;
    for (const dir of [1, -1]) for (let k = a - run; k < b; k += step) { let u = 0, v = 1;                 // one slanting bar from (k, foot) to (k + run, head), cut off at the sides
      u = Math.max(u, (a - k) / run); v = Math.min(v, (b - k) / run); if (v - u < .03) continue; const at = t => V(k + run * t, dir > 0 ? y0 + H * t : y1 - H * t, Z + dir * .018); leaf.push(rod(at(u), at(v), .022)); } }
  for (const x of [X0 + .6, X1 - .6]) leaf.push(new T.CylinderGeometry(.17, .17, .1, 12).rotateX(Math.PI / 2).translate(x, .36, Z));
  const slides = new T.Group(); here.add(slides); whole(leaf, iron, slides);
  whole([box(1.3, .15, Z - .03, 26.4, .2, Z + .03), ...[13.9, 20, 26.2].map(x => box(x, .15, Z - .1, x + .1, .5, Z - .06))], iron, here);      // the rail it runs on

  /* ----- grey slabs between the road and the gate ----- */
  { const list = []; for (let i = 0; i < 5; i++) for (const [za, zb] of [[-2.9, -1.45], [-1.4, .12]]) { const a = 1.3 + i * 2.42; list.push(box(a + .025, 0, za, a + 2.395, .13 + R(0, .012), zb)); } whole(list, slab, here).castShadow = false; }

  /* ----- the arch: two half hoops of thin iron with rungs between them ----- */
  const CX = 7.35, RX = 6.7, RY = 3.5, SPRING = 7.35, at = (t, z) => V(CX - RX * Math.cos(t), SPRING + RY * Math.sin(t), z), wire = [];
  for (const z of [.12, 1.18]) for (const k of [1, .93]) for (let i = 0; i < 36; i++) { const p = j => { const q = at(j / 36 * Math.PI, z); return V(CX + (q.x - CX) * k, SPRING + (q.y - SPRING) * k, z); }; wire.push(rod(p(i), p(i + 1), .032)); }
  for (let i = 1; i < 18; i++) { const t = i / 18 * Math.PI; wire.push(rod(at(t, .12), at(t, 1.18), .022), rod(at(t, .12), V(CX - RX * .93 * Math.cos(t + .09), SPRING + RY * .93 * Math.sin(t + .09), .12), .018)); }
  for (const x of [.65, 14.05]) for (const q of [-.35, .35]) wire.push(rod(V(x + q, 0, -.08), V(x + q, SPRING + .1, -.08), .022));      // wires down the face of each pillar
  whole(wire, iron, here);

  /* ----- the creeper ----- */
  const shape = (pts, fold) => { const g = new T.BufferGeometry(), P = [], N = []; for (let i = 1; i < pts.length - 1; i++) for (const [x, y] of [pts[0], pts[i], pts[i + 1]]) { P.push(x, y, Math.abs(x) * fold); N.push(0, .5, .87); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; };
  const leafGeo = shape([[0, 0], [.55, .35], [.42, .8], [0, 1.15], [-.42, .8], [-.55, .35]], .25);
  const petals = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, q = i % 2 ? .62 : 1; petals.push([q * Math.cos(a), q * Math.sin(a)]); } petals.push(petals[0]);
  const flowerGeo = shape([[0, 0], ...petals], 0);
  const spots = [], blooms = [], around = (p, r) => V(p.x + R(-r, r), p.y + R(-r, r), p.z + R(-r, r) * .8);
  for (let i = 0; i < 3200; i++) { const t = R(0, Math.PI), r = .25 + .42 * Math.sin(t); spots.push(around(at(t, R(.0, 1.3)), r)); }
  for (const x of [.65, 14.05]) for (let i = 0; i < 620; i++) { const y = SPRING + .5 - Math.pow(R(0, 1), 1.6) * 7.1; spots.push(V(x + R(-.55, .55) * (.45 + y / 10) + .18 * Math.sin(y * 2.1), y, R(-.3, -.08))); }
  for (let k = 0; k < 16; k++) { const t = R(.3, Math.PI - .3), top = at(t, R(-.05, .2)), n = Math.round(R(6, 20)); for (let i = 0; i < n; i++) spots.push(V(top.x + R(-.12, .12), Math.max(6.6, top.y - .45 - i * .13), top.z + R(-.1, .1))); }      // loose ends that hang, clear of heads
  for (let k = 0; k < 120; k++) { const t = R(.06, Math.PI - .06), front = R(0, 1) < .7, p = at(t, front ? -.3 : 1.5), lift = R(0, .65); p.y += lift * Math.sin(t); p.x -= lift * Math.cos(t); for (let i = 0; i < 7; i++) blooms.push([around(p, .27), front ? 1 : -1]); }
  for (const x of [.65, 14.05]) for (let k = 0; k < 9; k++) { const p = V(x + R(-.5, .5), R(3.5, 7.4), -.42); for (let i = 0; i < 6; i++) blooms.push([around(p, .2), 1]); }
  const many = (geo, m, n, each) => { const im = new T.InstancedMesh(geo, m, n); for (let i = 0; i < n; i++) { each(i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c); } im.castShadow = im.receiveShadow = true; im.raycast = () => {}; im.computeBoundingSphere(); here.add(im); };
  const green = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .75 }), white = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .7, emissive: '#6f6f66' });
  for (const m of [green, white]) m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };      // lit alike from both sides, so no black leaves
  many(leafGeo, green, spots.length, i => { o.position.copy(spots[i]); o.rotation.set(R(-.9, .6), R(0, 6.283), R(2.2, 4.1)); o.scale.setScalar(R(.2, .34)); c.setHSL(R(.24, .31), R(.42, .62), R(.14, .29)); });
  many(flowerGeo, white, blooms.length, i => { const [p, face] = blooms[i]; o.position.copy(p); o.rotation.set(R(-.7, .2), (face > 0 ? Math.PI : 0) + R(-.6, .6), R(0, 6.283)); o.scale.setScalar(R(.11, .17)); c.setRGB(1, 1, R(.9, 1)); });

  /* ----- sliding ----- */
  const RUN = 12.5; let open = 0;
  return {
    step(dt, near) { const want = near ? 1 : 0; if (open === want) return false; open = want > open ? Math.min(want, open + dt * 2) : Math.max(want, open - dt * .8); slides.position.x = RUN * open * open * (3 - 2 * open); return true; },
    near: (x, z, feet) => x > -.5 && x < 15.5 && Math.abs(z - Z) < 10 && feet < 3,
    solid: { x0: 1.3, y0: 0, z0: Z - .1, x1: 13.4, y1: Y1, z1: Z + .1, on: () => parent.visible && open < .8 },
  };
}
