/* The floor finishes of the rooms and the verandah. Each one is painted by the program when first chosen, on a square that stands for 8 x 8 ft,
   over one photographed rough stone surface (Poly Haven "worn_rock_natural_01", CC0) for the grain of the stone. */
import grainURL from './tex/grain.webp'; import grainNURL from './tex/grainn.webp';

export const FINISHES = ['kota', 'terracotta:red', 'terracotta:green', 'terracotta:sage', 'terracotta:blue'];

export function makeFloors({ T, mats, load, offset }) {
  const PX = 1024, F = PX / 8, made = new Map(); let now = null;
  let s = 1; const R = (a, b) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const image = new Image(); const ready = new Promise(ok => { image.onload = ok; image.onerror = ok; image.src = grainURL; });
  const normal = load(grainNURL, false); normal.wrapS = normal.wrapT = T.RepeatWrapping; normal.repeat.set(1 / 4, 1 / 4);
  const wraps = (g, fn) => { for (const x of [-PX, 0, PX]) for (const y of [-PX, 0, PX]) { g.save(); g.translate(x, y); fn(); g.restore(); } };
  /* soft light and dark clouds, and fine specks */
  const clouds = (g, n, a, lo = 30, hi = 170) => { for (let i = 0; i < n; i++) { const x = R(0, PX), y = R(0, PX), r = R(lo, hi), v = R(0, 1) < .5 ? 255 : 0; wraps(g, () => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${v},${v},${v},${a})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }); } };
  const specks = (g, n, a) => { for (let i = 0; i < n; i++) { const v = R(0, 1) < .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${R(.02, a)})`; const d = R(1, 3); g.fillRect(R(0, PX), R(0, PX), d, d); } };
  const shade = (hex, by) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[16, 8, 0].map(k => Math.max(0, Math.min(255, (n >> k & 255) + by)) | 0).join(',')})`; };
  /* the stone's own grain, over everything painted so far; two copies across, shifted per slab so they do not repeat */
  const grain = (g, strength, x = 0, y = 0, w = PX, h = PX) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = strength; for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) g.drawImage(image, i * PX / 2, k * PX / 2, PX / 2, PX / 2); g.restore(); };

  const paint = {
    /* black Kota: 2 x 2 ft slabs laid straight, thin joints and a round brass button where four slabs meet */
    kota: g => { const P = PX / 4; g.fillStyle = '#222526'; g.fillRect(0, 0, PX, PX);
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { g.fillStyle = shade('#222526', R(-7, 8)); g.fillRect(a * P, b * P, P, P); }
      clouds(g, 260, .05, 12, 90); grain(g, .85); specks(g, 9000, .07);
      g.fillStyle = '#5b5e5d'; for (let k = 0; k <= 4; k++) { g.fillRect(k * P - 1.1, 0, 2.2, PX); g.fillRect(0, k * P - 1.1, PX, 2.2); }
      for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) { const x = a * P, y = b * P; const q = g.createRadialGradient(x - 4, y - 4, 1, x, y, 13); q.addColorStop(0, '#f1d794'); q.addColorStop(.6, '#c4a05a'); q.addColorStop(1, '#8a6c35'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 13, 0, 6.3); g.fill(); }
      return { roughness: .3, bump: .5 }; },
    /* glazed tiles, 1 x 1 ft, with thin pale joints, in the colours of the user's pictures */
    terracotta: (g, tone) => { const [tile, joint] = { red: ['#8a2608', '#9d8272'], green: ['#2a4a33', '#8d988a'], sage: ['#566b5c', '#c6ccc0'], blue: ['#243a52', '#a9b2ba'] }[tone];
      g.fillStyle = joint; g.fillRect(0, 0, PX, PX); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { g.fillStyle = shade(tile, R(-9, 9)); g.fillRect(i * F + 1.5, k * F + 1.5, F - 3, F - 3); }
      clouds(g, 300, .04, 10, 60); grain(g, .16); specks(g, 7000, .05); return { roughness: .2, bump: .1 }; },
  };

  const build = key => { const [kind, tone] = key.split(':'), c = document.createElement('canvas'); c.width = c.height = PX; const g = c.getContext('2d'); s = 4711;
    const look = paint[paint[key] ? key : kind](g, tone), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(1 / 8, 1 / 8); map.anisotropy = 8; map.offset.set(...offset);
    return { map, ...look }; };
  const show = key => { const f = made.get(key) || made.set(key, build(key)).get(key);
    for (const m of mats) { const fresh = !m.normalMap; m.map = f.map; m.color.set('#ffffff'); m.roughness = f.roughness; m.normalMap = normal; m.normalScale.setScalar(f.bump * .5); if (fresh) m.needsUpdate = true; } };

  return { get now() { return now; }, set: key => { now = FINISHES.includes(key) ? key : FINISHES[0]; const want = now; return ready.then(() => { if (want === now) show(want); }); } };
}
