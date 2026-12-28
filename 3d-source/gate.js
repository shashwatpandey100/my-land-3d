/* The entrance at the road, after the user's photo: two swinging leaves in a dark grey frame. The wider one has upright grey battens with gaps
   you can see through; the narrower one is closed with wood battens. Small square pavers in front.
   Feet; the opening runs from x = 1.3 to 13.4 between the two pillars of the front wall. The leaves swing into the garden when somebody walks up. */
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function buildGate({ T, plain, parent }) {
  let s = 77; const R = (a, b) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const box = (x0, y0, z0, x1, y1, z1) => new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const whole = (list, m, to) => { if (!list.length) return; const mesh = new T.Mesh(mergeGeometries(list), m); mesh.castShadow = mesh.receiveShadow = true; mesh.raycast = () => {}; to.add(mesh); return mesh; };
  const here = new T.Group(); here.name = 'gate'; parent.add(here);
  const frame = plain('#45464a', { roughness: .5, metalness: .4 }), wood = plain('#94603a', { roughness: .6 }), dark = plain('#2c190f', { roughness: .8 }), slab = plain('#bdb8ae', { roughness: .93 }), band = plain('#6f6d69', { roughness: .9 });
  const X0 = 1.3, X1 = 13.4, Z = 1.43, Y0 = .3, H = 6.6, SPLIT = .58, W1 = (X1 - X0) * SPLIT - .03, W2 = (X1 - X0) * (1 - SPLIT) - .03;

  /* one leaf, drawn from its hinge (u = 0) to the middle (u = W); see = the part, from the hinge, that has open grey battens; the rest is wood */
  const leaf = (hinge, dir, W, see) => { const g = new T.Group(); g.position.set(hinge, 0, Z); here.add(g); const grey = [], brown = [], back = [];
    const b = (u0, y0, z0, u1, y1, z1, to = grey) => to.push(box(Math.min(u0 * dir, u1 * dir), y0, z0, Math.max(u0 * dir, u1 * dir), y1, z1));
    b(0, Y0, -.1, .2, H, .1); b(W - .2, Y0, -.1, W, H, .1); b(.2, Y0, -.09, W - .2, Y0 + .28, .09); b(.2, H - .18, -.09, W - .2, H, .09);
    const y0 = Y0 + .28, y1 = H - .18, a = .2, m = a + (W - .4) * see, run = (from, to, step, wide, list, z) => { const n = Math.max(1, Math.round((to - from) / step)), d = (to - from) / n; for (let i = 0; i < n; i++) b(from + i * d + d * (1 - wide) / 2, y0, -z, from + i * d + d * (1 + wide) / 2, y1, z, list); };
    if (see) run(a, m, .3, .45, grey, .08);
    if (see < 1) { run(m, W - .2, .24, .66, brown, .075); b(m, y0, -.012, W - .2, y1, .012, back); }      // close wood battens on a thin backing
    for (const q of [-1, 1]) { b(W - .15, 2.7, q * .2 - .03, W - .07, 4.5, q * .2 + .03); for (const y of [2.8, 4.36]) b(W - .14, y, Math.min(q * .1, q * .2), W - .08, y + .06, Math.max(q * .1, q * .2)); }      // long upright handle on both faces
    whole(grey, frame, g); whole(brown, wood, g); whole(back, dark, g); return g; };
  const leaves = [leaf(X1, -1, W1, 1), leaf(X0, 1, W2, 0)];      // seen from the road the open leaf is on the left, the wooden one on the right

  /* ----- small square pavers between the road and the gate, with a darker line along both ends ----- */
  { const list = [], lines = [], q = .55; for (let x = X0; x < X1 - .05; x += q) for (let z = -2.6; z < -.1; z += q) list.push(box(x + .015, 0, z + .015, Math.min(X1, x + q) - .015, .12 + R(0, .006), Math.min(.12, z + q) - .015));
    for (const [za, zb] of [[-2.9, -2.62], [.14, .42]]) lines.push(box(X0, 0, za, X1, .13, zb)); whole(list, slab, here).castShadow = false; whole(lines, band, here).castShadow = false; }

  /* ----- opening ----- */
  let open = 0;
  return {
    step(dt, near) { const want = near ? 1 : 0; if (open === want) return false; open = want > open ? Math.min(want, open + dt * 1.8) : Math.max(want, open - dt * .7);
      const a = 1.55 * open * open * (3 - 2 * open); leaves[0].rotation.y = a; leaves[1].rotation.y = -a; return true; },      // both into the garden
    near: (x, z, feet) => x > -.5 && x < 15.5 && Math.abs(z - Z) < 10 && feet < 3,
    solid: { x0: X0, y0: 0, z0: Z - .1, x1: X1, y1: H, z1: Z + .1, on: () => parent.visible && open < .8 },
  };
}
