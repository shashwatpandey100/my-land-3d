/* Version 2 of the house, in feet. This one file is the only place with sizes: the 3D, the light calculation and the walking all read from here.
   x = 0 is Nikhil's side, x = 39 Monu's side; z = 0 the road, growing to the back; y is height.
   Rooms: a long hall beside the lane; along Monu, from the front, bedroom 2 with washroom 2 behind it, then the hall reaches over to Monu's wall and the kitchen opens from it;
   at the back bedroom 1 beside the kitchen. Behind the courtyard washroom 1.
   Beside Nikhil lies the lane for the cars; at its end a door as wide as the lane opens into the courtyard with the L-shaped stairs. */
export const G = .9, FL = 1.4, CE = 13.5, RT = 14, HIGH = 23;      // paving of the lane and the courtyard, floor of the house, ceiling, top of the roof, top of the high brick walls and of the glass over the stairs
export const AXIS = 12, ROW = 54;                        // floor tiles are counted from here
export const Z1 = 99.25, YARD = 77.75;                  // back of the house; YARD = where the courtyard begins
export const TREE = [-4.5, 88];
/* The sizes come from the two sliders and the balcony tick. L = the lane beside Nikhil, R = the lane beside Monu (both measured from the boundary wall to the house),
   B = the balcony over Nikhil's lane, always 3 ft. X0 and X1 = the outside of the house, OV = width of the balcony, XI and HR = inner side of the walls towards Nikhil and Monu,
   W = width of the house, hall = width of the hall, D = width of the front door, MID = its middle (the middle of the hall), ZF = front of the house, PO = front edge of the verandah,
   SX = the one long wall between hall and bedroom 2, and between bedroom 1 and kitchen (its left side), SW = width of the rooms along Monu. */
export const START = { L: 6, R: 3, B: 1, C: 1 }, LIMIT = { L: [4, 12], R: [0, 10] };
export const plan = ({ L, R, B, C = 0 } = START) => { const X0 = .75 + L, X1 = 38.25 - R, W = X1 - X0, HR = X1 - .75, XI = X0 + .75, SW = Math.max(6, Math.min(12, (W - 1.5) * 12 / 28)), SX = HR - SW - .5, hall = SX - XI;
  const D = Math.max(4.5, Math.min(8, hall * 8 / 15.5)), MID = (XI + SX) / 2;
  return { L, R, B, C, X: 0, M: 0, X0, X1, XI, OV: B ? 3 : 0, HR, W, MID, D, ZF: 53.25, PO: 46.25, SW, SX, hall, E: Math.max(X0, Math.min(13.4, MID - D / 2 - 1.6)) }; };      // E = edge of the car space in front of the house: full width up to the verandah, unless the steps are in the way
/* what each room measures inside, for the menu */
export const rooms = cfg => { const { hall, SW } = plan(cfg); return { hall: [hall, 30], kitchen: [SW, 14], 'bedroom 1': [hall, 14], 'bedroom 2': [SW, 14], 'washroom 1': [15.75, 9.5], 'washroom 2': [SW, 7.5] }; };
/* one big glass in the roof along Monu's wall, over the kitchen and the end of the hall in front of it; always there, however wide the lane beside Monu is */
export const WIN_GAP = 2;      // from this width of lane beside Monu the rooms there get windows as well
export const skylights = cfg => { const { HR } = plan(cfg); return [[HR - 4.5, HR - .3, 77, 95]]; };
/* left edges of the four front pillars: one at each corner, one beside the front door, one halfway from there to Monu's corner */
export const pillarsAt = cfg => { const { X0, X1, MID, D } = plan(cfg); const a = MID + D / 2 + .45, b = X1 - 1.25; return [X0 + .2, a, (a + b) / 2, b]; };
/* the side towards the lane: pillars, between them a very big door in the middle and a big window on each side */
export const LANE = [[53.25, 54.65], [60.25, 61.65], [69.35, 70.75], [76.35, 77.75]];
export const ALBEDO = { white: [.84, .835, .82], roofwhite: [.8, .8, .78], teak: [.4, .22, .1], cab: [.36, .32, .26], splash: [.74, .72, .66], inox: [.5, .5, .49], dark: [.085, .085, .08], stone: [.2, .2, .2], granite: [.04, .04, .042], marble: [.78, .77, .74], oxide: [.27, .29, .23], wash: [.62, .63, .62], plinth: [.3, .3, .3], frame: [.85, .85, .84], iron: [.03, .03, .03], steel: [.5, .5, .5], brass: [.5, .36, .15], tile: [.5, .17, .07], plank: [.42, .16, .07], pitwall: [.42, .43, .42], land: [.34, .33, .22], leaf: [.09, .15, .05], pave: [.52, .51, .47], pebble: [.6, .57, .5], outside: [.75, .74, .72], glass: [0, 0, 0], lamp: [.9, .9, .9], blockwall: [.5, .49, .46], slab: [.1, .107, .115], blacktile: [.035, .037, .04], redbrick: [.33, .12, .075], chev: [.24, .24, .23], gravel: [.3, .3, .29], tread: [.36, .19, .08] };
ALBEDO.front = ALBEDO.slab;

