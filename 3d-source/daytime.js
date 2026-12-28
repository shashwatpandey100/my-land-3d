/* The time of day, the same for both versions of the 3D: where the sun (or at night the full moon) stands, the colour of the sky, the stars,
   the lamps, and the slider that moves through the day. */
import * as T from 'three';
import skyURL from './tex/nightsky.webp'; import moonURL from './tex/moon.webp';      // Poly Haven sky photo (CC0) made darker, NASA moon map

/* read by the house's materials and by the person: day = how much of the stored daylight is left and its colour, night = how strong the lamps are,
   moved = 0 in the morning the daylight was worked out for, 1 when the sun stands somewhere else; fill = lamp light that falls on the person */
export const LIGHT = { day: { value: new T.Color(1, 1, 1) }, night: { value: 0 }, moved: { value: 0 }, fill: { value: new T.Color(0, 0, 0) } };

const LAT = 27, DECL = 6, MORNING = 8.6, rad = Math.PI / 180;                 // north India, in April or September
const sunAt = t => { const H = (t - 12) * 15 * rad, p = LAT * rad, d = DECL * rad; return { el: Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H)) / rad,
  az: Math.atan2(-Math.sin(H) * Math.cos(d), Math.cos(p) * Math.sin(d) - Math.sin(p) * Math.cos(d) * Math.cos(H)) / rad }; };
