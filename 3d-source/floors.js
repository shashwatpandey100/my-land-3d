/* The floor finishes of the rooms and the verandah. Each one is painted by the program when first chosen, on a square that stands for 8 x 8 ft,
   over one photographed rough stone surface (Poly Haven "worn_rock_natural_01", CC0) for the grain of the stone. */
import grainURL from './tex/grain.webp'; import grainNURL from './tex/grainn.webp';

export const FINISHES = ['kota', 'oxide:charcoal', 'oxide:green', 'oxide:red', 'terracotta'];

export function makeFloors({ T, mats, load, offset, gloss }) {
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
    /* red-oxide style poured floor: one sheet without joints, deep colour, marbled by the trowel, polished to a mirror */
    oxide: (g, tone) => { const [base, dark, pale] = { charcoal: ['#121315', '#060708', '#32363a'], green: ['#3f6408', '#243f03', '#6f9222'], red: ['#6a0900', '#420400', '#931d08'] }[tone];
      g.fillStyle = base; g.fillRect(0, 0, PX, PX);
      /* trowel marks: soft, stretched patches of darker and paler colour, each turned its own way */
      const patch = (n, col, a, lo, hi) => { for (let i = 0; i < n; i++) { const x = R(0, PX), y = R(0, PX), r = R(lo, hi), turn = R(0, 3.14), thin = R(.25, .6), alpha = R(a / 3, a); wraps(g, () => { if (x + r < 0 || x - r > PX || y + r < 0 || y - r > PX) return; g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, thin); const q = g.createRadialGradient(0, 0, r * .1, 0, 0, r), c = a => col + Math.round(a * 255).toString(16).padStart(2, '0'); q.addColorStop(0, c(alpha)); q.addColorStop(.6, c(alpha * .6)); q.addColorStop(1, c(0)); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }); } };
      const k = tone === 'green' ? 1 : tone === 'red' ? .7 : .55;
      patch(90, dark, .5 * k, 90, 260); patch(80, pale, .36 * k, 70, 220); patch(140, dark, .26 * k, 30, 90); patch(120, pale, .2 * k, 20, 80); specks(g, 3000, .035);
      return { roughness: .12, bump: 0, gloss: 1 }; },
    /* terracotta tiles, 1 x 1 ft, glazed, with thin pale joints */
    terracotta: g => { g.fillStyle = '#9d8272'; g.fillRect(0, 0, PX, PX); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { g.fillStyle = shade('#8a2608', R(-10, 10)); g.fillRect(i * F + 1.5, k * F + 1.5, F - 3, F - 3); }
      clouds(g, 300, .04, 10, 60); grain(g, .16); specks(g, 7000, .05); return { roughness: .2, bump: .1 }; },
  };

  const build = key => { const [kind, tone] = key.split(':'), c = document.createElement('canvas'); c.width = c.height = PX; const g = c.getContext('2d'); s = 4711;
    const look = paint[paint[key] ? key : kind](g, tone), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(1 / 8, 1 / 8); map.anisotropy = 8; map.offset.set(...offset);
    return { map, ...look }; };
  const show = key => { const f = made.get(key) || made.set(key, build(key)).get(key);
    for (const m of mats) { const fresh = !m.normalMap; m.map = f.map; m.color.set('#ffffff'); m.roughness = f.roughness; m.normalMap = normal; m.normalScale.setScalar(f.bump * .5); m.userData.env = f.gloss ? 0 : undefined; if (f.gloss) m.envMapIntensity = 0; if (fresh) m.needsUpdate = true; } gloss.set(f.gloss || 0); };

  return { get now() { return now; }, set: key => { now = FINISHES.includes(key) ? key : FINISHES[0]; const want = now; return ready.then(() => { if (want === now) show(want); }); } };
}
