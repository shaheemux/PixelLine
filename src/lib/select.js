// Selections. A selection is a canvas as big as the page: solid where selected, see-through where not.
import { mk, cx, alphaBox, copyOf } from './pix.js';
import { run } from './gl.js';
import { blur } from './filters.js';
import { S, change, emit, toast } from './store.js';
import { flatten } from './compose.js';

const wrap = (cv) => { const box = alphaBox(cv); return box ? { cv, box } : null; };
export const setPick = (cv, label = 'Select') => { change((d) => ({ ...d, pick: cv ? wrap(cv) : null }), { label }); if (cv) emit('pick'); };
export const clearPick = () => S.doc.pick && setPick(null, 'Deselect');
// Adds a new area to the selection, takes it away, or keeps only the overlap
export function mixPick(cv, mode = S.pickMode, soft = S.soft, label = 'Select') {
  let n = soft > 0 ? softer(cv, soft) : cv; const old = S.doc.pick?.cv; if (mode !== 'new' && old) { const c = copyOf(old), g = cx(c); g.globalCompositeOperation = mode === 'add' ? 'source-over' : mode === 'cut' ? 'destination-out' : 'destination-in'; g.drawImage(n, 0, 0); n = c; } else if (mode === 'cut' || mode === 'both') return; setPick(n, label);
}
export const pathMask = (draw) => { const c = mk(S.doc.w, S.doc.h), g = cx(c); g.fillStyle = '#000'; g.beginPath(); draw(g); g.fill('evenodd'); return c; };
const out = (r, w, h) => { const c = mk(w, h); cx(c).drawImage(r, 0, 0); return c; };
export const softer = (cv, r) => { const g = run(cv, [...blur(r / 2), { f: 'void main(){o=vec4(0,0,0,texture(t,v).a);}' }]); return g ? out(g, cv.width, cv.height) : cv; };
export const grow = (cv, px) => { const g = run(cv, [...blur(Math.abs(px) / 1.6), { f: 'void main(){o=vec4(0,0,0,smoothstep(a.x-.03,a.x+.03,texture(t,v).a));}', a: [px > 0 ? 0.055 : 0.945] }]); return g ? out(g, cv.width, cv.height) : cv; };
export const smooth = (cv, r) => { const g = run(cv, [...blur(r), { f: 'void main(){o=vec4(0,0,0,smoothstep(.42,.58,texture(t,v).a));}' }]); return g ? out(g, cv.width, cv.height) : cv; };
export const invert = () => { const c = mk(S.doc.w, S.doc.h), g = cx(c); g.fillRect(0, 0, c.width, c.height); if (S.doc.pick) { g.globalCompositeOperation = 'destination-out'; g.drawImage(S.doc.pick.cv, 0, 0); } setPick(c, 'Invert selection'); };
export const all = () => { const c = mk(S.doc.w, S.doc.h); cx(c).fillRect(0, 0, c.width, c.height); setPick(c, 'Select all'); };
export const modify = (how, n) => { const p = S.doc.pick?.cv; if (!p) return toast('Select something first'); if (how === 'border') { const c = copyOf(grow(p, n / 2)), g = cx(c); g.globalCompositeOperation = 'destination-out'; g.drawImage(grow(p, -n / 2), 0, 0); return setPick(c, 'Border'); } setPick({ soft: softer, grow, shrink: (c, x) => grow(c, -x), smooth }[how](p, n), 'Change selection'); };

