/* Version 2: where the lamps in the ground and the light strips under the edges go: round the front garden only, nothing behind the front of the house. */
import { G, CE, plan, pillarsAt } from './house.js'; import { MANDIR } from './mandir.js';

export function nightLights(cfg, parent) {
  const spots = [], strips = [], low = G + .1;
  for (let z = 6; z <= 30; z += 8) spots.push([1.35, .25, z], [37.65, .14, z + 6]);                // at the foot of the white walls on both sides
  for (const x of [17, 23]) spots.push([x, .14, 1.35]);                                            // and of the one by the road
  for (const q of [-3.9, 3.9]) spots.push([MANDIR.x + q, 1.12, MANDIR.z + 4.4], [MANDIR.x + q, 1.12, MANDIR.z - 3.9]);      // on the base of the mandir, one by each pillar
  const { X0, X1, PO } = plan(cfg);
  for (const z of [36, 42]) spots.push([1.3, low, z]);      // on along the two walls up to the house
  for (const [i, x] of pillarsAt(cfg).entries()) spots.push([x + .55, i === 1 || i === 2 ? 1.05 : .24, PO - .5, 0, 0, 1]);      // in front of the round pillars, dimmed: white paint glares
  strips.push([X0 - .1, CE - .15, PO - .68, X1 + .15, PO - .62]);                          // under the edge of the verandah roof
  return { spots, strips, parent, glow: [MANDIR.x, 5.4, MANDIR.z], span: [[4, .2, 39.75], [39, .2, 52.75]] };      // span: how far the pillar lamps can move
}
