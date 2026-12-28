// Draws the layers together. The canvas, thumbnails and every export use this same code.
import { mk, cx, copyOf, join, outer, tinted, flipped } from './pix.js';
import { shape, worldBox, visualBox, leaves } from './nodes.js';
import { parts, OUTSIDE } from './strokes.js';
import { gradLine, isGrad, isPat } from './render.js';
import { applyTable, table } from './adjust.js';
import { applyFilters, bevel } from './filters.js';
import { boxOf, corners, ap } from './geo.js';

export const MODES = [['normal', 'Normal'], ['multiply', 'Multiply'], ['darken', 'Darken'], ['color-burn', 'Colour burn'], ['screen', 'Screen'], ['lighten', 'Lighten'], ['color-dodge', 'Colour dodge'], ['lighter', 'Add'], ['overlay', 'Overlay'], ['soft-light', 'Soft light'], ['hard-light', 'Hard light'], ['difference', 'Difference'], ['exclusion', 'Exclusion'], ['hue', 'Hue'], ['saturation', 'Saturation'], ['color', 'Colour'], ['luminosity', 'Luminosity']];
const gco = (b) => (!b || b === 'normal' ? 'source-over' : b);

// ---- Shapes and text
function brushOf(g, p, box) {
  if (!isGrad(p)) return isPat(p) ? p.tile.bg || '#888888' : p; const [x1, y1, x2, y2] = gradLine(p, box), q = p.t === 'rad' ? g.createRadialGradient(x1, y1, 0, x1, y1, Math.max(0.01, Math.hypot(x2 - x1, y2 - y1))) : g.createLinearGradient(x1, y1, x2, y2);
  [...p.s].sort((a, b) => a.o - b.o).forEach((s) => q.addColorStop(s.o, s.c + Math.round((s.a ?? 1) * 255).toString(16).padStart(2, '0'))); return q;
}
export function drawVector(g, n) {
  const s = shape(n); if (!s) return; g.save(); g.transform(...n.m);
  for (const p of parts(n, s)) { const v = n[p.paint]; if (!v) continue; const path = new Path2D(p.d); g.save(); if (p.side) g.clip(p.side === 'inside' ? path : new Path2D(OUTSIDE + p.d), 'evenodd'); g[p.stroke ? 'strokeStyle' : 'fillStyle'] = brushOf(g, v, s.box); if (p.stroke) { g.lineWidth = p.width; g.lineCap = n.cap; g.lineJoin = n.join; if (n.dash) g.setLineDash([n.dash, n.gap || n.dash]); g.stroke(path); } else g.fill(path, n.rule || 'nonzero'); g.restore(); }
  g.restore();
}

// ---- Effects around a layer
const far = 30000; // a shadow is drawn from a copy far off the canvas, which works in every browser
function shadow(g, src, dx, dy, blur, colour) { g.save(); g.shadowColor = colour; g.shadowBlur = blur; g.shadowOffsetX = far + dx; g.shadowOffsetY = dy; g.drawImage(src, -far, 0); g.restore(); }
const rgba = (h, a) => h + Math.round(a * 255).toString(16).padStart(2, '0');
export const FXS = [
  ['shadow', 'Drop shadow', { x: 10, y: 10, b: 20, c: '#000000', o: 0.5 }], ['inner', 'Inner shadow', { x: 5, y: 5, b: 14, c: '#000000', o: 0.5 }], ['glow', 'Outer glow', { b: 30, c: '#ffe066', o: 0.9 }], ['inglow', 'Inner glow', { b: 24, c: '#ffffff', o: 0.7 }],
  ['stroke', 'Outline', { w: 6, c: '#ffffff', o: 1 }], ['colour', 'Colour overlay', { c: '#e01e5a', o: 1 }], ['grad', 'Gradient overlay', { c: '#e01e5a', c2: '#ffb700', a: 90, o: 1 }], ['bevel', 'Bevel', { b: 14, a: 135, o: 0.7, d: 0.6 }]];