const fromBytes = (m, w, h) => { const c = mk(w, h), g = cx(c), im = g.createImageData(w, h), d = im.data; for (let i = 0, j = 3; i < m.length; i++, j += 4) d[j] = m[i]; g.putImageData(im, 0, 0); return c; };
export const sampleOf = (all2, n) => { const c = all2 || !n ? flatten(S.doc) : flatten(S.doc, { kids: [{ ...n, hide: false, clip: false }] }); return c; };
const near = (d, i, r, g, b, a) => Math.max(Math.abs(d[i] - r), Math.abs(d[i + 1] - g), Math.abs(d[i + 2] - b), Math.abs(d[i + 3] - a));
export function flood(cv, x, y, tol, touching = true) { // magic wand and paint bucket
  const { width: w, height: h } = cv, d = cx(cv, true).getImageData(0, 0, w, h).data, m = new Uint8ClampedArray(w * h); x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return null; const p = (y * w + x) * 4, [r, g, b, a] = [d[p], d[p + 1], d[p + 2], d[p + 3]], ok = (i) => near(d, i * 4, r, g, b, a) <= tol;
  if (!touching) { for (let i = 0; i < m.length; i++) if (ok(i)) m[i] = 255; return fromBytes(m, w, h); }
  const st = [y * w + x]; while (st.length) { let i = st.pop(); if (m[i] || !ok(i)) continue; const row = i - (i % w); let l = i; while (l > row && !m[l - 1] && ok(l - 1)) l--; let up = false, dn = false; for (let k = l; k < row + w && !m[k] && ok(k); k++) { m[k] = 255; if (k >= w) { const q = !m[k - w] && ok(k - w); if (q && !up) st.push(k - w); up = q; } if (k < w * (h - 1)) { const q = !m[k + w] && ok(k + w); if (q && !dn) st.push(k + w); dn = q; } } }
  return antialias(fromBytes(m, w, h));
}
const antialias = (cv) => { const g = run(cv, [{ f: 'void main(){float s=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)s+=S(v*sz+vec2(x,y)).a*(x==0&&y==0?4.:x==0||y==0?1.5:.5);o=vec4(0,0,0,s/12.);}' }]); return g ? out(g, cv.width, cv.height) : cv; };
export function colourRange(cv, hex, tol) { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), g = run(cv, [{ f: 'void main(){vec4 z=texture(t,v);vec3 k=U(z)-a.rgb;float d=length(vec3(dot(k,vec3(.299,.587,.114))*.7,k.r-k.g,k.b-k.g));o=vec4(0,0,0,smoothstep(b.x*1.35+.02,b.x*.65,d)*z.a);}', a: c, b: [(tol / 100) * 0.9 + 0.01] }]); return g ? out(g, cv.width, cv.height) : null; }
export function lightRange(cv, which) { const g = run(cv, [{ f: 'void main(){vec4 z=texture(t,v);float l=L(U(z)),k=a.x<.5?smoothstep(.55,.85,l):a.x<1.5?smoothstep(.45,.15,l):smoothstep(.15,.4,l)*smoothstep(.85,.6,l);o=vec4(0,0,0,k*z.a);}', a: [{ light: 0, dark: 1, mid: 2 }[which]] }]); return g ? out(g, cv.width, cv.height) : null; }

