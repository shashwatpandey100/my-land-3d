import { RT, CE, HIGH } from './house.js';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeDaytime } from './daytime.js'; import { nightLights } from './nightlights.js'; import { makeWalker, EYE, JUMP } from './walk.js'; import { makePerson, GAIT } from './person.js';
import { homeKit, buildHomes, buildGarden } from './homes.js'; import { buildMyHouse, GHUR } from './myhouse.js'; import { FL, G, START as SIZE, plan, rooms as measure } from './house.js';
import { join, squares, twoShadows, sharpness } from './fast.js'; import TABLE from './light-table.json'; import { daylight } from './daylight.js'; import brickURL from './tex/brick.jpg'; import roofURL from './tex/roof.jpg';
import barkURL from './tex/bark.jpg'; import barkNormalURL from './tex/barkn.jpg'; import leavesURL from './tex/leaves.webp';
import treeA from './tex/treeA.bin'; import treeB from './tex/treeB.bin'; import TREES from './tex/trees.json';
import precastURL from './tex/precast.jpg'; import sandURL from './tex/sand.webp'; import sandNormalURL from './tex/sandn.webp';

/* All sizes are in FEET. Stand on the road facing the land: the road is at z = 0,
   z grows towards the back. x = 0 is Nikhil's side, x = 39 is Monu's side. */
const LAND = [[0,0],[39,0],[39,100],[13,100],[13,109.5],[-18.5,109.5],[-18.5,77],[0,77]];
const WALL_H = 7, HOUSE_H = 11;
const WATER = -1.3;                    // the fields lie a little lower than the road and the land
const FRONT_BEARING = 34;              // the front looks 34 degrees east of true north

const $ = s => document.querySelector(s);
const canvas = $('#c');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
/* Smoky haze measured from the middle of the neighbourhood (not from the camera), so it looks right from the top too */
Object.assign(T.ShaderChunk, {
  fog_pars_vertex: '#ifdef USE_FOG\n varying vec2 vFogXZ; varying float vFogY;\n#endif', fog_vertex: '#ifdef USE_FOG\n vec3 fogP = (inverse(viewMatrix) * mvPosition).xyz; vFogXZ = fogP.xz; vFogY = fogP.y;\n#endif',
  fog_pars_fragment: `#ifdef USE_FOG
    uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying vec2 vFogXZ; varying float vFogY;
    float fh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float fn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fh(i), fh(i + vec2(1, 0)), f.x), mix(fh(i + vec2(0, 1)), fh(i + vec2(1, 1)), f.x), f.y); }
    float inner(float a, float b) { float k = 22., h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }   // how deep inside a corner, with the corner rounded off
  #endif`,
  fog_fragment: `#ifdef USE_FOG
    vec2 q = vFogXZ; float fogD = length(q - vec2(10., 54.));
    fogD += 4.5 * sin(q.x * .05 + 2. * sin(q.y * .031)) + 4. * sin(q.y * .043 + 1.7 * sin(q.x * .027)) + 2. * sin((q.x + q.y) * .11);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, fogD));
    /* mist lying behind Monu's plot, behind the house next to Golu and along that house's right side: it thickens slowly, in uneven patches,
       is thinner higher up, and never hides things completely */
    if ((q.x > 30. && q.y > 88.) || (q.x < -33. && q.y > 80.) || q.x < -73.) {
    float puff = .6 * fn(q * .045 + 5.) + .28 * fn(q * .11) + .12 * fn(q * .27); vec2 w = q + 16. * (vec2(puff, fn(q * .05 + 30.)) - .5);
    float deepM = inner(w.x - 39., w.y - 97.), deepG = inner(-42. - w.x, w.y - 89.), deepR = -82. - 30. * (1. - smoothstep(44., 66., w.y)) - w.x;
    float mist = 1. - exp(-max(0., deepM) / 11. - max(0., deepG) / 7.5 - max(0., deepR) / 13.);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, mist * (.66 + .3 * puff) * (1. - .3 * smoothstep(3., 22., vFogY))); }
  #endif` });
/* what lies completely inside the haze has only its colour, so the rest is skipped */
T.ShaderChunk.clipping_planes_fragment = '#ifdef USE_FOG\n if (length(vFogXZ - vec2(10., 54.)) > fogFar + 10.5) { gl_FragColor = vec4(fogColor, 1.); return; }\n#endif\n' + T.ShaderChunk.clipping_planes_fragment;
const scene = new T.Scene();
scene.background = new T.Color('#d3d8d7'); scene.fog = new T.Fog('#d3d8d7', 74, 155);
const cam = new T.PerspectiveCamera(42, 1, 1, 1500);
const ctl = new OrbitControls(cam, canvas);
ctl.maxPolarAngle = Math.PI / 2 - 0.02; ctl.minDistance = 4; ctl.maxDistance = 420;

/* ---------- repeatable random, so the scene is the same every time ---------- */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a, b) => a + rnd() * (b - a);

/* ---------- materials ---------- */
/* Real sand: a scanned photo + bump scan (dense_sand, Poly Haven, CC0). Two turned copies are mixed in soft patches so no repeat shows,
   and gentle unevenness is added on top. */
