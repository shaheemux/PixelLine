// Ready made shapes, palettes and font pairs
const poly = (P) => `M${P.map((p) => p.map((v) => Math.round(v * 100) / 100).join(' ')).join('L')}Z`;
const ring = (n, R, r) => Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * Math.PI * 2 - Math.PI / 2, q = k % 2 ? r : R; return [50 + Math.cos(a) * q, 50 + Math.sin(a) * q]; });
const scallop = (n, R) => { const P = Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 - Math.PI / 2; return [50 + Math.cos(a) * R, 50 + Math.sin(a) * R]; }), s = Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]) / 1.75; return `M${P[0].join(' ')}${P.map((_, k) => `A${s} ${s} 0 0 1 ${P[(k + 1) % n].join(' ')}`).join('')}Z`; };
export const SHAPES = [
  { name: 'Heart', d: 'M50 90C20 66 6 50 6 32C6 18 17 8 29 8C39 8 46 14 50 22C54 14 61 8 71 8C83 8 94 18 94 32C94 50 80 66 50 90Z' },
  { name: 'Drop', d: 'M50 4C66 28 82 44 82 64A32 32 0 0 1 18 64C18 44 34 28 50 4Z' },
  { name: 'Leaf', d: 'M10 90C4 40 36 8 92 8C94 62 62 94 10 90Z' },
  { name: 'Lightning', d: 'M58 2L16 56H44L36 98L84 40H54Z' },
  { name: 'Moon', d: 'M64 8A43 43 0 1 0 92 66A36 36 0 0 1 64 8Z' },
  { name: 'Cloud', d: 'M28 80A21 21 0 0 1 24 39A27 27 0 0 1 75 34A23 23 0 0 1 75 80Z' },
  { name: 'Flame', d: 'M54 3C58 24 82 36 82 64A32 32 0 0 1 18 66C18 50 28 42 32 28C40 34 43 40 43 48C52 38 56 22 54 3Z' },
  { name: 'Mountain', d: 'M2 86L30 34H36L43 28H72L77 35L98 86Z' },
  { name: 'Wave', d: 'M2 60C16 40 30 40 44 54C58 68 74 66 98 42V88H2Z' },
  { name: 'Sun', d: `${poly(ring(16, 49, 34))}` }, { name: 'Burst', d: poly(ring(12, 49, 38)) },
  { name: 'Seal', d: scallop(16, 42) }, { name: 'Flower', d: scallop(6, 30) }, { name: 'Clover', d: scallop(4, 27) },
  { name: 'Shield', d: 'M50 4C64 13 78 17 92 17C93 56 80 82 50 97C20 82 7 56 8 17C22 17 36 13 50 4Z' },
  { name: 'Crown', d: 'M8 82L4 28L28 48L50 14L72 48L96 28L92 82Z' },
  { name: 'Speech bubble', d: 'M18 10H82A12 12 0 0 1 94 22V60A12 12 0 0 1 82 72H46L24 92V72H18A12 12 0 0 1 6 60V22A12 12 0 0 1 18 10Z' },
  { name: 'Map pin', d: 'M50 97C34 72 16 58 16 37A34 34 0 0 1 84 37C84 58 66 72 50 97ZM50 50A13 13 0 0 0 50 24A13 13 0 0 0 50 50Z' },
  { name: 'Ring', d: 'M50 4A46 46 0 0 1 50 96A46 46 0 0 1 50 4ZM50 26A24 24 0 0 0 50 74A24 24 0 0 0 50 26Z' },
  { name: 'Half circle', d: 'M4 72A46 46 0 0 1 96 72Z' }, { name: 'Quarter circle', d: 'M8 92V8A84 84 0 0 1 92 92Z' },
  { name: 'Arch', d: 'M14 96V44A36 36 0 0 1 86 44V96Z' }, { name: 'Pill', d: 'M28 28H72A22 22 0 0 1 72 72H28A22 22 0 0 1 28 28Z' },
  { name: 'Squircle', d: 'M50 4C88 4 96 12 96 50C96 88 88 96 50 96C12 96 4 88 4 50C4 12 12 4 50 4Z' },
  { name: 'Arrow', d: 'M4 38H54V14L96 50L54 86V62H4Z' }, { name: 'Chevron', d: 'M20 6H50L84 50L50 94H20L54 50Z' },
  { name: 'Plus', d: 'M36 4H64V36H96V64H64V96H36V64H4V36H36Z' }, { name: 'Tick', d: 'M4 54L20 38L40 58L82 16L97 31L40 88Z' },
  { name: 'Ribbon', d: 'M2 30H98L84 50L98 70H2L16 50Z' }, { name: 'Tag', d: 'M6 46L46 6H94V54L54 94ZM78 28A7 7 0 0 0 64 28A7 7 0 0 0 78 28Z' },
];
export const PALETTES = [
  { name: 'Studio', c: ['#1b1a17', '#ff5a1f', '#f3ede2', '#c9bfae', '#ffffff'] }, { name: 'Harbour', c: ['#0b3954', '#087e8b', '#bfd7ea', '#ff5a5f', '#f7f4ea'] },
  { name: 'Fynbos', c: ['#d81e5b', '#f0a7a0', '#3a5a40', '#a3b18a', '#fff6ec'] }, { name: 'Sunday market', c: ['#f94144', '#f8961e', '#f9c74f', '#43aa8b', '#277da1'] },
  { name: 'Ice lolly', c: ['#ff70a6', '#ff9770', '#ffd670', '#e9ff70', '#70d6ff'] }, { name: 'Late show', c: ['#1a093e', '#5a189a', '#e0218a', '#ffbd00', '#fff4d6'] },
  { name: 'Clay', c: ['#6b2d1a', '#b5532f', '#e09f6d', '#f2dcc2', '#26302b'] }, { name: 'Blueprint', c: ['#10218b', '#2b3cff', '#9db4ff', '#eef1ff', '#ff2e7e'] },
  { name: 'Mint tin', c: ['#003d33', '#00a878', '#b8f2d6', '#fffbea', '#ff8552'] }, { name: 'Greys', c: ['#000000', '#3b3b3b', '#7d7d7d', '#c4c4c4', '#f2f2f2'] },
];
export const PAIRS = [
  { head: 'anton', body: 'work-sans', use: 'Loud posters and sale signs' }, { head: 'playfair-display', body: 'raleway', use: 'Fashion, beauty and weddings' },
  { head: 'archivo-black', body: 'inter', use: 'Modern brands and tech' }, { head: 'shrikhand', body: 'poppins', use: 'Food stalls and markets' },
  { head: 'cinzel', body: 'cormorant-garamond', use: 'Luxury and jewellery' }, { head: 'bebas-neue', body: 'montserrat', use: 'Gyms, sport and film' },
  { head: 'pacifico', body: 'quicksand', use: 'Bakeries and beach shops' }, { head: 'unbounded', body: 'dm-sans', use: 'Music and nightlife' },
];
export const PRESETS = [
  { name: 'Instagram post', w: 1080, h: 1350, note: '1080 × 1350 px' }, { name: 'Story', w: 1080, h: 1920, note: '1080 × 1920 px' }, { name: 'Thumbnail', w: 1280, h: 720, note: '1280 × 720 px' },
  { name: 'Web banner', w: 1920, h: 600, note: '1920 × 600 px' }, { name: 'A4, 300 dpi', w: 2480, h: 3508, dpi: 300, print: true, note: '210 × 297 mm' }, { name: 'Photo print', w: 1800, h: 1200, dpi: 300, print: true, note: '6 × 4 inches' },
];
// Turns path text into points. Understands M, L, H, V, C, A and Z with absolute numbers.
export function toSubs(d) {
  const subs = []; let s, x = 0, y = 0; const P = (X, Y, i = null) => { const p = { x: X, y: Y, i, o: null }; s.pts.push(p); x = X; y = Y; return p; };
  for (const [, c, nums] of d.matchAll(/([MLHVCAZ])([^MLHVCAZ]*)/g)) { const v = (nums.match(/-?[\d.]+/g) || []).map(Number);
    if (c === 'M') { s = { closed: false, pts: [] }; subs.push(s); P(v[0], v[1]); } else if (c === 'L') for (let i = 0; i < v.length; i += 2) P(v[i], v[i + 1]); else if (c === 'H') P(v[0], y); else if (c === 'V') P(x, v[0]);
    else if (c === 'C') for (let i = 0; i < v.length; i += 6) { s.pts.at(-1).o = { x: v[i], y: v[i + 1] }; P(v[i + 4], v[i + 5], { x: v[i + 2], y: v[i + 3] }); }
    else if (c === 'A') for (let i = 0; i < v.length; i += 7) arc(v[i], v[i + 3], v[i + 4], v[i + 5], v[i + 6]);
    else if (c === 'Z') { const a = s.pts[0], z = s.pts.at(-1); if (s.pts.length > 2 && Math.hypot(a.x - z.x, a.y - z.y) < 0.01) { a.i = z.i; s.pts.pop(); } s.closed = true; } }
  function arc(r, big, sweep, X, Y) { const dx = (x - X) / 2, dy = (y - Y) / 2, q = Math.hypot(dx, dy); if (!q) return; const R = Math.max(r, q), k = Math.sqrt(Math.max(0, R * R - q * q)) / q * (big === sweep ? -1 : 1), cx = (x + X) / 2 + k * dy, cy = (y + Y) / 2 - k * dx, a0 = Math.atan2(y - cy, x - cx); let t = Math.atan2(Y - cy, X - cx) - a0; if (sweep && t < 0) t += 2 * Math.PI; if (!sweep && t > 0) t -= 2 * Math.PI; const n = Math.ceil(Math.abs(t) / 1.6), e = t / n, h = (4 / 3) * Math.tan(e / 4) * R; for (let i = 0; i < n; i++) { const a = a0 + e * i, b = a + e; s.pts.at(-1).o = { x: x - Math.sin(a) * h, y: y + Math.cos(a) * h }; const ex = i === n - 1 ? X : cx + Math.cos(b) * R, ey = i === n - 1 ? Y : cy + Math.sin(b) * R; P(ex, ey, { x: ex + Math.sin(b) * h, y: ey - Math.cos(b) * h }); } }
  return subs;
}