export function applyFx(src, list) {
  const on = list.filter((f) => !f.off); if (!on.length) return { cv: src, pad: 0 };
  const pad = Math.ceil(Math.max(0, ...on.map((f) => (f.k === 'shadow' ? f.b * 1.6 + Math.max(Math.abs(f.x), Math.abs(f.y)) : f.k === 'glow' ? f.b * 1.8 : f.k === 'stroke' ? f.w + 1 : 0)))), w = src.width + 2 * pad, h = src.height + 2 * pad, base = mk(w, h); cx(base).drawImage(src, pad, pad);
  const o = mk(w, h), g = cx(o), get = (k) => on.filter((f) => f.k === k), inside = (cv) => { const c = cx(cv); c.globalCompositeOperation = 'destination-in'; c.drawImage(base, 0, 0); return cv; };
  for (const f of get('shadow')) shadow(g, base, f.x, f.y, f.b, rgba(f.c, f.o)); for (const f of get('glow')) { shadow(g, base, 0, 0, f.b, rgba(f.c, f.o)); shadow(g, base, 0, 0, f.b * 0.5, rgba(f.c, f.o * 0.7)); }
  for (const f of get('stroke')) { const t = tinted(base, f.c), n = Math.min(72, Math.max(12, Math.ceil(f.w * 3))), k = mk(w, h), q = cx(k); for (const r of f.w > 8 ? [f.w, f.w * 0.55] : [f.w]) for (let i = 0; i < n; i++) q.drawImage(t, Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r); g.globalAlpha = f.o; g.drawImage(k, 0, 0); g.globalAlpha = 1; }
  let top = base; if (get('colour').length || get('grad').length) { top = copyOf(base); const q = cx(top); q.globalCompositeOperation = 'source-atop'; for (const f of get('colour')) { q.globalAlpha = f.o; q.fillStyle = f.c; q.fillRect(0, 0, w, h); } for (const f of get('grad')) { const r = (f.a * Math.PI) / 180, l = (Math.abs(Math.cos(r)) * src.width + Math.abs(Math.sin(r)) * src.height) / 2, m = q.createLinearGradient(w / 2 - Math.cos(r) * l, h / 2 - Math.sin(r) * l, w / 2 + Math.cos(r) * l, h / 2 + Math.sin(r) * l); m.addColorStop(0, f.c); m.addColorStop(1, f.c2); q.globalAlpha = f.o; q.fillStyle = m; q.fillRect(0, 0, w, h); } }
  g.drawImage(top, 0, 0);
  for (const [k, z] of [['inner', 1], ['inglow', 0]]) for (const f of get(k)) { const t = mk(w, h), big = mk(w + 2 * f.b + 20, h + 2 * f.b + 20), bg = cx(big), e = f.b + 10; bg.fillStyle = '#000'; bg.fillRect(0, 0, big.width, big.height); bg.globalCompositeOperation = 'destination-out'; bg.drawImage(base, e, e); const q = cx(t); q.save(); q.shadowColor = rgba(f.c, f.o); q.shadowBlur = f.b; q.shadowOffsetX = far + (z ? f.x : 0); q.shadowOffsetY = z ? f.y : 0; q.drawImage(big, -far - e, -e); q.restore(); g.drawImage(inside(t), 0, 0); }
  for (const f of get('bevel')) { const r = bevel(base, f.b, f.a, f.o, f.d); if (r) g.drawImage(r, 0, 0); }
  return { cv: o, pad };
}