const sand = (r, g, b) => {
  const m = photo(sandURL, 5.9, 5.9); m.color.setRGB(r, g, b); m.map.wrapS = m.map.wrapT = T.RepeatWrapping; pending++;
  m.normalMap = new T.TextureLoader().load(sandNormalURL, () => { pending--; draw(); }); m.normalMap.wrapS = m.normalMap.wrapT = T.RepeatWrapping; m.normalMap.anisotropy = aniso; m.normalScale.set(1.5, 1.5);
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader
    .replace('void main() {', `float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float bumps(vec2 p) { return .62 * sn(p * 1.5) + .27 * sn(p * 3.7 + 9.) + .9 * sn(p * .5 + 4.); }
      const mat2 TURN = mat2(.8, .6, -.6, .8);
      void main() {`)
    .replace('#include <map_fragment>', `vec2 pA = vMapUv, pB = TURN * vMapUv * .83 + vec2(.37, .61); float mx = smoothstep(.36, .64, sn(vMapUv * .6 + 3.));
      vec3 sandC = mix(texture2D(map, pA).rgb, texture2D(map, pB).rgb, mx);
      sandC *= .86 + .16 * sn(vMapUv * .22) + .12 * sn(vMapUv * .8 + 7.); sandC = mix(sandC, sandC * vec3(1.05, 1., .92), sn(vMapUv * .3 + 20.));
      diffuseColor.rgb *= sandC;`)
    .replace('#include <normal_fragment_maps>', `vec3 nA = texture2D(normalMap, pA).xyz * 2. - 1., nB = texture2D(normalMap, pB).xyz * 2. - 1.; nB.xy = nB.xy * TURN;
      vec3 mapN = mix(nA, nB, mx); mapN.xy *= normalScale; float keen = 1. - smoothstep(.03, .07, length(fwidth(vMapUv)));
      if (keen > 0.) { float e = .03, b0 = bumps(vMapUv); mapN.xy -= keen * .1 * vec2(bumps(vMapUv + vec2(e, 0.)) - b0, bumps(vMapUv + vec2(0., e)) - b0) / e; } normal = normalize(tbn * mapN);`); };
  return m;
};
/* Flooded field: real mud (same scan) that shows through in raised patches, muddy water elsewhere that mirrors the sky */
const paddy = () => {
  const m = photo(sandURL, 5.9, 5.9); m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader
    .replace('void main() {', `float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float mudH(vec2 p) { return .55 * sn(p * .06 + 3.) + .27 * sn(p * .21 + 8.) + .18 * sn(p * .8); }
      void main() {`)
    .replace('#include <map_fragment>', `vec2 wp = vFogXZ; float mh = mudH(wp), wet = 1. - smoothstep(.6, .66, mh), damp = 1. - smoothstep(.62, .8, mh);
      vec3 mud = texture2D(map, vMapUv).rgb * mix(vec3(.72, .76, .82), vec3(.4, .43, .46), damp);
      vec3 deep = mix(vec3(.12, .118, .07), vec3(.2, .178, .118), smoothstep(.3, .6, mh));
      float bare = 1. - smoothstep(.75, 1.05, min(length((wp - vec2(33., -19.)) / vec2(10., 7.5)), length((wp - vec2(60., -20.)) / vec2(8., 6.))));   // open water
      deep = mix(vec3(.05, .085, .025), deep, bare); mud = mix(mud * vec3(.55, .75, .45), mud, bare);   // shaded green under the rice
      diffuseColor.rgb = mix(mud, deep, wet);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.95, .5, damp), .16, wet);')
    .replace('#include <normal_fragment_maps>', `vec2 rp = wp * 2.2 + 1.5 * sn(wp * .35); float r0 = sn(rp), e = .15; vec2 rip = vec2(sn(rp + vec2(e, 0.)) - r0, sn(rp + vec2(0., e)) - r0) / e * .022;
      vec3 wn = normalize(vec3(-rip.x, 1., -rip.y)); normal = normalize((viewMatrix * vec4(mix(vec3(0., 1., 0.), wn, wet), 0.)).xyz);`)
    .replace('#include <opaque_fragment>', `vec3 look = normalize(vec3(wp.x, ${WATER.toFixed(2)}, wp.y) - cameraPosition), back = reflect(look, wn); back.y = abs(back.y);
      vec2 cl = back.xz / (back.y + .25) * 1.6 + wp * .012; float cloud = smoothstep(.35, .75, .65 * sn(cl) + .35 * sn(cl * 2.7));
      vec3 dayTint = fogColor / vec3(.651, .687, .68), sky = mix(mix(vec3(.62, .68, .68), vec3(.3, .46, .62), smoothstep(.05, .8, back.y)), vec3(.78, .8, .8), .75 * cloud);
      float mirror = .13 + .8 * pow(1. - max(dot(-look, wn), 0.), 3.);
      float strands = smoothstep(.3, .7, sn(wp * vec2(5., 2.5) + wn.xz * 30.)); sky = mix(sky, vec3(.13, .2, .06), (1. - bare) * (.25 + .4 * strands));   // rice mirrored in the water
      outgoingLight = mix(outgoingLight, sky * dayTint, wet * mirror * (.55 + .45 * bare));
      #include <opaque_fragment>`); };
  return m;
};
/* Village road: zigzag interlocking blocks, each with its own shade and tilt, soil and weeds in the open joints, blocks missing along the
   ragged edges, and grassy soil beside it. Worked out per pixel, so it stays sharp up close and never repeats. */
const village = () => {
  const m = photo(sandURL, 5.9, 5.9); m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader
    .replace('void main() {', `const float BW = .74, BH = .4;
      vec4 block(vec2 p) {      // p.x across the road, p.y along it -> distance to the short joint, to the long joint, block number
        float zig = clamp((abs(fract(p.x / BW) * 2. - 1.) * 2. - 1.) * 2.6, -1., 1.), y = p.y / BH - .13 * zig, row = floor(y), fy = y - row;
        float x = p.x / BW + .5 * mod(row, 2.) + .25 + .05 * (fh(vec2(row, 3.)) - .5) + .035 * (fy - .5), c = floor(x), fx = x - c;
        return vec4(min(fx, 1. - fx) * BW, min(fy, 1. - fy) * BH, c, row); }
      float joint(vec4 b) { float g = fh(b.zw + 11.); return smoothstep(.012 + .022 * g, .04 + .03 * g, b.x) * smoothstep(.003, .022, b.y); }
      float onRoad(vec2 w) {    // feet inside the road edge (negative = outside)
        float a = min(w.y + 7.7, -1.6 - w.y), b = w.y > -4.6 ? min(w.x - 89.9, 96. - w.x) : -9., k = max(2. - abs(a - b), 0.) / 2.; return max(a, b) + k * k * .5; }
      void main() {`)
    .replace('#include <map_fragment>', `vec2 wp = vFogXZ; float blur = length(fwidth(wp)), crisp = 1. - smoothstep(.07, .3, blur);
      bool side = wp.y > -1.6 && wp.x > 86.; vec2 rp = side ? wp : wp.yx; vec4 bk = block(rp);
      vec3 grit = texture2D(map, vMapUv).rgb, grit2 = texture2D(map, vMapUv * 2.3 + .37).rgb; float fine = grit2.g / .223;
      float big = fn(wp * .35 + 7.), mid = fn(wp * 1.3 + 2.), small = fn(wp * 6.);
      /* a block is there only if its middle is far enough inside the edge */
      vec2 mp = vec2((bk.z + .5 - .5 * mod(bk.w, 2.) - .25) * BW, (bk.w + .5) * BH); vec2 mw = side ? mp : mp.yx;
      float id = fh(bk.zw + 3.), id2 = fh(bk.zw * 1.7 + 41.), inside = onRoad(wp), laid = step(.08 + .42 * id * id + .7 * smoothstep(.45, .8, fn(mw * .45 + 19.)), onRoad(mw)) * step(0., inside);
      laid = mix(smoothstep(.1, .5, inside), laid, crisp);
      /* grassy soil beside the road, fading to plain sand where the plots begin */
      float beside = max(max(-wp.y, wp.x - 88.3), min(min(wp.x - 60., 87.6 - wp.x), min(wp.y - 1., 33. - wp.y))); beside = max(beside, min(min(wp.x + 86., -19.4 - wp.x), min(wp.y + 3., 12.5 - wp.y)));
      float grow = smoothstep(.2, 2.4, beside + 2. * (mid - .5)), lush = grow * smoothstep(.26, .55, .5 * big + .3 * mid + .2 * small);
      vec3 soil = grit * vec3(1.5, 1.6, 1.92) * mix(1., .72 + .2 * mid, grow);
      soil = mix(soil, mix(vec3(.13, .155, .05), vec3(.25, .235, .11), fn(wp * 2.1 + 4.)) * (.55 + .5 * fine) * (.7 + .6 * small), lush * .8);
      /* blocks */
      vec3 stone = mix(vec3(.4, .375, .3), vec3(.47, .44, .355), id); stone = mix(stone, vec3(.27, .285, .285), .75 * step(.84, id2));
      stone *= (.84 + .22 * fine) * (.82 + .3 * big) * (.93 + .14 * small); stone = mix(stone, stone * vec3(.72, .72, .7), smoothstep(.55, .85, fn(wp * vec2(.9, 2.2) + 31.)) * .7);
      float gapN = joint(bk), wear = smoothstep(1.3, .1, inside) * .6 + .6 * smoothstep(.55, .8, fn(wp * .5 + 50.)), weeds = smoothstep(.42, .62, fn(wp * .9 + 60.) + .3 * wear) * step(.25, id2);
      vec3 fill = mix(vec3(.1, .08, .05), mix(vec3(.2, .165, .11), vec3(.1, .15, .035), weeds), .35 + .4 * wear);
      stone = mix(stone, soil * .9, wear * smoothstep(.35, .75, small * .5 + mid * .5) * .75);      // dust lying on top
      vec3 road = mix(mix(stone, fill, .16), mix(fill, stone, gapN), crisp);
      /* old broken cement strip between the road and the field */
      float kz = wp.y + 9.35 + .25 * (fn(vec2(wp.x * .5, 2.)) - .5), kerb = smoothstep(.44, .37, abs(kz) + .14 * small) * smoothstep(.3, .38, fn(vec2(wp.x * .28, 8.)) + .15 * mid);
      soil = mix(soil, vec3(.36, .34, .28) * (.8 + .25 * fine) * (.8 + .35 * mid), kerb * .9);
      diffuseColor.rgb = mix(soil, road, laid);`)
    .replace('#include <normal_fragment_maps>', `vec3 up = vec3(0., 1., 0.); normal = normalize((viewMatrix * vec4(up, 0.)).xyz); if (crisp > 0.) { float eps = .012, j0 = gapN; vec4 bx = block(rp + vec2(eps, 0.)), by = block(rp + vec2(0., eps));
      vec2 sl = vec2(joint(bx) - j0, joint(by) - j0) * .5 + (vec2(id, id2) - .5) * .13; if (!side) sl = sl.yx;
      vec2 rough = vec2(fn(wp * 9. + vec2(.2, 0.)) - fn(wp * 9.), fn(wp * 9. + vec2(0., .2)) - fn(wp * 9.)) * mix(1.1, .25, laid);
      normal = normalize((viewMatrix * vec4(normalize(up - vec3(sl.x, 0., sl.y) * laid * crisp - vec3(rough.x, 0., rough.y) * crisp), 0.)).xyz); }`); };
  return m;
};
const aniso = renderer.capabilities.getMaxAnisotropy();
const setup = (t, wrap = T.MirroredRepeatWrapping) => { t.wrapS = t.wrapT = wrap; t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };
let pending = 0;
const load = (url, color) => { pending++; const t = new T.TextureLoader().load(url, () => { pending--; draw(); }); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };
const photo = (url, w, h, color = '#fff') => {
  pending++; const t = setup(new T.TextureLoader().load(url, () => { pending--; draw(); }));
  const m = new T.MeshStandardMaterial({ map: t, roughness: 1, color }); m.userData.size = [w, h]; return m;
};
const paint = (px, w, h, fn) => {
  const c = document.createElement('canvas'); c.width = c.height = px; fn(c.getContext('2d'), px);
  const m = new T.MeshStandardMaterial({ map: setup(new T.CanvasTexture(c), T.RepeatWrapping), roughness: 1 }); m.userData.size = [w, h]; return m;
};
const speckle = (g, px, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const s = R(a, b); g.fillRect(R(0, px), R(0, px), s, s); } };
const plain = (color, o = {}) => { const m = new T.MeshStandardMaterial({ color, roughness: .9, ...o }); m.userData.size = [1, 1]; return m; };

const M = {
  brick: photo(brickURL, 7.5, 8), oldBrick: photo(brickURL, 7.5, 8, '#b59a90'),
  roof: photo(roofURL, 16, 16), precast: photo(precastURL, 7.3, 6.3), 
  white: paint(512, 12, 12, (g, p) => { g.fillStyle = '#ebe8df'; g.fillRect(0, 0, p, p); speckle(g, p, 3000, ['#e6e2d8', '#efece4', '#e2ded3'], 1, 5); }),
  grass: paint(512, 14, 14, (g, p) => { g.fillStyle = '#7d9550'; g.fillRect(0, 0, p, p); speckle(g, p, 9000, ['#6a8541', '#8ea65c', '#5d7838', '#a3b06a'], 1, 5); }),
  verge: paint(512, 18, 18, (g, p) => { g.fillStyle = '#a49b72'; g.fillRect(0, 0, p, p); speckle(g, p, 6000, ['#7f8f54', '#b3a67c', '#94995f', '#8a8258'], 2, 8); }),
  tin: paint(256, 5, 5, (g, p) => {
    for (let x = 0; x < p; x++) { const v = 160 + 32 * Math.sin(x / p * Math.PI * 20); g.fillStyle = `rgb(${v},${v + 4},${v + 7})`; g.fillRect(x, 0, 1, p); }
    for (let i = 0; i < 24; i++) { g.fillStyle = 'rgba(135,78,44,.22)'; g.fillRect(R(0, p), R(0, p), R(6, 40), R(3, 9)); }
  }),
  concrete: plain('#b9b6ab'), rust: plain('#7a4a34'), tape: plain('#dfe1e4'), wood: plain('#7d5a3a'), green: plain('#1f6f64'), dark: plain('#2c2723'),
  bark: plain('#6d5a47'), orange: plain('#c8652f'), cream: plain('#dcc88c'), peach: plain('#d2a184'), frame: plain('#46291d'), glass: plain('#1d2a2c', { roughness: .25 }), gold: plain('#b78a2c')
};

M.soil = sand(1.5, 1.6, 1.92); M.myLand = sand(1.7, 1.77, 2.05);

M.paddy = paddy(); M.village = village(); M.ridge = paint(512, 18, 18, (g, p) => { g.fillStyle = '#7c7650'; g.fillRect(0, 0, p, p); speckle(g, p, 9000, ['#77684a', '#8f8260', '#6f7d42', '#62743a', '#75804a'], 1, 6); });
seed = 770346755;                      // keeps the shed, poles and trees exactly as they are

/* ---------- building blocks ---------- */
const group = n => { const g = new T.Group(); g.name = n; scene.add(g); return g; };
const world = group('world'), trees = group('trees'), names = group('names'), sizes = group('sizes'), monuNow = group('monuNow'), monuLater = group('monuLater'), shed = group('shed'), mine = group('mine'), grey = group('grey'), roof = new T.Group();      // mine = my house; grey = the old cement wall and other things my house replaces
grey.visible = false; mine.add(roof);
monuLater.visible = false;

