// Liquify: a small grid remembers how far each part was pushed. Nothing is baked until Done.
import { S, set, push, node, toast } from './store.js';
import { needLayer, solidLayer } from './paint.js';
import { liquify } from './filters.js';
import { mk, cx } from './pix.js';
import { mapIds } from './nodes.js';
import { move } from './geo.js';

function begin() {
  const n = needLayer(); if (!n) return null; const s = solidLayer(n), k = Math.min(1, 220 / Math.max(s.w, s.h)), w = Math.max(4, Math.round(s.w * k)), h = Math.max(4, Math.round(s.h * k)); const q = { id: n.id, s, w, h, data: new Float32Array(w * h * 2), before: S.doc, mode: S.liqMode || 'push' }; set({ liq: q }); return q;
}
const show = (q) => { const r = liquify(q.s.cv, { w: q.w, h: q.h, data: q.data }); if (!r) return toast('This tool needs WebGL, which is switched off in this browser'); const c = mk(q.s.w, q.s.h); cx(c).drawImage(r, 0, 0); q.out = c; set({ doc: { ...S.doc, kids: mapIds(S.doc.kids, new Set([q.id]), () => ({ ...q.s, cv: c, m: move(q.s.m[4], q.s.m[5]) })) } }); };
export function start(p0) {
  const q = S.liq && node(S.liq.id) ? S.liq : begin(); if (!q) return null; const { s, w, h, data } = q, sx = w / s.w, sy = h / s.h, mode = S.liqMode || 'push', k = 0.15 + (S.tones.amount / 100) * 0.85; let last = p0, wait = 0, held = null;
  const get = (f, x, y, c) => { x = Math.min(w - 1.001, Math.max(0, x)); y = Math.min(h - 1.001, Math.max(0, y)); const X = x | 0, Y = y | 0, a = x - X, b = y - Y, i = (Y * w + X) * 2 + c; return (f[i] * (1 - a) + f[i + 2] * a) * (1 - b) + (f[i + w * 2] * (1 - a) + f[i + w * 2 + 2] * a) * b; };
  const dab = (p, dx, dy) => {
    const cxp = p.x - s.m[4], cyp = p.y - s.m[5], R = S.brush.size / 2, x0 = Math.max(0, Math.floor((cxp - R) * sx)), x1 = Math.min(w - 1, Math.ceil((cxp + R) * sx)), y0 = Math.max(0, Math.floor((cyp - R) * sy)), y1 = Math.min(h - 1, Math.ceil((cyp + R) * sy)), old = data.slice();
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const X = (i + 0.5) / sx, Y = (j + 0.5) / sy, ux = X - cxp, uy = Y - cyp, d = Math.hypot(ux, uy) / R; if (d >= 1) continue; const f = (1 - d * d) ** 2, at = (j * w + i) * 2; let mx = 0, my = 0; // where this spot now takes its picture from
      if (mode === 'push') { mx = -dx * f * k * 1.1; my = -dy * f * k * 1.1; } else if (mode === 'grow') { mx = -ux * f * 0.09 * k; my = -uy * f * 0.09 * k; } else if (mode === 'shrink') { mx = ux * f * 0.09 * k; my = uy * f * 0.09 * k; } else if (mode === 'twist') { const a = 0.09 * f * k; mx = -uy * a; my = ux * a; } else { data[at] *= 1 - f * 0.25 * k; data[at + 1] *= 1 - f * 0.25 * k; continue; }
      const gx = i + mx * sx, gy = j + my * sy; data[at] = mx + get(old, gx, gy, 0); data[at + 1] = my + get(old, gx, gy, 1); }
  };
  const go = () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; show(q); }); }; if (mode !== 'push') { dab(p0, 0, 0); go(); held = setInterval(() => { dab(last, 0, 0); go(); }, 40); }
  return { move(p) { const d = Math.hypot(p.x - last.x, p.y - last.y), n = Math.max(1, Math.ceil(d / Math.max(2, S.brush.size * 0.12))); if (mode === 'push') { for (let i = 1; i <= n; i++) dab({ x: last.x + ((p.x - last.x) * i) / n, y: last.y + ((p.y - last.y) * i) / n }, (p.x - last.x) / n, (p.y - last.y) / n); go(); } last = p; }, up() { clearInterval(held); cancelAnimationFrame(wait); wait = 0; show(q); } };
}
export const finish = () => { const q = S.liq; if (!q) return; if (q.out) push(q.before, 'Liquify'); set({ liq: null, ...(S.tool === 'liquify' && { tool: 'move' }) }); };
export const cancel = () => { const q = S.liq; if (!q) return; set({ doc: q.before, liq: null, tool: 'move' }); };