// ---- One layer, ready to be placed. Finished layers are remembered until something in them changes.
const done = new Map(), flat = (m) => Math.abs(m[0] - 1) < 1e-6 && Math.abs(m[1]) < 1e-6 && Math.abs(m[2]) < 1e-6 && Math.abs(m[3] - 1) < 1e-6 && Math.abs(m[4] - Math.round(m[4])) < 1e-3 && Math.abs(m[5] - Math.round(m[5])) < 1e-3;
export const isFlat = (n) => n.type === 'pixel' && flat(n.m);
const LOOK = ['name', 'op', 'blend', 'hide', 'lock', 'clip', 'filters', 'mask', 'fx', 'id', 'lockA', 'filterOff'];
export function base(n, page) { // only the picture of the layer itself: { cv, x, y } or { cv, m }
  if (n.type === 'pixel') return flat(n.m) ? { cv: n.cv, x: Math.round(n.m[4]), y: Math.round(n.m[5]) } : { cv: n.cv, m: n.m };
  if (n.type === 'group') { const b = boxAll(n, page); if (!b) return null; const c = mk(b.w, b.h); layersInto(cx(c), n.ch, b, 1, page); return { cv: c, x: b.x, y: b.y }; }
  const v = visualBox(n); if (!v || !shape(n)) return null; const b = outer(v, 2); if (b.w > 16000 || b.h > 16000) return null; const c = mk(b.w, b.h), g = cx(c); g.translate(-b.x, -b.y); drawVector(g, n); return { cv: c, x: b.x, y: b.y };
}
const boxAll = (n, page) => { let b = null; for (const l of leaves([n])) { if (l.hide || l.type === 'adjust') continue; const f = finished(l, page); if (f) b = join(b, f.m ? boxOf(corners({ x: 0, y: 0, w: f.cv.width, h: f.cv.height }).map((p) => ap(f.m, p.x, p.y))) : { x: f.x, y: f.y, w: f.cv.width, h: f.cv.height }); } return b && outer(b); };
export const place = (b) => { if (!b.m) return b; const q = outer(boxOf(corners({ x: 0, y: 0, w: b.cv.width, h: b.cv.height }).map((p) => ap(b.m, p.x, p.y)))), c = mk(Math.min(q.w, 16000), Math.min(q.h, 16000)), g = cx(c); g.imageSmoothingQuality = 'high'; g.setTransform(b.m[0], b.m[1], b.m[2], b.m[3], b.m[4] - q.x, b.m[5] - q.y); g.drawImage(b.cv, 0, 0); return { cv: c, x: q.x, y: q.y }; };
export function finished(n, page, live) {
  const key = n.id, deps = [n.type, page?.w, page?.h, ...Object.keys(n).filter((k) => !LOOK.includes(k)).map((k) => n[k]), n.filterOff ? null : n.filters, n.mask, n.fx, n.type === 'text' ? !!shape(n) : 0], old = done.get(key);
  if (!live && old && old.deps.length === deps.length && old.deps.every((d, i) => d === deps[i])) return old.out;
  if (!live && old && n.type !== 'group' && n.m && old.m) { // only moved by whole pixels: shift the finished picture instead of making it again
    const k = Object.keys(n).filter((x) => !LOOK.includes(x)).indexOf('m') + 3, dx = n.m[4] - old.m[4], dy = n.m[5] - old.m[5], M = n.mask, Q = old.mask;
    if (Math.abs(dx - Math.round(dx)) < 1e-6 && Math.abs(dy - Math.round(dy)) < 1e-6 && [0, 1, 2, 3].every((i) => n.m[i] === old.m[i]) && old.deps.length === deps.length && old.deps.every((d, i) => d === deps[i] || i === k || i === deps.length - 3) && (M === Q || (M && Q && M.cv === Q.cv && M.out === Q.out && M.off === Q.off && M.x - Q.x === Math.round(dx) && M.y - Q.y === Math.round(dy))) && (!M || Q)) {
      const o = old.out && (old.out.m ? { ...old.out, m: [...old.out.m.slice(0, 4), old.out.m[4] + dx, old.out.m[5] + dy] } : { ...old.out, x: old.out.x + Math.round(dx), y: old.out.y + Math.round(dy) }); done.set(key, { deps, out: o, m: n.m, mask: n.mask }); return o; } }
  let b = base(n, page); if (b) {
    const f = !n.filterOff && n.filters?.some((x) => !x.off) && n.filters, mask = n.mask && !n.mask.off && n.mask, fx = n.fx?.some((x) => !x.off) && n.fx;
    if (f || mask || fx) { b = place(b);
      if (f) { const r = applyFilters(b.cv, f); b = { cv: r.cv, x: b.x - r.pad, y: b.y - r.pad }; }
      if (mask) { const c = copyOf(b.cv); maskWith(cx(c), mask, b.x, b.y, 1); b = { ...b, cv: c }; }
      if (fx) { const r = applyFx(b.cv, fx); b = { cv: r.cv, x: b.x - r.pad, y: b.y - r.pad }; } }
  }
  if (live) done.delete(key); else done.set(key, { deps, out: b, m: n.m, mask: n.mask }); return b;
}
export const forgetAll = () => done.clear();
// Keeps only what a mask lets through. Outside its own picture a mask is either all on or all off.
function maskWith(g, m, x, y, s) { const c = mk(g.canvas.width, g.canvas.height), q = cx(c); if (m.out) { q.fillStyle = '#000'; q.fillRect(0, 0, c.width, c.height); q.clearRect((m.x - x) * s, (m.y - y) * s, m.cv.width * s, m.cv.height * s); } q.drawImage(m.cv, (m.x - x) * s, (m.y - y) * s, m.cv.width * s, m.cv.height * s); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0); g.restore(); }
const put = (g, b, R, s) => { g.setTransform(s, 0, 0, s, -R.x * s, -R.y * s); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = b.m || s < 1 ? 'high' : 'low'; if (b.m) { g.transform(...b.m); g.drawImage(b.cv, 0, 0); } else g.drawImage(b.cv, b.x, b.y); g.setTransform(1, 0, 0, 1, 0, 0); };

