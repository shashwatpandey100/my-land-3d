/* My house: our own walls on our own land, the house (house.js, rooms3d.js), the white wall round the front garden with the small mandir in it (mandir.js), the stone paths in grass and the car space.
   Feet; road at z = 0, x = 0 is Nikhil's side, x = 39 is Monu's side. Everything goes in one group, so the "My house" tick shows or hides all of it. */
import { weather } from './homes.js'; import { squares } from './fast.js'; import { buildRooms } from './rooms3d.js'; import graniteURL from './tex/granite.webp'; import graniteNURL from './tex/graniten.webp'; import { G, TREE, START, plan } from './house.js'; import { MANDIR, buildMandir } from './mandir.js'; import { buildGate } from './gate.js';

const T0 = .75, TALL = 15, LOW = 6.78, SIDE = 12.85;          // wall thickness; height beside the neighbours' houses; the wall beside Monu, 7 ft with its top; the wall beside Nikhil, just higher than his house so it hides it
export const GHUR = 33;                      // from the road up to just before Nikhil's front wall, so our wall covers his whole house: nothing permanent may be built there
const CAR = 13.4;                            // the car space reaches from Nikhil's side to here

export function buildMyHouse({ T, R, box, paint, plain, parent, roof, load, sand }) {
  const put = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; };
  const block = (x0, z0, x1, z1, h) => { box(x0, z0, x1, z1, h, white, white, 0, parent).visible = false; };

  /* ---------- walls ---------- */
  const fresh = m => { m.color.setRGB(1.18, 1.18, 1.18); m.emissive.set('#fffdf8'); m.emissiveIntensity = .1; return m; };      // new paint: clean and bright, also in the shade
  const white = weather(fresh(plain('#fff', { roughness: .95 })), { foot: .6, grime: .1, mould: 0, top: TALL });
  const cap = weather(plain('#d9d8d3', { roughness: .95 }), { foot: .1, grime: 0, mould: .12, top: TALL });
  const brick = weather(fresh(paint(1024, 3, 3, (g, p) => {      // brickwork painted white: 12 rows, 4 bricks to a row
    g.fillStyle = '#cfcdc6'; g.fillRect(0, 0, p, p); const h = p / 12, w = p / 4;
    for (let r = 0; r < 12; r++) for (let c = -1; c < 4; c++) { const x = c * w + (r % 2 ? w / 2 : 0), v = 236 + (Math.sin((r * 5 + ((c + 4) % 4)) * 12.9) * 43758.5 % 1) * 9;
      for (const X of c < 0 ? [x, x + p] : [x]) { g.fillStyle = `rgb(${v | 0},${v - 1 | 0},${v - 5 | 0})`; g.beginPath(); g.roundRect(X + 5, r * h + 5, w - 10, h - 10, 7); g.fill(); } }
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '120,115,105'},${R(.03, .1)})`; g.fillRect(R(0, p), R(0, p), R(1, 5), R(1, 3)); } })), { foot: .7, grime: .15, mould: 0, top: TALL });
  brick.bumpMap = brick.map; brick.bumpScale = 3; brick.map.anisotropy = 8;
  for (const m of [white, cap, brick]) m.shadowSide = T.DoubleSide;          // shadow starts right at the wall, so no line of sun shows in the corners
  const wall = (x0, z0, x1, z1, h, m) => { box(x0, z0, x1, z1, h, m, m, 0, parent); box(x0, z0, x1, z1, .22, cap, cap, h, parent); };
  wall(0, GHUR + 1.3, T0, 77, SIDE, brick);                                                   // Nikhil's side
  wall(39 - T0, 0, 39, 99.25, LOW, brick);                                              // Monu's side, from the road to the back
  /* the same white wall round the front garden: along Nikhil's side and by the road, only the car space stays open; a pillar at each end of the opening */
  const pier = (x, z, h) => { box(x, z, x + 1.3, z + 1.3, h, brick, brick, 0, parent); box(x - .06, z - .06, x + 1.36, z + 1.36, .28, cap, cap, h, parent); };
  wall(0, 1.3, T0, GHUR, LOW, brick); wall(CAR + 1.3, 0, 39 - T0, T0, LOW, brick); pier(0, 0, LOW + .35); pier(CAR, 0, LOW + .35);
  box(0, GHUR, 1.3, GHUR + 1.3, SIDE - .03, brick, brick, 0, parent); box(0, GHUR, 1.3, GHUR + 1.3, .25, cap, cap, SIDE - .03, parent);      // where the high wall beside Nikhil's house begins
  wall(13 - T0, 100 - T0, 13, 109.5, TALL, white); wall(13, 100 - T0, 39, 100, TALL, white);      // step, Pappu; the walls round the courtyard are in house.js

  /* ---------- lawns, planting beds, paving ---------- */
  const flat = (x0, z0, x1, z1, y, m) => { const g = new T.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv, [a, b] = m.userData.size || [1, 1]; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / a, uv.getY(i) * (z1 - z0) / b); const o = put(new T.Mesh(g, m), (x0 + x1) / 2, y, (z0 + z1) / 2); o.rotation.x = -Math.PI / 2; return o; };
  const turf = paint(512, 6, 6, (g, p) => { g.fillStyle = '#4c6b25'; g.fillRect(0, 0, p, p); for (let i = 0; i < 26000; i++) { const x = R(0, p), y = R(0, p), a = R(0, 6.3), l = R(4, 12); g.strokeStyle = `hsla(${R(74, 100)},${R(38, 58)}%,${R(18, 42)}%,.7)`; g.lineWidth = R(.8, 1.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); g.stroke(); } });
  const mulch = paint(512, 3, 3, (g, p) => { g.fillStyle = '#4a3826'; g.fillRect(0, 0, p, p); for (let i = 0; i < 9000; i++) { const x = R(0, p), y = R(0, p), a = R(0, 6.3), l = R(3, 16), dry = i % 5 < 3; g.strokeStyle = dry ? `rgba(${R(150, 200) | 0},${R(122, 165) | 0},${R(76, 112) | 0},.75)` : `rgba(${R(30, 85) | 0},${R(22, 62) | 0},${R(14, 42) | 0},.8)`; g.lineWidth = R(1, 3.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); g.stroke(); } });
  const kerb = plain('#a9a397', { roughness: 1 });

  const slabs = [], LITE = matchMedia('(pointer:coarse)').matches ? .6 : 1;      // phones draw fewer leaves
  const tufts = [];                                      // grass: [x, z, height, shade]
  const grow = (x0, z0, x1, z1, per, tall = .2) => { for (let i = 0, n = (x1 - x0) * (z1 - z0) * per * LITE; i < n; i++) tufts.push([R(x0, x1), R(z0, z1), tall * R(.6, 1.3), R(0, 1)]); };
  const lawn = (x0, z0, x1, z1) => { flat(x0, z0, x1, z1, .09, turf); grow(x0, z0, x1, z1, 52); };
  /* paths after the last photo: long old granite slabs of different sizes laid in rows, with grass growing between them.
     Rows lie across the direction of walking. */
  const pave = (x0, z0, x1, z1, { along = 'z', piece = [1.7, 4.6], deep = [.78, 1.3], gap = .17, edge = .22 } = {}) => { flat(x0, z0, x1, z1, .085, turf); const Z = along === 'z', p0 = Z ? z0 : x0, p1 = Z ? z1 : x1, w0 = Z ? x0 : z0, w1 = Z ? x1 : z1, W = w1 - w0, sizes = []; let sum = 0;
    while (sum < p1 - p0) { const d = R(...deep); sizes.push(d); sum += d + gap; } const k = (p1 - p0 + gap) / sum; let p = p0;
    for (const d0 of sizes) { const d = d0 * k; let n = Math.max(1, Math.round(W / R(...piece))), cuts = [0]; for (let i = 1; i < n; i++) cuts.push(i / n + R(-.28, .28) / n); cuts.push(1);
      for (let i = 0; i < n; i++) { const a = w0 + cuts[i] * W + (i ? gap / 2 : R(0, edge)), b = w0 + cuts[i + 1] * W - (i < n - 1 ? gap / 2 : R(0, edge)), j = () => R(-.035, .035), q = [[a + j(), p + j()], [b + j(), p + j()], [b + j(), p + d - gap * k * .2 + j()], [a + j(), p + d - gap * k * .2 + j()]];
        slabs.push({ q: Z ? q : q.map(([u, v]) => [v, u]).reverse(), h: R(.145, .185), v: R(.8, 1.12), warm: R(-.03, .05) }); if (i) (Z ? grow(a - gap, p, a, p + d, 34, .13) : grow(p, a - gap, p + d, a, 34, .13)); }
      Z ? grow(w0, p + d - .02, w1, p + d + gap * k, 34, .13) : grow(p + d - .02, w0, p + d + gap * k, w1, 34, .13); p += d + gap * k; } };
  const L = 39 - T0;                                       // the garden ends at the wall beside Monu
  /* one spray: a fan of long folded leaves that hang from a twig */
  const spray = (n = 12, fat = 1) => { const P = [], N = []; const v = new T.Vector3(), d = new T.Vector3(), s = new T.Vector3(), u = new T.Vector3(), at = new T.Vector3();
    for (let i = 0; i < n; i++) { const t = i / (n - 1), yaw = (i % 2 ? 1 : -1) * R(.25, 1.25) * (1 - .5 * t), drop = R(-.75, .12), len = R(.42, .72), w = len * R(.07, .095) * fat; at.set(R(-.05, .05), -.12 * t, t * .62); d.set(Math.sin(yaw) * Math.cos(drop), Math.sin(drop), Math.cos(yaw) * Math.cos(drop)); s.crossVectors(d, v.set(0, 1, 0)).normalize(); u.crossVectors(s, d);
      const pt = (f, k, up) => [at.x + d.x * len * f + s.x * w * k + u.x * up, at.y + d.y * len * f + s.y * w * k + u.y * up - .18 * len * f * f, at.z + d.z * len * f + s.z * w * k + u.z * up], A = pt(0, 0, 0), B = pt(.34, -1, .025), C = pt(1, 0, 0), D = pt(.34, 1, .025);
      for (const [q, side] of [[[A, B, C], -.35], [[A, C, D], .35]]) for (const c of q) { P.push(...c); v.set(s.x * side, 1, s.z * side).addScaledVector(d, .25).normalize(); N.push(v.x, v.y, v.z); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; };
  const sprays = [spray()]; const leafMat = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8 });
  /* leaves are lit from both sides alike, so the plants have no black patches */
  leafMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
  const o = new T.Object3D(), c = new T.Color(); o.rotation.order = 'YXZ';
  const many = (geo, mat, n, each) => { const im = new T.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { each(i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c); } im.castShadow = im.receiveShadow = true; im.raycast = () => {}; im.computeBoundingSphere(); parent.add(im); return im; };
  /* a list of slabs as one piece: uneven corners, worn edges */
  let slabMat = null; const lay = (slabs, look) => { const P = [], N = [], U = [], C = [], tint = (s, k) => [s.v * k * (1 + s.warm), s.v * k, s.v * k * (1 - s.warm)]; const tri = (a, b, d, n, s, k) => { for (const p of [a, b, d]) { P.push(...p); N.push(...n); U.push(p[0] / 4 + s.h * 40, p[2] / 4 + s.v * 9); C.push(...tint(s, k)); } };
    for (const s of slabs) { const mx = s.q.reduce((t, p) => t + p[0], 0) / 4, mz = s.q.reduce((t, p) => t + p[1], 0) / 4, inn = s.q.map(([x, z]) => { const dx = x - mx, dz = z - mz; return [x - Math.sign(dx) * .045, s.h, z - Math.sign(dz) * .045]; }), out = s.q.map(([x, z]) => [x, s.h - .04, z]), low = s.q.map(([x, z]) => [x, .05, z]);
      tri(inn[0], inn[2], inn[1], [0, 1, 0], s, 1); tri(inn[0], inn[3], inn[2], [0, 1, 0], s, 1);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, ex = s.q[j][0] - s.q[i][0], ez = s.q[j][1] - s.q[i][1], l = Math.hypot(ex, ez), n = [ez / l, 0, -ex / l], b = [n[0] * .7, .7, n[2] * .7]; tri(inn[i], inn[j], out[j], b, s, .96); tri(inn[i], out[j], out[i], b, s, .96); tri(out[i], out[j], low[j], n, s, .8); tri(out[i], low[j], low[i], n, s, .8); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    const wrap = t => { t.wrapS = t.wrapT = T.RepeatWrapping; return t; }; slabMat ||= new T.MeshStandardMaterial({ map: wrap(load(graniteURL, true)), normalMap: wrap(load(graniteNURL, false)), vertexColors: true, side: T.DoubleSide, roughness: .92, ...look }); const m = new T.Mesh(g, slabMat); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; parent.add(m); return m; };
  const look = { normalScale: new T.Vector2(.9, .9), color: '#e8e2d6' };

  const rooms = buildRooms({ T, R, load, paint, parent, roof });
  let bedsAt;

  /* plants at the front, as in the photo: big heart-shaped leaves in a bed, and clay pots beside the steps */
  {
    const S = 7, P = [], N = [], I = []; for (let i = 0; i <= S; i++) for (const k of [-1, 0, 1]) { const t = i / S, w = .5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .93 + .07)), .7) * (1 - .25 * t); P.push(k * w, .1 * Math.abs(k) - .32 * t * t + (i % 2 ? .02 : 0), t - .16 * Math.abs(k) * (1 - t)); N.push(-k * .3, 1, .25 * t); if (i < S && k < 1) { const a = i * 3 + k + 1; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
    const big = new T.BufferGeometry(); big.setAttribute('position', new T.Float32BufferAttribute(P, 3)); big.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); big.setIndex(I);
    const leaves = [], stems = [], bush = (x, z, h, n, b = 0) => { for (let i = 0; i < n; i++) { const a = R(0, 6.283), u = R(.45, 1), r = R(.1, .55); leaves.push([x + r * Math.cos(a), b + h * u, z + r * Math.sin(a) * .7, a, R(.55, 1.05) * (h / 2.2), u]); stems.push([x, z, x + r * Math.cos(a), h * u, z + r * Math.sin(a) * .7, b]); } };
    const bed = (x0, z0, x1, z1, y, lo, hi, per = .85) => { flat(x0, z0, x1, z1, y, mulch); const X = x1 - x0 > z1 - z0, W = X ? z1 - z0 : x1 - x0; for (let t = (X ? x0 : z0) + .4; t < (X ? x1 : z1) - .3; t += R(per * .8, per * 1.25)) for (let k = 0, n = Math.max(1, Math.round(W / 1.3)); k < n; k++) { const w = W * (k + .5) / n + R(-.2, .2); X ? bush(t, z0 + w, R(lo, hi) * (1.15 - .3 * k / n), 9, y) : bush(x0 + w, t, R(lo, hi) * (1.15 - .3 * k / n), 9, y); } };
    bed(-12.8, 106.5, -4.7, 108.7, G + .45, 1.5, 2.9);                                                                   // under the upper stairs
    const round = (x, z, r, y, n, stones) => { const m = new T.Mesh(new T.CircleGeometry(r, 28), mulch); m.rotation.x = -Math.PI / 2; put(m, x, y + .03, z); for (let i = 0; i < n + 2; i++) { const t = i * 6.3 / (n + 2) + R(-.15, .15), q = R(.4, .77) * r; bush(x + q * Math.cos(t), z + q * Math.sin(t), R(.9, 1.9), 8, y); }
      stones = Math.round(r * 8.5); for (let i = 0; i < stones; i++) { const t = i / stones * 6.283, k = R(.22, .42), b = new T.Mesh(new T.DodecahedronGeometry(k, 0), kerb); b.scale.y = .7; b.rotation.set(R(0, 3), R(0, 3), 0); b.castShadow = true; put(b, x + r * Math.cos(t), y + .1, z + r * Math.sin(t)); } };
    const [tx, tz] = TREE; round(tx, tz, 1.75, G, 7);
    /* the tree in the courtyard: slim, with a bare forked trunk and bunches of long leaves at the tips, so the stairs behind it stay in view */
    { const wood = [], tips = [], V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0); const branch = (p, d, len, r, k) => { let q = p; for (let i = 0; i < 3; i++) { const e = q.clone().addScaledVector(d, len / 3); wood.push([q, e, r * (1 - .1 * i)]); q = e; d = d.clone().add(V(R(-.12, .12), .07, R(-.12, .12))).normalize(); }
        if (!k) { tips.push([q, d]); return; } if (k < 3 && R(0, 1) < .5) tips.push([q, d]); const n = k === 4 ? 3 : 2, t0 = R(0, 6.283); for (let i = 0; i < n; i++) { const t = t0 + i * 6.283 / n + R(-.35, .35), w = R(.42, .72); branch(q, d.clone().addScaledVector(V(Math.cos(t), .12, Math.sin(t)), w).normalize(), len * R(.68, .84), r * .7, k - 1); } };
      branch(V(tx, G, tz), V(.07, 1, -.04).normalize(), 4.6, .2, 4); block(tx - .3, tz - .3, tx + .3, tz + .3, 7);
      many(new T.CylinderGeometry(.92, 1, 1, 7), new T.MeshStandardMaterial({ roughness: .95 }), wood.length, i => { const [p, q, r] = wood[i], l = p.distanceTo(q); o.position.copy(p).add(q).multiplyScalar(.5); o.quaternion.setFromUnitVectors(up, q.clone().sub(p).normalize()); o.scale.set(r, l * 1.03, r); c.setHSL(.07, .16, R(.3, .38)); });
      const lf = []; for (const [p, d] of tips) for (let i = 0, n = Math.round(15 * LITE); i < n; i++) lf.push([p, i * 2.4 + R(-.3, .3), R(-.75, .5), R(.75, 1.25), R(0, 1)]);
      many(big, leafMat, lf.length, i => { const [p, t, tilt, l, k] = lf[i]; o.position.set(p.x, p.y + R(-.12, .1), p.z); o.rotation.set(tilt, t, R(-.25, .25)); o.scale.set(l * .5, l, l); c.setHSL(R(.24, .29), R(.45, .62), .15 + .13 * k + .06 * Math.max(0, -tilt)); }); }
    const clay = plain('#a6593a'), pots = [[-5, 99.9, G, .5, 1, 'snake'], [-16.8, 107.8, G, .5, 1, 'fern'], [-16.7, 78.9, G, .62, 1.1, 'snake'], [-15.2, 78.7, G, .45, .85, 'fern'], [-.4, 78.7, G, .5, .95, 'fern']];
    const potted = list => { const fern = [], blade = [];
    for (const [x, z, y, r, h, k] of list) { const m = new T.Mesh(new T.LatheGeometry([[0, .02], [r * .68, 0], [r * .92, h * .8], [r * 1.06, h * .8], [r * 1.06, h], [r * .9, h], [r * .86, h * .86], [0, h * .86]].map(p => new T.Vector2(...p)), 18), clay); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
      if (k === 'fern') for (let i = 0; i < 34; i++) { const t = R(0, 6.283); fern.push([x + r * .5 * Math.cos(t), y + h * .95 + R(0, .3), z + r * .5 * Math.sin(t), t, r * 2.3]); } else for (let i = 0; i < 13; i++) { const t = R(0, 6.283), q = R(0, r * .6); blade.push([x + q * Math.cos(t), y + h * .85, z + q * Math.sin(t), t, R(1.1, 2.1)]); } }
    many(sprays[0], leafMat, fern.length, i => { const [x, y, z, t, s] = fern[i]; o.position.set(x, y, z); o.rotation.set(R(-.7, .1), Math.PI / 2 - t + R(-.3, .3), 0); o.scale.setScalar(s * R(.8, 1.2)); c.setHSL(R(.25, .29), R(.45, .6), R(.18, .3)); });
    const sword = new T.BufferGeometry(); sword.setAttribute('position', new T.Float32BufferAttribute([-.07, 0, 0, .07, 0, 0, .1, .5, .02, -.07, 0, 0, .1, .5, .02, -.1, .5, .02, -.1, .5, .02, .1, .5, .02, 0, 1, .07], 3)); sword.setAttribute('normal', new T.Float32BufferAttribute(new Array(9).fill([0, .5, .87]).flat(), 3));
    many(sword, leafMat, blade.length, i => { const [x, y, z, t, h] = blade[i]; o.position.set(x, y, z); o.rotation.set(R(.02, .16), Math.PI / 2 - t, 0); o.scale.set(1.1, h, 1); c.setHSL(R(.25, .32), .38, R(.2, .32)); }); };
    potted(pots);
    const beds = leaves.length;                      // what is planted so far stays the same in both widths
    many(big, leafMat, beds, i => { const [x, y, z, t, s, u] = leaves[i]; o.position.set(x, y, z); o.rotation.set(R(.1, .55), Math.PI / 2 - t + R(-.4, .4), R(-.2, .2)); o.scale.setScalar(s); c.setHSL(R(.23, .28), R(.5, .65), R(.17, .27) + .07 * u); });
    many(new T.CylinderGeometry(.018, .028, 1, 5), new T.MeshStandardMaterial({ roughness: .8 }), stems.length, i => { const [x, z, X, y, Z, b] = stems[i], h = Math.hypot(X - x, y, Z - z); o.position.set((x + X) / 2, b + y / 2, (z + Z) / 2); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(X - x, y, Z - z).normalize()); o.scale.set(1, h, 1); c.setHSL(.24, .4, .25); });
    /* along the verandah: a bed on both sides of the steps and a pot beside each end of them. The low edge is made so that it does not stop anyone */
    bedsAt = ({ X0, X1, MID, D, E, PO }, green) => { leaves.length = stems.length = 0; const step = D / 2 + 1;
      const long = Math.min(MID - step - .1 - E - .35, X1 - .05 - MID - step - .1, L - MID - step - .2), side = Math.min(MID - E - .35, L - .1 - MID) - .85;
      if (green) round(MID, 9.8, 1.9, .1, 7, 9);
      for (const [p, q] of [[MID - step - .1 - long, MID - step - .1], [MID + step + .1, MID + step + .1 + long]]) if (green && q - p > 1) { bed(p, PO - 1, q, PO - .06, .13, 1.1, 1.8); put(new T.Mesh(new T.BoxGeometry(q - p, .3, .1).toNonIndexed(), kerb), (p + q) / 2, .15, PO - 1.01); }
      many(big, leafMat, leaves.length, n => { const [x, y, z, t, s, u] = leaves[n]; o.position.set(x, y, z); o.rotation.set(R(.1, .55), Math.PI / 2 - t + R(-.4, .4), R(-.2, .2)); o.scale.setScalar(s); c.setHSL(R(.23, .28), R(.5, .65), R(.17, .27) + .07 * u); });
      potted([...(green ? [[MID + step + .75, PO - 1.85, .1, .62, .85, 'fern'], [MID - step - .75, PO - 1.85, .1, .62, .85, 'fern']] : []), [-3.75, 97.95, G, .42, .9, 'snake'], [X0 - .62, 97, G, .4, .8, 'fern'], ...(green && side > step + 2 ? [[MID - side, 34.6, .1, .5, 1, 'snake'], [MID + side, 34.6, .1, .5, 1, 'snake']] : [])]); }; }
  const house = parent; buildMandir({ T, paint, plain, parent, block }); rooms.gate = buildGate({ T, plain, parent });

  /* ---------- everything that moves when the house changes size: the front path, lawns, beds, pots, the paving of the lane beside Monu ---------- */
  const blade = (() => { const P = [], N = []; for (let i = 0; i < 4; i++) { const t = i * 1.6 + .4, dx = Math.cos(t), dz = Math.sin(t), l = .35 + .12 * i; P.push(dx * .1 - dz * .035, 0, dz * .1 + dx * .035, dx * .1 + dz * .035, 0, dz * .1 - dx * .035, dx * l, 1 - .12 * i, dz * l); for (let k = 0; k < 3; k++) N.push(0, 1, 0); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; })();
  let garden = null, green = true, sized = START;
  rooms.green = on => { green = on; rooms.front(sized); };      // off: the front is bare sand, without paths, lawns, beds and pots
  rooms.front = cfg => { sized = cfg; const p = plan(cfg), { X0, X1, MID, D, E, PO, ZF: F } = p, step = D / 2 + 1, S0 = PO - 2.25, keep = R, was = parent;
    let seed = 99; R = (a, b) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);      // the same grass every time
    if (garden) { garden.traverse(m => { if (m.isInstancedMesh) m.dispose(); else m.geometry?.dispose(); }); garden.removeFromParent(); }
    garden = new T.Group(); house.add(garden); parent = garden; slabs.length = tufts.length = 0;
    /* the same on both sides of the main door: a path straight to the steps, a path across from edge to edge, lawns left and right, a round bed in the middle of the front lawn, and a short path to the steps of the mandir */
    const m0 = MANDIR.x - 1.7, m1 = MANDIR.x + 1.7, mz = MANDIR.z + 6.2; if (green) { pave(CAR + .1, 17.2, L - .02, 22.4, { along: 'x' }); pave(m0, mz, m1, 17.15); pave(MID - 3, 22.45, MID + 3, S0); }
    if (green) for (const q of [[CAR + .1, T0, m0 - .05, 17.15], [m1 + .05, T0, L, 17.15], [m0 - .05, T0, m1 + .05, mz - .05], [MID + 3.05, 22.45, L, GHUR], [CAR + .1, 22.45, MID - 3.05, 23.1], [E + .1, 23.1, MID - 3.05, GHUR], [E + .35, GHUR, MID - 3.05, S0], [MID + 3.05, GHUR, L, S0], [E + .35, S0, MID - step - .05, PO - 1.05], [MID + step + .05, S0, L, PO - 1.05]]) if (q[2] - q[0] > .2) lawn(...q);
    house.traverse(m => { if (m.userData.tile) m.material = green ? m.userData.tile : sand; });
    if (green && X1 < 37.9) lawn(X1 + .05, PO - 1.05, 38.23, PO);
    lay(slabs, look); bedsAt(p, green);
    { const g = new T.BoxGeometry(.3, 1, 10).toNonIndexed(), P = g.attributes.position;      // closed side of the sloping part of the lane, up to the low edge
      for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) > 0 ? .23 + (G + .08 - .23) * (P.getZ(i) + 5) / 10 : 0);
      g.computeVertexNormals(); put(new T.Mesh(g, kerb), E + .15, 0, 28); }
    for (let i = tufts.length; i--;) { const [x, z] = tufts[i]; if ((z > 22.9 && x < E + (z > 33 ? .4 : .12)) || (Math.abs(x - MANDIR.x) < 4.45 && z < MANDIR.z + 5.1 && z > MANDIR.z - 4.45)) { tufts[i] = tufts[tufts.length - 1]; tufts.pop(); } }      // no grass on the lane or through the mandir
    rooms.plants = [];
    for (const some of squares(tufts.map(([x, z, h, s]) => [x, h, z, s]), 13)) { some.sort((a, b) => (a[3] * 97 % 1) - (b[3] * 97 % 1)); rooms.plants.push(many(blade, leafMat, some.length, i => { const [x, h, z, s] = some[i]; o.position.set(x, .07, z); o.rotation.set(0, s * 6.3, 0); o.scale.set(.32, h, .32); c.setHSL(.215 + .055 * s, .5, .17 + .15 * ((s * 7.3) % 1)); })); const g = rooms.plants.at(-1); g.castShadow = false; g.userData.share = [[26, 1], [55, .55], [1e9, .25]]; g.userData.all = some.length; }      // mixed order, so any part of the list is spread over the whole square
    parent = was; R = keep; };
  rooms.front(START);
  return rooms;
}
