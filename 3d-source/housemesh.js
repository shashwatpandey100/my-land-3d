/* Turns the house data into triangles. Used twice with the same result: once on my computer to work out how much daylight reaches
   every corner (bake.mjs), and once in the page, where those stored light values are put on the same corners. */
import { buildHouse, plan, FL, RT, AXIS, ROW } from './house.js';

export function houseMeshes(T, few = false, cfg = undefined) {
  const H = buildHouse(T, cfg), { X, HR } = plan(cfg), sets = new Map(), grids = [], { UV } = H;
  let seed = 4711; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
  const set = k => { if (!sets.has(k)) sets.set(k, { key: k, pos: [], nrm: [], uv: [], shade: [], smp: [], idx: [] }); return sets.get(k); };
  const vert = (S, p, n, uv, shade, at) => { S.pos.push(p[0], p[1], p[2]); S.nrm.push(n[0], n[1], n[2]); S.uv.push(uv[0], uv[1]); S.shade.push(shade); S.smp.push(at[0], at[1], at[2]); return S.pos.length / 3 - 1; };
  const WOOD = new Set(['teak', 'rafter', 'plank']);

  /* one flat face, cut into small squares; finer beside every edge, because light changes quickly there */
  function face(S, p, a, w, s, lo, hi, holes) {
    const [u, v] = UV[a], near = p.detail ? [] : H.boxes.filter(b => b.p !== p && b.lo[a] <= w + .02 && b.hi[a] >= w - .02 && (s > 0 ? b.hi[a] > w + .03 : b.lo[a] < w - .03) && b.lo[u] < hi[u] - .01 && b.hi[u] > lo[u] + .01 && b.lo[v] < hi[v] - .01 && b.hi[v] > lo[v] + .01);
    const cover = near.filter(b => !b.roof || p.roof);
    const lines = (k, h0, h1) => { const L = [[lo[k], 1, 1], [hi[k], -1, 1]], o = k === u ? v : u; const add = (c, d, big = 1) => { if (c > lo[k] + .02 && c < hi[k] - .02) L.push([c, d, big]); };
      for (const h of holes) { add(h[h0], -1); add(h[h1], 1); } for (const b of near) { const big = Math.min(b.hi[o], hi[o]) - Math.max(b.lo[o], lo[o]) > .4 * (hi[o] - lo[o]) ? 1 : 0; add(b.lo[k], -1, big); add(b.hi[k], 1, big); }
      L.sort((x, y) => x[0] - y[0]); const E = []; for (const l of L) { const q = E[E.length - 1]; if (q && l[0] - q[0] < .02) { if (E.length === 1) q[1] = 1; else if (l[2] > q[2]) { q[1] = l[1]; q[2] = l[2]; } else if (l[2] === q[2] && q[1] !== l[1]) q[1] = 0; } else E.push([...l]); } E[E.length - 1][1] = -1;
      const step = p.detail ? 3 : p.coarse || 1.2, out = []; for (let i = 0; i < E.length; i++) { out.push(E[i]); if (i + 1 === E.length) break; const A = E[i][0], B = E[i + 1][0], D = B - A; const inner = [];
        if (!p.detail && D > 1.3) { inner.push(A + .45, B - .45); } const f = [A, ...inner, B].sort((x, y) => x - y), g = []; for (let j = 0; j + 1 < f.length; j++) { const n = Math.ceil((f[j + 1] - f[j]) / step - .01); for (let m = 0; m < n; m++) if (j || m) g.push([f[j] + (f[j + 1] - f[j]) * m / n, 0]); } out.push(...g); }
      return out; };
    const U = lines(u, 0, 1), V = lines(v, 2, 3), n = [0, 0, 0]; n[a] = s; const base = S.pos.length / 3;
    const dims = [0, 1, 2].map(k => p.hi[k] - p.lo[k]), grain = p.grain === 0 ? -1 : p.upright ? 1 : dims.indexOf(Math.max(...dims)), t = p.tint ?? 0, shade = p.grain === 0 || !p.detail ? 1 : .9 + .2 * ((Math.sin((p.lo[0] * 3.1 + p.lo[2] * 7.7 + p.lo[1] * 5.3 + t) * 12.9) * 43758.5) % 1 + 1) % 1;
    const off = p.detail ? ((p.lo[0] * 1.37 + p.lo[2] * 2.11 + p.lo[1] * .73 + t * 1.9) % 7) : 0;
    for (const [y, dv] of V) for (const [x, du] of U) { const q = [0, 0, 0]; q[a] = w; q[u] = x; q[v] = y; const m = [...q]; m[a] += s * .03; m[u] += du * .05; m[v] += dv * .05;
      vert(S, q, n, grain === u ? [x + off, y + off] : grain === v ? [y + off, x + off] : [x, y], shade, m); }
    const nu = U.length, flip = (a === 1) !== (s > 0);          // which way round the triangles go
    for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i + 1 < nu; i++) { const cx = (U[i][0] + U[i + 1][0]) / 2, cy = (V[j][0] + V[j + 1][0]) / 2; if (holes.some(h => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3]) || cover.some(b => cx > b.lo[u] && cx < b.hi[u] && cy > b.lo[v] && cy < b.hi[v])) continue;
      const k = base + j * nu + i; if ((a === 0) !== flip) S.idx.push(k, k + 1, k + nu + 1, k, k + nu + 1, k + nu); else S.idx.push(k, k + nu + 1, k + 1, k, k + nu, k + nu + 1); }
    grids.push({ S, base, U: U.map(l => l[0]), V: V.map(l => l[0]) }); return grids.length - 1;
  }
  for (const p of H.panels) { const { a, lo, hi, holes } = p, [u, v] = UV[a], roof = p.roof ? '^' : '', S = set(p.mat + roof), P = p.top ? set(p.top + roof) : S; p.faces = [];
    const main = new Array(6).fill(-1); if (!p.bottomless) main[a * 2] = p.sides === 0 ? -1 : face(S, p, a, lo[a], -1, lo, hi, holes); main[a * 2 + 1] = face(P, p, a, hi[a], 1, lo, hi, holes);
    if (p.sides !== 0) for (const k of [u, v]) for (const s of [-1, 1]) { const w = s > 0 ? hi[k] : lo[k], id = face(S, p, k, w, s, lo, hi, []); if (!holes.length) main[k * 2 + (s > 0 ? 1 : 0)] = id; }
    for (const h of holes) for (const [k, w, s, m, f, g] of [[u, h[0], 1, v, h[2], h[3]], [u, h[1], -1, v, h[2], h[3]], [v, h[2], 1, u, h[0], h[1]], [v, h[3], -1, u, h[0], h[1]]]) { if (w <= lo[k] + .001 || w >= hi[k] - .001 || p.sides === 0) continue; const L = [...lo], G = [...hi]; L[m] = f; G[m] = g; face(S, { ...p, coarse: 2 }, k, w, s, L, G, []); }
    p.faces = main; }
  for (const b of H.boxes) b.faces = b.p.faces || [-1, -1, -1, -1, -1, -1];

  /* anything that is not a square block */
  const sub = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const quad = (S, p, n, uv, sh) => { const k = p.map((q, i) => vert(S, q, n, uv[i], sh, q.map((x, j) => x + n[j] * .06))); const m = cross(sub(p[1], p[0]), sub(p[2], p[0])), ok = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0; ok ? S.idx.push(k[0], k[1], k[2], k[0], k[2], k[3]) : S.idx.push(k[0], k[2], k[1], k[0], k[3], k[2]); };
  const bar = (S, A, B, w, h) => { const d = unit(sub(B, A)), side = unit(cross([0, 1, 0], d)), up = cross(d, side), L = Math.hypot(...sub(B, A)), n = Math.max(1, Math.round(L / 1.6)), o = R(0, 5), sh = R(.88, 1.1), P = (t, i, j) => mix(A, B, t).map((x, k) => x + side[k] * i * w / 2 + up[k] * j * h / 2);
    for (let i = 0; i < n; i++) { const t = i / n, q = (i + 1) / n; for (const [nn, c0, c1, W] of [[up, [-1, 1], [1, 1], w], [up.map(x => -x), [-1, -1], [1, -1], w], [side, [1, -1], [1, 1], h], [side.map(x => -x), [-1, -1], [-1, 1], h]]) quad(S, [P(t, ...c0), P(t, ...c1), P(q, ...c1), P(q, ...c0)], nn, [[t * L + o, o], [t * L + o, o + W], [q * L + o, o + W], [q * L + o, o]], sh); }
    for (const [t, nn] of [[0, d.map(x => -x)], [1, d]]) quad(S, [P(t, -1, -1), P(t, 1, -1), P(t, 1, 1), P(t, -1, 1)], nn, [[o, o], [o + w, o], [o + w, o + h], [o, o + h]], sh); };
  const key = l => set(l.mat + (l.roof ? '^' : ''));
  for (const l of H.lathes) { const S = set(l.mat), P = l.prof, seg = few ? 14 : 22, base = S.pos.length / 3; P.forEach(([r, y], i) => { const [r0, y0] = P[Math.max(0, i - 1)], [r1, y1] = P[Math.min(P.length - 1, i + 1)], sl = unit([y1 - y0, r0 - r1, 0]);
      for (let k = 0; k <= seg; k++) { const a = k / seg * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), n = [sl[0] * c, sl[1], sl[0] * s], q = [l.x + r * c, l.y0 + y, l.z + r * s]; vert(S, q, n, [y + l.x, a * .36 + l.z], 1, [l.x + (.6) * c, q[1] + n[1] * .05, l.z + (.6) * s]); } });
    for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + seg + 1; S.idx.push(a, b, b + 1, a, b + 1, a + 1); } }
  const slopeN = S => unit([S.down[0] * .7, 1, S.down[1] * .7]);
  for (const l of H.loose) { const S = key(l);
    if (l.ramp) { const [x0, x1, z0, z1, ya, yb] = l.ramp, n = [0, 1, 0], nx = 5, nz = 8, P = (i, j) => [x0 + (x1 - x0) * i / nx, ya + (yb - ya) * j / nz, z0 + (z1 - z0) * j / nz]; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; quad(S, q, n, q.map(p => [p[0], p[2]]), 1); } }
    else if (l.bar) bar(S, l.bar[0], l.bar[1], l.bar[2], l.bar[3] ?? l.bar[2]);
    else if (l.slope && l.mat === 'plank') { const Q = l.slope, n = slopeN(Q).map(x => -x); for (let d = 0; d < 5; d++) { const N = Math.ceil((Q.len - 2 * d) / 1.25); for (let i = 0; i < N; i++) { const s = (D, t) => D + (Q.len - 2 * D) * t; quad(S, [Q.at(s(d, i / N), d, -.07), Q.at(s(d, (i + 1) / N), d, -.07), Q.at(s(d + 1, (i + 1) / N), d + 1, -.07), Q.at(s(d + 1, i / N), d + 1, -.07)], n, [[s(d, i / N), d], [s(d, (i + 1) / N), d], [s(d + 1, (i + 1) / N), d + 1], [s(d + 1, i / N), d + 1]], 1); } } }
    else if (l.mat === 'fret') { const Q = l.slope, n = [Q.down[0], 0, Q.down[1]], a = 5, b = Q.len - 5, N = Math.round((b - a) / .42), w = (b - a) / N; for (let i = 0; i < N; i++) { const s = a + i * w, P = (x, y) => Q.at(s + x * w, 5.06, -.36 - y); for (const sg of [1, -1]) { const nn = n.map(x => x * sg);
        quad(S, [P(.04, 0), P(.96, 0), P(.8, .13), P(.2, .13)], nn, [[0, 0], [1, 0], [1, 1], [0, 1]], 1); quad(S, [P(.38, .13), P(.62, .13), P(.62, .19), P(.38, .19)], nn, [[0, 0], [1, 0], [1, 1], [0, 1]], 1); quad(S, [P(.5, .15), P(.7, .25), P(.5, .4), P(.3, .25)], nn, [[0, 0], [1, 0], [1, 1], [0, 1]], 1); } } }
    else if (l.tile) { const [Q, s, d0, d1, tw, sh] = l.tile, up = slopeN(Q), seg = few ? 4 : 6, base = S.pos.length / 3; for (const [d, h] of [[d0, .03], [d1, .1], [d1, .02]]) for (let i = 0; i <= seg; i++) { const t = i / seg, x = Math.max(d, Math.min(Q.len - d, s + (t - .5) * tw * 1.06)), c = Math.cos((t - .5) * Math.PI * 1.5), bend = h === .02 ? .0 : .13 * c + .03, sl = (t - .5) * 1.5, n = h === .02 ? [Q.down[0], 0, Q.down[1]] : unit(up.map((y, k) => y + [Q.along[0], 0, Q.along[1]][k] * sl)), p = Q.at(x, d, h + bend); vert(S, p, n, [x, d], sh, p.map((y, k) => y + up[k] * .15)); }
      for (let r = 0; r < 2; r++) for (let i = 0; i < seg; i++) { const a = base + r * (seg + 1) + i, b = a + seg + 1; const A = [0, 1, 2].map(k => S.pos[a * 3 + k]), B = [0, 1, 2].map(k => S.pos[(a + 1) * 3 + k]), C = [0, 1, 2].map(k => S.pos[b * 3 + k]), m = cross(sub(B, A), sub(C, A)), nn = [0, 1, 2].map(k => S.nrm[a * 3 + k]); (m[0] * nn[0] + m[1] * nn[1] + m[2] * nn[2]) > 0 ? S.idx.push(a, a + 1, b, a + 1, b + 1, b) : S.idx.push(a, b, a + 1, a + 1, b, b + 1); } }
    else if (l.under) { const Q = l.under, n = slopeN(Q), D = [0, 1, 2, 3, 4, 5.1]; for (let d = 0; d < 5; d++) { const N = Math.ceil((Q.len - 2 * d) / 1.25); for (let i = 0; i < N; i++) { const s = (d, t) => d + (Q.len - 2 * d) * t, p = (d, t) => Q.at(s(d, t), d, .015);     // clay-coloured layer below the tiles, so no gap shows
        quad(S, [p(D[d], i / N), p(D[d], (i + 1) / N), p(D[d + 1], (i + 1) / N), p(D[d + 1], i / N)], n, [[0, 0], [1, 0], [1, 1], [0, 1]], .62); } } }
    else if (l.hip) { const Q = l.hip, A = Q.at(0, 0, 0), B = Q.at(5.15, 5.15, 0), dir = unit(sub(B, A)), side = unit(cross([0, 1, 0], dir)), up = cross(dir, side), n = 7; for (let j = 0; j < n; j++) { const a = mix(A, B, j / n), b = mix(A, B, (j + 1.12) / n), seg = 6, base = S.pos.length / 3, sh = .85 + .25 * ((j * .37) % 1); for (const [q, h] of [[a, .1], [b, .2]]) for (let i = 0; i <= seg; i++) { const t = (i / seg - .5) * Math.PI * 1.1, nn = up.map((x, k) => x * Math.cos(t) + side[k] * Math.sin(t)), p = q.map((x, k) => x + nn[k] * .24 + up[k] * h * .5); vert(S, p, nn, [i, j], sh, p.map((x, k) => x + nn[k] * .1 + up[k] * .15)); }
      for (let i = 0; i < seg; i++) { const c = base + i, d = c + seg + 1; const P0 = k => [0, 1, 2].map(m => S.pos[k * 3 + m]), m = cross(sub(P0(c + 1), P0(c)), sub(P0(d), P0(c))), nn = [0, 1, 2].map(k => S.nrm[c * 3 + k]); m[0] * nn[0] + m[1] * nn[1] + m[2] * nn[2] > 0 ? S.idx.push(c, c + 1, d, c + 1, d + 1, d) : S.idx.push(c, d, c + 1, c + 1, d, d + 1); } } } }

  { for (const [x, y, z, r] of H.lamps) { const S = set(r ? 'lamp^' : 'lamp'); const seg = 14, c = vert(S, [x, y, z], [0, -1, 0], [0, 0], 1, [x, y - .1, z]); for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832; vert(S, [x + .2 * Math.cos(a), y, z + .2 * Math.sin(a)], [0, -1, 0], [0, 0], 1, [x, y - .1, z]); } for (let i = 0; i < seg; i++) S.idx.push(c, c + 1 + i, c + 1 + (i + 1) % seg); } }

  /* door leaves: in their own places, because they turn */
  H.doors.forEach((d, i) => { for (const [mat, p0, y0, c0, p1, y1, c1, o] of d.leaf) { const S = set(mat + '@' + i), th = d.side > 0 ? -.08 : .08; const w = (p, y, c) => d.alongX ? [d.at + (d.turn > 0 ? p : -p), d.y + y, d.mid + th + c] : [d.mid + th + c, d.y + y, d.at + (d.turn > 0 ? p : -p)];
      const A = w(p0, y0, c0), B = w(p1, y1, c1), lo = A.map((x, k) => Math.min(x, B[k])), hi = A.map((x, k) => Math.max(x, B[k])), P = { mat, lo, hi, detail: 1, ...o, grain: mat === 'teak' ? 1 : 0 }; for (const a of [0, 1, 2]) for (const s of [-1, 1]) face(S, P, a, s > 0 ? hi[a] : lo[a], s, lo, hi, []); }
    d.pivot = d.alongX ? [d.at, d.y, d.mid + (d.side > 0 ? -.08 : .08)] : [d.mid + (d.side > 0 ? -.08 : .08), d.y, d.at]; });
  return { H, sets: [...sets.values()], grids };
}