function adjustInto(g, n, R, s) {
  const c = g.canvas, out = applyTable(c, table(n.adj, n.p)), op = n.op ?? 1, mask = n.mask && !n.mask.off && n.mask, mode = gco(n.blend); g.setTransform(1, 0, 0, 1, 0, 0);
  if (op >= 1 && !mask && mode === 'source-over') { g.globalAlpha = 1; g.globalCompositeOperation = 'copy'; g.drawImage(out, 0, 0); g.globalCompositeOperation = 'source-over'; return; }
  const t = mk(c.width, c.height), q = cx(t); q.drawImage(out, 0, 0); if (mask) maskWith(q, mask, R.x, R.y, s); g.globalAlpha = op; g.globalCompositeOperation = mode === 'source-over' ? 'source-atop' : mode; g.drawImage(t, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
const plain = (n) => (n.op ?? 1) >= 1 && (!n.blend || n.blend === 'normal') && !(n.mask && !n.mask.off) && !n.fx?.some((f) => !f.off) && !n.filters?.some((f) => !f.off);
// Draws a list of layers, bottom first. R is the part of the page to draw, s the scale.
export function layersInto(g, list, R, s, page, live) {
  for (let i = 0; i < list.length; i++) {
    const n = list[i], over = []; while (list[i + 1]?.clip) over.push(list[++i]); if (n.hide || n.clip) continue; const cl = over.filter((o) => !o.hide);
    if (n.type === 'adjust') { adjustInto(g, n, R, s); continue; }
    const isLive = live && (n.id === live || (n.type === 'group' && leaves([n]).some((l) => l.id === live)));
    if (n.type === 'group' && plain(n) && !cl.length) { layersInto(g, n.ch, R, s, page, live); continue; }
    if (isLive && n.mask && !n.mask.off && !cl.length && n.type === 'pixel' && !n.fx?.length && !n.filters?.length) { // painting on a layer with a mask: only work on the part that changed
      const l = base(n, page), u = mk(g.canvas.width, g.canvas.height), w = cx(u); put(w, l, R, s); maskWith(w, n.mask, R.x, R.y, s); g.globalAlpha = n.op ?? 1; g.globalCompositeOperation = gco(n.blend); g.drawImage(u, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; continue; }
    const b = finished(n, page, isLive); if (!b) continue;
    if (!cl.length) { g.globalAlpha = n.op ?? 1; g.globalCompositeOperation = gco(n.blend); put(g, b, R, s); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; continue; }
    const t = mk(g.canvas.width, g.canvas.height), q = cx(t); put(q, b, R, s); const edge = copyOf(t); // layers clipped to this one only show inside it
    for (const o of cl) { if (o.type === 'adjust') { adjustInto(q, o, R, s); continue; } const f = finished(o, page, live === o.id); if (!f) continue; const u = mk(t.width, t.height), w = cx(u); put(w, f, R, s); w.globalCompositeOperation = 'destination-in'; w.drawImage(edge, 0, 0); q.globalAlpha = o.op ?? 1; q.globalCompositeOperation = o.blend && o.blend !== 'normal' ? gco(o.blend) : 'source-atop'; q.drawImage(u, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = n.op ?? 1; g.globalCompositeOperation = gco(n.blend); g.drawImage(t, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
}
export function flatten(doc, { box = { x: 0, y: 0, w: doc.w, h: doc.h }, scale = 1, bg, kids = doc.kids } = {}) { const c = mk(box.w * scale, box.h * scale), g = cx(c); layersInto(g, kids, box, scale, doc); if (bg) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); } return c; }
export { worldBox, flipped };
