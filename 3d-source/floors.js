/* The floor finishes of the rooms and the verandah. Each one is painted by the program when first chosen, on a square that stands for 8 x 8 ft,
   over one photographed rough stone surface (Poly Haven "worn_rock_natural_01", CC0) for the grain of the stone. */
import grainURL from './tex/grain.webp'; import grainNURL from './tex/grainn.webp';

export const FINISHES = ['kota', 'oxide:charcoal', 'oxide:green', 'oxide:red', 'terracotta', 'lime:light', 'lime:dark'];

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
  const veins = (g, n, a) => { for (let i = 0; i < n; i++) { let x = R(0, PX), y = R(0, PX), t = R(0, 6.3); const path = [[x, y]]; for (let k = 0; k < 14; k++) { t += R(-.7, .7); x += Math.cos(t) * 11; y += Math.sin(t) * 11; path.push([x, y]); } wraps(g, () => { g.strokeStyle = `rgba(200,200,195,${R(a / 2, a)})`; g.lineWidth = 1; g.beginPath(); path.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke(); }); } };

  const paint = {
    /* black Kota: square slabs laid corner-wise (three diagonals in 8 ft), thin joints and a round brass button where four slabs meet */
    kota: g => { const P = PX / 3; g.fillStyle = '#222526'; g.fillRect(0, 0, PX, PX);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (const half of [0, 1]) { const cx = (a + half / 2) * P + P / 2, cy = (b + half / 2) * P, v = R(-7, 8); wraps(g, () => { g.fillStyle = shade('#222526', v); g.beginPath(); g.moveTo(cx, cy - P / 2); g.lineTo(cx + P / 2, cy); g.lineTo(cx, cy + P / 2); g.lineTo(cx - P / 2, cy); g.fill(); }); }
      clouds(g, 260, .05, 12, 90); grain(g, .85); specks(g, 9000, .07);
      g.strokeStyle = '#5b5e5d'; g.lineWidth = 2.2; for (let k = -6; k <= 6; k++) for (const d of [1, -1]) { g.beginPath(); g.moveTo(0, k * P); g.lineTo(PX, k * P + d * PX); g.stroke(); }
      for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) { if ((a + b) % 2) continue; const x = a * P / 2, y = b * P / 2; const q = g.createRadialGradient(x - 4, y - 4, 1, x, y, 13); q.addColorStop(0, '#f1d794'); q.addColorStop(.6, '#c4a05a'); q.addColorStop(1, '#8a6c35'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 13, 0, 6.3); g.fill(); }
      return { roughness: .3, bump: .5 }; },
    /* red-oxide style poured floor: one smooth polished sheet with trowel clouds, no joints */
    oxide: (g, tone) => { g.fillStyle = { charcoal: '#1c1e20', green: '#3c5c14', red: '#7c0f02' }[tone]; g.fillRect(0, 0, PX, PX); clouds(g, 220, tone === 'charcoal' ? .02 : .03); clouds(g, 600, .018, 8, 45); specks(g, 5000, .045); return { roughness: .2, bump: 0 }; },
    /* terracotta tiles, 1 x 1 ft, glazed, with thin pale joints */
    terracotta: g => { g.fillStyle = '#9d8272'; g.fillRect(0, 0, PX, PX); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { g.fillStyle = shade('#8a2608', R(-10, 10)); g.fillRect(i * F + 1.5, k * F + 1.5, F - 3, F - 3); }
      clouds(g, 300, .04, 10, 60); grain(g, .16); specks(g, 7000, .05); return { roughness: .2, bump: .1 }; },
    /* light limestone laid in the French pattern: rectangles of several sizes, tumbled edges, wide soft joints. Cells of half a foot. */
    'lime:light': g => { const N = 16, c = PX / N, used = Array.from({ length: N }, () => Array(N).fill(false)); g.fillStyle = '#cabfa8'; g.fillRect(0, 0, PX, PX);
      const free = (x, y, w, h) => { for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) if (used[(x + i) % N][(y + k) % N]) return false; return true; };
      const sizes = [[4, 6], [6, 4], [4, 4], [3, 4], [4, 3], [3, 3], [2, 4], [4, 2], [2, 3], [3, 2], [2, 2], [2, 1], [1, 2], [1, 1]];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (used[x][y]) continue; const fit = sizes.filter(([w, h]) => free(x, y, w, h)); const big = fit.filter(([w, h]) => w * h >= 9), mid = fit.filter(([w, h]) => w * h >= 4), pool = big.length ? big : mid.length ? mid : fit; const [w, h] = pool[Math.floor(R(0, pool.length - .001))];
        for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) used[(x + i) % N][(y + k) % N] = true;
        const v = R(-11, 9), j = () => R(-1.6, 1.6), x0 = x * c + 3, y0 = y * c + 3, x1 = (x + w) * c - 3, y1 = (y + h) * c - 3, edge = []; for (let t = 0; t < 6; t++) edge.push([x0 + (x1 - x0) * t / 6 + j(), y0 + j()]); for (let t = 0; t < 6; t++) edge.push([x1 + j(), y0 + (y1 - y0) * t / 6 + j()]); for (let t = 0; t < 6; t++) edge.push([x1 - (x1 - x0) * t / 6 + j(), y1 + j()]); for (let t = 0; t < 6; t++) edge.push([x0 + j(), y1 - (y1 - y0) * t / 6 + j()]);
        wraps(g, () => { g.fillStyle = shade('#b09f80', v); g.beginPath(); edge.forEach(([px, py], n) => n ? g.lineTo(px, py) : g.moveTo(px, py)); g.fill(); }); }
      clouds(g, 260, .05, 14, 70); grain(g, .34); specks(g, 9000, .08); return { roughness: .55, bump: .7 }; },
    /* dark limestone (Kadappa): 2 x 2 ft slabs, fine pale joints, faint veins */
    'lime:dark': g => { g.fillStyle = '#242528'; g.fillRect(0, 0, PX, PX); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { g.fillStyle = shade('#27282b', R(-4, 5)); g.fillRect(i * PX / 4, k * PX / 4, PX / 4, PX / 4); }
      clouds(g, 260, .035, 15, 90); grain(g, .35); specks(g, 9000, .06); veins(g, 70, .09); g.fillStyle = '#6e6c68'; for (let i = 0; i <= 4; i++) { g.fillRect(i * PX / 4 - 1, 0, 2, PX); g.fillRect(0, i * PX / 4 - 1, PX, 2); } return { roughness: .34, bump: .25 }; },
  };

  const build = key => { const [kind, tone] = key.split(':'), c = document.createElement('canvas'); c.width = c.height = PX; const g = c.getContext('2d'); s = 4711;
    const look = paint[paint[key] ? key : kind](g, tone), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(1 / 8, 1 / 8); map.anisotropy = 8; map.offset.set(...offset);
    return { map, ...look }; };
  const show = key => { const f = made.get(key) || made.set(key, build(key)).get(key);
    for (const m of mats) { const fresh = !m.normalMap; m.map = f.map; m.color.set('#ffffff'); m.roughness = f.roughness; m.normalMap = normal; m.normalScale.setScalar(f.bump * .5); if (fresh) m.needsUpdate = true; } };

  return { get now() { return now; }, set: key => { now = FINISHES.includes(key) ? key : FINISHES[0]; const want = now; return ready.then(() => { if (want === now) show(want); }); } };
}
