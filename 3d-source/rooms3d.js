/* Puts the house on the screen: materials, stored daylight, doors that open by themselves. Sizes live in house.js. */
import { makeFloors } from './floors.js'; import { furnish } from './furnish.js'; import { furnitureSolids } from './fitout.js'; import { houseMeshes } from './housemesh.js'; import { FL, AXIS, ROW, TREE, START, plan } from './house.js'; import { bakeData } from './bakedata.js'; import { relight } from './relight.js';
import lightOne from './tex/light.bin'; import nightOne from './tex/night.bin'; import { LIGHT } from './daytime.js'; import teakURL from './tex/teak.webp'; import graniteURL from './tex/granite.webp';

export function buildRooms({ T, R, load, paint, parent, roof }) {
  const tex = (url, w, h, color = true) => { const t = load(url, color); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / w, 1 / h); return t; };
  const teak = tex(teakURL, 3.3, 3.3), stone = tex(graniteURL, 5, 5), M = {}, add = (n, o) => { const m = new T.MeshStandardMaterial({ roughness: .9, shadowSide: T.DoubleSide, ...o }); M[n] = m; return m; };
  add('white', { color: '#fbfaf6', roughness: .92 }); add('roofwhite', { color: '#dcdad3', roughness: .95 }); add('frame', { color: '#f3f3f0', roughness: .45 });
  add('teak', { map: teak, color: '#e2b98f', roughness: .46 });
  add('dark', { color: '#3a3b3c', roughness: .3 }); add('oxide', { color: '#3a3b3c', roughness: .3 });
  add('stone', { map: stone, color: '#6f7070', roughness: .5 }); add('granite', { color: '#1b1c1d', roughness: .28 }); add('plinth', { color: '#7d7e7c', roughness: .8 });
  add('wash', { color: '#c9cbc8', roughness: .35 }); add('steel', { color: '#c8cacb', roughness: .28, metalness: .9 }); add('alu', { color: '#d3d8db', roughness: .42, metalness: .3 }); add('iron', { color: '#1c1c1d', roughness: .5, metalness: .4 }); add('brass', { color: '#b98d45', roughness: .35, metalness: .75 });
  add('lamp', { color: '#fff', emissive: '#fff4dc', emissiveIntensity: .9 });
  add('tile', { color: '#b4633f', roughness: .85 }); add('glass', { color: '#cfe0e2', roughness: .04, metalness: 0, transparent: true, opacity: .2, depthWrite: false }); add('skyglass', { color: '#dfe8e8', roughness: .7, metalness: 0, transparent: true, opacity: .93, depthWrite: false }); add('cab', { color: '#a19685', roughness: .5 }); add('inox', { color: '#bcbfbf', roughness: .42, metalness: 0 }); add('splash', { color: '#e6e1d6', roughness: .22 }); add('milk', { color: '#eef2f1', roughness: .5, transparent: true, opacity: .93 });
  /* painted by the program: long dark slabs, grey stone blocks, long red bricks, the zigzag floor, pebbles */
  const wrap = (m, w, h, o = {}) => { m.map.repeat.set(1 / w, 1 / h); m.map.anisotropy = 8; m.shadowSide = T.DoubleSide; Object.assign(m, o); return m; }, grit = (g, p, n, a, b) => { for (let i = 0; i < n; i++) { const v = R(0, 1) < .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${R(a, b)})`; const s = R(1, 3.5); g.fillRect(R(0, p), R(0, p), s, s); } };
  const stain = (g, p, n, a) => { for (let i = 0; i < n; i++) { const x = R(0, p), y = R(0, p), r = R(p * .04, p * .16), v = R(0, 1) < .5 ? 255 : 0; for (const X of [x - p, x, x + p]) for (const Y of [y - p, y, y + p]) { const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(${v},${v},${v},${a})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(X - r, Y - r, 2 * r, 2 * r); } } };
  M.slab = wrap(paint(1024, 12, 12, (g, p) => { g.fillStyle = '#23262a'; g.fillRect(0, 0, p, p); const rows = 7, h = p / rows; for (let r = 0; r < rows; r++) { const n = 2 + r % 2, off = (r * .37 % 1) * p / n; for (let i = 0; i < n; i++) { const v = R(-7, 9), x = i * p / n + off, w = p / n; g.fillStyle = `rgb(${66 + v | 0},${71 + v | 0},${77 + v | 0})`; for (const X of [x, x - p]) g.fillRect(X + 1.5, r * h + 1.5, w - 3, h - 3); } } stain(g, p, 26, .05); grit(g, p, 16000, .02, .07); }), 12, 12, { roughness: .42 });
  M.front = M.slab.clone();
  M.blacktile = wrap(paint(1024, 8, 8, (g, p) => { g.fillStyle = '#0e0f11'; g.fillRect(0, 0, p, p); for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { const v = R(-3, 4); g.fillStyle = `rgb(${36 + v | 0},${38 + v | 0},${42 + v | 0})`; g.fillRect(k * p / 2 + 1.5, r * p / 4 + 1.5, p / 2 - 3, p / 4 - 3); } stain(g, p, 14, .03); grit(g, p, 9000, .01, .04); }), 8, 8, { roughness: .24 });
  M.blockwall = wrap(paint(1024, 8, 8, (g, p) => { g.fillStyle = '#a09d95'; g.fillRect(0, 0, p, p); const rows = 8, h = p / rows; for (let r = 0; r < rows; r++) { const n = 4 - r % 2, off = (r * .41 % 1) * p / n; for (let i = 0; i < n; i++) { const v = R(-9, 9), x = i * p / n + off; g.fillStyle = `rgb(${206 + v | 0},${203 + v | 0},${195 + v | 0})`; for (const X of [x, x - p]) g.fillRect(X + 1.5, r * h + 1.5, p / n - 3, h - 3); } } stain(g, p, 40, .06); grit(g, p, 22000, .03, .1); }), 8, 8, { roughness: .9 });
  M.blockwall.bumpMap = M.blockwall.map; M.blockwall.bumpScale = 1.2;
  M.redbrick = wrap(paint(1024, 5.6, 5.6, (g, p) => { g.fillStyle = '#a5907a'; g.fillRect(0, 0, p, p); const cols = 5, rows = 22, w = p / cols, h = p / rows; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const v = R(-16, 16), d = R(0, 1) < .12 ? -26 : 0; g.fillStyle = `rgb(${158 + v + d | 0},${94 + v * .8 + d * .7 | 0},${74 + v * .7 + d * .6 | 0})`; g.fillRect(k * w + 3.5, r * h + 3.5, w - 7, h - 7); } grit(g, p, 16000, .03, .09); }), 5.6, 5.6, { roughness: .92 });
  M.redbrick.bumpMap = M.redbrick.map; M.redbrick.bumpScale = 2;
  M.chev = wrap(paint(1024, 11, 11, (g, p) => { const n = 8, u = p / n; for (let r = -2; r < n + 1; r++) for (let k = 0; k < n; k++) { const up = k % 2, y = r * u, light = (r + 8) % 2; for (const half of [0, 1]) { const v = R(-5, 5), b = light ? 196 : 58, a = up ? u : 0, c = up ? 0 : u, m = (a + c) / 2, x = (k + half / 2) * u, l = half ? m : a, q = half ? c : m; g.fillStyle = `rgb(${b + v | 0},${b + v + (light ? -1 : 3) | 0},${b + v + (light ? -6 : 7) | 0})`; g.beginPath(); g.moveTo(x, y + l); g.lineTo(x + u / 2, y + q); g.lineTo(x + u / 2, y + q + u); g.lineTo(x, y + l + u); g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,22,24,.7)'; g.lineWidth = 2; g.stroke(); } } grit(g, p, 14000, .02, .07); }), 11, 11, { roughness: .4 }); M.chev.map.offset.set(-(TREE[0] - 5.5) / 11, -(TREE[1] - 5.5) / 11);
  M.gravel = wrap(paint(512, 2, 2, (g, p) => { g.fillStyle = '#55534e'; g.fillRect(0, 0, p, p); for (let i = 0; i < 2600; i++) { const v = R(120, 225); g.fillStyle = `rgb(${v | 0},${v - 3 | 0},${v - 10 | 0})`; g.beginPath(); g.ellipse(R(0, p), R(0, p), R(5, 11), R(4, 7), R(0, 3), 0, 7); g.fill(); } }), 2, 2);
  /* for the furniture */
  const around = (g, p, fn) => { for (const x of [-p, 0, p]) for (const y of [-p, 0, p]) { g.save(); g.translate(x, y); fn(); g.restore(); } };
  const cloth = (base, size, ft, draw, o) => wrap(paint(size, ft, ft, (g, p) => { g.fillStyle = base; g.fillRect(0, 0, p, p); draw(g, p); grit(g, p, p * 14, .03, .1); }), ft, ft, o);
  M.rug = cloth('#c9bda4', 512, 3, (g, p) => { g.strokeStyle = '#efe8d8'; g.lineWidth = 9; const u = p / 4; for (let i = -1; i <= 4; i++) for (let k = -1; k <= 4; k++) { const x = i * u + (k % 2) * u / 2, y = k * u; g.strokeRect(x + u * .2, y + u * .2, u * .6, u * .6); g.beginPath(); g.moveTo(x + u * .8, y + u * .5); g.lineTo(x + u * 1.2, y + u * .5); g.stroke(); } }, { roughness: 1 });
  M.floral = cloth('#9aa085', 512, 2.2, (g, p) => { for (let i = 0; i < 90; i++) { const x = R(0, p), y = R(0, p), r = R(8, 20), c = i % 2 ? '#e3d9bd' : '#6f7758'; around(g, p, () => { g.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k * 1.256 + i; g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .8, r * .42, a, 0, 6.3); g.fill(); } }); } }, { roughness: .95 });
  for (let n = 0; n < 3; n++) { M['art' + n] = wrap(paint(512, 1, 1, (g, p) => { const q = g.createLinearGradient(0, 0, 0, p); q.addColorStop(0, '#f4efe4'); q.addColorStop(1, ['#d6ae6e', '#cf9f68', '#dcc595'][n]); g.fillStyle = q; g.fillRect(0, 0, p, p); g.lineCap = 'round';
    for (let i = 0; i < 4 + n; i++) { const x = p * (.2 + .6 * (i + R(0, .7)) / (4 + n)), h = p * R(.45, .8), tx = x + R(-50, 50), ty = p - h; g.strokeStyle = '#6e4c28'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, p); g.quadraticCurveTo(x + R(-25, 25), p - h / 2, tx, ty); g.stroke();
      if (n === 2) { g.strokeStyle = '#a8824e'; g.lineWidth = 12; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + R(-6, 6), ty + 46); g.stroke(); } else for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, r = R(20, 42); g.strokeStyle = '#6e4c28'; g.lineWidth = 3; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + Math.cos(a) * r, ty + Math.sin(a) * r * .7); g.stroke(); g.fillStyle = n ? '#fbf7ee' : '#b98f52'; g.beginPath(); g.arc(tx + Math.cos(a) * r, ty + Math.sin(a) * r * .7, n ? 8 : 4.5, 0, 6.3); g.fill(); } } }), 1, 1, { roughness: .8 }); M['art' + n].map.repeat.set(1, 1); }
  add('mirror', { color: '#dfe3e3', roughness: .03, metalness: 1 });
  add('warm', { color: '#ffe2ae', emissive: '#ffb95e', emissiveIntensity: 1.1 });
  const SHINY = ['mirror', 'splash', 'dark', 'oxide', 'granite', 'stone', 'wash', 'teak', 'steel', 'alu', 'brass', 'glass', 'skyglass', 'frame', 'iron', 'slab', 'front', 'chev', 'blacktile'];

  /* the stored light replaces the flat sky light of the scene; sun and shadows stay live */
  const bake = sh => { Object.assign(sh.uniforms, { uDay: LIGHT.day, uNight: LIGHT.night, uMoved: LIGHT.moved });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 bake; attribute vec4 night; attribute float shade; varying vec3 vLamp; varying float vSun; varying vec3 vBake; varying float vShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vBake = bake.rgb * bake.rgb * 2.; vLamp = night.rgb * night.rgb * 2.; vSun = bake.a; vShade = shade;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDay; uniform float uNight; uniform float uMoved; varying vec3 vLamp; varying float vSun; varying vec3 vBake; varying float vShade;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vShade;')
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace(/vec3 irradiance = getAmbientLightIrradiance\([^;]*;/, 'vec3 irradiance = vBake * uDay + vLamp * uNight;').replace(/irradiance \+= getHemisphereLightIrradiance\([^;]*;/, '').replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= mix(smoothstep(0., .6, vSun), 1., uMoved);'))
      .replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', '').replace('radiance += iblRadiance;', 'radiance += iblRadiance * smoothstep(0., .3, max(vBake.g * uDay.g, vLamp.g * uNight));')); };
  for (const m of Object.values(M)) { m.onBeforeCompile = bake; m.customProgramCacheKey = () => 'house'; }
  M.white.onBeforeCompile = sh => { bake(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = position; vFace = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vFace;').replace('#include <color_fragment>', `#include <color_fragment>
      if (abs(vFace.y) < .5) { if (abs(vFace.x) > .5) diffuseColor.rgb *= vec3(.83, .81, .76);
        if (vAt.y > 1.38 && vAt.y < 1.8) diffuseColor.rgb *= .42; else if (vAt.y > 13.28 && vAt.y < 13.5) diffuseColor.rgb *= .68; }`); };
  M.white.customProgramCacheKey = () => 'house-wall';

  /* the house in one size (see plan in house.js), with its stored or freshly worked out light */
  const make = (cfg, { H, sets }, light, lamps) => { const here = new T.Group(), above = new T.Group(); const doors = H.doors.map(d => { const g = new T.Group(); g.position.set(...d.pivot); (d.roof ? above : here).add(g); return { ...d, g, now: 0, sign: d.side * (d.alongX ? -d.turn : d.turn) }; }); let at = 0;
  for (const s of sets) { const n = s.pos.length / 3, [name, door] = s.key.split('@'), top = name.endsWith('^'), mat = M[name.replace('^', '')], g = new T.BufferGeometry(); if (!mat) throw new Error('no material called ' + name);
    g.setAttribute('position', new T.Float32BufferAttribute(s.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.nrm, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(s.uv, 2)); g.setAttribute('shade', new T.Float32BufferAttribute(s.shade, 1));
    g.setAttribute('bake', new T.BufferAttribute(light.slice(at * 4, (at + n) * 4), 4, true)); g.setAttribute('night', new T.BufferAttribute(lamps.slice(at * 4, (at + n) * 4), 4, true)); at += n; g.setIndex(s.idx); const m = new T.Mesh(g, mat); if (name === 'front') m.userData.tile = mat; m.receiveShadow = true; m.castShadow = !['glass', 'skyglass', 'milk', 'lamp', 'brass', 'warm'].includes(name.replace('^', '')) && !mat.transparent; m.raycast = () => {};
    if (mat.transparent) m.renderOrder = 2; if (door) { g.translate(...doors[door].pivot.map(x => -x)); doors[door].g.add(m); } else (top ? above : here).add(m); }
  /* skylight sashes: hinged on their left edge, lit like open air (bake 180), so they follow the time of day */
  const lit = g => { const n = g.attributes.position.count, b = new Uint8Array(n * 4).fill(180); for (let i = 3; i < n * 4; i += 4) b[i] = 255; g.setAttribute('bake', new T.BufferAttribute(b, 4, true)); g.setAttribute('night', new T.BufferAttribute(new Uint8Array(n * 4), 4, true)); g.setAttribute('shade', new T.BufferAttribute(new Float32Array(n).fill(1), 1)); return g; };
  const lids = (H.lids || []).map(l => { const g = new T.Group(), w = l.x1 - l.x0, d = l.z1 - l.z0; g.position.set(l.x0, l.y, l.z0);
    const add = (mat, x, y, z, a, b, c) => { const m = new T.Mesh(lit(new T.BoxGeometry(a, b, c)), M[mat]); m.position.set(x, y, z); m.raycast = () => {}; m.castShadow = false; if (M[mat].transparent) m.renderOrder = 2; g.add(m); };
    add('skyglass', w / 2, .08, d / 2, w - .2, .06, d - .2); for (const z of [.07, d - .07]) add('iron', w / 2, .08, z, w, .16, .14); for (const x of [.07, w - .07]) add('iron', x, .08, d / 2, .14, .16, d - .28); for (let k = 1; k < l.bars; k++) add('iron', w / 2, .08, d * k / l.bars, w - .28, .14, .1);
    above.add(g);
    /* two support rods (gas struts) that carry the open sash: a steel sleeve on the kerb and a thinner rod out of it */
    const rods = [-.08, d + .08].map(z => { const foot = new T.Mesh(lit(new T.BoxGeometry(.34, .08, .18)), M.iron); foot.position.set(l.x0 + w * .72, l.y + .04, l.z0 + z); foot.raycast = () => {}; foot.castShadow = false; above.add(foot); const tube = r => { const m = new T.Mesh(lit(new T.CylinderGeometry(r, r, 1, 8)), M.iron); m.raycast = () => {}; m.castShadow = false; m.visible = false; above.add(m); return m; }; return { z: l.z0 + z, sleeve: tube(.09), rod: tube(.045) }; });
    const set = a => { g.rotation.z = a; const s = w * .72, bx = l.x0 + s, ex = l.x0 + s * Math.cos(a), ey = l.y + s * Math.sin(a), dx = ex - bx, dy = ey - l.y, L = Math.hypot(dx, dy), turn = Math.atan2(-dx, dy);
      for (const r of rods) for (const [m, from, to] of [[r.sleeve, 0, .55], [r.rod, .4, 1]]) { m.visible = a > .02; m.scale.y = Math.max(.01, L * (to - from)); m.position.set(bx + dx * (from + to) / 2, l.y + dy * (from + to) / 2, r.z); m.rotation.z = turn; } };
    return { ...l, g, set, now: 0 }; });
  if (at * 4 !== light.length) { const m = `the light does not fit the house: ${at * 4} ${light.length}`; if (H.bakedNow) throw new Error(m); console.error(m + ': run bake.mjs again'); }

  /* how light it is at a place in the house, from the stored light on the floors: 1 = open air */
  const cells = new Map(), key = (x, y, z) => Math.round(x / 2) + ',' + Math.round(y / 3) + ',' + Math.round(z / 2); { let a = 0; for (const s of sets) { const n = s.pos.length / 3; if (/^(dark|oxide|stone|wash|granite|slab|blacktile|chev|teak)\^?$/.test(s.key)) for (let i = 0; i < n; i++) if (s.nrm[i * 3 + 1] > .9) { const j = (a + i) * 4, l = [0, 1, 2].reduce((t, k) => t + 2 * (light[j + k] / 255) ** 2 / 3, 0), q = key(s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]), c = cells.get(q) || [0, 0]; c[0] += l; c[1]++; cells.set(q, c); } a += n; } }
  const probe = (x, y, z) => { if (!parent.visible) return 1; let l = 0, n = 0; for (const dx of [-1.4, 0, 1.4]) for (const dz of [-1.4, 0, 1.4]) { const c = cells.get(key(x + dx, y, z + dz)); if (c) { l += c[0]; n += c[1]; } } return n ? Math.min(1, l / n / 1.28) : 1; };
  const drop = () => { for (const g of [here, above]) { g.traverse(m => m.geometry?.dispose()); g.removeFromParent(); } };
  parent.add(here); roof.add(above);      // last: until here nothing of the new house is on the screen
  H.solids.push(...furnitureSolids(cfg));      // what you bump into, for this width of lanes
  return { H, doors, lids, probe, drop, ...plan(cfg), on: () => here.visible }; };
  const key = c => `${c.L}_${c.R}_${c.B}_${c.C}`, done = new Map([[key(START), { day: lightOne, night: nightOne }]]);
  const first = make(START, houseMeshes(T, false, START), lightOne, nightOne);
  let wanted = 0, shown = key(START);
  const rooms = { all: [first], now: first, size: { ...START }, M, SHINY, probe: (...p) => rooms.now.probe(...p) };
  /* the furniture is made once and moved to its walls when the lanes change */
  const furniture = furnish({ T, M, load, paint, skin: m => { m.onBeforeCompile = bake; m.customProgramCacheKey = () => 'house'; return m; }, done: () => rooms.changed?.() });
  furniture.arrange(START); parent.add(furniture);
  /* a new size: build the house, work out its light (a second or two the first time, kept after that), then swap. false = nothing changed */
  rooms.set = async cfg => { const me = ++wanted, k = key(cfg); if (k === shown) return false;
    let got = done.get(k); const D = got ? houseMeshes(T, false, cfg) : bakeData(T, cfg);
    if (!got) { got = await relight(D, { gaveUp: () => me !== wanted }); if (!got) return false; D.H.bakedNow = 1; done.set(k, got); if (done.size > 60) done.delete([...done.keys()][1]); }
    if (me !== wanted) return false;
    const old = rooms.now; rooms.now = rooms.all[0] = make(cfg, D, got.day, got.night); old.drop(); shown = k; rooms.size = cfg; furniture.arrange(cfg); return true; };
  rooms.floors = makeFloors({ T, mats: [M.dark, M.oxide, M.blacktile], load, offset: [-(AXIS % 2) / 8, -(ROW % 2) / 8] });      // hall, kitchen, bedrooms and verandah; washrooms keep their own
  return rooms;
}