let into = world;                      // where new blocks go unless told otherwise
function box(x0, z0, x1, z1, h, side, top = side, y = 0, parent = into) {
  const w = x1 - x0, d = z1 - z0, g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  dims.forEach(([a, b], f) => { const s = (f === 2 || f === 3 ? top : side).userData.size || [1, 1]; for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a / s[0], uv.getY(i) * b / s[1]); });
  const m = new T.Mesh(g, [side, side, top, top, side, side]);
  m.position.set((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function flat(pts, mat, y) {
  const g = new T.ShapeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)))), uv = g.attributes.uv, [a, b] = mat.userData.size;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / a, uv.getY(i) / b);
  const m = new T.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; world.add(m); return m;
}
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
function house(x0, z0, x1, z1, h, wall, parent = world, lip = M.oldBrick) {   // plain block, concrete roof, brick lip around the roof
  box(x0, z0, x1, z1, h, wall, M.roof, 0, parent);
  const t = .75, l = .7, L = (a, b, c, d) => box(a, b, c, d, l, lip, lip, h, parent);
  L(x0, z0, x1, z0 + t); L(x0, z1 - t, x1, z1); L(x0, z0 + t, x0 + t, z1 - t); L(x1 - t, z0 + t, x1, z1 - t);
}
function rod(a, b, r, mat, parent = world) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), m = new T.Mesh(new T.CylinderGeometry(r, r, A.distanceTo(B), 7), mat);
  m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; parent.add(m); return m;
}

const plots = [];      // squares of plants; the further from the eye, the simpler the leaves
/* ---------- ground, road and farms ---------- */
flat(rect(-125, -1, 89, 400), M.soil, -.06); flat(rect(-116, -.2, -19.4, 12.5), M.village, -.035);
/* the road runs straight along the front and on past Monu's plot; at his corner a second road branches off to the back */
const arc = (cx, cz, rad, a0, a1) => Array.from({ length: 13 }, (_, i) => { const t = (a0 + (a1 - a0) * i / 12) * Math.PI / 180; return [cx + rad * Math.cos(t), cz + rad * Math.sin(t)]; });
flat([[-700, -12.3], [700, -12.3], [700, 3], ...arc(104.6, 7, 4, -90, -180), [100.6, 700], [88.3, 700], ...arc(86, 2.3, 2.3, 0, -90), [-700, 0]], M.village, -.02);
/* ---------- rice fields: flooded mud, low earth ridges between the fields, young rice in rows ---------- */
{ const keep = seed; seed = 4242;      // own random numbers, so nothing else in the scene moves
  const FAR = 143;
  flat(rect(-700, -700, 700, 700), M.paddy, WATER);
  /* rounded earth ridges with grass on them */
  const ridges = [[[-160, -12.3], [175, -12.3]], [[175, 3], ...arc(104.6, 7, 4, -90, -180), [100.6, 190]], [[-160, -62], [170, -62]], [[-160, -118], [170, -118]], [[-66, -130], [-66, -12.3]], [[48, -130], [48, -12.3]], [[128, -130], [128, -12.3]], [[128, 3], [128, 40]], [[100.6, 40], [175, 40]], [[100.6, 104], [175, 104]]];
  const tufts = [];
  for (const line of ridges) {
    const bank = ridges.indexOf(line) < 2, side = bank ? [-3.3, -2.3, -1.3, -.4, .6, 1.7] : [-1.7, -.95, -.3, .4, 1, 1.7], top = bank ? [-1.6, -1, -.38, .06, .13, -.3] : [-.26, .28, .55, .52, .26, -.26].map(h => h + WATER);
    const rise = s => { let k = 0; while (k < 4 && s > side[k + 1]) k++; return top[k] + (top[k + 1] - top[k]) * (s - side[k]) / (side[k + 1] - side[k]); };
    const path = new T.CurvePath(); line.slice(1).forEach((b, i) => path.add(new T.LineCurve(new T.Vector2(...line[i]), new T.Vector2(...b))));
    const n = Math.ceil(path.getLength() / 1.3), pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const p = path.getPointAt(i / n), d = path.getTangentAt(i / n), lift = R(-.07, .09), wide = R(.86, 1.2);
      side.forEach((s, k) => { const x = p.x - d.y * s * wide + R(-.1, .1), z = p.y + d.x * s * wide + R(-.1, .1); pos.push(x, top[k] + (k % 5 ? lift + R(-.05, .05) : 0), z); uv.push(x / 18, z / 18); });
      if (i) for (let k = 0; k < 5; k++) { const a = i * 6 + k, b = a - 6; idx.push(b, b + 1, a, b + 1, a + 1, a); }
      for (let k = 0; k < (bank ? 15 : 11); k++) { const s = R(bank ? -2.6 : -1.3, 1.3); tufts.push([p.x - d.y * s + R(-.6, .6) * d.x, p.y + d.x * s + R(-.6, .6) * d.y, rise(s) - .04]); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, M.ridge); m.receiveShadow = true; world.add(m);
  }
  /* one bunch of rice = a few thin leaves that bend outwards */
  const bunch = (leaves, wide) => {
    const pos = [], nor = [], col = [], idx = [];
    for (let i = 0; i < leaves; i++) {
      const a = i / leaves * 6.283 + R(-.5, .5), dx = Math.cos(a), dz = Math.sin(a), H = R(.68, 1), out = R(.15, .72), w = wide * R(.8, 1.2), b = pos.length / 3;
      [[0, .7], [.55, 1], [1, 0]].forEach(([t, k]) => { const o = .05 + out * t * t, y = H * t * (1 - .12 * out * t), s = .55 + .5 * t;
        for (const e of k ? [-1, 1] : [0]) { pos.push(dx * o - dz * e * w * k, y, dz * o + dx * e * w * k); nor.push(dx * .45, 1, dz * .45); col.push(s * (.92 + .1 * t), s, s * (.95 - .15 * t)); } });
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  };
  const leafy = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .75 });
  leafy.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
  const near = bunch(19, .028), far = bunch(9, .055), weed = bunch(9, .03), after = seed, thin = bunch(5, .1), thinWeed = bunch(4, .065), o = new T.Object3D(), c = new T.Color();
  seed = after;      // the two simplest bunches are extra: the random numbers go on as if they were not there
  const plant = (geo, whole, shadow) => { for (const list of squares(whole, 44)) { const im = new T.InstancedMesh(geo, leafy, list.length);
    list.forEach(([x, y, z, h, w, hue, sat, lit], i) => { o.position.set(x, y, z); o.rotation.set(R(-.1, .1), R(0, 6.3), R(-.1, .1)); o.scale.set(w, h, w); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHSL(hue, sat, lit)); });
    im.castShadow = shadow; im.receiveShadow = true; im.raycast = () => {}; im.computeBoundingSphere(); im.userData.steps = geo === near ? [[45, near], [105, far], [1e9, thin]] : geo === far ? [[90, far], [1e9, thin]] : [[70, weed], [1e9, thinWeed]]; plots.push(im); world.add(im); } };
  const away = (x, z) => Math.hypot(x - 10, z - 54);
  const inField = (x, z) => z < -15.2 || (x > 103.5 && z > 5.9);
  /* x0, z0, x1, z1, height of the rice, colour */
  const gap = (x, z) => Math.min(Math.hypot((x - 33) / 10, (z + 19) / 7.5), Math.hypot((x - 60) / 8, (z + 20) / 6)) + .2 * Math.sin(x * .62 + 1) + .16 * Math.sin(z * .8 + x * .35) + .1;   // under 1 = open water
  for (const [x0, z0, x1, z1, tall, hue] of [[-150, -62, -66, -12, 2.7, .25], [-66, -62, 48, -12, 2.4, .26], [48, -62, 128, 40, 2.3, .25], [128, -62, 170, 40, 2.7, .26], [100, 40, 170, 104, 2.6, .255], [100, 104, 170, 180, 2.3, .262], [-66, -118, 48, -62, 2.7, .25], [48, -118, 128, -62, 2.5, .262]]) {
    const a = [], b = [];
    for (let z = z0 + 2.7; z < z1 - 1.6; z += 1.18) for (let x = x0 + 2.7 + R(0, .4); x < x1 - 1.6; x += .98) {
      const px = x + R(-.13, .13), pz = z + R(-.12, .12) + .35 * Math.sin(x * .07 + z * .02), d = away(px, pz);
      if (d > FAR || !inField(px, pz) || rnd() < .015) continue;
      const edge = gap(px, pz); if (edge < 1) continue;
      const patch = .5 + .5 * Math.sin(px * .09 + 1.3 * Math.sin(pz * .07)) * Math.sin(pz * .11 + x0), h = tall * (.86 + .2 * patch) * R(.86, 1.14) * Math.min(1, .55 + (edge - 1) * .9);   // shorter beside open water
      (d < 100 ? a : b).push([px, WATER - .05, pz, h, h * R(.72, .95), hue + .02 * patch + R(-.012, .012), R(.64, .78), R(.23, .32)]);
    }
    plant(near, a, true); plant(far, b, false);
  }
  plant(weed, tufts.filter(([x, z]) => away(x, z) < 140).map(([x, z, y]) => [x, y, z, R(.35, 1.1), R(.45, .95), R(.22, .29), R(.45, .62), R(.18, .29)]), false);
  /* weeds: thick clumps along the ragged road edges and the field side, a few in the joints */
  const bushy = (x, z) => .5 + .3 * Math.sin(x * .37 + 1.7 * Math.sin(z * .5)) + .25 * Math.sin(x * .93 + z * .7 + 2), weeds = [], sprout = [];
  const weedAt = (x, z, big) => weeds.push([x, -.05, z, R(.2, .5) * big, R(.4, .8) * big, R(.21, .28), R(.46, .66), R(.17, .28)]);
  for (let i = 0; i < 8200; i++) {
    const x = R(-90, 150), z = R(-10.9, -7.5); if (rnd() < bushy(x, z) * 1.5 - .2) weedAt(x, z, 1 + .5 * (z < -10));
    if (i % 2) { const a = R(-90, 150), b = a > 101 ? R(-1.7, 1.6) : R(-1.8, -.5); if ((a < 88 || a > 98) && rnd() < bushy(a + 40, b) - .1) weedAt(a, b, .75); }
    if (i % 2) { const b = R(3, 125), right = rnd() < .6, a = right ? R(95.8, 99.6) : R(88.7, 90.2); if (rnd() < bushy(b, a) - .1) weedAt(a, b, right ? 1 : .7); }
    { const a = R(-84, -20), b = R(-1.5, 11.5); if (rnd() < bushy(a * .7, b) * 1.3 - .3 - (a < -54 && b > 5 ? .5 : 0)) weedAt(a, b, .8); }
    if (i % 4 === 0) { const a = R(61, 87), b = R(2, 32); if (rnd() < bushy(a, b) - .1) weedAt(a, b, 1); }
    if (i % 3 === 0) { const a = R(-90, 140), b = -4.6 + 3 * Math.sin(R(-1.4, 1.4)); if (bushy(a * 1.4 + 9, b) > .66) sprout.push([a, -.03, b, R(.06, .16), R(.15, .32), R(.21, .27), .55, R(.2, .3)]); }
  }
  const low = list => list.filter(([x, , z]) => away(x, z) < 138);
  plant(weed, low(weeds), true); plant(weed, low(sprout), false);
  seed = keep;
}
{ const front = [], side = []; for (let x = -140; x <= 172; x += 12) front.push([x, -10.5]);
  for (let x = 172; x > 105; x -= 12) side.push([x, 1.2]); side.push([99, 1.6]); for (let z = 13; z <= 190; z += 12) side.push([99, z]);
  for (const p of [front, side]) p.forEach(([x, z], i) => { rod([x, -.4, z], [x + R(-.3, .3), 3.6, z], .13, M.wood); const b = p[i + 1]; if (b) for (const y of [1.4, 2.3, 3.1]) { const m = [(x + b[0]) / 2, y - .22, (z + b[1]) / 2]; rod([x, y, z], m, .028, M.tape); rod(m, [b[0], y, b[1]], .028, M.tape); } });
  seed = 200438068; }                 // the stones and shed after this stay exactly as they are

