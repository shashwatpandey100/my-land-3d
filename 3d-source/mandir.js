/* The small mandir in the front garden, after the user's photo: open on four sides, on a stepped base, fluted pillars, scalloped arches with carved vines,
   a wide sloping eave, a stepped roof with a kalash, a Shivling in the middle. Feet; the middle of the base is at x, z and the steps look towards the house (+z). */
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const MANDIR = { x: 32.9, z: 5.7 };
export function buildMandir({ T, paint, plain, parent, block }) {
  const parts = new Map(), at = new T.Matrix4(), add = (m, g, x = 0, y = 0, z = 0, ry = 0) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(at.makeRotationY(ry).setPosition(x, y, z)); lower(g); parts.has(m) ? parts.get(m).push(g) : parts.set(m, [g]); };
  /* drawn 14 ft tall and then pressed down to the height of the wall round it (8 ft with the kalash); width and length stay.
     [drawn height, built height] of the floor, the pillar tops, the foot of the beam and the tip. What stands inside keeps nearly its own shape. */
  const KNOTS = [[0, 0], [1.67, 1.35], [6.15, 3.9], [8.25, 5.2], [14, 8]]; let inside = false;
  const Y = y => { let i = 1; while (i < KNOTS.length - 1 && y > KNOTS[i][0]) i++; const [a, c] = KNOTS[i - 1], [b, d] = KNOTS[i]; return c + (y - a) * (d - c) / (b - a); };
  const lower = g => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = inside ? .8 : (Y(y + .01) - Y(y - .01)) / .02; p.setY(i, inside ? Y(1.67) + (y - 1.67) * k : Y(y));
      if (n) { const u = n.getX(i), v = n.getY(i) / k, w = n.getZ(i), l = Math.hypot(u, v, w) || 1; n.setXYZ(i, u / l, v / l, w / l); } } };
  const box = (m, x0, y0, z0, x1, y1, z1, ry = 0) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, [a, b] = m.userData.size; [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([p, q], f) => { for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * p / a, uv.getY(i) * q / b); });
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(m, g, 0, 0, 0, ry); };
  const all4 = fn => { for (let i = 0; i < 4; i++) fn(i * Math.PI / 2); };
  /* round things; with lobes the outline is fluted: every point of the outline is [radius, height, depth of the flutes] */
  const turn = (m, prof, x, y, z, seg = 24, lobes = 0) => { const g = new T.LatheGeometry(prof.map(q => new T.Vector2(q[0], q[1])), seg); if (lobes) { const p = g.attributes.position, n = prof.length; for (let i = 0; i < p.count; i++) { const k = prof[i % n][2] || 0; if (!k) continue; const t = Math.atan2(p.getZ(i), p.getX(i)), f = 1 - k * (1 - Math.abs(Math.cos(t * lobes / 2))); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } g.computeVertexNormals(); } add(m, g, x, y, z); };

  /* ----- stone ----- */
  let s = 41; const r = (a, b) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const carve = (g, w, light = '#f7eedd', dark = '#a8977a') => ({ line: pts => { for (const [c, k, d] of [[dark, 1.7, .018], [light, 1, 0]]) { g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x + d, y - d) : g.moveTo(x + d, y - d)); g.stroke(); } },
    leaf: (x, y, a, l, q = .36) => { for (const [c, d] of [[dark, .02], [light, 0]]) { g.fillStyle = c; g.beginPath(); g.ellipse(x + Math.cos(a) * l / 2 + d, y + Math.sin(a) * l / 2 - d, l / 2, l * q / 2, a, 0, 7); g.fill(); } g.strokeStyle = dark; g.lineWidth = .008; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * .85, y + Math.sin(a) * l * .85); g.stroke(); } });
  const flower = (k, x, y, l, n = 8) => { for (let i = 0; i < n; i++) k.leaf(x, y, i * 6.283 / n, l, .5); k.leaf(x - l * .16, y, 0, l * .32, 1); };
  const vine = (k, x, y, rad, dir, a0, turns = 1.55) => { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = a0 + dir * t * turns * 6.283, q = rad * (1 - .82 * t); p.push([x + q * Math.cos(a), y + q * Math.sin(a)]); } k.line(p); for (let i = 2; i < 34; i += 3) { const [u, v] = p[i], [m, n] = p[i + 1], a = Math.atan2(n - v, m - u); k.leaf(u, v, a + (i % 2 ? 1 : -1) * .85, rad * .34); } flower(k, ...p[40], rad * .3); };
  const stoneBase = (g, p, c) => { g.fillStyle = c; g.fillRect(0, 0, p, p); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${i % 2 ? '255,250,238' : '150,130,100'},${r(.02, .07)})`; const q = r(1, 14); g.fillRect(r(0, p), r(0, p), q, q * r(.3, 1)); } };
  const rough = (m, k) => { m.bumpMap = m.map; m.bumpScale = k; m.roughness = .72; m.map.anisotropy = 8; return m; };
  const marble = rough(paint(256, 3, 3, (g, p) => stoneBase(g, p, '#e9dfcc')), .4);
  const PW = 4.9, PH = 2.1, LOBES = 9, A = 2.12, RISE = 1.5;
  const panel = rough(paint(1024, 1, 1, (g, p) => { stoneBase(g, p, '#e2d6c0'); g.setTransform(p / PW, 0, 0, -p / PH, p / 2, p); const k = carve(g, .035); k.line([[-2.36, .08], [-2.36, 2.02], [2.36, 2.02], [2.36, .08]]);
    for (const q of [-1, 1]) { vine(k, q * 1.92, 1.58, .34, q, q > 0 ? 3.6 : -.45); vine(k, q * 1.2, 1.78, .19, -q, q > 0 ? 3.4 : -.3, 1.2); vine(k, q * 2.17, .95, .15, -q, 1.5, 1.2); k.line([[q * 2.2, .3], [q * 2.24, .7], [q * 2.1, 1.1], [q * 2.2, 1.45]]); for (let y = .3; y < .8; y += .16) k.leaf(q * 2.22, y, 1.57 + q * .7, .17); k.line([[q * 1.6, 1.75], [q * 1.4, 1.6], [q * .95, 1.86], [q * .5, 1.8], [q * .2, 1.88]]); for (const x of [.95, .75, .55, .38]) k.leaf(q * x, 1.83, q > 0 ? 2.5 : .6, .15); } flower(k, 0, 1.83, .13); }), 2.2);
  const band = rough(paint(512, 1.7, .7, (g, p) => { stoneBase(g, p, '#e2d6c0'); g.setTransform(p / 1.7, 0, 0, -p / .7, 0, p); const k = carve(g, .024); for (const y of [.05, .65]) k.line([[-.1, y], [1.8, y]]); const w = []; for (let i = -2; i <= 36; i++) w.push([i * .05, .35 + .13 * Math.sin(i * .05 / 1.7 * 6.283)]); k.line(w); for (let i = 0; i < 17; i++) { const x = i * .1; k.leaf(x, .35 + .13 * Math.sin(x / 1.7 * 6.283), (i % 2 ? 1.1 : -1.1), .15); } flower(k, .425, .27, .13); flower(k, 1.275, .43, .13); }), 1.8);
  const scales = rough(paint(256, 1, .5, (g, p) => { stoneBase(g, p, '#d9ccb4'); const w = p / 4, h = p / 2; for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = (i + (j % 2 ? .5 : 0)) * w, y = j * h / 2; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h / 2); g.lineTo(x + w / 2, y + h); g.lineTo(x, y + h / 2); g.closePath(); g.fillStyle = (i + j) % 2 ? '#e8dcc6' : '#dccfb7'; g.fill(); g.strokeStyle = '#a39375'; g.lineWidth = 7; g.stroke(); } }), 1.6);
  const blocks = rough(paint(512, 4.4, .95, (g, p) => { stoneBase(g, p, '#d2b583'); const w = p / 2, h = p / 2; for (let j = 0; j < 2; j++) for (let i = -1; i < 2; i++) { const x = i * w + (j ? w / 2 : 0); g.fillStyle = `rgba(${i % 2 ? '120,85,40' : '255,235,190'},.12)`; g.fillRect(x, j * h, w, h); g.strokeStyle = 'rgba(110,80,45,.4)'; g.lineWidth = 2; for (let q = 0; q < 7; q++) { const y = j * h + r(12, h - 12); g.beginPath(); g.moveTo(x + 8, y); g.bezierCurveTo(x + w * .3, y + r(-14, 14), x + w * .6, y + r(-14, 14), x + w - 8, y + r(-9, 9)); g.stroke(); } g.fillStyle = '#7d6745'; g.fillRect(x - 2, j * h, 4, h); } g.fillStyle = '#7d6745'; for (const y of [0, h]) g.fillRect(0, y - 5, p, 10); }), 1);
  const black = plain('#17181b', { roughness: .22 }), copper = plain('#a8662f', { roughness: .35, metalness: .7 }), brass = plain('#c09445', { roughness: .32, metalness: .75 }), steel = plain('#c8ccd0', { roughness: .25, metalness: .8 }), clay = plain('#a6593a'), orange = plain('#ec8a12', { roughness: .95 }), flame = plain('#ffb347', { emissive: '#ff9a2e', emissiveIntensity: 2.4 });

  /* ----- stepped base ----- */
  const F1 = 1.07, F = 1.67;
  box(blocks, -4.3, 0, -4.3, 4.3, .95, 4.95); box(marble, -4.42, .95, -4.42, 4.42, F1, 5.07);
  box(blocks, -2.6, 0, 4.95, 2.6, .43, 6.05); box(marble, -2.7, .43, 4.95, 2.7, .55, 6.15);
  box(scales, -3.35, F1, -3.35, 3.35, 1.57, 3.35); box(marble, -3.45, 1.57, -3.45, 3.45, F, 3.45);
  box(scales, -2.1, F1, 3.35, 2.1, 1.3, 4.45); box(marble, -2.2, 1.3, 3.45, 2.2, 1.4, 4.55);
  /* ----- pillars ----- */
  const C = 2.88, TOPC = 6.15;
  for (const x of [-C, C]) for (const z of [-C, C]) { box(marble, x - .48, F, z - .48, x + .48, F + .12, z + .48); box(band, x - .43, F + .12, z - .43, x + .43, F + .78, z + .43); box(marble, x - .47, F + .78, z - .47, x + .47, F + .86, z + .47);
    turn(marble, [[.44, 0, .16], [.45, .06, .16], [.33, .3, .2], [.3, .38, 0], [.36, .42, 0], [.36, .48, 0], [.31, .52, .12], [.29, 1.4, .12], [.275, 2.5, .12], [.27, 2.56, 0], [.34, 2.6, 0], [.34, 2.67, 0], [.29, 2.72, .18], [.4, 3, .2], [.44, 3.1, .18], [.36, 3.14, 0], [.36, 3.2, 0], [.44, 3.34, .16], [.47, 3.46, .16], [.47, 3.53, 0], [0, 3.53, 0]], x, F + .88, z, 64, 16);
    box(marble, x - .47, TOPC - .1, z - .47, x + .47, TOPC, z + .47); box(band, x - .42, TOPC, z - .42, x + .42, TOPC + PH, z + .42); }
  /* ----- arches: a panel with a scalloped opening on every side ----- */
  { const sh = new T.Shape(), e = i => { const t = Math.PI * (1 - i / LOBES); return [A * Math.cos(t), RISE * Math.sin(t) + .02]; }; sh.moveTo(-PW / 2, 0); sh.lineTo(...e(0));
    for (let i = 0; i < LOBES; i++) { const [x0, y0] = e(i), [x1, y1] = e(i + 1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l, k = l * .62; sh.bezierCurveTo(x0 + nx * k + (x1 - x0) * .02, y0 + ny * k, x1 + nx * k - (x1 - x0) * .02, y1 + ny * k, x1, y1); }
    sh.lineTo(PW / 2, 0); sh.lineTo(PW / 2, PH); sh.lineTo(-PW / 2, PH); sh.closePath();
    all4(a => { const g = new T.ExtrudeGeometry(sh, { depth: .36, bevelEnabled: false, curveSegments: 8 }), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < uv.count; i++) Math.abs(n.getZ(i)) > .5 ? uv.setXY(i, p.getX(i) / PW + .5, p.getY(i) / PH) : uv.setXY(i, .5, .3); g.translate(0, TOPC, C - .16); add(panel, g, 0, 0, 0, a); }); }
  /* ----- beam, eave, roof in steps ----- */
  const B0 = TOPC + PH, B1 = B0 + .7; all4(a => box(band, -3.36, B0, 2.5, 3.36, B1, 3.36, a)); box(marble, -3.42, B1, -3.42, 3.42, B1 + .1, 3.42);
  const slope = (h0, y0, h1, y1, y2) => { const q = (h, y) => [[-h, y, h], [h, y, h], [h, y, -h], [-h, y, -h]], rings = [q(h1 * .9, y0 + .26), q(h0, y0), q(h0, y0 + .14), q(h1, y1), q(h1, y2)], P = [], U = []; for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [a, b, c, d] = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]]; P.push(...a, ...b, ...c, ...a, ...c, ...d); U.push(0, 0, 3, 0, 3, .4, 0, 0, 3, .4, 0, .4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); add(marble, g); };
  slope(4.5, B1 - .12, 3.6, B1 + .42, B1 + .5); box(marble, -3.6, B1 + .3, -3.6, 3.6, B1 + .72, 3.6); let y = B1 + .72;
  for (let i = 0; i < 10; i++) { const h = 3.1 - i * .27; box(marble, -h, y, -h, h, y + .12, h); box(marble, -h + .16, y + .12, -h + .16, h - .16, y + .21, h - .16); all4(a => box(marble, -.17, y, h - .2, .17, y + .2, h + .05, a)); y += .21; }
  box(marble, -.48, y, -.48, .48, y + .12, .48); turn(marble, [[.42, 0], [.3, .12], [.24, .2], [.5, .36, .14], [.54, .48, .14], [.46, .6, .14], [.22, .7], [.2, .78], [.34, .92], [.37, 1.08], [.29, 1.26], [.14, 1.36], [.2, 1.44], [.2, 1.5], [.1, 1.58], [.12, 1.74], [.05, 1.98], [0, 2.1]], 0, y + .12, 0, 40, 16);
  /* ----- inside: a low marble rim, the Shivling on its black stone base, its spout to the north, pots, lamps, a bell in the front arch ----- */
  all4(a => { if (a) box(marble, -1.75, F, 1.4, 1.75, F + .32, 1.75, a); }); for (const q of [-1, 1]) box(marble, Math.min(q * .75, q * 1.75), F, 1.4, Math.max(q * .75, q * 1.75), F + .32, 1.75);
  inside = true; turn(black, [[.62, 0], [.62, .1], [.5, .18], [.34, .34], [.34, .44], [.72, .6], [1, .66], [1.02, .8], [.93, .84], [.86, .76], [.5, .76], [.44, .8], [.44, 1.75], [.41, 1.95], [.31, 2.12], [.16, 2.21], [0, 2.24]], 0, F, 0, 40);
  { const n = new T.Group(), a = Math.atan2(-.559, -.829); const g = new T.BoxGeometry(.42, .16, .75); g.translate(0, F + .73, 1.2); add(black, g, 0, 0, 0, a); n.clear(); }
  { const g = new T.TorusGeometry(.47, .07, 8, 30); g.rotateX(Math.PI / 2); add(orange, g, 0, F + 1.35, 0); }
  const pot = (m, x, z, k, h = F) => turn(m, [[.1, 0], [.2, .06], [.25, .18], [.21, .3], [.12, .36], [.17, .43], [.15, .43], [.1, .37], [0, .37]].map(([u, v]) => [u * k, v * k]), x, h, z, 20); pot(copper, -2, 2.55, 1.1); pot(steel, -1.45, 2.75, 1); pot(brass, -1, 2.5, .9); pot(copper, 2.1, 2.6, 1);
  for (const [x, z, h] of [[-1.55, 1.58, F + .32], [1.55, 1.58, F + .32], [-1.9, 4.1, 1.4], [1.9, 4.1, 1.4]]) { turn(clay, [[.05, 0], [.14, .07], [.13, .08], [0, .05]], x, h, z, 14); const g = new T.ConeGeometry(.035, .14, 8); add(flame, g, x, h + .13, z); }
  inside = false;
  { const yb = TOPC + RISE - .75, z = C; turn(brass, [[.02, .42], [.08, .4], [.13, .3], [.15, .12], [.22, 0], [.2, 0], [0, .1]], 0, yb, z, 24); box(brass, -.015, yb + .4, z - .015, .015, TOPC + RISE + .15, z + .015); box(brass, -.02, yb - .1, z - .02, .02, yb + .12, z + .02); }

  const here = new T.Group(); here.position.set(MANDIR.x, 0, MANDIR.z); here.name = 'mandir'; parent.add(here);
  for (const [m, list] of parts) { const mesh = new T.Mesh(mergeGeometries(list), m); mesh.castShadow = m !== flame; mesh.receiveShadow = true; here.add(mesh); }
  /* what you bump into or step on */
  const b = (x0, z0, x1, z1, h) => block(MANDIR.x + x0, MANDIR.z + z0, MANDIR.x + x1, MANDIR.z + z1, Y(h)); b(-4.42, -4.42, 4.42, 5.07, F1); b(-2.7, 5.07, 2.7, 6.15, .55); b(-3.45, -3.45, 3.45, 3.45, F); b(-2.2, 3.45, 2.2, 4.55, 1.4); b(-1.75, -1.75, 1.75, 1.75, F + 2.2);
  for (const x of [-C, C]) for (const z of [-C, C]) b(x - .47, z - .47, x + .47, z + .47, B0);
  return here;
}
