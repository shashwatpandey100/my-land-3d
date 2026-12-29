/* The bedroom furniture, made as real shapes after the user's two photos: a teak bed with turned spindles, a draped waffle quilt and soft pillows,
   a fluted wood panel behind it, brass lamps, framed flower prints and a fringed rug; an armchair, side tables, plants and a vase from
   Poly Haven (CC0), as are the teak, linen and waffle cloth photographs. */
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import chairGLB from './furn/modern_arm_chair_01.glb'; import tableGLB from './furn/side_table_01.glb'; import plantGLB from './furn/potted_plant_02.glb'; import vaseGLB from './furn/ceramic_vase_01.glb';
import woodC from './furn/teak_veneer_col.webp'; import woodN from './furn/teak_veneer_nor.webp'; import linenC from './furn/rough_linen_col.webp'; import linenN from './furn/rough_linen_nor.webp';
import waffleC from './furn/waffle_pique_cotton_col.webp'; import waffleN from './furn/waffle_pique_cotton_nor.webp';
import { FL, plan } from './house.js'; import { BEDS, BATHS } from './fitout.js';

const models = {};
const model = (name, data) => models[name] ||= new Promise((ok, no) => new GLTFLoader().parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '', g => ok(g.scene), no));

export function furnish({ T, M, skin, load, paint, done }) {
  const group = new T.Group(), V = (x, y, z) => new T.Vector3(x, y, z);
  /* the light on a piece of furniture: brighter from above, a little from the window side, dimmer close to the floor; at night the wall lamps warm what is near them */
  const lamps = [...BEDS.flatMap(({ w, c }) => [c - 4.35, c + 4.35].map(z => V(w - .6, FL + 4.3, z))), V(24, FL + 6.3, 84), ...BATHS.flatMap(({ x0, dir, back }) => [9, 14.8].map(u => V(x0 + dir * u, FL + 6, back - .8)))];
  const lit = geo => { const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, bake = new Uint8Array(n * 4), night = new Uint8Array(n * 4), enc = v => Math.min(255, Math.round(Math.sqrt(v / 2) * 255));
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), up = N.getY(i), floor = .62 + .38 * Math.min(1, Math.max(0, y - FL) / 1.6);
      const v = (.92 + .34 * Math.max(0, up) - .26 * Math.max(0, -up) - .14 * N.getX(i) + .05 * N.getZ(i)) * floor;
      let warm = .22; for (const l of lamps) { const d = (x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2; warm += 1.1 * Math.exp(-d / 5); }
      for (let k = 0; k < 3; k++) { bake[i * 4 + k] = enc(v); night[i * 4 + k] = enc(Math.min(1.6, warm * floor) * [1, .78, .55][k]); } bake[i * 4 + 3] = night[i * 4 + 3] = 255; }
    geo.setAttribute('bake', new T.BufferAttribute(bake, 4, true)); geo.setAttribute('night', new T.BufferAttribute(night, 4, true)); geo.setAttribute('shade', new T.BufferAttribute(new Float32Array(n).fill(1), 1)); return geo; };
  const tex = (url, color) => { const t = load(url, color); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  const mat = o => skin(new T.MeshStandardMaterial({ roughness: .9, shadowSide: T.DoubleSide, ...o }));
  const wood = mat({ map: tex(woodC, true), normalMap: tex(woodN, false), color: '#ffcf9e', roughness: .38 });
  const linen = mat({ map: tex(linenC, true), normalMap: tex(linenN, false), color: '#ffffff', roughness: .95 });
  linen.map = null; linen.color.set('#efebe2');
  const quilt = mat({ map: tex(waffleC, true), normalMap: tex(waffleN, false), side: T.DoubleSide, roughness: .95 }); quilt.color.set('#ffffff'); quilt.normalScale.set(1.2, 1.2);
  /* embossed diamonds, each with a smaller one inside: lighter and darker lines of the same blue */
  { const q = paint(512, 1, 1, (g, p) => { g.fillStyle = '#87a0ba'; g.fillRect(0, 0, p, p); const u = p / 6; for (let i = 0; i <= 6; i++) for (let k = 0; k <= 6; k++) for (const [r, c, w] of [[.5, '#a9bfd6', 5], [.47, '#66809c', 3], [.22, '#a9bfd6', 4]]) { g.strokeStyle = c; g.lineWidth = w; const x = i * u, y = k * u, a = r * u; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x, y - a); g.lineTo(x + a, y); g.lineTo(x, y + a); g.closePath(); g.stroke(); } }); q.map.repeat.set(.8, .8); quilt.map = q.map; }
  const brass = mat({ color: '#c59a52', roughness: .28, metalness: .7 }), navy = mat({ color: '#22335f' });
  const shade = mat({ color: '#f4ead2', emissive: '#8a6a34', side: T.DoubleSide, roughness: .8 });
  const printed = draw => { const m = paint(512, 1, 1, draw); m.map.repeat.set(1, 1); m.map.anisotropy = 8; return skin(m); };
  /* the cushion cover in the photo: white with a navy frame of bands and small triangles */
  const cover = printed((g, p) => { g.fillStyle = '#f1eee6'; g.fillRect(0, 0, p, p); g.fillStyle = '#22335f'; for (const k of [.17, .8]) { g.fillRect(k * p, 0, p * .035, p); g.fillRect(0, k * p, p, p * .035); }
    for (const [x, y, a] of [[.34, .32, 0], [.66, .36, 2], [.4, .66, 4], [.62, .64, 1]]) { g.save(); g.translate(x * p, y * p); g.rotate(a); g.beginPath(); g.moveTo(0, -p * .045); g.lineTo(p * .045, p * .035); g.lineTo(-p * .045, p * .035); g.fill(); g.restore(); } });
  cover.normalMap = linen.normalMap;
  const M_warm = mat({ color: '#fff0d2', emissive: '#ffbf73', emissiveIntensity: 1.1 });
  const rugMat = skin(M.rug.clone()); rugMat.map = M.rug.map.clone(); rugMat.map.repeat.set(2, 2.6);
  const wool = mat({ color: '#e4ddcd', normalMap: linen.normalMap, roughness: 1 }); wool.normalScale.set(2.5, 2.5);
  const green = mat({ color: '#3f7a32', roughness: .55, side: T.DoubleSide });
  const cloth2 = printed((g, p) => { g.fillStyle = '#e9e2d3'; g.fillRect(0, 0, p, p); g.fillStyle = '#3a3330'; const u = p / 8; for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { const x = (i + .5 + (k % 2) * .5) * u, y = (k + .5) * u; g.beginPath(); g.moveTo(x - u * .32, y); g.lineTo(x, y - u * .32); g.lineTo(x + u * .32, y); g.lineTo(x, y + u * .32); g.fill(); } });
  /* a cloth painting in the Pichwai manner: white and ochre cows on an indigo ground with a fine triangle pattern */
  const cows = printed((g, p) => { g.fillStyle = '#232c45'; g.fillRect(0, 0, p, p); g.strokeStyle = 'rgba(200,205,225,.22)'; g.lineWidth = 2; const u = p / 12; for (let i = 0; i < 12; i++) for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(i * u, (k + 1) * u * .85); g.lineTo((i + .5) * u, k * u * .85); g.lineTo((i + 1) * u, (k + 1) * u * .85); g.stroke(); }
    const cow = (x, y, s, fill) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = fill; const o = (a, b, c, d, r = 0) => { g.beginPath(); g.ellipse(a, b, c, d, r, 0, 6.3); g.fill(); };
      o(0, 0, 54, 27); o(46, -12, 17, 25, .5); o(64, -34, 17, 13, .4); o(78, -28, 9, 8); for (const lx of [-40, -20, 22, 40]) g.fillRect(lx, 14, 9, 44); g.strokeStyle = fill; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-52, -6); g.quadraticCurveTo(-74, 14, -68, 46); g.stroke(); g.beginPath(); g.moveTo(58, -44); g.quadraticCurveTo(52, -62, 66, -64); g.stroke();
      g.fillStyle = fill === '#efe9dc' ? '#c8702a' : '#f4ecd8'; for (const [a, b] of [[-28, -6], [-6, 6], [14, -10], [32, 4], [-40, 8], [2, -16]]) o(a, b, 4, 4); g.fillStyle = '#232c45'; o(68, -37, 2.5, 2.5); g.restore(); };
    for (const [x, y, s, c] of [[150, 110, .95, '#efe9dc'], [350, 100, .95, '#efe9dc'], [200, 190, .95, '#c8702a'], [370, 200, 1, '#efe9dc'], [145, 265, 1, '#efe9dc'], [265, 285, 1, '#c8702a'], [330, 360, 1, '#c8702a'], [190, 385, 1.05, '#efe9dc']]) cow(x, y, s, c); });

  /* one shape, moved into place, into the pile for its material */
  let stand = null;      // while a whole piece is being built in its own frame: where that frame stands in the house
  const add = (m, geo, x, y, z, rx = 0, ry = 0, rz = 0) => { let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1))); if (stand) g.applyMatrix4(stand); (cur.piles.get(m) || cur.piles.set(m, []).get(m)).push(g); };
  const sets = {}; let cur; const begin = (name, into = group) => { cur = sets[name] ||= { g: new T.Group(), piles: new Map() }; into.add(cur.g); };
  const soft = (m, a, b, c, x, y, z, r = .08, rx, ry, rz) => add(m, new RoundedBoxGeometry(a, b, c, 3, Math.min(r, a / 2.1, b / 2.1, c / 2.1)), x, y, z, rx, ry, rz);
  /* teak grain: the picture is laid by the metre of the shape, along its longest side */
  const board = (a, b, c, x, y, z, r = .05) => { const g = new RoundedBoxGeometry(a, b, c, 2, Math.min(r, a / 2.1, b / 2.1, c / 2.1)).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, L = [a, b, c], long = L.indexOf(Math.max(a, b, c));
    for (let i = 0; i < P.count; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)].map(Math.abs), face = n.indexOf(Math.max(...n)), [u, v] = [0, 1, 2].filter(k => k !== face), s = u === long || v !== long ? [u, v] : [v, u]; U.setXY(i, p[s[0]] / 3.2 + x * .13, p[s[1]] / 3.2 + z * .17); }
    add(wood, g, x, y, z); };
  const turned = (profile, x, y, z, m = wood) => add(m, new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 12), x, y, z);
  /* a pillow: full in the middle, thin at the seams, the corners a little drawn out */
  const pillow = (m, W, H, thick, x, y, z, rx, ry, rz) => { const g = new T.BoxGeometry(W, thick, H, 24, 2, 24), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i) / (W / 2), v = P.getZ(i) / (H / 2), f = Math.pow(Math.max(0, 1 - u ** 4), .5) * Math.pow(Math.max(0, 1 - v ** 4), .5); P.setXYZ(i, P.getX(i) * (1 - .06 * (1 - v * v)), P.getY(i) * (.1 + .9 * f), P.getZ(i) * (1 - .06 * (1 - u * u))); }
    g.computeVertexNormals(); add(m, g, x, y, z, rx, ry, rz); };
  /* the quilt: a cloth laid over the mattress that rounds its edges and hangs down in soft folds */
  const drape = (w, c) => { const half = 3.17, R = .22, top = FL + 1.98, head = w - 2.6, foot = w - 7.02, drop = .95, NS = 110, NT = 70, pos = [], uv = [], idx = [];
    const over = (d, h) => { const e = Math.abs(d) - h, s = Math.sign(d); if (e <= 0) return [d, 0]; if (e < R * Math.PI / 2) return [s * (h + R * Math.sin(e / R)), R * (1 - Math.cos(e / R))]; return [s * (h + R), R + e - R * Math.PI / 2]; };
    const len = head - foot, sMax = half + drop, tMax = len + drop;
    for (let j = 0; j <= NT; j++) for (let i = 0; i <= NS; i++) { const s = -sMax + 2 * sMax * i / NS, t = tMax * j / NT, [across, ds] = over(s, half); let [along, dt] = over(t - 0, len); if (t <= len) { along = t; dt = 0; }
      const hang = Math.min(1, Math.max(ds, dt) / .9), wave = (k) => Math.sin(k * 4.3) * .6 + Math.sin(k * 9.1 + 1.7) * .25;
      const x = head - along - (dt > 0 ? (.07 + .09 * wave(s + 3)) * Math.min(1, dt / .9) : 0), z = c + across + (ds > 0 ? Math.sign(s) * (.07 + .09 * wave(t)) * Math.min(1, ds / .9) : 0);
      const y = top - Math.max(ds, dt) - .05 * hang * wave(s + t) + (hang < .05 ? .018 * Math.sin(s * 3.1 + t * 1.3) * Math.sin(t * 2.3 - s) : 0);
      pos.push(x, y, z); uv.push(s / 1.3, t / 1.3); }
    for (let j = 0; j < NT; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + NS + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(Math.floor(NS / 2) + 5 * (NS + 1)) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    add(quilt, g, 0, 0, 0); };
  /* soft dark patch where something stands on the floor */
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(.6, 'rgba(0,0,0,.3)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const contact = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const ground = (x, z, a, b, y = FL + .05) => { const m = new T.Mesh(new T.PlaneGeometry(a, b), contact); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.raycast = () => {}; m.renderOrder = 1; cur.g.add(m); };

  const Y = v => FL + v;
  const paddle = plantAt =>     { const [a, b] = plantAt; turned([[0, 0], [.42, 0], [.6, 1.25], [.52, 1.25], [.5, 1.1], [0, 1.1]], a, FL, b, linen);
      const blade = new T.PlaneGeometry(1, 1, 6, 14), P = blade.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) * 2, t = P.getY(i) + .5, wid = .5 * Math.pow(Math.sin(Math.PI * Math.min(.985, t * .94 + .03)), .65); P.setXYZ(i, u * wid, t * 2.4, .16 * Math.abs(u) + .55 * t * t); } blade.computeVertexNormals();
      [[.3, 3.0, .15], [1.5, 2.4, .42], [2.7, 3.5, .1], [3.9, 2.1, .55], [5.1, 2.8, .3], [.9, 1.9, .6]].forEach(([turn, h, lean]) => { const q = new T.Quaternion().setFromEuler(new T.Euler(lean, turn, 0, 'YXZ')), top = V(0, h, 0).applyQuaternion(q);
        add(green, new T.TubeGeometry(new T.LineCurve3(V(0, 0, 0), top), 1, .045, 6), a, FL + 1.1, b); add(green, blade, a + top.x, FL + 1.1 + top.y - .25, b + top.z, lean * .8, turn); }); };
  const frame = (w, z, y, a, b, t = .08, m) => { for (const s of [-1, 1]) { board(.09, b, t, w - .06, Y(y), z + s * (a / 2 - t / 2), .02); board(.09, t, a, w - .06, Y(y + s * (b / 2 - t / 2)), z, .02); } add(m, new T.PlaneGeometry(a - 2 * t + .02, b - 2 * t + .02), w - .05, Y(y), z, 0, -Math.PI / 2); };
  const books = (x, y, z) => { soft(navy, .72, .1, .95, x, y + .05, z, .02); soft(linen, .66, .09, .9, x, y + .145, z, .02, 0, .15); soft(brass, .6, .07, .8, x, y + .225, z, .02, 0, -.1); };

  /* bedroom 1, after the second photo: a fluted teak wall, a low platform bed with a slanted base, white bedding and pillows, three flower prints */
  { begin('bed1'); const { w, c, panel: [p0, p1], chair, plant } = BEDS[0];
    board(.08, 4.9, p1 - p0, w - .04, Y(2.45), (p0 + p1) / 2, .02);
    { const flute = new T.CylinderGeometry(.075, .075, 4.82, 8, 1, false, Math.PI, Math.PI); for (let z = p0 + .1; z < p1 - .05; z += .172) add(wood, flute, w - .08, Y(2.43), z); }
    board(.24, .1, p1 - p0, w - .1, Y(4.93), (p0 + p1) / 2);
    /* headboard: one smooth board, proud of the flutes */
    board(.26, 3.0, 8.2, w - .26, Y(2.25), c, .05);
    /* the base: narrower at the floor than under the mattress, so the bed seems to float */
    { const taper = (g, k) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) { P.setX(i, P.getX(i) * k + (1 - k) * 2.2); P.setZ(i, P.getZ(i) * k); } g.computeVertexNormals(); return g; };
      add(wood, taper(new T.BoxGeometry(6.6, .95, 6.7).toNonIndexed(), .72), w - 3.7, Y(.5), c); }
    board(7.0, .16, 7.0, w - 3.8, Y(1.05), c, .04);
    soft(linen, 6.7, .9, 6.4, w - 3.8, Y(1.58), c, .26); soft(linen, 5.1, .14, 6.52, w - 4.65, Y(2.02), c, .07);
    for (const s of [-1, 1]) { pillow(linen, 1.7, 2.75, .7, w - .85, Y(2.95), c + s * 1.5, 0, 0, -1.25); pillow(linen, 1.55, 2.3, .66, w - 1.45, Y(2.75), c + s * 1.55, 0, 0, -1.05); }
    pillow(cloth2, 1.35, 1.7, .55, w - 1.95, Y(2.6), c, 0, 0, -1.0);
    /* a thick woven rug with raised bands */
    { const x = w - 8.3, A = 4.6, B = 9; add(wool, new T.PlaneGeometry(A, B), x, Y(.04), c, -Math.PI / 2); for (const d of [-1.7, -.6, .9, 1.6]) for (let z = -B / 2 + .4; z < B / 2 - .3; z += .2) add(wool, new T.SphereGeometry(.1, 8, 6), x + d, Y(.05), c + z + d * .11); }
    ground(w - 3.7, c, 8.4, 8.2, Y(.07));
    for (const s of [-1, 1]) { const z = c + s * 4.35; ground(w - .9, z, 2.3, 2.3);
      add(brass, new T.CylinderGeometry(.2, .2, .07, 20), w - .17, Y(3.45), z, 0, 0, Math.PI / 2);
      add(brass, new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 0, 0), V(-.35, .02, 0), V(-.55, .2, 0), V(-.55, .55, 0)]), 16, .03, 8), w - .2, Y(3.45), z);
      add(shade, new T.CylinderGeometry(.22, .38, .52, 24, 1, true), w - .75, Y(4.25), z); add(brass, new T.SphereGeometry(.07, 10, 8), w - .75, Y(4.02), z); }
    books(w - .85, Y(2.02), c + 4.35);
    [-2.2, 0, 2.2].forEach((k, i) => frame(w, c + k, 6.75, 1.85, 2.75, .07, skin(M['art' + i])));
    ground(chair[0], chair[1], 3.6, 3.6); ground(plant[0], plant[1], 2.4, 2.4);
    /* the tall plant by the window: long paddle leaves on thin stalks, in a white pot */
    paddle(plant); }

  /* bedroom 2, after the first photo: a spindle headboard on a plain wall, a blue quilted cover, patterned cushions, the cow painting,
     lamps hanging on long cords, a patterned rug and a seat in the window */
  { begin('bed2'); const { w, c, chair, plant } = BEDS[1];
    for (const x of [w - 6.95, w - .42]) for (const s of [-1, 1]) board(.26, x > w - 3 ? 1.3 : 1.25, .26, x, Y(.64), c + s * 3.1, .06);
    for (const s of [-1, 1]) board(6.7, .42, .18, w - 3.7, Y(.92), c + s * 3.14);
    board(.18, .42, 6.45, w - 6.98, Y(.92), c); board(6.6, .14, 6.2, w - 3.7, Y(1.18), c, .02);
    for (const s of [-1, 1]) board(.2, 4.75, .22, w - .32, Y(2.38), c + s * 3.3, .06);
    board(.24, .2, 7.0, w - .32, Y(4.78), c, .08); board(.14, .26, 6.45, w - .32, Y(1.75), c);
    for (let k = -8; k <= 8; k++) turned([[.04, 0], [.05, .5], [.072, 1.5], [.048, 2.5], [.036, 2.85]], w - .32, Y(1.85), c + k * .376);
    soft(linen, 6.6, .66, 6.3, w - 3.72, Y(1.57), c, .2);
    drape(w, c); soft(linen, .9, .1, 6.42, w - 2.75, Y(2.05), c, .05);
    for (const s of [-1, 1]) { pillow(linen, 1.45, 2.8, .55, w - 1.25, Y(2.22), c + s * 1.5, 0, s * .03, -.1); pillow(cover, 1.6, 1.62, .46, w - 1.62, Y(2.78), c + s * 1.3, 0, s * .06, -1.2); }
    { const x = w - 7.1, A = 4.6, B = 8.2; add(rugMat, new T.PlaneGeometry(A, B), x, Y(.045), c, -Math.PI / 2);
      for (const e of [-1, 1]) for (let z = -B / 2 + .05; z < B / 2; z += .11) add(linen, new T.BoxGeometry(.34, .012, .03), x + e * (A / 2 + .15), Y(.03), c + z, 0, Math.sin(z * 9) * .22); }
    ground(w - 3.6, c, 8.2, 8.2, Y(.07));
    for (const s of [-1, 1]) { const z = c + s * 4.35, x = w - 1.0; ground(w - .9, z, 2.3, 2.3);
      add(brass, new T.CylinderGeometry(.22, .22, .08, 20), x, Y(11.96), z); add(navy, new T.CylinderGeometry(.012, .012, 6.4, 5), x, Y(8.75), z);
      add(wood, new T.TorusGeometry(.26, .05, 8, 24, Math.PI), x, Y(5.3), z, 0, Math.PI / 2); for (const q of [-1, 1]) add(wood, new T.CylinderGeometry(.05, .05, .5, 8), x, Y(5.05), z + q * .26);
      add(wood, new T.CylinderGeometry(.34, .34, .36, 24), x, Y(4.65), z); add(shade, new T.CylinderGeometry(.3, .3, .05, 24), x, Y(4.45), z); }
    books(w - .9, Y(2.02), c + 4.35);
    frame(w, c, 6.85, 2.75, 2.75, .05, cows);
    ground(chair[0], chair[1], 3.6, 3.6); ground(plant[0], plant[1], 2.4, 2.4); }
  /* ---------- the sitting set in the hall, after the two photos: a walnut frame with thin uprights all round the back and sides, one level
     rail on top, thick white seat cushions, plump back cushions that rise above the frame, rose cushions, a dark patterned carpet ---------- */
  { begin('hall'); const walnut = mat({ map: wood.map, normalMap: wood.normalMap, color: '#b99a78', roughness: .34 });
    const rose = printed((g, p) => { g.fillStyle = '#c9928f'; g.fillRect(0, 0, p, p); g.fillStyle = '#7d3f47'; const u = p / 6; for (let i = 0; i <= 6; i++) for (let k = 0; k <= 6; k++) { const x = (i + (k % 2) / 2) * u, y = k * u; for (let q = 0; q < 6; q++) { const a = q * 1.047; g.beginPath(); g.ellipse(x + Math.cos(a) * u * .2, y + Math.sin(a) * u * .2, u * .14, u * .07, a, 0, 6.3); g.fill(); } g.fillStyle = '#efe0d2'; g.beginPath(); g.arc(x, y, u * .08, 0, 6.3); g.fill(); g.fillStyle = '#7d3f47'; } });
    const carpet = printed((g, p) => { g.fillStyle = '#1f2126'; g.fillRect(0, 0, p, p);
      const bloom = (x, y, r, c, n) => { g.fillStyle = c; for (let q = 0; q < n; q++) { const a = q / n * 6.283; g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .72, r * .36, a, 0, 6.3); g.fill(); } g.beginPath(); g.arc(x, y, r * .45, 0, 6.3); g.fill(); };
      const u = p / 17; for (let i = 0; i <= 17; i++) for (let k = 0; k <= 17; k++) { bloom(i * u, k * u, u * .2, '#968d7f', 8); bloom((i + .5) * u, (k + .5) * u, u * .1, '#8d6f66', 6); g.strokeStyle = '#6f6a62'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(i * u, k * u); g.quadraticCurveTo((i + .8) * u, (k + .2) * u, (i + 1) * u, (k + 1) * u); g.stroke(); }
      bloom(p / 2, p / 2, p * .1, '#cfc6b4', 16); bloom(p / 2, p / 2, p * .05, '#8d6f66', 8);
      for (const [m, w, c] of [[14, 28, '#b9b0a0'], [34, 46, '#24262c'], [86, 8, '#b9b0a0']]) { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(m, m, p - 2 * m, p - 2 * m); } for (let t = 30; t < p - 20; t += 34) for (const [x, y] of [[t, 57], [t, p - 57], [57, t], [p - 57, t]]) bloom(x, y, 10, '#b9b0a0', 5); });
    /* a seat w wide with n places; built facing +z, then turned */
    const settee = (cx, cz, w, n, turn, roses) => { stand = new T.Matrix4().makeTranslation(cx, FL, cz).multiply(new T.Matrix4().makeRotationY(turn));
      const D = 3.0, h = w / 2, back = -D / 2, TOP = 2.3, bar = (a, b, c, x, y, z, r = .04) => { const keep = wood.map; const g = new RoundedBoxGeometry(a, b, c, 2, Math.min(r, a / 2.1, b / 2.1, c / 2.1)); add(walnut, g, x, y, z); };
      for (const x of [-h + .14, h - .14]) for (const z of [back + .14, -back - .14]) { bar(.26, TOP, .26, x, TOP / 2, z); }
      bar(w, .34, .16, 0, .72, back + .1); bar(w, .34, .16, 0, .72, -back - .1); for (const x of [-h + .1, h - .1]) bar(.16, .34, D, x, .72, 0);
      bar(w - .2, .1, D - .2, 0, .86, 0);
      bar(w + .08, .14, .34, 0, TOP, back + .14, .06); for (const x of [-h + .15, h - .15]) bar(.36, .14, D + .06, x, TOP, 0, .06);
      for (let x = -h + .42, k = Math.round((w - .84) / .26), i = 0; i <= k; i++) add(walnut, new T.CylinderGeometry(.038, .038, TOP - .9, 8), x + (w - .84) * i / k, .9 + (TOP - .9) / 2, back + .14);
      for (const x of [-h + .15, h - .15]) for (let i = 1, k = 9; i < k; i++) add(walnut, new T.CylinderGeometry(.038, .038, TOP - .9, 8), x, .9 + (TOP - .9) / 2, back + .14 + (D - .28) * i / k);
      const inner = w - .62, cw = inner / n;
      for (let i = 0; i < n; i++) { const x = -inner / 2 + cw * (i + .5);
        soft(linen, cw - .04, .66, D - .42, x, 1.24, .14, .24);
        pillow(linen, cw - .08, 1.75, .78, x, 2.3, back + .74, Math.PI / 2 - .2, 0, 0); }
      for (const [s, c] of roses) pillow(c ? rose : linen, 1.3, 1.2, .42, s * (inner / 2 - .55), 2.12, back + 1.28, Math.PI / 2 - .3, -s * .28, 0);
      stand = null; };
    settee(0, 64, 7.4, 3, Math.PI / 2, [[-1, 1], [1, 1]]); settee(5, 59, 3.4, 1, 0, [[1, 1]]); settee(5, 69, 3.4, 1, Math.PI, [[-1, 0]]);
    for (const [x, z, a, b] of [[0, 64, 3.8, 8.4], [5, 59, 4.2, 3.8], [5, 69, 4.2, 3.8], [4.8, 64, 3.6, 4.8]]) ground(x, z, a, b, FL + .075);
    add(carpet, new T.PlaneGeometry(9.2, 12.6), 4.6, FL + .05, 64, -Math.PI / 2);
    /* the low table: a thick square top with a deep frame and short square legs, a brass tray on it */
    { const x = 4.8, z = 64, W = 2.7, L = 3.8; soft(walnut, W, .22, L, x, FL + 1.33, z, .04); soft(walnut, W - .2, .4, L - .2, x, FL + 1.03, z, .03);
      for (const a of [-1, 1]) for (const b of [-1, 1]) soft(walnut, .36, .86, .36, x + a * (W / 2 - .28), FL + .43, z + b * (L / 2 - .28), .04);
      soft(brass, 1.05, .07, 1.3, x, FL + 1.48, z - .35, .02, 0, .08); soft(walnut, .9, .05, 1.15, x, FL + 1.52, z - .35, .02, 0, .08); soft(navy, .55, .1, .75, x + .1, FL + 1.49, z + 1.05, .02, 0, -.2); soft(linen, .5, .09, .7, x + .1, FL + 1.585, z + 1.05, .02, 0, .05); } }
  { begin('tv'); const teak = (a, b, c, x, y, z) => board(a, b, c, x, y, z, .03), black = mat({ color: '#141415', roughness: .3, metalness: .3 });
    teak(1.3, 1.35, 7.6, 14.3, Y(1.02), 64); for (const z of [62.1, 64, 65.9]) soft(black, .03, 1.1, .03, 13.63, Y(1.02), z, .005); for (const z of [60.6, 67.4]) soft(black, 1.0, .35, .2, 14.3, Y(.17), z, .02);
    soft(black, .14, 3.3, 6.2, 14.88, Y(4.35), 64, .02); ground(14.2, 64, 2.4, 8.6); }
  /* ---------- dining place, after the photo: a dark walnut table, six curved-back chairs with black seats, a flat pendant lamp, a walnut
     bookshelf, a soft abstract print, the tall plant, and black-framed glass to a green strip against the wall ---------- */
  { begin('dining'); const dark = mat({ map: wood.map, normalMap: wood.normalMap, color: '#8f7462', roughness: .34 }), leather = mat({ color: '#211e1c', roughness: .45 }), iron = mat({ color: '#1b1b1c', roughness: .45, metalness: .4 }),
      pot = mat({ color: '#3b2f27', roughness: .35 }), lemon = mat({ color: '#d8b23a', roughness: .55 }), bone = mat({ color: '#e9e3d6', roughness: .6 }), sheer = mat({ color: '#f4efe4', transparent: true, opacity: .55, side: T.DoubleSide, emissive: '#4a453b', depthWrite: false });
    const stick = (m, p, q, r0, r1 = r0, seg = 8) => { const d = q.clone().sub(p), g = new T.CylinderGeometry(r1, r0, d.length(), seg); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); add(m, g, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); };
    const chair = (cx, cz, turn) => { stand = new T.Matrix4().makeTranslation(cx, FL, cz).multiply(new T.Matrix4().makeRotationY(turn));      // the sitter faces +z
      for (const s of [-1, 1]) { stick(dark, V(s * .82, 0, .78), V(s * .7, 1.5, .66), .05, .09); stick(dark, V(s * .86, 0, -.86), V(s * .72, 1.5, -.66), .05, .09); stick(dark, V(s * .72, 1.5, -.66), V(s * .78, 2.6, -.78), .08, .07); stick(dark, V(s * .72, 1.38, -.66), V(s * .7, 1.38, .66), .07); }
      soft(dark, 1.62, .14, 1.5, 0, 1.42, 0, .06); soft(leather, 1.56, .2, 1.46, 0, 1.56, .02, .1);
      const bend = new T.CatmullRomCurve3([V(-.98, 2.3, -.05), V(-.86, 2.52, -.72), V(0, 2.66, -1.0), V(.86, 2.52, -.72), V(.98, 2.3, -.05)]), rail = new T.TubeGeometry(bend, 32, .085, 8); add(dark, rail, 0, 0, 0);
      { const band = new T.TubeGeometry(bend, 32, .075, 8); add(dark, band, 0, -.16, 0); }
      for (const s of [-1, 1]) stick(dark, V(s * .72, 1.5, .1), V(s * .97, 2.3, -.05), .06);
      stand = null; };
    const tx = 24, tz = 84;
    soft(dark, 3.6, .14, 7, tx, Y(2.45), tz, .07); soft(dark, 2.9, .22, 6.1, tx, Y(2.28), tz, .04);
    for (const a of [-1, 1]) for (const b of [-1, 1]) stick(dark, V(tx + a * 1.55, Y(0), tz + b * 3.15), V(tx + a * 1.3, Y(2.3), tz + b * 2.85), .07, .13, 10);
    for (const d of [-1.85, 1.85]) { chair(tx - 2.05, tz + d, Math.PI / 2); chair(tx + 2.05, tz + d, -Math.PI / 2); }
    ground(tx, tz, 7.4, 11, Y(.06));
    turned([[0, 0], [.2, 0], [.3, .35], [.27, .6], [.11, .75], [.13, .85], [.1, .86]], tx, Y(2.53), tz, pot);
    for (const [dx, dz, h] of [[-.5, .2, 1.1], [.35, -.35, 1.35], [.1, .45, .9], [-.2, -.5, 1.0], [.55, .2, .75]]) { const top = V(tx + dx, Y(3.35 + h), tz + dz); stick(dark, V(tx, Y(3.3), tz), top, .012); for (let i = 1; i < 7; i++) add(lemon, new T.SphereGeometry(.035, 6, 5), tx + dx * i / 7 + (i % 2 ? .06 : -.06), Y(3.35 + h * i / 7), tz + dz * i / 7); }
    for (const d of [-1.6, 1.6]) { turned([[0, 0], [.3, 0], [.55, .14], [.5, .15], [.28, .05], [0, .05]], tx, Y(2.52), tz + d, pot); for (const [a, b] of [[0, 0], [.2, .1], [-.18, .12], [.02, -.2], [.05, .06]]) add(lemon, new T.SphereGeometry(.13, 12, 10), tx + a, Y(2.68 + (a === .05 ? .16 : 0)), tz + d + b); }
    /* the pendant: a wide thin disc on a long rod */
    stick(iron, V(tx, Y(12), tz), V(tx, Y(6.55), tz), .014); add(brass, new T.CylinderGeometry(.2, .2, .08, 20), tx, Y(11.96), tz);
    add(shade, new T.CylinderGeometry(.14, 1.15, .24, 40, 1, true), tx, Y(6.42), tz); add(brass, new T.CylinderGeometry(.16, .16, .14, 16), tx, Y(6.55), tz); add(M_warm, new T.CylinderGeometry(.22, .22, .05, 20), tx, Y(6.3), tz);
  }

  /* ---------- the two washrooms, after the photo: a walnut counter with a stone top and a sunk basin, a lit mirror, lamps beside it, the
     toilet, a shower behind black-framed glass with a lit niche, a towel, a jute runner ---------- */
  { const top = mat({ color: '#d4c7b0', roughness: .35 }), china = mat({ color: '#f6f5f1', roughness: .12 }), black = mat({ color: '#141415', roughness: .35, metalness: .5 }), sage = mat({ color: '#6c7d63', roughness: 1, normalMap: linen.normalMap }),
      amber = mat({ color: '#4a3018', roughness: .2 }), clay = mat({ color: '#a89270', roughness: .7 }), leafy = mat({ color: '#56704a', roughness: .6, side: T.DoubleSide });
    const jute = printed((g, p) => { g.fillStyle = '#a5855c'; g.fillRect(0, 0, p, p); for (let y = 0; y < p; y += 14) for (let x = (y / 14 % 2) * 9; x < p; x += 18) { g.fillStyle = `rgb(${190 + (x * 7 + y * 3) % 30},${156 + (x + y * 5) % 24},${110 + (x * 3 + y) % 20})`; g.beginPath(); g.ellipse(x, y, 8, 5.5, 0, 0, 6.3); g.fill(); } });
    const leaf = printed((g, p) => { g.fillStyle = '#efeade'; g.fillRect(0, 0, p, p); g.strokeStyle = g.fillStyle = '#4c6647'; g.lineWidth = 7; g.beginPath(); g.moveTo(p * .5, p * .9); g.quadraticCurveTo(p * .46, p * .5, p * .52, p * .12); g.stroke(); for (let i = 0; i < 9; i++) { const y = p * (.18 + i * .075), s = i % 2 ? 1 : -1; g.beginPath(); g.ellipse(p * .5 + s * p * .14, y, p * .15, p * .042, -s * .6, 0, 6.3); g.fill(); } });
    const two = new T.Group(); group.add(two); sets.two = { g: two, piles: new Map() };
    for (const [n, { x0, dir, back }] of BATHS.entries()) { const part = k => begin('wash' + n + k, n ? two : group);
      const X = u => x0 + dir * u, Z = v => back - v, front = back - 10, side = dir > 0 ? 1 : -1;
      const box = (m, u, y, v, lu, ly, lv, r = .03) => soft(m, lu, ly, lv, X(u), Y(y), Z(v), r);
      const timber = (u, y, v, lu, ly, lv) => board(lu, ly, lv, X(u), Y(y), Z(v), .02);
      const tube = (m, pts, r) => add(m, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([u, y, v]) => V(X(u), Y(y), Z(v))), false, 'catmullrom', .15), 40, r, 10), 0, 0, 0);
      part('c');
      /* counter: drawers at both ends, an open shelf under the basin with a basket and folded towels */
      timber(9.05, 1.6, .98, 1.3, 2.1, 1.9); timber(14.75, 1.6, .98, 1.3, 2.1, 1.9); timber(11.9, 2.3, .98, 4.4, .72, 1.9); timber(11.9, .62, .98, 4.4, .12, 1.9); timber(11.9, 1.6, .06, 4.4, 1.9, .08);
      for (const u of [9.05, 14.75]) for (const y of [1.05, 2.05]) box(black, u, y + .28, 1.94, .5, .05, .05, .01);
      box(top, 11.9, 2.82, 1.05, 7.1, .3, 2.1, .04);
      box(china, 11.9, 2.975, 1.15, 2.1, .03, 1.25, .012); box(clay, 11.9, 2.985, 1.15, 1.75, .02, .92, .01);
      tube(black, [[11.9, 2.95, .35], [11.9, 4.0, .35], [11.9, 4.02, .95], [11.9, 3.78, 1.0]], .055); box(black, 12.35, 3.05, .35, .1, .22, .1);
      box(clay, 11.0, .93, 1.0, 1.7, .5, 1.3, .12); for (const [y, m] of [[.82, sage], [1.08, sage], [1.34, linen]]) box(m, 13.0, y, 1.0, 1.4, .24, 1.2, .1);
      turned([[0, 0], [.2, 0], [.33, .3], [.24, .62], [.13, .72], [.15, .8]], X(9.2), Y(2.97), Z(.7), clay);
      for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .1 + (i % 7) * .075, h = 3.9 + (i % 11) * .1; const g = new T.CircleGeometry(.1, 8); add(leafy, g, X(9.2) + r * Math.cos(a), Y(h), Z(.7) + r * Math.sin(a) * .7, -.7 + (i % 5) * .3, a); }
      turned([[0, 0], [.13, 0], [.13, .5], [.05, .56], [.05, .68]], X(10.2), Y(2.97), Z(.55), amber); box(black, 10.2, 3.68, .63, .06, .06, .22, .01);
      /* mirror with light behind it, a lamp at each side */
      box(M_warm, 11.9, 6.35, .07, 4.7, 4.3, .03, .012); box(black, 11.9, 6.35, .11, 4.5, 4.1, .05, .02); add(M.mirror, new T.PlaneGeometry(4.36, 3.96), X(11.9), Y(6.35), Z(.15), 0, Math.PI);
      for (const u of [8.95, 14.95]) { box(black, u, 5.9, .12, .22, .55, .16, .02); box(M_warm, u, 5.9, .26, .14, 2.3, .14, .06); }
      part('t');
      /* toilet */
      { const u = 6.9; box(china, u, 1.85, .42, 1.35, 1.9, .7, .12); box(china, u, 2.86, .42, 1.42, .14, .76, .05); box(black, u, 2.96, .42, .3, .04, .22, .01);
        const bowl = new T.LatheGeometry([[0, 0], [.42, 0], [.4, .5], [.66, 1.05], [.7, 1.36], [.55, 1.36], [0, 1.2]].map(([r, h]) => new T.Vector2(r, h)), 28); bowl.scale(1, 1, 1.28); add(china, bowl, X(u), Y(0), Z(1.6));
        const lid = new T.CylinderGeometry(.68, .7, .14, 28); lid.scale(1, 1, 1.28); add(china, lid, X(u), Y(1.43), Z(1.6)); }
      part('s');
      /* shower: fixed glass with a black frame, the niche with bottles, rain head and hand shower */
      { const u = 5.65; add(M.glass, new T.PlaneGeometry(5.9, 8), X(u), Y(4.05), Z(3), 0, Math.PI / 2);
        for (const v of [.06, 3.0, 5.98]) box(black, u, 4.05, v, .1, 8.1, .09, .01); for (const y of [.06, 8.05]) box(black, u, y, 3, .1, .1, 5.95, .01); box(black, u + .1, 3.9, 3.45, .08, 1.3, .08, .03);
        box(black, .1, 4.15, 4.4, .08, 1.45, 3.4, .01); box(clay, .14, 4.15, 4.4, .05, 1.25, 3.2, .01); box(M_warm, .2, 4.82, 4.4, .06, .06, 3.1, .01); box(top, .3, 3.5, 4.4, .5, .08, 3.2, .015);
        for (const v of [3.3, 3.75]) turned([[0, 0], [.13, 0], [.13, .5], [.05, .56], [.05, .72]], X(.32), Y(3.54), Z(v), amber);
        turned([[0, 0], [.17, 0], [.22, .28], [.18, .3]], X(.32), Y(3.54), Z(5.3), china); for (let i = 0; i < 18; i++) { const a = i * 2.4; add(leafy, new T.CircleGeometry(.09, 7), X(.32) + .12 * Math.cos(a), Y(3.95 + (i % 5) * .07), Z(5.3) + .16 * Math.sin(a), -.5, a); }
        tube(black, [[.06, 8.3, 2.2], [1.5, 8.35, 2.2], [1.6, 8.2, 2.2]], .06); add(black, new T.CylinderGeometry(.55, .55, .09, 28), X(1.6), Y(8.12), Z(2.2));
        add(black, new T.CylinderGeometry(.22, .22, .12, 20), X(1.8), Y(4.3), Z(.08), Math.PI / 2); box(black, 2.0, 4.3, .18, .34, .07, .08, .01); tube(black, [[2.7, 5.2, .15], [2.75, 3.0, .22], [2.45, 2.2, .3], [1.8, 3.9, .15]], .035); box(black, 2.7, 5.2, .18, .16, .5, .14, .04);
        box(black, 2.8, .07, 3.6, .9, .03, .9, .01); }
      part('c');
      add(jute, new T.PlaneGeometry(6.6, 2.7), X(10.6), Y(.045), Z(4.6), -Math.PI / 2); ground(X(11.9), Z(1), 8, 3); ground(X(6.9), Z(1.4), 2.6, 3.2);
    } }
  const mesh = (g, m, cast = true) => { const x = new T.Mesh(lit(g), m); x.raycast = () => {}; x.castShadow = cast; x.receiveShadow = true; cur.g.add(x); return x; };
  for (const set of Object.values(sets)) { cur = set; for (const [m, list] of set.piles) { const x = mesh(mergeGeometries(list.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; })), m, m !== shade && m !== M_warm && !m.transparent); if (m.transparent) x.renderOrder = 2; } }

  /* ready-made models: sized by their height, set down on the floor */
  const floral = M.floral.map.clone(); floral.repeat.set(2.2, 2.2);
  const place = (scene, height, x, y, z, turn, change) => { scene.updateMatrixWorld(true); const box = new T.Box3().setFromObject(scene), s = height / (box.max.y - box.min.y), mid = box.getCenter(V(0, 0, 0));
    const at = new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(turn)).multiply(new T.Matrix4().makeScale(s, s, s)).multiply(new T.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z));
    scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; if (a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(k, new T.BufferAttribute(f, a.itemSize)); } }
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(at, o.matrixWorld));
      const m = o.material.userData.skinned || (o.material.userData.skinned = skin(o.material.clone())); if (change) change(m, o.material.name); mesh(g, m); }); };
  Promise.all([model('chair', chairGLB), model('table', tableGLB), model('plant', plantGLB), model('vase', vaseGLB)]).then(([chairM, tableM, plantM, vaseM]) => {
    BEDS.forEach(({ w, c, chair: [x, z] }, i) => { begin('bed' + (i + 1), sets['bed' + (i + 1)].g.parent);
      place(chairM, 3.15, x, FL, z, Math.PI / 2, (m, name) => { if (/pillow/.test(name)) { m.map = floral; m.color.set('#ffffff'); m.roughness = .95; } });
      for (const s of [-1, 1]) place(tableM, 2.02, w - .92, FL, c + s * 4.35, -Math.PI / 2);
      place(vaseM, .95, w - .85, FL + 2.02, c - 4.35, 0); });
    begin('bed2'); place(plantM, 4.1, BEDS[1].plant[0], FL, BEDS[1].plant[1], 1.1);
    begin('hall'); place(plantM, 4.3, -.3, FL, 69.3, 2.3);
    done(); });
  /* put every set against its walls for this width of lanes; a set that no longer fits its room is left out */
  group.arrange = cfg => { const { XI, SX, HR, SW } = plan(cfg), at = (n, x, z) => sets[n].g.position.set(x, 0, z), k = SW / 12;
    at('bed1', SX - 15, 2.05); at('bed2', HR - 31.5, 7.25); at('hall', XI + 1.55, 11); at('tv', SX - 15, 8);
    sets.dining.g.rotation.y = Math.PI / 2; at('dining', HR - 5.6 - 84, 104.5);
    sets.two.g.scale.x = k; sets.two.g.position.x = HR - 37.5 * k;
    sets.bed2.g.visible = SW >= 9.5; sets.dining.g.visible = SW >= 11; };
  /* washroom 2 is smaller than washroom 1: a narrower shower and counter, the toilet closer in */
  { const squeeze = (n, about, k, shift) => { sets[n].g.scale.x = k; sets[n].g.position.x = about * (1 - k) + shift; };
    squeeze('wash0s', -3.5, .54, 0); squeeze('wash1s', 37.5, .62, 0); squeeze('wash1t', 37.5, 1, 2); squeeze('wash1c', 25.6, .75, 2.9); }
  return group;
}