const step = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };      // 0 at a, 1 at b
const mix = (a, b, k) => a + (b - a) * k, C = c => new T.Color(c);
const clock = t => { const m = Math.round(t * 60) % 1440, h = Math.floor(m / 60); return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

export function makeDaytime({ scene, dir, sun, hemi, rooms, night, changed, released }) {
  const garden = night && gardenLights(night);
  const vec = (el, az) => { const [x, z] = dir(az), k = Math.cos(el * rad); return new T.Vector3(x * k, Math.sin(el * rad), z * k); };
  const morning = sun.position.clone().sub(sun.target.position).normalize(), far = sun.position.distanceTo(sun.target.position);

  /* the night sky and the moon, both from photographs: they travel with the camera, so they are always infinitely far away */
  const sky = new T.Group(); scene.add(sky); const loader = new T.TextureLoader(), photo = url => { const t = loader.load(url, () => changed()); t.colorSpace = T.SRGBColorSpace; return t; };
  const stars = photo(skyURL); stars.generateMipmaps = false; stars.minFilter = T.LinearFilter; stars.wrapS = T.RepeatWrapping;
  const domeMat = new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, uniforms: { map: { value: stars }, edge: { value: new T.Color('#121a2e') }, opacity: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 edge; uniform float opacity; varying vec2 vUv; void main() { gl_FragColor = vec4(mix(edge, texture2D(map, vUv).rgb, smoothstep(0., .1, vUv.y)), opacity);\n#include <colorspace_fragment>\n }' });
  const dome = new T.Mesh(new T.SphereGeometry(900, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); dome.renderOrder = -2; dome.raycast = () => {}; sky.add(dome);
  const glow = document.createElement('canvas'); glow.width = glow.height = 128; { const g = glow.getContext('2d'), q = g.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, 'rgba(190,205,240,.32)'); q.addColorStop(.3, 'rgba(170,190,235,.1)'); q.addColorStop(1, 'rgba(160,180,230,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  const sprite = (map, size) => { const m = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.scale.setScalar(size); m.renderOrder = -1; m.raycast = () => {}; sky.add(m); return m; };
  const halo = sprite(new T.CanvasTexture(glow), 170), moon = sprite(photo(moonURL), 34);

  let shiny = [];                      // materials that give a little light of their own: new white paint and the lamps
  const gather = () => { const seen = new Set(); scene.traverse(o => { const m = o.material; if (m && m.emissive && !seen.has(m) && m.emissive.getHex()) { seen.add(m); shiny.push([m, m.emissiveIntensity]); } }); };

  let wet = false, at = 9; const hazy = [scene.fog.near, scene.fog.far];
  function set(t) {
    if (!shiny.length) gather();
    const { el, az } = sunAt(t), up = el > -1.5;
    const v = Math.abs(t - MORNING) < .01 ? morning : up ? vec(Math.max(el, 4), az) : vec(Math.max(-el, 8), az + 180);      // the full moon stands opposite the sun
    sun.position.copy(v).multiplyScalar(far).add(sun.target.position);
    if (up) { sun.color.set('#ff8838').lerp(C('#fff0d6'), step(0, 32, el)); sun.intensity = 3 * step(-1.5, 16, el); }
    else { sun.color.set('#a9c2ff'); sun.intensity = .42 * step(-1.5, -10, el); }
    const k = step(-6, 24, el), warm = step(-8, 0, el) * (1 - step(5, 28, el));                 // k = how much day it is, warm = sunrise and sunset colour
    hemi.color.set('#44588c').lerp(C('#dfeaf2'), k).lerp(C('#ffc9a0'), warm * .5); hemi.groundColor.set('#1c1b22').lerp(C('#a39576'), k); hemi.intensity = mix(.42, 1.55, k);
    const air = C('#121a2e').lerp(C('#d3d8d7'), step(-10, 10, el)).lerp(C('#eaa77c'), warm * .72); scene.background.copy(air); scene.fog.color.copy(air);
    LIGHT.day.value.setRGB(mix(.045, 1, k), mix(.06, 1, k), mix(.11, 1, k)).multiply(new T.Color().setRGB(1, 1 - .2 * warm, 1 - .42 * warm));
    const lamps = step(14, -3, el); LIGHT.night.value = 1.25 * lamps; LIGHT.moved.value = Math.min(1, v.angleTo(morning) / .14); LIGHT.fill.value.setRGB(.95 * lamps, .76 * lamps, .52 * lamps);
    for (const [m, e] of shiny) m.emissiveIntensity = e < .5 ? e * mix(.04, 1, k) : e * (1 + .9 * lamps);      // paint glows with the day, lamps glow at night
    domeMat.uniforms.opacity.value = step(3, -9, el); sky.visible = el < 6; dome.rotation.y = (t - 20) * .26;      // the stars turn slowly through the night
    moon.position.copy(vec(-el, az + 180)).multiplyScalar(860); halo.position.copy(moon.position); moon.material.opacity = halo.material.opacity = step(5, -4, el);
    garden?.set(lamps);
    if (wet) { const grey = C('#20252e').lerp(C('#9aa3a8'), k); scene.background.copy(grey); scene.fog.color.copy(grey); sun.intensity *= .12; hemi.color.lerp(C('#aab4bd'), .6 * k); hemi.intensity *= .85; LIGHT.day.value.multiply(new T.Color(.6, .63, .67)); domeMat.uniforms.opacity.value = 0; }
    scene.fog.near = hazy[0] * (wet ? .65 : 1); scene.fog.far = hazy[1] * (wet ? .75 : 1); at = t; sky.visible = !wet && el < 6;
    changed();
  }

  /* the slider */
  document.head.insertAdjacentHTML('beforeend', `<style>#day{position:fixed;right:14px;bottom:14px;z-index:1;height:32px;display:flex;align-items:center;gap:8px;padding:0 10px;border-radius:5px;background:#0000006b;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;font-size:12px;line-height:1}
    #day input{width:170px;height:20px;margin:0;accent-color:#fff;cursor:pointer}#day b{width:56px;font-weight:500;text-align:right;white-space:nowrap}#day i{width:12px;font-style:normal;text-align:center}
    #hint{bottom:58px}@media(pointer:coarse){#day{height:40px;bottom:30px}#day input{width:120px;height:32px}#hint{bottom:154px}}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="day"><i aria-hidden="true"></i><input type="range" min="0" max="23.9" step=".1" aria-label="Time of day"><b></b></div>`);
  const box = document.getElementById('day'), input = box.querySelector('input'), link = document.getElementById('version'), page = link && link.getAttribute('href');
  const show = t => { input.value = t; box.querySelector('b').textContent = clock(t); box.querySelector('i').textContent = sunAt(t).el > -1.5 ? '\u2600' : '\u263e';
    if (link) link.href = page + (Math.abs(t - MORNING) < .01 ? '' : '#t=' + t); };                // the other version opens at the same time of day
  input.oninput = () => { const t = +input.value; show(t); set(t); };
  input.onchange = () => { input.blur(); released(); };
  const asked = /[#&]t=([\d.]+)/.exec(location.hash), start = asked ? Math.min(23.9, +asked[1]) : MORNING;
  show(start); if (start !== MORNING) set(start);
  return { rain: on => { wet = on; set(at); changed(); released(); }, follow: cam => { sky.position.copy(cam.position); garden?.check(rooms.wide); }, lampsAt: n => garden?.move(n.spots, n.strips) };
}

/* Small lamps sunk in the ground that throw warm light up the walls, and thin light strips under the edges, as in the photo. The lamps do not
   use real light sources: every lit surface works out for itself how much of each cone of light reaches it.
   spots: [x, y, z, group, wide cone]; strips: [x0, y, z0, x1, z1, group]; group 1 = only with the lane beside Monu, 2 = only with the 10 ft lane */
function gardenLights({ spots, strips, parent, span = [], glow = null }) {
  const on = { x: 0, y: 0 };            // handed to every material by reference: x = strength, y = which form of the house
  for (const m of [T.ShaderLib.standard, T.ShaderLib.physical]) m.uniforms.uUp = { value: on };
  /* The ground is cut into small squares, and each square keeps a list of the lamps that can reach it. A point on the screen then
     only works out those few lamps, not all of them, so more lamps cost next to nothing. */
  const CELL = 3, REACH = Math.sqrt(20), all = [...spots, ...span], xs = all.map(s => s[0]), zs = all.map(s => s[2]);
  const x0 = Math.floor(Math.min(...xs) - REACH), z0 = Math.floor(Math.min(...zs) - REACH), nx = Math.ceil((Math.max(...xs) + REACH - x0) / CELL), nz = Math.ceil((Math.max(...zs) + REACH - z0) / CELL);
  const lists = spots => Array.from({ length: nx * nz }, (_, c) => { const ax = x0 + (c % nx) * CELL, az = z0 + Math.floor(c / nx) * CELL;
    return spots.filter(([x, , z]) => Math.hypot(x - Math.max(ax, Math.min(x, ax + CELL)), z - Math.max(az, Math.min(z, az + CELL))) <= REACH); });
  const near = lists(spots), K = span.length ? 8 : Math.max(1, ...near.map(l => l.length)), data = new Float32Array(nx * nz * K * 4);
  const fill = near => { data.fill(-1); near.forEach((list, c) => list.slice(0, K).forEach(([x, y, z, g = 0, soft = 0, dim = 0], i) => data.set([x, y, z, g + soft * 10 + dim * 100], (c * K + i) * 4))); };
  fill(near);
  const table = new T.DataTexture(data, nx * K, nz, T.RGBAFormat, T.FloatType); table.needsUpdate = true; table.clone = () => table;      // one table shared by every material
  for (const m of [T.ShaderLib.standard, T.ShaderLib.physical]) m.uniforms.uSpots = { value: table };
  T.ShaderChunk.lights_physical_pars_fragment += `
    uniform vec2 uUp; uniform sampler2D uSpots;
    float upLight(vec3 p, vec3 nn) {
      ivec2 c = ivec2(floor((p.xz - vec2(${x0}., ${z0}.)) / ${CELL}.)); float sum = 0.; if (p.z < .04 || p.x < .04 || p.x > 38.96) return sum;      // the outside of the garden walls stays dark
      if (c.x < 0 || c.y < 0 || c.x >= ${nx} || c.y >= ${nz}) return sum;
      for (int i = 0; i < ${K}; i++) { vec4 lamp = texelFetch(uSpots, ivec2(c.x * ${K} + i, c.y), 0); if (lamp.w < 0.) break;
        vec3 d = p - lamp.xyz; float across = dot(d.xz, d.xz);
        if (d.y < -.15 || d.y > 13. || across > 20.) continue;
        float dim = floor(lamp.w / 100. + .01), rest = lamp.w - 100. * dim, soft = floor(rest / 10. + .01), group = rest - 10. * soft; if (group > .5 && abs(group - 1. - uUp.y) > .5) continue;
        float h = max(d.y, 0.), r = .34 + h * (.2 + .22 * soft);
        sum += (1. - .6 * dim) * exp(-across / (r * r)) * smoothstep(-.1, .55, h) * exp(-h / 3.6) * mix(step(0., dot(nn, -d)) * step(-.6, dot(nn.xz, normalize(-d.xz + 1e-4))), .5, soft);      // the cone going up; the back of a wall stays dark
        if (nn.y > .7 && h < .25) sum += .22 * exp(-across / .55); }                                                  // a little light on the ground round the lamp
      return sum; }
    /* one hanging lamp, the one in the mandir: soft light round it */
    float hanging(vec3 p, vec3 nn) { ${glow ? `vec3 d = vec3(${glow.map(v => v.toFixed(2)).join()}) - p; float q = dot(d, d); return q > 40. ? 0. : 1.1 * (.12 + max(0., dot(nn, normalize(d)))) * exp(-q / 9.) * (1. - q / 40.) * (1. - q / 40.);` : 'return 0.;'} }`;
  T.ShaderChunk.lights_fragment_end = `#ifdef STANDARD
    if (uUp.x > 0.) irradiance += vec3(1., .62, .27) * uUp.x * (upLight((vec4(geometryPosition, 0.) * viewMatrix).xyz + cameraPosition, normalize((vec4(geometryNormal, 0.) * viewMatrix).xyz)) + hanging((vec4(geometryPosition, 0.) * viewMatrix).xyz + cameraPosition, normalize((vec4(geometryNormal, 0.) * viewMatrix).xyz)));
  #endif
  ` + T.ShaderChunk.lights_fragment_end;

  const lens = new T.MeshBasicMaterial({ color: '#4a4a46', toneMapped: false }), strip = new T.MeshBasicMaterial({ color: '#ffd08a', toneMapped: false }), case_ = new T.MeshStandardMaterial({ color: '#161616', roughness: .5 });
  const groups = [0, 1, 2].map(() => { const g = new T.Group(); parent.add(g); return g; }), bars = groups.map(g => { const b = new T.Group(); g.add(b); return b; });
  const add = (to, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.raycast = () => {}; to.add(m); return m; };
  const body = new T.CylinderGeometry(.17, .19, .16, 14), disc = new T.CircleGeometry(.11, 14); disc.rotateX(-Math.PI / 2);
  const place = (spots, strips) => {
    for (const g of groups) for (const m of [...g.children]) if (m.isMesh) g.remove(m);
    for (const b of bars) for (const m of [...b.children]) { m.geometry.dispose(); b.remove(m); }
    for (const [x, y, z, g = 0] of spots) { add(groups[g], body, case_, x, y - .03, z); add(groups[g], disc, lens, x, y + .056, z); }
    for (const [x0, y, z0, x1, z1, g = 0] of strips) add(bars[g], new T.BoxGeometry(Math.max(.07, x1 - x0), .06, Math.max(.07, z1 - z0)), strip, (x0 + x1) / 2, y, (z0 + z1) / 2);
  };
  place(spots, strips);
  bars.forEach(b => { b.visible = false; });
  let level = 0;
  return {
    move: (spots, strips) => { fill(lists(spots)); table.needsUpdate = true; place(spots, strips); },
    set: lamps => { level = lamps; lens.color.set('#4a4a46').lerp(new T.Color('#ffdca0'), Math.min(1, lamps * 2)); strip.color.set('#ffd08a').multiplyScalar(.45 + .55 * lamps); bars.forEach(b => { b.visible = lamps > .05; }); },
    check: wide => { on.x = parent.visible ? 17 * level : 0; on.y = wide ? 1 : 0; groups[1].visible = !wide; groups[2].visible = !!wide; },
  };
}