// ---- Quick selection: spreads out from where you brush until the picture changes
export class Quick {
  constructor(cv) { this.k = Math.min(1, 900 / Math.max(cv.width, cv.height)); this.w = Math.max(1, Math.round(cv.width * this.k)); this.h = Math.max(1, Math.round(cv.height * this.k)); const c = mk(this.w, this.h), g = cx(c, true); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, this.w, this.h); this.d = g.getImageData(0, 0, this.w, this.h).data; this.cost = new Float32Array(this.w * this.h).fill(1e9); this.n = 0; this.mean = [0, 0, 0]; }
  dab(x, y, size) {
    const { w, h, d, cost } = this, r = Math.max(1, (size / 2) * this.k), X = x * this.k, Y = y * this.k, heap = [[]], add = (i, c) => { const b = Math.min(499, c | 0); (heap[b] ||= []).push(i); };
    for (let j = Math.max(0, Math.ceil(Y - r)); j <= Math.min(h - 1, Y + r); j++) for (let i = Math.max(0, Math.ceil(X - r)); i <= Math.min(w - 1, X + r); i++) if ((i - X) ** 2 + (j - Y) ** 2 <= r * r) { const q = j * w + i; if (cost[q] > 0) { cost[q] = 0; add(q, 0); this.n++; const k = 1 / Math.min(this.n, 4000); for (let c = 0; c < 3; c++) this.mean[c] += (d[q * 4 + c] - this.mean[c]) * k; } }
    const M = this.mean, max = 90 + r * 1.2; for (let b = 0; b < Math.min(500, max); b++) { const L = heap[b]; if (!L) continue; for (let z = 0; z < L.length; z++) { const q = L[z], c0 = cost[q]; if (c0 < b - 1) continue; const qx = q % w; for (const [p, ok] of [[q - 1, qx > 0], [q + 1, qx < w - 1], [q - w, q >= w], [q + w, q < w * (h - 1)]]) { if (!ok) continue; const a = p * 4, e = q * 4, st = Math.abs(d[a] - d[e]) + Math.abs(d[a + 1] - d[e + 1]) + Math.abs(d[a + 2] - d[e + 2]), far = Math.max(0, Math.hypot(d[a] - M[0], d[a + 1] - M[1], d[a + 2] - M[2]) - 26), c = c0 + 0.55 + st * 0.55 + far * 0.32; if (c < cost[p] && c < max) { cost[p] = c; add(p, c); } } } }
  }
  mask(W, H) { const m = new Uint8ClampedArray(this.w * this.h); for (let i = 0; i < m.length; i++) m[i] = this.cost[i] < 1e8 ? 255 : 0; const c = mk(W, H), g = cx(c); g.imageSmoothingQuality = 'high'; g.drawImage(fromBytes(m, this.w, this.h), 0, 0, W, H); return smooth(c, Math.max(1.2, 0.9 / this.k)); }
}
// ---- Best guess at the main subject: learns the colours at the edges of the picture and keeps what differs
export function subject(cv) {
  const k = 260 / Math.max(cv.width, cv.height), w = Math.max(8, Math.round(cv.width * k)), h = Math.max(8, Math.round(cv.height * k)), c = mk(w, h), g = cx(c, true); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, n = w * h, bin = new Uint16Array(n), p = new Float32Array(n), B = 12;
  for (let i = 0; i < n; i++) { const a = i * 4, x = (i % w) / w, y = Math.floor(i / w) / h; bin[i] = Math.floor((d[a] * B) / 256) * B * B + Math.floor((d[a + 1] * B) / 256) * B + Math.floor((d[a + 2] * B) / 256); const e = Math.min(x, 1 - x, y, (1 - y) * 1.6); p[i] = d[a + 3] < 20 ? 0 : e < 0.045 ? 0.02 : Math.exp(-(((x - 0.5) / 0.34) ** 2 + ((y - 0.54) / 0.4) ** 2)) * 0.75 + 0.1; }
  const pin = Float32Array.from(p), avg = (q) => { const o = new Float32Array(n), t = new Float32Array(n), r = 3; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, z = 0; for (let j = -r; j <= r; j++) { const X = x + j; if (X < 0 || X >= w) continue; const a = (y * w + x) * 4, b = (y * w + X) * 4, e = Math.exp(-(Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2])) / 40); s += q[y * w + X] * e; z += e; } t[y * w + x] = s / z; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, z = 0; for (let j = -r; j <= r; j++) { const Y = y + j; if (Y < 0 || Y >= h) continue; const a = (y * w + x) * 4, b = (Y * w + x) * 4, e = Math.exp(-(Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2])) / 40); s += t[Y * w + x] * e; z += e; } o[y * w + x] = s / z; } return o; };
  let q = p; for (let it = 0; it < 9; it++) { const F = new Float32Array(B ** 3).fill(0.5), K = new Float32Array(B ** 3).fill(0.5); let sf = 0, sk = 0; for (let i = 0; i < n; i++) { F[bin[i]] += q[i]; K[bin[i]] += 1 - q[i]; sf += q[i]; sk += 1 - q[i]; } const r = new Float32Array(n); for (let i = 0; i < n; i++) { const f = F[bin[i]] / sf, b = K[bin[i]] / sk, pr = pin[i]; r[i] = (f * pr) / (f * pr + b * (1 - pr) + 1e-9); } q = avg(avg(r)); }
  const m = new Uint8ClampedArray(n), seen = new Int32Array(n); let best = 0, id = 0; const sizes = [0]; for (let i = 0; i < n; i++) if (q[i] > 0.5 && !seen[i]) { id++; let s = 0; const st = [i]; seen[i] = id; while (st.length) { const a = st.pop(); s++; const x = a % w; for (const [b, ok] of [[a - 1, x > 0], [a + 1, x < w - 1], [a - w, a >= w], [a + w, a < n - w]]) if (ok && q[b] > 0.5 && !seen[b]) { seen[b] = id; st.push(b); } } sizes.push(s); if (s > (sizes[best] || 0)) best = id; } if (!best) return null; for (let i = 0; i < n; i++) if (seen[i] && sizes[seen[i]] > sizes[best] * 0.25) m[i] = 255;
  const o = mk(cv.width, cv.height), z = cx(o); z.imageSmoothingQuality = 'high'; z.drawImage(fromBytes(m, w, h), 0, 0, o.width, o.height); return smooth(o, 1.1 / k);
}
// Everything that matches the edges of the picture and touches them. Good for plain backdrops.
export function backdrop(cv, tol = 38) {
  const { width: w, height: h } = cv, calm = run(cv, [...blur(1.3), { f: 'void main(){o=texture(t,v);}' }]), d = cx(calm ? out(calm, w, h) : cv, true).getImageData(0, 0, w, h).data, m = new Uint8ClampedArray(w * h), st = [], step = Math.max(1, Math.round((w + h) / 160));
  const groups = () => { const cs = []; let n = 0; return { add(i) { const a = i * 4, hit = cs.find((q) => Math.hypot(q[0] - d[a], q[1] - d[a + 1], q[2] - d[a + 2]) < 26); if (hit) hit[3]++; else cs.push([d[a], d[a + 1], d[a + 2], 1]); n++; }, top: (k) => cs.filter((c) => c[3] > n * k) }; }, off = (i, P) => { const a = i * 4; let b = 1e9; for (const c of P) b = Math.min(b, Math.hypot(d[a] - c[0], d[a + 1] - c[1], d[a + 2] - c[2])); return b; };
  const G = groups(); for (let x = 0; x < w; x += step) { G.add(x); G.add((h - 1) * w + x); } for (let y = 0; y < h; y += step) { G.add(y * w); G.add(y * w + w - 1); } const P = G.top(0.04);
  // Follows slow changes, such as light falling off across a wall, and stops at sudden ones
  const ok = (i, from) => { const a = i * 4; if (d[a + 3] < 8) return true; const e = off(i, P); if (e < tol) return true; if (from < 0 || e > tol * 2.4) return false; const b = from * 4; return Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) < 12; };
  for (let x = 0; x < w; x++) for (const i of [x, (h - 1) * w + x]) if (!m[i] && ok(i, -1)) { m[i] = 255; st.push(i); } for (let y = 0; y < h; y++) for (const i of [y * w, y * w + w - 1]) if (!m[i] && ok(i, -1)) { m[i] = 255; st.push(i); }
  const next = (i) => { const x = i % w, o = []; if (x > 0) o.push(i - 1); if (x < w - 1) o.push(i + 1); if (i >= w) o.push(i - w); if (i < w * (h - 1)) o.push(i + w); return o; }; while (st.length) { const i = st.pop(); for (const q of next(i)) if (!m[q] && ok(q, i)) { m[q] = 255; st.push(q); } }
  // Gaps inside the subject that show the same backdrop, such as the handle of a mug, go too. Loose crumbs around the subject go as well.
  const G2 = groups(); for (let i = 0; i < m.length; i += 37) if (m[i]) G2.add(i); const P2 = G2.top(0.02), same = (i) => off(i, P2) < 24, seen = new Uint8Array(w * h), walk = (i0, test) => { const L = [i0]; seen[i0] = 1; for (let z = 0; z < L.length; z++) for (const q of next(L[z])) if (!seen[q] && test(q)) { seen[q] = 1; L.push(q); } return L; };
  for (let i = 0; i < m.length; i++) if (!m[i] && !seen[i] && same(i)) { const L = walk(i, (q) => !m[q] && same(q)); if (L.length > w * h * 0.002) for (const q of L) m[q] = 255; }
  seen.fill(0); for (let i = 0; i < m.length; i++) if (!m[i] && !seen[i]) { const L = walk(i, (q) => !m[q]); if (L.length < w * h * 0.0006) for (const q of L) m[q] = 255; }
  return smooth(fromBytes(m, w, h), 1.1);
}
// The moving dotted line: the edge of the selection as one path, in page units
const lines = new WeakMap();
export function outline(cv) {
  if (lines.has(cv)) return lines.get(cv); const k = Math.min(1, 1400 / Math.max(cv.width, cv.height)), w = Math.max(1, Math.round(cv.width * k)), h = Math.max(1, Math.round(cv.height * k)), c = mk(w, h), g = cx(c, true); g.drawImage(cv, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127; const p = new Path2D(), X = cv.width / w, Y = cv.height / h;
  for (let y = 0; y <= h; y++) { let s = -1; for (let x = 0; x <= w; x++) { const e = x < w && on(x, y) !== on(x, y - 1); if (e && s < 0) s = x; if (!e && s >= 0) { p.moveTo(s * X, y * Y); p.lineTo(x * X, y * Y); s = -1; } } } for (let x = 0; x <= w; x++) { let s = -1; for (let y = 0; y <= h; y++) { const e = y < h && on(x, y) !== on(x - 1, y); if (e && s < 0) s = y; if (!e && s >= 0) { p.moveTo(x * X, s * Y); p.lineTo(x * X, y * Y); s = -1; } } }
  lines.set(cv, p); return p;
}