export function buildHouse(T, cfg = START) {
  const { X0, X1, XI, OV, HR, W, MID, D, E, ZF, PO, SW, SX, hall, B: balcony, R: gap, C: covered } = plan(cfg), XB = X0 - OV, Z0 = ZF, ZI = ZF + .75, ZR = ZF - .75;      // XI = inner side of the wall towards the lane, XB = edge of the balcony, ZI = inner side of the front wall, ZR = where the roof over the verandah meets the one over the house
  const panels = [], boxes = [], solids = [], loose = [], doors = [], lathes = [], tris = [], lamps = [], dots = [], lids = [];      // dots: where the tiled floor gets its brass dots
  const BZ = covered ? 77 : 98.75, BACK = 96;      // BZ = end of the balcony; BACK = where the high roof over the courtyard ends, behind it a flat strip at the height of the terrace
  const SKY = skylights(cfg);      // x0, x1, z0, z1 of every glass in the roof
  const isRoof = o => o.roof ? 1 : 0;
  const UV = [[2, 1], [0, 2], [0, 1]];
  const panel = (mat, a, lo, hi, holes = [], o = {}) => { const p = { mat, a, lo, hi, holes, ...o }; if (!p.ghost) panels.push(p);
    const [u, v] = UV[a], cuts = [...new Set([lo[u], hi[u], ...holes.flatMap(h => [h[0], h[1]])])].filter(c => c >= lo[u] && c <= hi[u]).sort((x, y) => x - y); let row = [];
    for (let i = 0; i + 1 < cuts.length; i++) { const m = (cuts[i] + cuts[i + 1]) / 2; let free = [[lo[v], hi[v]]];
      for (const h of holes) if (h[0] < m && h[1] > m) free = free.flatMap(([s, e]) => [[s, Math.min(e, h[2])], [Math.max(s, h[3]), e]].filter(([x, y]) => y > x + 1e-6));
      for (const [s, e] of free) { const same = row.find(b => b.hi[u] === cuts[i] && b.lo[v] === s && b.hi[v] === e); if (same) { same.hi[u] = cuts[i + 1]; continue; }
        const b = { lo: [...lo], hi: [...hi], p, mat, roof: isRoof(o) }; b.lo[u] = cuts[i]; b.hi[u] = cuts[i + 1]; b.lo[v] = s; b.hi[v] = e; row.push(b); } }
    if (!o.thin) boxes.push(...row); if (!o.free) for (const b of row) solids.push({ x0: b.lo[0], y0: b.lo[1], z0: b.lo[2], x1: b.hi[0], y1: b.hi[1], z1: b.hi[2], roof: isRoof(o) }); return p; };
  /* a plain block; small ones are detail: they stop nobody and throw no light back */
  const block = (mat, x0, y0, z0, x1, y1, z1, o = {}) => { const d = [x1 - x0, y1 - y0, z1 - z0], a = d.indexOf(Math.min(...d)); return panel(mat, a, [x0, y0, z0], [x1, y1, z1], [], o); };
  const trim = (mat, x0, y0, z0, x1, y1, z1, o = {}) => block(mat, x0, y0, z0, x1, y1, z1, { thin: 1, free: 1, detail: 1, grain: 1, ...o });

  const B = FL - .012, up = { roof: 1 };
  const floor = (mat, x0, z0, x1, z1, y = FL) => panel(mat, 1, [x0, y - .05, z0], [x1, y, z1], [], { sides: 0 });
  function fit(alongX, x0, z0, x1, z1, s, e, lo, hi, kind, o) {
    const t0 = alongX ? z0 : x0, t1 = alongX ? z1 : x1, mid = (t0 + t1) / 2;
    const put = (fn, mat, a, b, y0, y1, c, d, q) => alongX ? fn(mat, a, y0, c, b, y1, d, q) : fn(mat, c, y0, a, d, y1, b, q);      // a..b along the wall, c..d through it
    const F = 'teak';
    /* windows after the bedroom photo: a deep teak frame in panels, upright black rods 5 inches apart (nobody fits between them), glass
       behind the rods, and a low band of turned-wood uprights along the foot of the big ones. One kind for the whole house. */
    if (kind === 'win') { const f = .26, k = .2, W = e - s, H = hi - lo, bays = Math.max(1, Math.round(W / 2.9)), post = .3, d = (W - 2 * f - (bays - 1) * post) / bays, band = H > 4.4 ? 1.05 : 0, inn = 1;
      solids.push(alongX ? { x0: s, y0: lo, z0: t0, x1: e, y1: hi, z1: t1, roof: 0, pane: 1 } : { x0: t0, y0: lo, z0: s, x1: t1, y1: hi, z1: e, roof: 0, pane: 1 });      // nobody walks or looks round a corner through glass
      const bar = (m, a, b, y0, y1, c, q, up) => put(trim, m, a, b, y0, y1, mid + c, mid + q, m === F ? { upright: up, tint: a } : { grain: 0 });
      bar(F, s, s + f, lo, hi, -k, k, 1); bar(F, e - f, e, lo, hi, -k, k, 1); bar(F, s + f, e - f, lo, lo + f, -k, k); bar(F, s + f, e - f, hi - f, hi, -k, k);
      if (H > 3) put(trim, F, s - .12, e + .12, lo - .1, lo + .02, t0 - .1, t1 + .1);      // sill, a little proud of the wall on both sides
      for (let i = 0; i < bays; i++) { const a = s + f + i * (d + post), b = a + d, y0 = lo + f + band; if (i) bar(F, a - post, a, lo + f, hi - f, -k, k, 1);
        put(trim, o.milk ? 'milk' : 'glass', a, b, lo + f, hi - f, mid - inn * .1 - .012, mid - inn * .1 + .012, { grain: 0 });
        const n = Math.max(2, Math.round(d / .42)); for (let j = 1; j < n; j++) { const x = a + d * j / n; bar('iron', x - .022, x + .022, y0, hi - f, inn * .06 - .022, inn * .06 + .022); }
        if (band) { bar(F, a, b, y0 - .2, y0, -.12, .16); const m = Math.round(d / .33); for (let j = 0; j < m; j++) { const x = a + d * (j + .5) / m; bar(F, x - .055, x + .055, lo + f, y0 - .2, inn * .05 - .05, inn * .05 + .05, 1); } } }
      return; }
    /* doors: frame, then the leaf, which the 3D swings open when somebody comes near */
    const proud = .07, fr = (a, b, y0, y1, q) => put(trim, o.glass ? 'iron' : F, a, b, y0, y1, o.glass ? mid - .14 : t0 - proud, o.glass ? mid + .14 : t1 + proud, q);
    const j = o.glass ? .13 : .3; fr(s, s + j, lo, hi, { upright: 1 }); fr(e - j, e, lo, hi, { upright: 1 }); fr(s + j, e - j, hi - j, hi); if (kind === 'arch') return;
    let a = s + j, b = e - j;
    /* the entrance: two tall teak leaves that open together */
    if (kind === 'main') { const L = (b - a) / 2 - .012, H = hi - j - lo, n = 8, h = H / n; for (const [at, turn] of [[a, 1], [b, -1]]) { const leaf = [], p = (mat, x0, x1, y0, y1, c, d, k = {}) => leaf.push([mat, x0, y0, c, x1, y1, d, k]);
        if (o.louvre) { const g = .36; for (const [q, t, l, m] of [[0, g, 0, H], [L - g, L, 0, H], [g, L - g, 0, .75], [g, L - g, H - .45, H], [g, L - g, 3.6, 3.95]]) p('teak', q, t, l, m, -.09, .09, { upright: t - q < .5 ? 1 : 0, tint: q + l }); for (const [l, m] of [[.75, 3.6], [3.95, H - .45]]) { const k = Math.round((m - l) / .19), u = (m - l) / k; for (let i = 0; i < k; i++) p('teak', g, L - g, l + i * u + .025, l + i * u + u, -.08, .08, { tint: i }); } }
        else for (let i = 0; i < n; i++) p('teak', 0, L, i * h + (i ? .025 : 0), i * h + h, -.09, .09, { tint: i + (turn > 0 ? 0 : 5) }); p('granite', .01, L - .01, .01, H - .01, -.06, .06);
        for (const [c, q, w] of [[-.27, -.2, -.09], [.2, .27, .09]]) { p('steel', L - .4, L - .32, 2, 6, c, q); for (const y of [2.4, 5.5]) p('steel', L - .39, L - .33, y, y + .08, Math.min(q, w), Math.max(c, w)); }
        { const side = o.into ?? 1; doors.push({ alongX, at, turn, mid: side > 0 ? t1 - .1 : t0 + .1, side, y: lo, leaf, L, wide: 1, cx: alongX ? (a + b) / 2 : mid, cz: alongX ? mid : (a + b) / 2 }); } } return; }
    if (kind === 'pair') { const L = (b - a) / 2 - .012, H = hi - j - lo, g = .3; for (const [at, turn] of [[a, 1], [b, -1]]) { const leaf = [], p = (mat, x0, x1, y0, y1, c, d, k = {}) => leaf.push([mat, x0, y0, c, x1, y1, d, k]);
        p('teak', 0, g, 0, H, -.08, .08, { upright: 1, tint: 1 }); p('teak', L - g, L, 0, H, -.08, .08, { upright: 1, tint: 2 }); p('teak', g, L - g, 0, .55, -.08, .08, { tint: 3 }); p('teak', g, L - g, H - g, H, -.08, .08, { tint: 4 }); for (const y of [3.1, 6.6]) p('teak', g, L - g, y, y + .13, -.05, .05, { tint: y });
        p('glass', g, L - g, .55, H - g, -.012, .012); for (const [c, q, w] of [[-.22, -.16, -.08], [.16, .22, .08]]) { p('iron', L - .2, L - .13, 3, 5.2, c, q, { grain: 0 }); for (const y of [3.2, 4.94]) p('iron', L - .19, L - .14, y, y + .06, Math.min(q, w), Math.max(c, w), { grain: 0 }); }
        const side = o.into ?? 1; doors.push({ alongX, at, turn, mid: side > 0 ? t1 - .1 : t0 + .1, side, y: lo, leaf, L, wide: 1, cx: alongX ? (a + b) / 2 : mid, cz: alongX ? mid : (a + b) / 2 }); } return; }
    const L = b - a, top = hi - j, th = .16, leaf = []; const piece = (mat, p, q, y0, y1, c = -th / 2, d = th / 2, k = {}) => leaf.push([mat, p, y0, c, q, y1, d, k]);
    if (o.glass) { const g = .16, H = top - lo, cols = Math.ceil(L / .7), rows = 6; const p = (a, b, y0, y1, k) => piece('iron', a, b, y0, y1, -k, k, { grain: 0 }); p(0, g, 0, H, .07); p(L - g, L, 0, H, .07); p(g, L - g, 0, g * 1.6, .07); p(g, L - g, H - g, H, .07);
      for (let i = 1; i < cols; i++) p(g + (L - 2 * g) * i / cols - .022, g + (L - 2 * g) * i / cols + .022, g, H - g, .035); for (let i = 1; i < rows; i++) p(g, L - g, H * i / rows - .022, H * i / rows + .022, .04);
      piece('glass', g, L - g, g, H - g, -.012, .012); for (const c of [-.2, .16]) { piece('iron', L - .13, L - .06, 2.9, 4.3, c, c + .04, { grain: 0 }); } }
    else if (kind === 'gate') { const n = 5, d = L / n, H = top - lo; for (let i = 0; i < n; i++) piece('teak', i * d + (i ? .018 : 0), i * d + d, 0, H, undefined, undefined, { upright: 1, tint: i }); piece('granite', .01, L - .01, .01, H - .01, -.05, .05);
      for (const [c, q] of [[-.17, -.08], [.08, .17]]) { for (const y of [.35, 2.6, 4.9, H - .75]) { piece('teak', 0, L, y, y + .42, c, q, { tint: y }); const m = c < 0 ? c - .035 : q; for (let i = 0; i < n; i++) piece('brass', i * d + d / 2 - .05, i * d + d / 2 + .05, y + .16, y + .26, m, m + .035); }
        const m = c < 0 ? c - .09 : q; piece('iron', L - .95, L - .02, 3.98, 4.12, m, m + .09); piece('iron', L - .4, L - .16, 3.62, 3.98, m, m + .09); piece('brass', L - .36, L - .2, 3.3, 3.6, m, m + .09); piece('brass', L - .46, L - .38, 2.05 + 1.1, 3.55, m, m + .09); } }
    else { const n = Math.round(L / .55), d = L / n; for (let i = 0; i < n; i++) piece('teak', i * d + (i ? .018 : 0), i * d + d, 0, top - lo, undefined, undefined, { upright: 1, tint: i }); piece('granite', .01, L - .01, .01, top - lo - .01, -.05, .05);
      for (const [c, q, w] of [[-.22, -.16, -.08], [.16, .22, .08]]) { piece('brass', L - .3, L - .24, 2.7, 4.3, c, q); for (const y of [2.9, 4.04]) piece('brass', L - .295, L - .245, y, y + .06, Math.min(q, w), Math.max(c, w)); } }
    const hinge = o.hinge ?? 0, side = o.into ?? 1; doors.push({ alongX, at: hinge ? b : a, turn: hinge ? -1 : 1, mid: side > 0 ? t1 - .1 : t0 + .1, side, y: lo, leaf, L, cx: alongX ? (a + b) / 2 : mid, cz: alongX ? mid : (a + b) / 2 }); }


  const guard = (x0, z0, x1, z1, b = RT, y = b + 3) => { block('white', x0, b, z0, x1, y, z1, up); trim('frame', x0 - .06, y, z0 - .06, x1 + .06, y + .12, z1 + .06, up); solids.push({ x0, y0: b, z0, x1, y1: y + .12, z1, roof: 1 }); };      // as tall as it looks: you can jump over it
  const lip = (x0, z0, x1, z1, y0, y1) => { const h = y1 - y0; for (const [k, a, b] of [[0, 0, .62], [.1, .62, 1]]) { const f = (x, z, X, Z) => block('white', x, y0 + a * h, z, X, y0 + b * h, Z, { ...up, thin: 1, free: 1 }); const alongX = x1 - x0 > z1 - z0; alongX ? f(x0 - k, z0 - k, x1 + k, z1 + k) : f(x0 - k, z0, x1 + k, z1); } };

  /* ----- ground: dark slabs from the road through the lane into the courtyard, a strip of pebbles along Nikhil's wall ----- */
  const base = (mat, x0, z0, x1, z1, y, holes = []) => panel(mat, 1, [x0, 0, z0], [x1, y, z1], holes, { sides: 0, coarse: 1.6, grain: 0 });
  base('front', .75, .15, 13.4, 23, .15);      // 'front': the same dark slabs, in front of the house only. They turn to sand with the front garden
  loose.push({ mat: 'front', ramp: [.75, E, 23, 33, .15, G] }); for (let i = 0; i < 12; i++) solids.push({ x0: .75, y0: 0, z0: 23 + i * 10 / 12, x1: E, y1: .15 + (G - .15) * (i + 1) / 12, z1: 33, roof: 0 });
  base('gravel', .75, 34.3, 1.35, 77, G - .02); base('front', 1.35, 33, X0, PO, G); base('slab', 1.35, PO, X0, 77, G); if (E > X0 + .01) base('front', X0, 33, E, PO, G);
  if (X1 < 38) base('slab', X1 + .02, PO, 38.23, 99.2, .15);      // the lane beside Monu: the same dark slabs, at ground level
  base('slab', .75, 77, X0, YARD, G);
  const [tx, tz] = TREE, C = 5.5; base('slab', -17.75, YARD, X0, Z1, G, [[tx - C, tx + C, tz - C, tz + C]]); base('chev', tx - C, tz - C, tx + C, tz + C, G); base('slab', -17.75, Z1, -4, 108.75, G);
  block('plinth', E, 0, 33, E + .3, G + .08, PO, { coarse: 3 });                           // low edge between the lane and the front garden

  /* ----- the house: floors ----- */
  panel('plinth', 1, [X0, 0, Z0], [X1, B, Z1], [], { top: 'granite' }); const tiled = (...q) => { floor('dark', ...q); dots.push(q); };
  tiled(XI, ZI, SX + .25, 84.25); tiled(SX + .25, 76.25, HR, 98.5); floor('oxide', SX + .25, ZI, HR, 68.25); floor('wash', SX + .25, 68.25, HR, 76.25); floor('oxide', XI, 84.25, SX + .25, 98.5);
  const wall = (x0, z0, x1, z1, open = [], y0 = B, y1 = CE) => { const alongX = x1 - x0 > z1 - z0; panel('white', alongX ? 2 : 0, [x0, y0, z0], [x1, y1, z1], open.map(([s, e, lo, hi]) => [s, e, lo ? FL + lo : y0, FL + hi])); for (const [s, e, lo, hi, kind, o = {}] of open) fit(alongX, x0, z0, x1, z1, s, e, FL + lo, FL + hi, kind, o); };
  /* ----- outer walls. Front: the main door in the middle of the hall, a small window on each side of it, and a big one in bedroom 2 ----- */
  /* one window everywhere: U wide, sill 2.5, top 10. A wide place takes two of them with a .3 pier between; a narrow one shrinks them */
  const U = 2.6, win = (at, w = U, o = {}) => [at - w / 2, at + w / 2, 2.5, 10, 'win', o], two = at => [win(at - U / 2 - .15), win(at + U / 2 + .15)], front = [[MID - D / 2, MID + D / 2, 0, 10, 'main', { louvre: 1 }]];
  { const free = (hall - D) / 2, w = Math.min(U, free - .9); if (w >= 1.6) front.push(win(XI + free / 2, w), win(SX - free / 2, w));
    const v = Math.min(U, (SW - 1.5) / 2), m = SX + .5 + SW / 2; front.push(win(m - v / 2 - .15, v), win(m + v / 2 + .15, v)); }
  wall(X0, Z0, X1, ZI, front);
  const milk = { milk: 1 };      // washroom windows: the same window with milky glass
  wall(HR, ZI, X1, 98.5, gap >= WIN_GAP ? [win(72.25, U, milk), ...two(80.5), ...two(90)] : []); wall(X0, 98.5, X1, Z1);
  const P = LANE, leaf = (a, b, hinge, top = 9) => [a, b, 0, top, 'door', { into: 1, hinge }];      // outside doors: top 10, like the windows
  wall(X0, ZI, XI, 98.5, [...two((P[0][1] + P[1][0]) / 2), [P[1][1], P[2][0], 0, 10, 'main', { louvre: 1 }], ...two((P[2][1] + P[3][0]) / 2), leaf(85.2, 88.7, 0, 10), ...two(92.8)]);
  for (const [a, b] of P.slice(0, 3)) block('white', X0 - .6, G, a, X0, CE, b);
  /* chajjas: a small slab with a dark drip edge over every window or door that the rain can reach. The others are already under the verandah, the balcony or the courtyard roof */
  { const hood = (alongX, face, out, a, b, top, d = 1.5) => { const y = FL + top + .12, put = (mat, c0, c1, y0, y1) => { const lo = Math.min(face + out * c0, face + out * c1), hi = Math.max(face + out * c0, face + out * c1); alongX ? block(mat, a - .35, y0, lo, b + .35, y1, hi) : block(mat, lo, y0, a - .35, hi, y1, b + .35); }; put('white', 0, d - .1, y, y + .25); put('granite', d - .1, d, y - .06, y + .25); };
    if (gap >= WIN_GAP) for (const [at, w] of [[72.25, U], [80.5, 2 * U + .3], [90, 2 * U + .3]]) hood(false, X1, 1, at - w / 2, at + w / 2, 10, Math.min(1.5, gap - .6));
    if (!balcony) for (const [a, b] of [[P[0][1], P[1][0]], [P[1][1], P[2][0]], [P[2][1], P[3][0]]]) hood(false, X0, -1, a, b, 10);
    if (!covered) { hood(false, X0, -1, 85.2, 88.7, 10); hood(false, X0, -1, 92.8 - U - .15, 92.8 + U + .15, 10); const c = (X0 - 4.25) / 2; hood(true, 98.5, -1, -3.75, X0 - .5, 10); } }
  /* ----- walls between the rooms ----- */
  wall(SX, ZI, SX + .5, 76.5, [leaf(64, 67.5, 0)]); wall(SX + .5, 68, HR, 68.5, [leaf(SX + Math.min(2, SW - 5.2), SX + Math.min(2, SW - 5.2) + 3, 0)]); wall(SX + .5, 76, HR, 76.5);
  wall(XI, 84, SX + .5, 84.5, [leaf(MID - 1.75, MID + 1.75, 0)]); wall(SX, 84.5, SX + .5, 98.5);
  /* ----- kitchen at the back beside Monu, open to the hall: tall units and cooker on the back wall, worktop with the sink along Monu's wall under the big glass ----- */
  /* Z: where the worktop along Monu's wall starts, just behind the pair of windows there */
  { const y = v => FL + v, X = HR, FX = X - 2, BW = 98.5, F = BW - 2, Z = 92.95, n = SW > 9.5 ? 3 : 1, s = SX + .6, w = Math.min(3, SW - 3.2), g = s + w, k = g + (n > 1 ? 2.3 : 0), box = (x0, z0, x1, z1, h) => solids.push({ x0, y0: FL, z0, x1, y1: y(h), z1, roof: 0 });
    /* a row of shutters on a face: [first, last, floor, top], n of them; on = which way they look */
    const row = (alongX, at, on, s, e, y0, y1, n, mat = 'cab', pull = 1) => { const d = (e - s) / n, f = at + on * .08; for (let i = 0; i < n; i++) { const p = s + i * d + .015, q = s + (i + 1) * d - .015, put = (m, u, v, lo, hi, c, w, o = { grain: 0 }) => alongX ? trim(m, u, lo, Math.min(c, w), v, hi, Math.max(c, w), o) : trim(m, Math.min(c, w), lo, u, Math.max(c, w), hi, v, o);
      put(mat, p, q, y0, y1, at, f); if (pull) { const h = i % 2 ? p + .1 : q - .15, m = y0 < FL + 1 ? Math.min(y1 - .15, FL + 4.4) : y0 + 1.1; put('iron', h, h + .05, m - .9, m, f, f + on * .07); } } };
    const counter = (x0, z0, x1, z1) => { block('cab', x0, y(.3), z0, x1, y(2.85), z1, { detail: 1 }); box(x0, z0, x1, z1, 2.97); };
    counter(FX, Z, X, BW); counter(k, F, FX, BW); block('granite', FX + .15, FL, Z + .1, X, y(.3), BW, { detail: 1 }); block('granite', k, FL, F + .15, FX + .15, y(.3), BW, { detail: 1 });
    row(false, FX, -1, Z, F - .1, y(.32), y(2.8), 2); if (FX - k > .8) row(true, F, -1, k, FX - .1, y(.32), y(2.8), Math.max(1, Math.round((FX - k) / 1.6)));
    trim('granite', FX - .14, y(2.85), Z - .06, X, y(2.97), BW, { grain: 0 }); trim('granite', k, y(2.85), F - .14, FX - .14, y(2.97), BW, { grain: 0 });
    trim('splash', X - .04, y(2.97), Z, X, y(gap >= WIN_GAP ? 3.6 : 4.8), BW, { grain: 0 }); trim('splash', k, y(2.97), BW - .04, X - .04, y(4.8), BW, { grain: 0 });
    /* cooker and hood */
    const c = k + 1.4; trim('iron', c - 1.15, y(2.97), BW - 1.75, c + 1.15, y(3.0), BW - .35, { grain: 0 }); for (const u of [c - .6, c + .6]) for (const v of [BW - 1.4, BW - .75]) { trim('inox', u - .2, y(3.0), v - .025, u + .2, y(3.06), v + .025, { grain: 0 }); trim('inox', u - .025, y(3.0), v - .2, u + .025, y(3.06), v + .2, { grain: 0 }); }
    trim('inox', c - 1.2, y(5.3), BW - 1.6, c + 1.2, y(5.5), BW, { grain: 0 }); trim('inox', c - .6, y(5.5), BW - 1.1, c + .6, y(5.8), BW, { grain: 0 }); trim('inox', c - .4, y(5.8), BW - .85, c + .4, CE, BW, { grain: 0 }); solids.push({ x0: c - 1.2, y0: y(5.3), z0: BW - 1.6, x1: c + 1.2, y1: CE, z1: BW, roof: 0 });
    /* cupboards on the wall between the hood and Monu's wall */
    if (X - c > 2.4) { const a = c + 1.3; block('cab', a, y(4.8), BW - 1.1, X, y(7.6), BW, { detail: 1 }); row(true, BW - 1.1, -1, a, X, y(4.8), y(7.6), 2); trim('warm', a + .1, y(4.76), BW - .5, X - .1, y(4.8), BW - .42); solids.push({ x0: a, y0: y(4.8), z0: BW - 1.1, x1: X, y1: y(7.6), z1: BW, roof: 0 }); }
    /* sink and tap */
    { const m = 94.3; trim('inox', X - 1.75, y(2.97), m - 1.05, X - .45, y(2.985), m + 1.05, { grain: 0 }); trim('iron', X - 1.65, y(2.985), m - .95, X - .6, y(2.99), m + .95, { grain: 0 }); trim('inox', X - .36, y(2.97), m - .04, X - .28, y(4), m + .04, { grain: 0 }); trim('inox', X - 1, y(3.92), m - .04, X - .36, y(4), m + .04, { grain: 0 }); }
    /* tall units: fridge and a glass cupboard with a light in it */
    { if (n > 1) block('cab', g, FL, F + .9, k, y(8.5), BW, { detail: 1 }); block('cab', s, y(6.6), F, g, y(8.5), BW, { detail: 1 }); block('white', SX + .5, y(8.5), F, k, CE, BW); box(SX + .5, F, k, BW, 8.5); trim('cab', SX + .5, FL, F, s, y(8.5), F + .1, { grain: 0 }); trim('cab', g - .05, FL, F, g, y(6.6), BW, { grain: 0 }); if (n > 1) trim('cab', k - .06, y(2.6), F, k, y(8.2), F + .9, { grain: 0 });
      trim('cab', s, FL, F, s + .06, y(6.6), BW, { grain: 0 }); block('inox', s + .1, y(.12), F + .1, g - .05, y(6.55), BW, { detail: 1 }); trim('inox', s + .12, y(.15), F, g - .07, y(2.3), F + .1, { grain: 0 }); trim('inox', s + .12, y(2.34), F, g - .07, y(6.5), F + .1, { grain: 0 }); for (const [p, q] of [[1.2, 2.1], [2.7, 4.6]]) trim('iron', g - .32, y(p), F - .1, g - .26, y(q), F, { grain: 0 });
      row(true, F, -1, s, g, y(6.63), y(8.45), 2, 'cab', 0);
      if (n > 1) { trim('cab', g, FL, F, k, y(2.6), F + .9, { grain: 0 }); row(true, F, -1, g, k, y(.1), y(2.55), 2); trim('cab', g, y(8.2), F, k, y(8.5), F + .9, { grain: 0 }); for (const q of [4, 5.4, 6.8]) trim('teak', g + .06, y(q), F + .12, k - .06, y(q + .07), F + .9); trim('warm', g + .2, y(8.14), F + .3, k - .2, y(8.2), F + .4);
        const mid = (g + k) / 2; for (const [p, q] of [[g, mid], [mid, k]]) { trim('iron', p + .01, y(2.62), F - .06, p + .1, y(8.18), F + .02, { grain: 0 }); trim('iron', q - .1, y(2.62), F - .06, q - .01, y(8.18), F + .02, { grain: 0 }); trim('iron', p + .1, y(2.62), F - .06, q - .1, y(2.71), F + .02, { grain: 0 }); trim('iron', p + .1, y(8.09), F - .06, q - .1, y(8.18), F + .02, { grain: 0 }); trim('glass', p + .1, y(2.71), F - .03, q - .1, y(8.09), F - .015, { grain: 0 }); }
      } } }
  /* one step up along the lane and at the main door */
  block('stone', X0, B, P[1][1], XI, FL, P[2][0], { sides: 0 }); block('stone', MID - D / 2, B, Z0, MID + D / 2, FL, ZI, { sides: 0 });
  /* ----- verandah in front, after the photo: black tiles and steps, white square pillars with a black foot, wooden ceiling ----- */
  { const z0 = PO, low = 12.35, w = 1.1; panel('white', 1, [X0, 0, z0], [X1, B, Z0], [], { top: 'granite' }); floor('blacktile', X0, z0, X1, Z0); for (const [a, c, b, e] of [[X0 - .04, z0 - .05, X1 + .04, z0], [X0 - .04, z0, X0, Z0], [X1, z0, X1 + .04, Z0]]) trim('granite', a, FL - .22, c, b, FL + .004, e, { grain: 0 });
    const SW = D / 2 + 1; trim('granite', MID - SW, .5, z0 - .05, MID + SW, FL - .2, z0, { grain: 0 }); block('blacktile', MID - SW, 0, z0 - 2.2, MID + SW, .53, z0, { grain: 0 }); block('blacktile', MID - SW + .4, .53, z0 - 1.1, MID + SW - .4, .97, z0, { grain: 0 });
    /* four round white pillars with a black foot */
    for (const x of pillarsAt(cfg)) { const cx = x + w / 2, cz = z0 + .15 + w / 2, r = .58, H = low - FL;
      lathes.push({ mat: 'white', x: cx, z: cz, y0: FL, prof: [[r, 0], [r, H]] }, { mat: 'granite', x: cx, z: cz, y0: FL, prof: [[r + .07, 0], [r + .07, .42], [r - .02, .42]] });
      solids.push({ x0: cx - r, y0: FL, z0: cz - r, x1: cx + r, y1: low, z1: cz + r, roof: 0 }); }
    for (const [a, b] of [[X0, MID - D / 2], [MID + D / 2, X1]]) trim('granite', a, FL, Z0 - .04, b, FL + .42, Z0, { grain: 0 });
    block('white', X0, low, z0, X1, CE, z0 + 1.3); block('white', X0, low, z0 + 1.3, X0 + 1.3, CE, Z0); block('white', X1 - 1.3, low, z0 + 1.3, X1, CE, Z0);      // beams on the pillars
    block('granite', X0 + 1.3, low + .62, z0 + 1.3, X1 - 1.3, low + .7, Z0, { free: 1 }); const n = 13, d = (Z0 - z0 - 1.3) / n; for (let i = 0; i < n; i++) trim('teak', X0 + 1.3, low + .54, z0 + 1.3 + i * d + .02, X1 - 1.3, low + .62, z0 + 1.3 + i * d + d, { tint: i });
    for (const x of [-1, 0, 1].map(k => (X0 + X1) / 2 + k * Math.min(8, W / 2 - 3))) lamps.push([x, low + .53, PO + 4.35]); }
  /* washroom 1 behind the courtyard, one big room; its front wall runs on in one line with the back wall of the house */
  panel('plinth', 1, [-4.25, 0, 98.5], [X0, B, Z1], [], { top: 'granite' }); panel('plinth', 1, [-4.25, 0, Z1], [12.25, B, 108.75], [], { top: 'granite' }); floor('wash', -3.5, Z1, 12.2, 108.7);
  { const c = (X0 - 4.25) / 2, side = (X0 + 4.25) / 2 - 1.75, w = Math.min(U, side - 1.1), off = 1.6 + side / 2; wall(-4.25, 98.5, X0, Z1, [win(c - off, w, milk), leaf(c - 1.75, c + 1.75, 0, 10), win(c + off, w, milk)]); }      // door in the middle, a window on each side
  wall(-4.25, Z1, -3.5, 108.7);
  panel('white', 0, [12.2, B, Z1], [12.25, CE, 108.75], [], { free: 1 }); panel('white', 2, [-4.25, B, 108.7], [12.2, CE, 108.75], [], { free: 1 });

  /* ----- roofs: over the house, 4 ft over the lane (the later balcony), over the dining place, and the bridge from the stairs ----- */
  const slab = (x0, z0, x1, z1, open = []) => panel('white', 1, [x0, CE, z0], [x1, RT, z1], open, { ...up, top: 'roofwhite' });
  slab(X0, PO - .5, X1, ZR); slab(X0, ZR, X1, Z1, SKY); if (balcony) slab(XB, ZR, X0, BZ); if (covered) slab(-4.5, BACK, X0, 98.75); slab(-4.5, 98.75, X0, Z1); slab(-4.5, Z1, 12.25, 108.75); slab(-5.2, 104.75, -4.5, 108.75);
  const edge = (x0, z0, x1, z1) => block('iron', x0, CE - .12, z0, x1, RT + .1, z1, { ...up, free: 1, thin: 1 });      // slim black metal edge, as in the photo of the covered lane
  if (balcony) { edge(XB - .15, ZR - .15, XB, covered ? 77 : 98.6); edge(XB, ZR - .15, X0 - .15, ZR); } else edge(X0 - .15, ZR, X0, covered ? 77 : 98.6);
  if (!covered) edge(-4.65, 98.6, XB, 98.75); edge(X0 - .15, PO - .5, X0, ZR); edge(X0 - .15, PO - .65, X1 + .15, PO - .5); edge(X1, PO - .5, X1 + .15, Z1); edge(-4.65, 98.75, -4.5, 104.6); edge(-5.2, 104.6, -4.5, 104.75);

  /* ----- our own walls, faced on our side: grey stone blocks along the lane, long red bricks round the courtyard ----- */
  panel('blockwall', 0, [.75, G - .3, 34.3], [.83, 12.85, 77], [], { free: 1, grain: 0 });
  const gate = [.8, X0 - .05, B - .5, G + 10.3];
  panel('blockwall', 2, [.75, 0, 77], [X0, CE, 77.4], [[gate[0], gate[1], 0, gate[3]]], { grain: 0 }); panel('redbrick', 2, [.75, 0, 77.4], [X0, CE, YARD], [[gate[0], gate[1], 0, gate[3]]], { grain: 0 });
  fit(true, .75, 77, X0, YARD, gate[0], gate[1], G, gate[3], 'main', { into: -1 });      // opens towards the lane, so it does not swing across the doors in the courtyard
  const mass = (x0, z0, x1, z1, y, y0 = 0) => block('white', x0, y0, z0, x1, y, z1, { coarse: 2.5 });
  const BX = covered ? -4.25 : -4.1, BI = covered ? -4.5 : -4.1;      // end of the high back wall and of its bricks: with the roof on they end in the wall beside the stairs, as one flat face
  mass(-18.5, 77, .75, 77.7, 15); mass(-18.5, 77.7, -17.8, 98.3, 15); mass(-18.5, 98.3, -17.8, 109.5, HIGH); mass(-17.8, 108.8, BX, 109.5, HIGH); mass(BX, 108.8, 12.25, 109.5, 15);
  panel('redbrick', 2, [-17.8, G - .3, 77.7], [.75, 15, YARD], [], { free: 1, grain: 0 }); panel('redbrick', 0, [-17.8, G - .3, YARD], [-17.75, 15, 98.3], [], { free: 1, grain: 0 }); panel('redbrick', 0, [-17.8, G - .3, 98.3], [-17.75, HIGH, 108.8], [], { free: 1, grain: 0 }); panel('redbrick', 2, [-17.75, G - .3, 108.75], [BI, HIGH, 108.8], [], { free: 1, grain: 0 });
  for (const [a, c, b, e, y] of [[-18.56, 76.94, .81, 77.81, 15], [-18.56, 77.81, -17.69, 98.24, 15], [-18.56, 98.24, -17.69, 109.56, HIGH], [-17.69, 108.69, BX + .06, 109.56, HIGH], [BX + .06, 108.69, 12.25, 109.56, 15], [.75, 76.94, XB, 77.81, CE]].filter(w => !covered || w[4] === HIGH || w[0] === BX + .06)) block('plinth', a, y, c, b, y + .16, e, { free: 1, thin: 1, coarse: 3 });

  /* ----- L-shaped stairs of 23 steps, 6.8 inches each, in the far corner: up along Golu's wall, turn, on along the back wall and onto the roof of the
     dining place, which is level with the roof of the house. Open teak steps on black steel; the lowest step is a stone block ----- */
  const N = 23, r = (RT - G) / N, go = .95, TX = -13.75, S1 = 104.75, S0 = S1 - 12 * go, XE = TX + 9 * go, ZB = 108.75, th = .17, y = i => G + r * i, step = { detail: 1, grain: 1, nose: 1 };
  block('stone', -17.75, G, S0 - 1.55, -13.2, y(1), S0 + go, { coarse: 2 });
  for (let i = 1; i < 12; i++) block('teak', -17.6, y(i + 1) - th, S0 + go * i, TX - .1, y(i + 1), S0 + go * (i + 1) + .06, step);
  block('teak', -17.7, y(13) - th, S1, TX, y(13), ZB - .05, { detail: 1, grain: 1 });
  for (let j = 0; j < 9; j++) block('teak', TX + j * go, y(14 + j) - th, S1 + .1, TX + (j + 1) * go + .06, y(14 + j), ZB - .15, step);
  const beam = (a, b, w = .17, h = .62) => loose.push({ mat: 'iron', bar: [a, b, w, h] }), post = (x, z, y0, y1, w = .2) => block('iron', x - w / 2, y0, z - w / 2, x + w / 2, y1, z + w / 2, { detail: 1, grain: 0 });
  for (const x of [-17.2, -14.3]) beam([x, y(1) + .02, S0 + 1.1], [x, y(13) - th - .33, S1 - .1]); for (const z of [ZB - .55, S1 + .6]) beam([TX - .3, y(13) - th - .33, z], [XE, y(23) - .52, z]);
  for (const [a, b] of [[[-17.6, y(13) - th - .31, S1 + .1], [TX, y(13) - th - .31, S1 + .1]], [[TX - .1, y(13) - th - .31, ZB - .1], [TX - .1, y(13) - th - .31, S1]], [[-17.6, y(13) - th - .31, ZB - .7], [TX, y(13) - th - .31, ZB - .7]]]) beam(a, b, .15, .6);
  /* railing: thin black uprights, teak handrail. Seen from the courtyard it follows the steps on the open side */
  const H = 3, hand = (a, b) => loose.push({ mat: 'teak', bar: [a, b, .2, .13] }), bal = (x, z, y0, y1) => trim('iron', x - .028, y0, z - .028, x + .028, y1, z + .028, { upright: 1, grain: 0 });
  const stop = (x0, y0, z0, x1, y1, z1, roof = 0) => solids.push({ x0, y0, z0, x1, y1, z1, roof, pane: 1 });
  { const x = TX - .22, f = z => y(1) + (z - S0) / go * r; for (let z = S0 + .15; z < S1 - .1; z += .32) bal(x, z, f(z) - .1, f(z) + H - .05); hand([x, f(S0 - .2) + H, S0 - .2], [x, f(S1) + H, S1 + .05]); post(x, S0 + .05, y(1), f(S0) + H, .11); for (let i = 0; i < 12; i++) stop(TX - .3, y(i + 1) - .8, S0 + go * i, TX - .1, y(i + 1) + 6, S0 + go * (i + 1)); }
  { const z = S1 + .2, f = x => y(13) + r + (x - TX) / go * r; for (let x = TX + .15; x < XE - .05; x += .32) bal(x, z, f(x) - .2, f(x) + H - .05); hand([TX - .28, y(13) + H + .35, z], [XE, y(23) + H, z]); hand([TX - .22, f(TX) - r + H - .05, S1 - .05], [TX - .22, y(13) + H + .35, S1 + .3]); post(TX - .2, S1 + .2, G, y(13) + H + .3, .16); for (let j = 0; j < 9; j++) stop(TX + j * go, y(14 + j) - .8, S1 + .1, TX + (j + 1) * go, y(14 + j) + 6, S1 + .3); }
  /* level railing on the bridge and along the balcony */
  const rail = (x0, z0, x1, z1) => { const ax = x1 - x0 > z1 - z0, L = ax ? x1 - x0 : z1 - z0, q = { ...up, grain: 0 }, n = Math.round(L / .36), m = Math.max(1, Math.round(L / 5)); for (let i = 1; i < n; i++) { const t = L * i / n, x = ax ? x0 + t : x0, z = ax ? z0 : z0 + t; trim('iron', x - .024, RT + .1, z - .024, x + .024, RT + H - .05, z + .024, q); }
    for (let i = 0; i <= m; i++) { const t = L * i / m, x = ax ? x0 + t : x0, z = ax ? z0 : z0 + t; trim('iron', x - .065, RT, z - .065, x + .065, RT + H, z + .065, q); } const w = .09; ax ? trim('teak', x0, RT + H, z0 - w, x1, RT + H + .12, z0 + w, up) : trim('teak', x0 - w, RT + H, z0, x0 + w, RT + H + .12, z1, up);
    stop(Math.min(x0, x1) - .1, RT - .4, Math.min(z0, z1) - .1, Math.max(x0, x1) + .1, RT + H + .12, Math.max(z0, z1) + .1, 1); };
  rail(-5.2, S1 + .2, covered ? -4.5 : -4.4, S1 + .2); if (balcony) { const x = XB + .15; rail(x, ZR + .15, x, covered ? 76.9 : 98.55); rail(x, ZR + .15, X0, ZR + .15); }
  /* low white wall round the roof, an open iron railing towards Monu so the light comes in; open where the bridge and the balcony meet it */
  rail(X0 + .15, PO - .35, X1 - .2, PO - .35); rail(X1 - .2, PO - .35, X1 - .2, ZR + .35); rail(X0 + .15, PO - .35, X0 + .15, ZR + .15);      // the terrace runs out over the verandah: railing on the outermost edge
  rail(X1 - .2, ZR + .35, X1 - .2, Z1 - .4); guard(12.25, Z1 - .4, X1, Z1); if (covered) { if (!balcony) guard(X0, ZR + .35, X0 + .4, 77); } else { if (balcony) guard(-4.4, 98.85, XB, 99.25); else { guard(X0, ZR + .35, X0 + .4, 98.75); guard(-4.4, 98.85, Math.min(X0, 11.8), 99.25); } guard(-4.4, 99.25, -4, S1 + .3); } guard(-4, 108.35, 12.2, 108.75); guard(balcony && XB > 9 ? 12.05 : 11.8, Z1 - .4, 12.25, 108.35);

  /* a skylight: a white kerb, a black rim, and sashes on top that swing open (drawn in rooms3d.js, so they can move) */
  const kerb = (x0, x1, z0, z1, top) => { const y = top + .8;
    for (const [a, c, b, e] of [[x0 - .25, z0 - .25, x1 + .25, z0], [x0 - .25, z1, x1 + .25, z1 + .25], [x0 - .25, z0, x0, z1], [x1, z0, x1 + .25, z1]]) block('white', a, top, c, b, y, e, up);
    lids.push({ x0, x1, z0, z1, y, bars: Math.max(1, Math.round((z1 - z0) / 6)) });      // one sash for the whole skylight, with glazing bars across it
    solids.push({ x0, y0: top - .5, z0, x1, y1: y + 6, z1, roof: 1, pane: 1 }); };      // nobody walks on it

  /* ----- glass over the stairs: one big sheet from Golu's wall to the dining roof, black steel with teak slats under it, so the sun draws stripes on the
     brick. It rests on the two high walls and the dining roof, so no post stands in the courtyard; the rest of the courtyard has no roof ----- */
  const gx = covered ? -4.5 : -4.3, ge = covered ? gx : gx + .12, gz = 98.9, k = { ...up, detail: 1, grain: 0 };
  trim('skyglass', -17.7, HIGH - .06, gz, gx, HIGH, 108.7, { ...up, grain: 0 }); for (let i = 1; i < 15; i++) { const x = -17.7 + (gx + 17.7) * i / 15; block('teak', x - .07, HIGH - .62, gz, x + .07, HIGH - .08, 108.7, { ...up, detail: 1, grain: 1, free: 1 }); }
  /* with the roof over the courtyard the glass lies on the white wall beside the stairs; without it a steel beam and a post carry that side */
  for (const [a, c, b, e] of [[-17.75, gz - .12, ge, gz + .12], ...(covered ? [] : [[gx - .12, gz + .12, gx + .12, 108.75]]), [-17.75, 103.7, covered ? gx : gx - .12, 103.9]]) block('iron', a, HIGH - .85, c, b, c === 103.7 ? HIGH - .62 : HIGH + .04, e, { ...k, free: 1 });
  if (!covered) block('iron', gx - .12, RT + 3.12, gz + .1, gx + .12, HIGH - .85, gz + .34, k);
  else { block('white', gx, HIGH - .5, 98.78, gx + .25, HIGH, 108.8, up); block('plinth', gx - .06, HIGH, 98.78, gx + .31, HIGH + .16, 108.69, { ...up, free: 1, thin: 1, coarse: 3 }); }

  /* ----- the glass in the roof: single sheets in a low black steel rim, and they carry your weight ----- */
  for (const [x0, x1, z0, z1] of SKY) kerb(x0, x1, z0, z1, RT);

  /* ----- roof over the back courtyard (a tick): a plain white box on our own walls, as high as the glass over the stairs. Three skylights, and one
     long window high up on each side, every one a single clear sheet in a thin black frame ----- */
  if (covered) { const T0 = HIGH - .5, XW = -18.5, XS = -4.5, sw = 5, sg = (X0 + 17.75 - 3 * sw) / 4, q = { ...up, grain: 0 }, Y0 = 17.4, Y1 = 21.4;
    const holes = [0, 1, 2].map(i => -17.75 + sg + i * (sw + sg)).map(x => [x, x + sw, 80, BACK - 2]);
    panel('white', 1, [XW, T0, 77], [X0 + .4, HIGH, BACK + .25], holes, { ...up, top: 'roofwhite' }); panel('white', 1, [XW, T0, BACK + .25], [XS + .25, HIGH, 98.78], [], { ...up, top: 'roofwhite' });
    for (const [x0, x1, z0, z1] of holes) kerb(x0, x1, z0, z1, HIGH);
    /* a wall from y0 up to the roof with one window [s, e]; ax = 2: it runs along x, ax = 0: along z */
    const high = (ax, at, th, a0, a1, y0, win, more = []) => { const lo = [0, y0, 0], hi = [0, T0, 0], u = ax ? 0 : 2; lo[ax] = at; hi[ax] = at + th; lo[u] = a0; hi[u] = a1; panel('white', ax, lo, hi, [...(win ? [[...win, Y0, Y1]] : []), ...more], up);
      if (win) { const [s, e] = win, m = at + th / 2, p = (mat, a, b, y, Y, k) => ax ? trim(mat, a, y, m - k, b, Y, m + k, q) : trim(mat, m - k, y, a, m + k, Y, b, q); p('skyglass', s + .1, e - .1, Y0 + .1, Y1 - .1, .02); p('iron', s, e, Y0, Y0 + .1, .08); p('iron', s, e, Y1 - .1, Y1, .08); p('iron', s, s + .1, Y0 + .1, Y1 - .1, .08); p('iron', e - .1, e, Y0 + .1, Y1 - .1, .08); } };
    high(0, XW, .75, YARD, 98.3, 15, [80, BACK - 2]);                              // Golu's side
    high(2, 77, .75, XW, .75, 15, [-16, -1.5]);                                    // front, over the wall behind Nikhil's house
    high(2, 77, .75, .75, X0, CE);                                                 // over the big gate; the balcony stops against it
    high(0, X0, .4, 77, BACK + .25, RT, [80, BACK - 2]);                           // towards the roof of the house
    high(2, BACK, .25, XS + .25, X0, RT, [-2.5, X0 - 2]);                          // back, towards the terrace
    { const s = S1 + .5, e = ZB - .55; high(0, XS, .25, BACK, ZB + .05, RT, null, [[s, e, RT, RT + 7]]); fit(false, XS, BACK, XS + .25, ZB, s, e, RT, RT + 7, 'door', { into: 1, hinge: 1, roof: 1 }); }      // beside the stairs, with the door to the terrace
    for (const x of [-17.75 + sg + sw + sg / 2, -17.75 + 2 * (sg + sw) + sg / 2]) for (const z of [82, 87, BACK - 4]) lamps.push([x, T0 - .01, z, 1]);
  }

  /* ----- planting bed under the upper stairs, and round the tree ----- */
  block('granite', -13, G, 106.3, -4.5, G + .55, 106.5, { detail: 1 }); block('granite', -13, G, 106.5, -12.8, G + .55, ZB, { detail: 1 }); block('granite', -4.7, G, 106.5, -4.5, G + .55, ZB, { detail: 1 }); solids.push({ x0: -13, y0: G, z0: 106.3, x1: -4.5, y1: 8.2, z1: ZB, roof: 0, pane: 1 });

  /* ----- lights: small round ones in the ceilings, lanterns on the stone wall ----- */
  if (balcony) for (let z = ZR + 3.5; z < BZ - .75; z += 4.6) lamps.push([X0 - OV / 2, CE - .01, z]);
  { const at = (x, ...zs) => { for (const z of zs) lamps.push([x, CE - .01, z]); }; for (const k of [.27, .73]) at(XI + hall * k, 57, 63, 69, 75, 81);
    at(HR - SW / 2, 57.5, 64.5); at(HR - SW + 3.5, 72.25, 80, 88, 93.5); at(MID, 87.8, 93); at(8.3, 104); at(.4, 104); }
  for (const z of [47, 57.6, 67.3]) { trim('iron', .83, 6.1, z - .22, 1.16, 6.2, z + .22, { grain: 0 }); trim('iron', .83, 7.4, z - .22, 1.16, 7.5, z + .22, { grain: 0 }); trim('warm', .86, 6.2, z - .17, 1.11, 7.4, z + .17, { grain: 0 }); for (const q of [-.2, .16]) trim('iron', 1.1, 6.2, z + q, 1.14, 7.4, z + q + .04, { grain: 0 }); }
  for (let z = 37; z < 77; z += 5.2) trim('warm', .98, G - .02, z - .13, 1.2, G, z + .13, { grain: 0 });

  /* things around the house that block or throw light, only for the light calculation */
  const env = [[0, 34.3, .75, 77, 12.85], [38.25, 34, 39, 99.25, 7], [12.25, 99.25, 13, 108.75, 15], [13, 99.25, 39, 100, 15], [-20, 36, -.3, 76.5, 12.5], [14, 101, 45, 130, 12], [-45, 78, -19, 112, 12]];
  const ground = [[-60, -60, 90, 0, 'land'], [13.4, 0, 39, 33, 'land'], [.75, 0, 2.9, 33, 'land'], ...(E < 13 ? [[E + .3, 23, 13.4, 33, 'land']] : []), [E + .3, 33, 38.25, PO, 'land'], ...(X1 > 38.2 ? [] : [[X1, PO, 38.25, ZF, 'land'], [X1, ZF, 38.25, 99.25, 'pave']]), [39, 0, 90, 99, 'land']];
  const cast = [...env.map(([x0, z0, x1, z1, h, mat = 'outside']) => ({ lo: [x0, 0, z0], hi: [x1, h, z1], mat })), ...ground.map(([x0, z0, x1, z1, mat]) => ({ lo: [x0, -1, z0], hi: [x1, .02, z1], mat, flat: 1 }))];
  return { panels, boxes, solids, loose, doors, lathes, lamps, cast, tris, dots, UV, lids };
}
