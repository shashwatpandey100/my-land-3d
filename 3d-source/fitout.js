/* The furniture: where each set was drawn (the bedrooms and washrooms in their own places, moved to their walls later) and what you bump into. */
import { FL, plan } from './house.js';
export const BEDS = [{ w: 15, c: 90.25, panel: [82.5, 96.1], chair: [1.5, 91.8], plant: [.4, 95.4] },
  { w: 31.5, c: 53.75, panel: [49, 58.5], chair: [21.2, 48.55], plant: [20.4, 54.75] }];      // w = the wall the bed's head is against, c = its middle
export const BATHS = [{ x0: -3.5, dir: 1, back: 108.7 }, { x0: 37.5, dir: -1, back: 76 }];      // shower wall, direction, the wall the basin stands on
export function furnitureSolids(cfg) {
  const { XI, SX, HR, SW } = plan(cfg), out = [], stop = (x0, z0, x1, z1, h) => out.push({ x0, y0: FL, z0, x1, y1: FL + h, z1, roof: 0 });
  const bed = (w, c, [x, z], [a, b]) => { stop(w - 7.3, c - 3.4, w, c + 3.4, 2.5); for (const q of [c - 4.35, c + 4.35]) stop(w - 1.7, q - .85, w, q + .85, 2.1); stop(x - 1.3, z - 1.3, x + 1.3, z + 1.3, 2.6); stop(a - .5, b - .5, a + .5, b + .5, 4); };
  bed(SX, 92.3, [SX - 13.5, 93.85], [SX - 14.6, 97.45]);
  stop(XI, 71.3, XI + 3.1, 78.7, 2.6); for (const z of [70, 80]) stop(XI + 4.85, z - 1.5, XI + 8.25, z + 1.5, 2.6); stop(XI + 4.85, 73, XI + 7.85, 77, 1.4); stop(XI + .75, 79.8, XI + 1.75, 80.8, 4);
  stop(SX - 1.4, 68, SX, 76, 1.7);
  if (SW >= 9.5) bed(HR, 61, [HR - 10.3, 55.8], [HR - 11.1, 62]); if (SW >= 11) stop(HR - 9.1, 77, HR - 2.1, 84, 2.6);
  const u = (k, p, q, z0, z1, h) => stop(HR - q * k, z0, HR - p * k, z1, h), k = SW / 12;      // washroom 2, measured from Monu's wall
  u(k, 3.45, 3.55, 70, 76, 8); u(k, 4.2, 5.6, 73.5, 76, 2.6); u(k, 6.35, 11.65, 73.9, 76, 3.1);
  stop(-.5, 102.7, -.4, 108.7, 8); stop(2.6, 106.2, 4.2, 108.7, 2.6); stop(4.9, 106.6, 11.9, 108.7, 3.1);      // washroom 1
  return out;
}