/* ---------- my land ---------- */
flat(LAND, M.myLand, .03);
{ const n = 1500, im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ roughness: 1 }), n), o = new T.Object3D(), c = new T.Color();   // a few small stones
  for (let i = 0; i < n; i++) { const k = Math.pow(rnd(), 3); o.position.set(i % 3 ? R(-.2, 38.4) : R(-60, 88), .04, i % 3 ? R(.5, 99.5) : R(0, 108)); o.rotation.set(R(0, 6), R(0, 6), 0); o.scale.set(.025 + .1 * k, .02 + .06 * k, .025 + .09 * k); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHSL(R(.05, .11), R(.12, .28), R(.28, .48))); }
  im.castShadow = im.receiveShadow = true; im.raycast = () => {}; world.add(im); }

/* ---------- our grey cement wall on Monu's side ---------- */
{ const z0 = 38, n = 8, step = (100 - z0) / n;
  for (let i = 0; i <= n; i++) box(38.45, z0 + i * step - .25, 39, z0 + i * step + .25, WALL_H, M.concrete, M.concrete, 0, grey);
  for (let i = 0; i < n; i++) {
    const a = z0 + i * step + .25, w = step - .5; box(38.62, a, 38.84, a + w, 6.05, M.precast, M.concrete, 0, grey);
    const s = new T.Shape(); s.moveTo(0, 0); for (let k = 0; k <= 30; k++) s.lineTo(w * k / 30, .52 + .24 * Math.cos(k / 30 * Math.PI * 6)); s.lineTo(w, 0);
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false }), M.concrete); m.rotation.y = -Math.PI / 2; m.position.set(38.84, 6.05, a); m.castShadow = true; grey.add(m);
  } }

/* ---------- Monu: plot under construction (his old shed is further down) ---------- */
for (const w of [[40, 73, 87.5, 73.8], [40, 97.2, 87.5, 98], [86.7, 73.8, 87.5, 97.2]]) box(...w, 2.2, M.brick, M.brick, 0, monuNow);
for (const x of [41.6, 56, 70.5, 85]) for (const z of [75.2, 85.5, 95.8]) {
  for (const [a, b] of [[-.35, -.35], [.35, -.35], [.35, .35], [-.35, .35]]) rod([x + a, 0, z + b], [x + a + R(-.25, .25), R(12.5, 14.5), z + b + R(-.25, .25)], .055, M.rust, monuNow);
  for (let y = 1; y < 12; y += 1.6) box(x - .4, z - .4, x + .4, z + .4, .06, M.rust, M.rust, y, monuNow);
}
/* ---------- neighbours' houses (homes.js) ---------- */
const own = (n, fn) => { const keep = seed; seed = n; fn(); seed = keep; };      // own random numbers, so nothing else in the scene moves
own(911, () => { const ctx = { T, M, box, house, photo, paint, plain, R, world, trees, HOUSE_H, old: grey }, H = homeKit(ctx);
  house(39.05, 73, 87.5, 98, HOUSE_H, M.plaster, monuLater, M.yellow); H.entrance(39.05, 87.5, 73, HOUSE_H, { porch: 17, wins: [.16, .84], ww: 5.5, wh: 4.8, parent: monuLater });
  buildHomes(ctx, H); });

/* ---------- electric poles ---------- */
{ const xs = [-120, -3, 85]; for (const x of xs) { rod([x, 0, -.9], [x, 24, -.9], .38, M.concrete); box(x - 1.6, -1, x + 1.6, -.8, .2, M.concrete, M.concrete, 22.6); }
  for (let k = 0; k < 2; k++) { const p = new T.QuadraticBezierCurve3(new T.Vector3(xs[k], 22.9, -.9), new T.Vector3((xs[k] + xs[k + 1]) / 2, 18.5, -.9), new T.Vector3(xs[k + 1], 22.9, -.9)); world.add(new T.Mesh(new T.TubeGeometry(p, 24, .07, 5), M.dark)); } }

/* ---------- trees outside my land. Tree models: "Low Poly Tree Scene Free" by Nicholas-3D (Sketchfab), CC BY 4.0 ---------- */
let leaf; const trunks = [];
{ const bark = photo(barkURL, 1, 1); bark.side = T.DoubleSide; pending++; bark.normalMap = new T.TextureLoader().load(barkNormalURL, () => { pending--; draw(); }); bark.normalMap.wrapS = bark.normalMap.wrapT = bark.map.wrapS = bark.map.wrapT = T.RepeatWrapping; bark.normalMap.flipY = bark.map.flipY = false;
  const leaves = photo(leavesURL, 1, 1); leaves.map.flipY = false; Object.assign(leaves, { side: T.DoubleSide, alphaTest: .32, roughness: .75 });
  const unpack = (bin, m, foliage) => { const at = k => bin.byteOffset + m.o[k], g = new T.BufferGeometry(), P = new Float32Array(m.n * 3), N = new Float32Array(m.n * 3), U = new Float32Array(m.n * 2);
    const p = new Int16Array(bin.buffer, at(0), m.n * 3), q = new Int8Array(bin.buffer, at(1), m.n * 3), u = new Uint16Array(bin.buffer, at(2), m.n * 2);
    for (let i = 0; i < m.n; i++) { const v = [0, 1, 2].map(k => p[i * 3 + k] / 27000), c = [v[0], (v[1] - .55) * 1.1, v[2]], L = Math.hypot(...c) || 1;
      for (let k = 0; k < 3; k++) { P[i * 3 + k] = v[k]; N[i * 3 + k] = foliage ? .75 * c[k] / L + .25 * Math.abs(q[i * 3 + k] / 127) * Math.sign(c[k]) : q[i * 3 + k] / 127; }   // leaves lit as one round crown, so they look soft
      for (let k = 0; k < 2; k++) U[i * 2 + k] = m.lo[k] + u[i * 2 + k] / 65535 * (m.hi[k] - m.lo[k]); }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin.buffer, at(3), m.i), 1)); g.normalizeNormals(); return g; };
  // x, z, height, type (a = wide old tree, b = younger rounder tree)
  const spots = [[-4.5, 12, 19, 'b'], [-4.5, 21.5, 18, 'b'], [-3.4, 30.2, 16, 'b'], [-25.5, 13.5, 27, 'a'], [-107, 37, 32, 'a'], [70, 8, 26, 'a'], [80, 24, 19, 'b'], [24, 141, 26, 'a'], [74, 128, 21, 'b'], [-112, 64, 25, 'a'], [-100, 118, 27, 'a'], [-108, -36, 22, 'b'], [112, 60, 21, 'a'], [-30, 152, 26, 'b'],
    [84, -34, 28, 'a'], [97, -46, 25, 'b'], [74, -52, 23, 'a'], [90, -42, 27, 'b'], [78, -42, 25, 'b'], [66, -44, 21, 'b'], [104, -36, 24, 'a'], [88, -54, 26, 'a'], [96, -28, 17, 'b'], [70, -33, 18, 'b'], [106, -17.5, 38, 'b', .42]];      // the grove in the field, and one tall thin tree by the road
  trunks.push(...spots, [-46, 20, 16]);
  for (const [k, bin] of [['a', treeA], ['b', treeB]]) { const s = spots.filter(t => t[3] === k), o = new T.Object3D(), c = new T.Color();
    [[0, 0, 1], [1, 0, 1], [1, 1.3, .96], [1, 2.7, .92]].forEach(([j, turn, sc]) => { const m = TREES[k][j], im = new T.InstancedMesh(unpack(bin, m, j === 1), j ? leaves : bark, s.length);
      s.forEach(([x, z, h, , thin = 1], i) => { const f = (Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1, w = (1 + .12 * f) * thin; o.position.set(x, z < -14 || x > 101 ? WATER : -.05, z); o.rotation.set(0, f * 6.28 + turn, 0); o.scale.set(h * w * sc, h * sc, h * w * sc); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, j ? c.setRGB(.95 + .2 * f, 1.12 + .08 * f, .5 + .12 * f) : c.setRGB(2.3, 2, 1.75)); });
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.raycast = () => {}; trees.add(im); }); }
  /* small leaf used for the creepers and weeds near the shed */
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) { g.save(); g.translate(R(24, 104), R(24, 104)); g.rotate(R(0, 6.3)); const v = R(.75, 1.15); g.fillStyle = `rgb(${200 * v},${215 * v},${175 * v})`; g.beginPath(); g.ellipse(0, 0, 20, 6, 0, 0, 7); g.fill(); g.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; leaf = new T.MeshStandardMaterial({ map: t, alphaTest: .45, side: T.DoubleSide, roughness: 1 }); }

own(733, () => buildGarden({ T, R, trees, leaf }));
let rooms; own(5151, () => { rooms = buildMyHouse({ T, R, box, paint, plain, parent: mine, roof, load, sand: M.myLand }); });

/* ---------- Monu's old shed, built from the photos: open front, bent tin roof, brick pillars, firewood ---------- */
into = shed;
flat(rect(60, 1, 87.6, 33), M.village, -.03);     // rough grass beside the shed
{ const RX = 48.5, Z0 = 10.4, Z1 = 38.6, mine = { x: 39.75, y: 3.7, sag: .35 }, far = { x: 59.2, y: 4.3, sag: .9 };
  const ridgeY = z => 10 - .35 * Math.sin((z - Z0) * .23) - .025 * (z - Z0);
  const tinSheet = rust => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); g.fillStyle = rust > .5 ? '#a9a9a3' : '#b9c0c2'; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 260; i++) { const v = R(140, 205) | 0; g.fillStyle = `rgba(${v},${v + 3},${v + 4},.22)`; g.fillRect(R(0, 256), R(-60, 512), R(2, 9), R(40, 260)); }
    for (let i = 0; i < 70 * rust; i++) { const x = R(0, 256), y = 512 * (1 - Math.pow(rnd(), 1.6) * .85); g.fillStyle = `rgba(${R(105, 150) | 0},${R(58, 80) | 0},${R(34, 48) | 0},${R(.12, .42)})`; g.globalAlpha = .55; for (let q = 0; q < 6; q++) { g.beginPath(); g.ellipse(x + R(-12, 12), y + R(-26, 26), R(3, 13), R(8, 34), R(-.15, .15), 0, 7); g.fill(); } g.globalAlpha = 1; }
    for (let k = 0; k < 2; k++) { const y = R(230, 420); for (let x = 0; x < 256; x += 7) if (rnd() < .5 + rust * .3) { g.fillStyle = `rgba(120,62,34,${R(.25, .7)})`; g.beginPath(); g.ellipse(x, y + R(-4, 8), R(2, 5), R(4, 14), 0, 0, 7); g.fill(); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .55, metalness: .3 }); };
  const clean = [tinSheet(.25), tinSheet(.4)], rusty = [tinSheet(.8), tinSheet(1), tinSheet(.6)];
  function sheet(side, z0, w, mat, lift = 0, over = 0, tilt = 0) {          // one real wavy tin sheet, from the ridge down to the eave
    const nz = Math.round(w / .055), nt = 12, g = new T.PlaneGeometry(1, 1, nz, nt), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) + .5, t = .5 - p.getY(i), z = z0 + a * w, k = t * (1 + over), curl = z < Z0 + 2.5 ? (1 - (z - Z0) / 2.5) * .5 * t * t : 0;
      p.setXYZ(i, RX + (side.x - RX) * k, ridgeY(z) + (side.y - ridgeY(z)) * k - side.sag * Math.sin(Math.PI * Math.min(1, t)) + .075 * Math.sin(z * 2 * Math.PI / .33) + lift + tilt * a * t - curl, z + .15 * Math.sin(t * 3 + z0)); }
    g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; shed.add(m); return m;
  }
  for (let i = 0, z = Z0; z < Z1 - 1; i++, z += 2.85) {
    sheet(mine, z, 3.1, clean[i % 2], .05 * (i % 2), R(-.04, .03), R(-.15, .15));
    sheet(far, z, 3.1, rusty[i % 3], .05 * (i % 2), R(-.1, .02), R(-.3, .3));
  }
  sheet(far, 14.5, 3, clean[0], .22, -.32, .35);                                // newer patch lying on top
  { const m = sheet(mine, 0, 2.6, clean[1]); m.geometry.translate(-RX, -ridgeY(0), 0); m.position.set(RX + .3, 11.1, 36.4); m.rotation.set(.12, .05, .1); } // loose sheet sticking up at the back

  /* pillars and broken walls */
  const mud = plain('#5f4c3b'), wash = new T.MeshStandardMaterial({ color: '#dcd8cd', transparent: true, opacity: .4, roughness: 1 });
  box(47.2, 12, 49.8, 14, 4.3, M.brick); box(47.6, 12.15, 49.4, 13.8, 4.2, M.brick, M.brick, 4.3);
  box(47.57, 12.1, 49.43, 13.85, 2.2, wash, wash, 5.6); box(47.16, 11.96, 49.1, 14.02, 1.4, wash, wash, 2.9);
  for (const z of [24.5, 36.6]) box(47.7, z, 49.3, z + 1.5, 8.1, M.oldBrick);
  box(57.1, 12, 58.7, 13.7, 4.4, M.brick);
  for (let z = 13; z < 37.5; z += 1.5) box(40.1, z, 40.85, z + 1.5, 3.15 + R(-.15, .25), M.oldBrick);           // low wall on my side
  for (let z = 13.7, h = 3.6; z < 29; z += .75) { h = Math.min(3.7, Math.max(1.7, h + (rnd() < .5 ? -.25 : .25) * (rnd() < .3 ? 2 : 1) + (z > 25 ? .2 : 0))); box(57.7, z, 58.45, z + .75, h, M.brick); } // broken wall on the far side
  for (let i = 0; i < 9; i++) box(57.3 + .5 * Math.sin(i * .35), 29 + i, 58.2 + .5 * Math.sin(i * .35), 30 + i, 4 + R(-.2, .2), mud);
  box(40.85, 36.6, 47.7, 37.4, 4.6, M.oldBrick); box(49.3, 36.6, 57.3, 37.4, 2.3, M.oldBrick);
  /* wooden frame and props */
  for (let z = Z0 + .4; z < Z1 - 1; z += 4.5) { const e = Math.min(z + 4.5, Z1 - .4); rod([RX, ridgeY(z) - .4, z], [RX, ridgeY(e) - .4, e], .18, M.bark, shed); }
  for (const z of [11.6, 18, 24.5, 31, 37]) for (const [e, end] of [[mine, 40.3], [far, 58.4]]) { const at = k => [RX + (end - RX) * k, ridgeY(z) + (e.y - ridgeY(z)) * k - e.sag * Math.sin(Math.PI * k) - .42 - (z < 13 ? .5 * k * k * .6 : 0), z]; for (const [a, b] of [[0, .3], [.3, .65], [.65, 1]]) rod(at(a), at(b), .13, M.bark, shed); }
  rod([54.2, 0, 10.9], [56.6, 4.9, 11.6], .2, M.bark, shed); rod([59, 0, 11.1], [58.2, 4.2, 11.6], .19, M.bark, shed); rod([47.1, 0, 11.6], [47.5, 7.2, 11.8], .07, M.bark, shed);
  { const m = new T.Mesh(new T.BoxGeometry(5.5, .08, 5), plain('#484a49')); m.position.set(53, 2.6, 21); m.rotation.set(.75, .2, 0); m.castShadow = true; shed.add(m); }   // old tin lying inside

  /* many small things drawn together, so it stays fast */
  const scatter = (geo, mat, n, place) => { const im = new T.InstancedMesh(geo, mat, n), o = new T.Object3D(), c = new T.Color(); for (let i = 0; i < n; i++) { o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); place(o, c, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.raycast = () => {}; shed.add(im); };
  const tint = () => new T.MeshStandardMaterial({ roughness: 1 }), up = new T.Vector3(0, 1, 0), v = new T.Vector3();
  const stick = (o, x, y, z, dx, dy, dz, len, r) => { o.position.set(x, y, z); o.quaternion.setFromUnitVectors(up, v.set(dx, dy, dz).normalize()); o.scale.set(r, len, r); };
  const cyl = new T.CylinderGeometry(.75, 1, 1, 5);
  const heap = (x, z) => Math.max(0, 5 * (1 - ((x - 43.8) / 4.3) ** 2) * (1 - ((z - 12) / 3.6) ** 2));
  scatter(cyl, tint(), 26, (o, c, i) => { const x = 51 + (i % 13) * .42; stick(o, x + R(-.1, .1), R(1.7, 2.1), 13 + (i > 12 ? .6 : 0) + R(-.2, .2), R(-.3, .12), 1, R(.1, .4), R(3.4, 4.4), R(.13, .22)); c.setHSL(.08, .24, R(.2, .34)); });   // standing logs
  scatter(new T.CylinderGeometry(1, 1.1, .16, 9), tint(), 170, (o, c) => { const x = R(40.6, 47), z = R(9.6, 13.6); o.position.set(x, R(.05, .5) * heap(x, z), z); o.rotation.set(R(-.35, .35), R(0, 6), R(-.35, .35)); o.scale.setScalar(R(.45, .8)); c.setHSL(.075, .2, R(.14, .24)); });  // dung cakes
  scatter(cyl, tint(), 850, (o, c) => { const x = R(40.7, 47.4), z = R(8.9, 14.2); stick(o, x, .15 + heap(x, z) * R(.3, .98), z, R(-1, 1), R(-.25, .8), R(-.7, .5), R(1.2, 3), R(.018, .05)); c.setHSL(R(.07, .1), R(.18, .34), R(.32, .55)); });   // dry brushwood
  scatter(cyl, tint(), 420, (o, c) => { const a = R(0, 6.3), r = .75 * Math.sqrt(rnd()); stick(o, 43.4 + R(-.5, .5), 3.7 + r * Math.sin(a) + R(-.2, .2), 10.9 + r * Math.cos(a), 1, .36 + R(-.12, .12), R(-.14, .14), R(3.6, 5), R(.014, .026)); c.setHSL(.115, R(.4, .55), R(.52, .68)); });   // straw bundle
  const gx = 55.3, gz = 5.6, gravel = (x, z) => 1.2 * Math.sqrt(Math.max(0, 1 - ((x - gx) / 4.9) ** 2 - ((z - gz) / 2.8) ** 2));
  { const m = new T.Mesh(new T.SphereGeometry(1, 24, 8, 0, 7, 0, Math.PI / 2), plain('#77736e')); m.scale.set(4.9, 1.2, 2.8); m.position.set(gx, -.02, gz); m.receiveShadow = true; shed.add(m); }
  scatter(new T.IcosahedronGeometry(1, 0), tint(), 4200, (o, c) => { const a = R(0, 6.3), r = Math.sqrt(rnd()) * 1.06, x = gx + 5 * r * Math.cos(a), z = gz + 2.9 * r * Math.sin(a); o.position.set(x, gravel(x, z) + .02, z); o.rotation.set(R(0, 6), R(0, 6), 0); o.scale.set(R(.09, .19), R(.06, .12), R(.09, .19)); c.setHSL(.07, .04, R(.3, .6)); });   // gravel for building work
  const cloth = (w, h, color, x, y, z, fn) => { const g = new T.PlaneGeometry(w, h, 14, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) fn(p, i, p.getX(i) / w + .5, .5 - p.getY(i) / h); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: .9 })); m.position.set(x, y, z); m.castShadow = true; shed.add(m); return m; };
  cloth(1.3, 3.4, '#e4e2da', 49.3, 7.2, 11.75, (p, i, a, t) => { p.setX(i, (a - .5) * 1.3 * (.25 + t * .8) + .15 * Math.sin(t * 5)); p.setZ(i, .16 * Math.sin(a * 13 + t * 2)); });
  cloth(6, 4.5, '#2f62c4', 51.5, 5.6, 40.3, (p, i, a, t) => p.setZ(i, .3 * Math.sin(a * 9) + .5 * Math.sin(t * 3))).rotation.x = -1.2;
  for (const x of [48.8, 54.2]) rod([x, 0, 42.2], [x, 5, 42.2], .1, M.bark, shed);
  /* creepers on the back of the roof, weeds at the bottom, one small neem plant */
  const farY = (x, z) => { const k = (x - RX) / (far.x - RX); return ridgeY(z) + (far.y - ridgeY(z)) * k - far.sag * Math.sin(Math.PI * k); };
  scatter(new T.PlaneGeometry(1, 1), leaf, 520, (o, c, i) => {
    let s = R(.7, 1.3);
    if (i < 210) { const x = 59 - Math.abs(R(-1, 1) * R(0, 8)), z = R(28, 39); o.position.set(x, farY(x, z) + R(.1, .5), z); }
    else if (i < 330) { o.position.set(58.9 + R(0, .8), R(.2, 1.6), R(13, 37)); }
    else if (i < 430) { o.position.set(R(49.5, 60), R(.1, .9), R(9.8, 11.2)); s = R(.5, 1); }
    else { const a = R(0, 6.3), r = R(0, 1.7); o.position.set(46.2 + r * Math.cos(a), R(4.6, 8), 8.8 + r * .7 * Math.sin(a)); }
    o.rotation.set(R(0, 6), R(0, 6), R(0, 6)); o.scale.setScalar(s); c.setHSL(R(.22, .28), R(.35, .5), R(.26, .42)); });
  rod([46.4, 0, 8.7], [46.2, 6.8, 8.8], .09, M.bark, shed);
}
into = world;

/* ---------- morning light ---------- */
const dir = az => { const a = (az - FRONT_BEARING) * Math.PI / 180; return [Math.sin(a), -Math.cos(a)]; };
const hemi = new T.HemisphereLight('#dfeaf2', '#a39576', 1.55), s = new T.DirectionalLight('#fff0d6', 3);
{ const [x, z] = dir(104); s.position.set(x * 170 + 5, 130, z * 170 + 60); s.target.position.set(5, 0, 60); s.castShadow = true; s.shadow.mapSize.set(4096, 4096);
  Object.assign(s.shadow.camera, { left: -125, right: 125, top: 115, bottom: -115, near: 20, far: 480 }); s.shadow.bias = -.0004; s.shadow.normalBias = .12; scene.add(s, s.target, hemi); }

/* ---------- labels ---------- */
const tags = [];                       // sizes and names are page elements, so the scene behind them can be blurred like the menu
function tag(text, x, y, z, parent = sizes) { const e = document.createElement('div'); e.className = parent === sizes ? 'tag' : 'tag name'; e.textContent = text; $('#tags').append(e); const s = new T.Object3D(); s.position.set(x, y, z); parent.add(s); tags.push([s, e]); }
function placeTags() {
  for (const [s, e] of tags) { to.copy(s.position).project(cam); const on = s.parent.visible && s.parent.parent.visible && s.visible && Math.abs(to.z) < 1 && Math.abs(to.x) < 1.1 && Math.abs(to.y) < 1.1; e.hidden = !on;
    if (on) e.style.transform = `translate(${((to.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - to.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; }
}
const pretty = n => String(Math.round(n * 10) / 10);
LAND.forEach((a, i) => { const b = LAND[(i + 1) % LAND.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), out = i ? 2.6 : -2.6; tag(pretty(L) + ' ft', (a[0] + b[0]) / 2 - dz / L * out, 1.2, (a[1] + b[1]) / 2 + dx / L * out); });
[['Nikhil', -9, 14, 55], ['Nikhil\u2019s dwara', -11, 4, 20], ['Golu', -32, 15, 80], ['Pappu', 23, 14, 114], ['Monu', 63, 14, 86], ['Farms', 12, 3, -36], ['Road', -26, 1, -4.6]].forEach(([t, x, y, z]) => tag(t, x, y, z, names));
tag('Road', 93, 1, 74, names);


const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
$('#total').textContent = Math.round(area(LAND)).toLocaleString('en-IN'); $('#build').textContent = Math.round(area(LAND) - 39 * GHUR).toLocaleString('en-IN');

/* ---------- walking: everything you can bump into or step on ---------- */
const solids = [];
{ const b = new T.Box3(), add = (x0, y0, z0, x1, y1, z1, on) => solids.push({ x0, y0, z0, x1, y1, z1, on }); scene.updateMatrixWorld(true);
  for (const g of [world, monuNow, monuLater, mine, grey]) g.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || !['BoxGeometry', 'CylinderGeometry', 'ConeGeometry', 'ExtrudeGeometry'].includes(m.geometry.type) || (m.geometry.parameters.radiusTop || 1) < .05) return;   // wires do not stop you
    b.setFromObject(m); add(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, () => g.visible); });
  add(39.6, 0, 9, 59, 9, 38.6, () => shed.visible);                     // the shed is full of wood, so it counts as one block
  for (const [x, z, h] of trunks) { const r = .25 + h * .022, y = z < -14 || x > 101 ? WATER : 0; add(x - r, y, z - r, x + r, h, z + r, () => trees.visible); } }
solids.push(rooms.gate.solid);
const fixed = solids.length, houseSolids = () => { solids.length = fixed; for (const s of rooms.now.H.solids) solids.push({ ...s, on: s.roof ? () => mine.visible && roof.visible : () => mine.visible }); };      // the house's own walls come after everything that never changes
houseSolids();
const me = makeWalker(solids, WATER);

/* ---------- views ---------- */
const VIEWS = { corner: [[-50, 62, -36], [6, 3, 62]], top: [[8, 165, 60.1], [8, 0, 60]], entry: [[21.6, EYE, 29], [21.6, 6.4, 53]], lane: [[4.2, G + EYE, 53.5], [5.2, 6, 78]], yard: [[5.5, G + EYE, 80], [-12, 6.5, 104]], balcony: [[6.9, 14 + EYE, 73], [-6, 11, 88]], inside: [[18.5, FL + EYE, 57], [18.5, 6.4, 84]], around: [[6.3, EYE, 3], [7.5, 6, 40]], back: [[-62, 60, 128], [2, 4, 74]], homes: [[-27, 38, -30], [-38, 0, 58]] };
const STAND = ['entry', 'lane', 'yard', 'balcony', 'inside', 'around'];      // eye-level views: you stand on the ground and can walk, the other views circle around the land
const held = new Set(), tapped = new Set(), touch = matchMedia('(pointer:coarse)').matches; let push = [0, 0], hintTimer = 0;      // keys held down, thumb circle position
pending++; const man = makePerson({ T, scene, shadow: false, probe: rooms.probe, ready: () => { pending--; if (look && third) { pace(0, 0, 0); follow(); } stale = true; draw(); } });
const hint = on => { clearTimeout(hintTimer); $('#hint').hidden = !on; if (on) hintTimer = setTimeout(() => { $('#hint').hidden = true; }, 9000); };
let fly = null, view = 'corner', look = false, yaw = 0, pitch = 0, last = 0;
const face = () => { ctl.target.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(20).add(cam.position); cam.lookAt(ctl.target); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* the person seen from behind: the camera follows level with the top of his head, and comes closer when a wall or ceiling is in the way */
let third = true, reach = 7.5, back = 7.5, awake = 0; const HEAD = 5.9;
const START = { entry: [21.6, 36, 0], lane: [4.4, 56.5, .06], yard: [3, 88.5, -.8], balcony: [6.9, 70.5, -.42, 14], inside: [18.5, 62, 0], around: [6.3, 10, .03] };      // where he stands in each view: x, z, direction, height
const room = () => { const c = Math.cos(pitch), p = [me.x, me.feet + HEAD, me.z], d = [-Math.sin(yaw) * c, -Math.sin(pitch), -Math.cos(yaw) * c], r = .35; let far = d[1] < 0 ? Math.min(reach, (HEAD - .5) / -d[1]) : reach;
  for (const s of walls) { let t0 = 0, t1 = far; const lo = [s.x0, s.y0, s.z0], hi = [s.x1, s.y1, s.z1]; for (let k = 0; k < 3 && t0 < t1; k++) { const v = d[k] || 1e-9, a = (lo[k] - r - p[k]) / v, b = (hi[k] + r - p[k]) / v; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } if (t0 < t1 && s.on()) far = t0; }
  return Math.max(.3, far); };
const pace = (dt, vx, vz) => man.move(dt, { x: me.x, y: me.feet, z: me.z, under: me.up ? me.under() : me.feet, vx, vz, flying: me.up ? (JUMP - me.up) / (2 * JUMP) : null });
const follow = () => { back = Math.min(back, room()); const c = Math.cos(pitch); cam.position.set(me.x - Math.sin(yaw) * c * back, me.feet + HEAD - Math.sin(pitch) * back, me.z - Math.cos(yaw) * c * back); face(); man.show(look && back > 1.8); };
const person = on => { third = on; $('#third').checked = on; awake = performance.now(); if (look) { if (fly) arrive(); if (on) { man.face(yaw); pace(0, 0, 0); back = .5; } else man.show(false); stale = true; stand(); } draw(); };
const stand = () => {                     // eyes at head height, moving a little up-down and side to side with every step
  if (third) return follow();
  const k = calm ? 0 : me.sway, side = Math.cos(me.phase) * .13 * k, lift = Math.sin(me.phase * 2) * .16 * k - (calm ? 0 : me.dip);
  cam.position.set(me.x - Math.cos(yaw) * side, me.feet + EYE + lift, me.z + Math.sin(yaw) * side); face(); cam.rotateZ(-Math.cos(me.phase) * .007 * k);
};
/* walking: 74 degrees from left to right on every wide screen, the same as a 24 mm photo of a room, so rooms look neither stretched nor cramped */
const lens = () => !look ? 42 : cam.aspect < 1 ? 72 : Math.min(58, Math.max(44, 2 * Math.atan(Math.tan(37 * Math.PI / 180) / cam.aspect) * 180 / Math.PI));
let houseSize = { ...SIZE };      // what the sliders say now
/* the places to stand are given for the sizes the page starts with; this is how far each one moves sideways for other sizes */
const shift = k => { const { X0, XI, hall, MID, B } = plan(houseSize); return { entry: MID - 21.5, lane: Math.min(0, X0 - 1.5 - 4.4), balcony: (B ? X0 - 1.85 : X0 + 1.5) - 6.9, inside: XI + hall / 2 - 18.5 }[k] || 0; };
const pose = k => { const [p, t] = VIEWS[k], target = new T.Vector3(...t), pos = new T.Vector3(...p); pos.x += shift(k); if (k === 'entry' || k === 'inside') target.x += shift(k); if (k !== 'homes' && !STAND.includes(k)) pos.sub(target).multiplyScalar(Math.max(1, 1.12 / cam.aspect)).add(target); return [pos, target]; };
function go(k, jump) {
  view = k; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === k));
  const was = look; look = STAND.includes(k); ctl.enabled = !look; held.clear(); push = [0, 0]; if (document.pointerLockElement) document.exitPointerLock();
  $('#stick').hidden = !look || !touch; if (look !== was) hint(look); cam.near = look ? .4 : 1;
  let [p, t] = pose(k); awake = performance.now(); man.show(false);
  if (look) { const from = cam.position.clone(), at = ctl.target.clone(), s = START[k] && [START[k][0] + shift(k), ...START[k].slice(1)]; if (third) { me.place(s[0], s[1]); if (s[3]) me.feet = s[3]; yaw = s[2]; pitch = -.09; back = reach; man.face(yaw); pace(0, 0, 0); } else { const d = t.clone().sub(p).normalize(); me.place(p.x, p.z); if (s[3]) me.feet = s[3]; yaw = Math.atan2(d.x, d.z); pitch = Math.asin(d.y); }
    stand(); p = cam.position.clone(); t = ctl.target.clone(); cam.position.copy(from); ctl.target.copy(at); stale = true; }
  if (jump || matchMedia('(prefers-reduced-motion: reduce)').matches) { fly = null; cam.fov = lens(); cam.updateProjectionMatrix(); cam.position.copy(p); ctl.target.copy(t); if (look) stand(); else ctl.update(); draw(); }
  else { fly = { p0: cam.position.clone(), t0: ctl.target.clone(), p, t, f0: cam.fov, s: performance.now() }; draw(); }
}
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { go(b.dataset.view); if (look) b.blur(); if (look || innerWidth < 600) menu(false); });
const menu = open => { $('#panel').hidden = !open; $('#menu').setAttribute('aria-expanded', open); };
$('#menu').onclick = () => menu($('#panel').hidden);
let tap = null;                        // a plain click on the scene (not a drag, and not the click that closes the menu)
canvas.addEventListener('pointerdown', e => { tap = $('#panel').hidden && [e.clientX, e.clientY]; menu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#panel').hidden) { menu(false); $('#menu').focus(); } });
/* a new size from the sliders. Whoever would end up inside a wall, or beside the balcony in the air, is put on the nearest free spot */
const nudge = () => { if (!look) return; const high = me.feet > 13 ? 14.1 : 0, spot = (x, z) => { me.place(x, z); if (high) { me.feet = high; if (me.under() < 13.5) return false; me.feet = me.under(); }
    return !solids.some(s => s.on() && s.x0 < x + .8 && s.x1 > x - .8 && s.z0 < z + .8 && s.z1 > z - .8 && s.y1 > me.feet + .9 && s.y0 < me.feet + 5.5); }, { x, z } = me;
  if (me.feet > 1.7 && !high) return; search: for (let q = 0; q < 9; q += .4) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; if (spot(x + q * Math.cos(a), z + q * Math.sin(a))) break search; } if (third) { if (fly) arrive(); pace(0, 0, 0); back = reach; } stand(); };

/* how much daylight gets in, worked out beforehand for every half foot (light-table.mjs) */
const feet = v => { const n = Math.round(v * 12); return Math.floor(n / 12) + "'" + (n % 12 ? n % 12 + '"' : ''); };
const amount = cfg => { const m = measure(cfg), l = daylight(TABLE, cfg) || {}; $('#light').innerHTML = '<tr><th>Room</th><th>Size</th><th>Daylight</th></tr>' + Object.entries(m).map(([n, [w, d]]) => `<tr><td>${n[0].toUpperCase() + n.slice(1)}</td><td>${feet(w)} × ${feet(d)}</td><td>${l[n] ? l[n].toFixed(l[n] < 10 ? 1 : 0) + '%' : ''}</td></tr>`).join(''); };
const resize = async next => { houseSize = next; amount(next); const note = $('#busy'), t = setTimeout(() => { note.textContent = 'Updating 3D…'; }, 120);
  try { if (!(await rooms.set(next))) { if (houseSize === next) note.textContent = ''; return; } } catch (e) { console.error(e); if (houseSize === next) { houseSize = rooms.size; showSize(); note.textContent = 'That size did not work, so the last one stays'; } return; } finally { clearTimeout(t); }
  rooms.front(next); day?.lampsAt(nightLights(next, mine)); houseSolids(); walls = bigWalls(); leaves = doorLeaves(); note.textContent = ''; nudge(); mirrored = false; stale = true; draw(); };
const showSize = () => { const { L, R, B, C } = houseSize; $('#sL').value = L; $('#sR').value = R; $('#sB').checked = !!B; $('#sC').checked = !!C; $('#vL').textContent = L + ' ft'; $('#vR').textContent = R + ' ft'; amount(houseSize); };      // the menu always says what is on the screen
const sliders = () => ({ L: +$('#sL').value, R: +$('#sR').value, B: +$('#sB').checked, C: +$('#sC').checked });
for (const [id, label] of [['#sL', '#vL'], ['#sR', '#vR']]) { $(id).oninput = () => { $(label).textContent = $(id).value + ' ft'; resize(sliders()); }; $(id).onchange = () => $(id).blur(); }      // let go of the slider, so the arrow keys walk again
$('#sB').onchange = $('#sC').onchange = () => resize(sliders()); showSize();
const LAYERS = { sizes, names, trees, shed, mine };
document.querySelectorAll('[data-layer]').forEach(i => i.onchange = () => { if (i.dataset.layer === 'monu') { monuLater.visible = i.checked; monuNow.visible = !i.checked; } else LAYERS[i.dataset.layer].visible = i.checked; grey.visible = !mine.visible; for (const e of document.querySelectorAll('#sizing input')) e.disabled = !mine.visible; stale = true; draw(); });
const free = () => { fly = null; view = null; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', false)); };
ctl.addEventListener('start', free);
$('#third').onchange = e => person(e.target.checked);

/* ---------- on the ground: walk with the keys or the thumb circle, look by dragging or, after a click, by just moving the mouse ---------- */
const KEYS = { KeyW: 'ahead', ArrowUp: 'ahead', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnL', ArrowRight: 'turnR', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump' };
const has = k => held.has(k) || tapped.has(k) ? 1 : 0;                                      // tapped: pressed since the last picture, even if already let go
const arrive = () => { awake = performance.now(); if (fly) { fly = null; cam.fov = lens(); cam.updateProjectionMatrix(); stand(); } if (view) free(); };   // the person takes over
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) { held.clear(); return; }
  if (look && e.code === 'KeyV' && !e.repeat) { person(!third); return; }
  if (e.code === 'KeyE' && !e.repeat) { const i = beside(); if (i >= 0) flip(i); return; }
  const k = KEYS[e.code]; if (!look || !k || (k === 'jump' && document.activeElement !== document.body)) return;
  e.preventDefault(); if (!e.repeat) { held.add(k); tapped.add(k); if (k !== 'run') arrive(); draw(); }
});
addEventListener('keyup', e => held.delete(KEYS[e.code])); addEventListener('blur', () => held.clear());
const turnBy = (x, y) => { awake = performance.now(); yaw += x; pitch = Math.max(-1.45, Math.min(1.45, pitch + y)); stand(); draw(); };
{ const s = $('#stick'), knob = s.firstElementChild; let id = null;
  const at = e => { const b = s.getBoundingClientRect(), R = b.width / 2, x = (e.clientX - b.left) / R - 1, y = (e.clientY - b.top) / R - 1, L = Math.max(1, Math.hypot(x, y)); push = [x / L, -y / L]; knob.style.transform = `translate(${push[0] * R * .6}px,${-push[1] * R * .6}px)`; draw(); };
  s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); arrive(); at(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) at(e); });
  for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => { id = null; push = [0, 0]; knob.style.transform = ''; }); }
const fingers = new Map(); let gap = 0;
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
const zoom = k => { reach = Math.max(3, Math.min(16, reach * k)); stand(); draw(); };                // third person: nearer to him or further away
const stroll = step => { me.push(Math.max(-6, Math.min(6, step)), yaw); stand(); draw(); };
canvas.addEventListener('pointerdown', e => { if (!look) return; arrive(); fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); if (fingers.size === 2) gap = spread(); });
canvas.addEventListener('pointermove', e => {
  if (look && document.pointerLockElement === canvas) { const c = v => Math.max(-120, Math.min(120, v)) * .0022; turnBy(-c(e.movementX), -c(e.movementY)); return; }
  const o = fingers.get(e.pointerId); if (!o || !look) return; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { const g = spread(); third ? zoom(gap / Math.max(20, g)) : stroll((g - gap) * .05); gap = g; return; }
  const k = cam.fov * Math.PI / 180 / innerHeight * 1.7; turnBy((e.clientX - o[0]) * k, (e.clientY - o[1]) * k);
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => fingers.delete(e.pointerId));
canvas.addEventListener('pointerup', e => { if (pressed && e.button === 0 && !document.pointerLockElement && Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) < 4) { const i = lidAt(e); if (i >= 0) { flip(i); return; } }
  if (look && tap && e.pointerType === 'mouse' && e.button === 0 && !document.pointerLockElement && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 4) Promise.resolve(canvas.requestPointerLock()).catch(() => {}); });
canvas.addEventListener('wheel', e => { if (!look) return; e.preventDefault(); arrive(); if (third) zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1))) * .0022 * (e.ctrlKey ? 4 : 1))); else stroll(-e.deltaY * (e.deltaMode ? 1 : .03) * (e.ctrlKey ? 5 : 1)); }, { passive: false });
ctl.addEventListener('change', () => draw());

/* ---------- draw only when something changes ---------- */
let queued = false, stale = true, day = null;       // stale = shadows must be worked out again
const thinOut = () => { const e = cam.position; for (const m of [...plots, ...rooms.plants]) { const b = m.boundingSphere, c = b.center, d = Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z) - b.radius; const u = m.userData; if (u.steps) { const g = u.steps.find(q => d < q[0])[1]; if (m.geometry !== g) m.geometry = g; } else m.count = Math.ceil(u.all * u.share.find(q => d < q[0])[1]); } };
function draw() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
let rest = 0, calmly = false; const breathe = () => { clearTimeout(rest); rest = setTimeout(() => { calmly = true; draw(); }, 40); };      // breathing needs only a few pictures a second
const shadows = twoShadows({ T, renderer, light: s, body: man.body }), full = () => Math.min(devicePixelRatio, 2), sharp = sharpness({ renderer, full, redraw: () => draw() });
const N = dir(0), to = new T.Vector3();
const bigWalls = () => solids.filter(s => s.pane || Math.max(s.x1 - s.x0, s.z1 - s.z0) > 2); let walls = bigWalls();      // posts and trunks are too thin to hide a label
const crosses = (s, a, d) => { let t0 = 0, t1 = 1; for (const [p, v, lo, hi] of [[a.x, d.x, s.x0, s.x1], [a.y, d.y, s.y0, s.y1], [a.z, d.z, s.z0, s.z1]]) { const u = (lo - p) / (v || 1e-9), w = (hi - p) / (v || 1e-9); t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return t0 < t1; };
const doorLeaves = () => rooms.now.doors.filter(d => !d.leaf.some(p => p[0] === 'glass')).map(d => { const e = d.at + d.turn * d.L, a = Math.min(d.at, e), b = Math.max(d.at, e), m = d.mid; return { x0: d.alongX ? a : m - .1, x1: d.alongX ? b : m + .1, z0: d.alongX ? m - .1 : a, z1: d.alongX ? m + .1 : b, y0: d.y, y1: d.y + 9, on: () => mine.visible && d.now < .3 && (!d.roof || roof.visible) }; }); let leaves = doorLeaves();      // closed doors hide labels too
function hideBlocked() {                 // at eye level, hide labels that are behind a wall
  const low = look || cam.position.y < 12;
  for (const [s] of tags) { to.copy(s.position).sub(cam.position); to.setLength(Math.max(.01, to.length() - .3)); s.visible = !low || !(walls.some(b => !b.pane && b.on() && crosses(b, cam.position, to)) || leaves.some(b => b.on() && crosses(b, cam.position, to))); }
}
/* doors swing open when you come near and close behind you */
function swing(dt) { let moving = false; for (const d of rooms.now.doors) { const near = look && !fly && Math.hypot(me.x - d.cx, me.z - d.cz) < (d.wide ? 7.5 : 5.2) && Math.abs(me.feet - d.y) < 3, want = near ? 1.48 : 0; if (d.now === want) continue;
    d.now += (want - d.now) * (1 - Math.exp(-6.5 * dt)); if (Math.abs(want - d.now) < .004) d.now = want; d.g.rotation.y = d.now * d.sign; moving = true; }
  rooms.now.lids.forEach((l, i) => { const want = opened.has(i) ? .55 : 0; if (l.now === want) return; l.now += (want - l.now) * (1 - Math.exp(-4 * dt)); if (Math.abs(want - l.now) < .004) l.now = want; l.set(l.now); moving = true; });
  if (rooms.gate.step(dt, look && !fly && rooms.gate.near(me.x, me.z, me.feet))) moving = true;
  return moving; }
/* skylights: each sash opens on its own, with E (or the button on the screen) when standing under or beside it, or by clicking on it; what is open is remembered in this browser */
let opened = new Set(); try { opened = new Set(JSON.parse(localStorage.getItem('skylights-open') || '[]')); } catch {}
const flip = i => { opened.has(i) ? opened.delete(i) : opened.add(i); try { localStorage.setItem('skylights-open', JSON.stringify([...opened])); } catch {} draw(); };
const beside = () => { let best = -1, near = 1e9; if (look && !fly && mine.visible && roof.visible) rooms.now.lids.forEach((l, i) => { if (me.feet > l.y + 1) return; const d = Math.hypot(me.x - Math.max(l.x0, Math.min(l.x1, me.x)), me.z - Math.max(l.z0, Math.min(l.z1, me.z))) + (l.y - me.feet) * .02; if (d < (l.y > 20 ? 11 : 5) && d < near) { near = d; best = i; } }); return best; };
const useHint = () => { const i = beside(), b = $('#use'); b.hidden = i < 0; if (!b.hidden) b.textContent = (opened.has(i) ? 'Close' : 'Open') + ' skylight (E)'; };
$('#use').onclick = e => { const i = beside(); if (i >= 0) flip(i); e.currentTarget.blur(); };
const lidRay = new T.Raycaster(), lidAt = e => { if (!mine.visible || !roof.visible) return -1; lidRay.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); let best = -1, near = 1e9;
  rooms.now.lids.forEach((l, i) => { l.g.updateWorldMatrix(true, false); const r = lidRay.ray.clone().applyMatrix4(l.g.matrixWorld.clone().invert()), hit = r.intersectBox(new T.Box3(new T.Vector3(0, -.05, 0), new T.Vector3(l.x1 - l.x0, .25, l.z1 - l.z0)), new T.Vector3()); if (hit) { const d = hit.distanceTo(r.origin); if (d < near) { near = d; best = i; } } }); return best; };
let pressed = null; canvas.addEventListener('pointerdown', e => { pressed = [e.clientX, e.clientY]; });
/* the eye gets used to the softer light inside */
let glow = 1.02; const INDOOR = 1.32, brightness = () => { const { x, y, z } = look && third ? { x: me.x, y: me.feet + EYE, z: me.z } : cam.position; if (!mine.visible || y < 1 || y > 13.5) return 1.02;
  const { X0: a, X1: b, OV, ZF, PO } = rooms.now; return (x > a + .45 && x < b - .45 && z > ZF + .45 && z < 98.8) || (x > -4 && x < 12.3 && z >= 98.8) ? INDOOR : (x > a - .05 && x < b + .05 && z > PO && z <= ZF + .45) || (x > a - OV && x <= a + .45 && z > ZF - .75 && z < 77.8) ? 1.12 : 1.02; };
/* what the shiny floors and the glass reflect: the scene itself, photographed once from inside and once from outside */
let mirrored = false, shots = []; function mirror() { mirrored = true; const old = shots; shots = []; const pm = new T.PMREMGenerator(renderer), shot = (x, y, z) => { const rt = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cc = new T.CubeCamera(.2, 400, rt); cc.position.set(x, y, z); scene.add(cc); cc.updateMatrixWorld(true); cc.update(renderer, scene); scene.remove(cc); const out = pm.fromCubemap(rt.texture); rt.dispose(); shots.push(out); return out.texture; };
  const inn = shot(16, 6.2, 72), out = shot(14.6, 7, 20); for (const n of rooms.SHINY) { const m = rooms.M[n]; m.envMap = !['dark', 'granite', 'stone', 'teak'].includes(n) ? out : inn; m.envMapIntensity = { glass: 1.3, blacktile: .3, slab: .7 }[n] ?? 1; m.needsUpdate = true; } pm.dispose(); old.forEach(t => t.dispose()); draw(); }
let seen = 0; function frame(now) {
  queued = false; const beat = last ? Math.min(.05, (now - last) / 1000) : .016;
  if (fly) { const k = Math.min(1, (now - fly.s) / 900), e = k * k * (3 - 2 * k); cam.position.lerpVectors(fly.p0, fly.p, e); ctl.target.lerpVectors(fly.t0, fly.t, e); cam.fov = fly.f0 + (lens() - fly.f0) * e; cam.updateProjectionMatrix(); if (look && third) pace(beat, 0, 0); if (k === 1) { fly = null; if (look) stand(); } if (look) cam.lookAt(ctl.target); else ctl.update(); draw(); }
  else if (look) {
    const dt = Math.min(.05, (now - last) / 1000), turn = has('turnL') - has('turnR'), far = Math.hypot(...push);
    const x0 = me.x, z0 = me.z, busy = me.tick(dt, yaw, { gait: third ? GAIT : undefined, ahead: has('ahead') - has('back') + push[1], side: has('right') - has('left') + push[0], run: held.has('run') || far > .93, jump: !!has('jump') }); tapped.clear();
    yaw += turn * dt * 1.9;
    if (third) { const m = pace(dt, dt ? (me.x - x0) / dt : 0, dt ? (me.z - z0) / dt : 0), want = room(); if (busy || turn) awake = now; if (back < want) back = want - back < .01 ? want : back + (want - back) * (1 - Math.exp(-5 * dt)); stand();
      if (busy || turn || m.busy || back < want || held.size || fingers.size) draw(); else if (now - awake < 9000) breathe(); }             // he keeps breathing for a while, then the picture rests
    else if (busy || turn) { stand(); draw(); }
  }
  if (swing(beat)) { stale = true; draw(); }
  useHint();
  { const want = brightness(); if (Math.abs(want - glow) > .004) { glow = fly || !look ? want : glow + (want - glow) * (1 - Math.exp(-3.2 * beat)); draw(); } else glow = want; renderer.toneMappingExposure = glow; }
  last = now;
  cam.updateMatrixWorld(); thinOut(); hideBlocked(); placeTags();
  const f = new T.Vector3().setFromMatrixColumn(cam.matrix, 0), r = [f.x, f.z], fw = [f.z, -f.x];
  $('#needle').style.transform = `rotate(${Math.atan2(N[0] * r[0] + N[1] * r[1], N[0] * fw[0] + N[1] * fw[1])}rad)`;
  day?.follow(cam);
  if (calmly) sharp.still(); else sharp.moving(now - seen); calmly = false; seen = now;
  shadows(stale, man.body.visible); stale = !!pending;
  renderer.render(scene, cam); if (!pending && !mirrored) mirror(); document.body.dataset.ready = pending ? '' : 'yes';
}
function size() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(full()); sharp.reset(); renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
  if (view) go(view, true); draw();
}
const joined = join(T, [world, trees, monuNow, monuLater, shed, grey]);
/* the house is drawn before the ground and the plants, so whatever it hides costs nothing */
for (const g of [world, trees, shed, monuNow]) g.traverse(m => { if (m.isMesh && !m.material.transparent) m.renderOrder = m.isInstancedMesh ? 2 : [M.paddy, M.soil, M.village, M.myLand].includes(m.material) ? 3 : 1; });
/* the slider for the time of day; when it is let go, the shiny floors and the glass are photographed again */
rooms.changed = () => { stale = true; mirrored = false; draw(); };      // the ready-made models arrive a moment after the walls
day = makeDaytime({ scene, dir, sun: s, hemi, rooms, night: nightLights(SIZE, mine), changed: () => { stale = true; draw(); }, released: () => { mirrored = false; draw(); } });
const sow = on => { rooms.green(on); $('#green').checked = on; try { localStorage.setItem('no-garden', on ? '' : '1'); } catch {} stale = true; draw(); };
/* the floor finish: remembered; terracotta comes in colours and remembers the one last picked */
const tones = { terracotta: 'terracotta:red' };
const lay = key => { if (!['kota', 'terracotta'].includes(key.split(':')[0])) key = 'kota'; const kind = key.split(':')[0]; if (tones[kind]) { if (key === kind) key = tones[kind]; else tones[kind] = key; }
  document.querySelectorAll('#floors button').forEach(b => b.setAttribute('aria-pressed', b.dataset.floor === key || b.dataset.floor === kind)); document.querySelectorAll('#floors [data-of]').forEach(r => r.hidden = r.dataset.of !== kind);
  try { localStorage.setItem('floor', key); } catch {} rooms.floors.set(key).then(() => { mirrored = false; draw(); }); };
document.querySelectorAll('#floors button').forEach(b => b.onclick = () => lay(b.dataset.floor));
{ let kept; try { kept = localStorage.getItem('floor'); } catch {} lay(kept || 'kota'); }
$('#green').onchange = e => sow(e.target.checked); try { if (localStorage.getItem('no-garden')) sow(false); } catch {}
addEventListener('resize', size); size(); go('corner', true);
window.__go = k => go(k, true);
