// The brush engine. A stroke is collected on its own canvas first, so opacity stays even where it crosses itself.
import { mk, cx, copyOf, join, outer, clampBox, inter } from './pix.js';
import { S, set, change, push, node, active, emit, toast } from './store.js';
import { isFlat, place, base as baseOf } from './compose.js';
import { mapIds } from './nodes.js';
import { move } from './geo.js';
import { run } from './gl.js';
import { blur } from './filters.js';

export const TIPS = [['round', 'Round'], ['chalk', 'Chalk'], ['spray', 'Spray'], ['pencil', 'Pencil'], ['flat', 'Flat marker'], ['stars', 'Stars'], ['leaves', 'Leaves'], ['splat', 'Paint splat']];
let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const tips = new Map();
export function tip(kind, size, hard, colour) {
  const key = `${kind}|${size}|${hard}|${colour}`; if (tips.has(key)) return tips.get(key); const d = Math.max(1, size), W = Math.ceil(d) + 4, c = mk(W, W), g = cx(c), r = d / 2, o = W / 2; g.translate(o, o); g.fillStyle = colour; seed = 5;
  const circle = (x, y, q) => { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  if (kind === 'round' || kind === 'pencil') { const h = kind === 'pencil' ? 0.9 : hard / 100; if (h >= 0.99 || d < 2.5) circle(0, 0, r); else { const q = g.createRadialGradient(0, 0, r * h * 0.96, 0, 0, r); for (let i = 0; i <= 8; i++) { const t = i / 8, a = Math.cos(t * Math.PI) * 0.5 + 0.5; q.addColorStop(t, colour + Math.round(a * 255).toString(16).padStart(2, '0')); } g.fillStyle = q; circle(0, 0, r); } }
  else if (kind === 'chalk' || kind === 'spray') { const n = kind === 'chalk' ? 260 : 90; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = r * (kind === 'chalk' ? Math.sqrt(rnd()) : rnd() ** 0.75) * 0.95; g.globalAlpha = 0.25 + rnd() * 0.75; const z = Math.max(0.5, (kind === 'chalk' ? d / 26 : d / 40) * (0.5 + rnd())); g.fillRect(Math.cos(a) * q - z / 2, Math.sin(a) * q - z / 2, z, z); } }
  else if (kind === 'flat') { g.rotate(-0.6); g.fillRect(-r * 0.95, -r * 0.22, r * 1.9, r * 0.44); }
  else if (kind === 'stars') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - 1.5708, q = i % 2 ? r * 0.42 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); }
  else if (kind === 'leaves') { g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.8, r, 0); g.quadraticCurveTo(0, r * 0.8, -r, 0); g.fill(); }
  else { circle(0, 0, r * 0.45); for (let i = 0; i < 16; i++) { const a = rnd() * 6.283, q = r * (0.35 + rnd() * 0.6); circle(Math.cos(a) * q, Math.sin(a) * q, r * (0.05 + rnd() * 0.16) * (1.2 - q / r)); } }
  tips.set(key, c); if (tips.size > 80) tips.delete(tips.keys().next().value); return c;
}
const SPACE = { round: 0.12, chalk: 0.2, spray: 0.25, pencil: 0.1, flat: 0.06, stars: 1.25, leaves: 0.7, splat: 0.9 }, WILD = new Set(['chalk', 'spray', 'stars', 'leaves', 'splat']);

// Makes sure a layer can be painted on: turns text and shapes into pixels and settles any resizing
export function solidLayer(n) {
  const page = S.doc, b = place(baseOf(n, page) || { cv: mk(1, 1), x: 0, y: 0 }), all = isFlat(n) ? outer(join({ x: b.x, y: b.y, w: b.cv.width, h: b.cv.height }, { x: 0, y: 0, w: page.w, h: page.h })) : outer(join({ x: b.x, y: b.y, w: b.cv.width, h: b.cv.height }, { x: 0, y: 0, w: page.w, h: page.h })), c = mk(all.w, all.h); cx(c).drawImage(b.cv, b.x - all.x, b.y - all.y);
  const keep = {}; for (const k of ['id', 'name', 'op', 'blend', 'hide', 'lock', 'clip', 'filters', 'mask', 'fx', 'lockA', 'filterOff']) if (n[k] != null) keep[k] = n[k]; return { ...keep, name: n.name || (n.type === 'text' ? n.text.split('\n')[0].slice(0, 24) : undefined), type: 'pixel', cv: c, w: c.width, h: c.height, m: move(all.x, all.y) };
}
export class Stroke {
  // kind: paint, erase or reveal. Reveal shows another picture (from) through the stroke: used by clone, dodge, blur and healing.
  constructor({ id, on = 'layer', kind = 'paint', colour = '#000000', size, hard, op = 1, flow = 1, tip: t = 'round', blend = 'normal', from, value, wet }) {
    this.before = S.doc; Object.assign(this, { id, on, kind, colour, size, hard, op, flow, tipKind: t, blend, from, value, wet }); const n = node(id); this.sel = S.doc.pick?.cv; this.lock = n?.lockA;
    if (on === 'quick') { this.base = S.doc.pick?.cv || mk(S.doc.w, S.doc.h); this.x = 0; this.y = 0; this.sel = null; }
    else if (on === 'mask') { const all = outer(join({ x: n.mask.x, y: n.mask.y, w: n.mask.cv.width, h: n.mask.cv.height }, { x: 0, y: 0, w: S.doc.w, h: S.doc.h })), c = mk(all.w, all.h), g = cx(c); if (n.mask.out) { g.fillRect(0, 0, all.w, all.h); g.clearRect(n.mask.x - all.x, n.mask.y - all.y, n.mask.cv.width, n.mask.cv.height); } g.drawImage(n.mask.cv, n.mask.x - all.x, n.mask.y - all.y); this.base = c; this.x = all.x; this.y = all.y; }
    else { const s = solidLayer(n); this.solid = s; this.base = s.cv; this.x = s.m[4]; this.y = s.m[5]; }
    this.work = copyOf(this.base); this.w = cx(this.work); this.ink = mk(this.base.width, this.base.height); this.g = cx(this.ink); this.last = null; this.rest = 0; this.all = null; this.rot = 0; this.apply();
  }
  apply() { // puts the working canvas into the document
    const { on, work, x, y } = this; if (on === 'quick') { this.pick = { cv: work, box: { x: 0, y: 0, w: work.width, h: work.height } }; set({ doc: { ...S.doc, pick: this.pick }, rev: S.rev + 1 }); return; }
    set({ live: this.id, doc: { ...S.doc, kids: mapIds(S.doc.kids, new Set([this.id]), (n) => (on === 'mask' ? { ...n, mask: { ...n.mask, cv: work, x, y, out: n.mask.out } } : { ...this.solid, cv: work, w: work.width, h: work.height, m: move(x, y) })) }, rev: S.rev + 1 });
  }
  dab(px, py, pr = 1) {
    const s = Math.max(1, this.size * (this.tipKind === 'pencil' ? 0.4 + 0.6 * pr : pr)), wild = WILD.has(this.tipKind), t = tip(this.tipKind, Math.max(1, Math.round(s * 2) / 2), this.hard, this.kind === 'paint' && this.on === 'layer' ? this.colour : '#000000'), X = px - this.x, Y = py - this.y, W = t.width, g = this.g;
    if (this.wet) { this.smear(X, Y, t); return; }
    g.globalAlpha = this.flow; if (wild) { const j = ['stars', 'leaves'].includes(this.tipKind) ? this.size * 0.5 : 0, k = ['stars', 'leaves', 'splat'].includes(this.tipKind) ? 0.5 + rnd() * 0.7 : 1; g.save(); g.translate(X + (rnd() - 0.5) * j * 2, Y + (rnd() - 0.5) * j * 2); g.rotate(rnd() * 6.283); g.scale(k, k); g.drawImage(t, -W / 2, -W / 2); g.restore(); this.mark(X, Y, this.size * 1.4); } else { g.drawImage(t, X - W / 2, Y - W / 2); this.mark(X, Y, W / 2 + 1); }
  }
  mark(X, Y, r) { this.dirty = join(this.dirty, { x: X - r, y: Y - r, w: 2 * r, h: 2 * r }); }
  smear(X, Y, t) { const W = t.width; if (this.px != null) { const c = mk(W, W), q = cx(c); q.drawImage(this.work, -(this.px - W / 2), -(this.py - W / 2)); q.globalCompositeOperation = 'destination-in'; q.drawImage(t, 0, 0); this.w.globalAlpha = this.op; this.w.drawImage(c, X - W / 2, Y - W / 2); this.w.globalAlpha = 1; this.mark(X, Y, W / 2 + 1); } this.px = X; this.py = Y; }
  to(p, pr = 1) {
    if (!this.last) { this.dab(p.x, p.y, pr); this.last = { ...p, pr }; this.show(); return; } const L = this.last, d = Math.hypot(p.x - L.x, p.y - L.y), st = Math.max(0.5, this.size * (this.wet ? 0.08 : SPACE[this.tipKind] || 0.12)); let at = st - this.rest; while (at <= d) { const k = at / d; this.dab(L.x + (p.x - L.x) * k, L.y + (p.y - L.y) * k, L.pr + (pr - L.pr) * k); at += st; } this.rest = d - (at - st); this.last = { ...p, pr }; this.show();
  }
  show() {
    if (!this.dirty) return; const D = clampBox(outer(this.dirty, 1), this.work.width, this.work.height); this.dirty = null; if (!D) return; this.all = join(this.all, D); if (!this.wet) this.blendIn(D); this.area = { x: D.x + this.x, y: D.y + this.y, w: D.w, h: D.h }; set({ rev: S.rev + 1, area: this.area });
  }
  blendIn(D) {
    const { w } = this, t = mk(D.w, D.h), q = cx(t); q.drawImage(this.ink, -D.x, -D.y); if (this.sel) { q.globalCompositeOperation = 'destination-in'; q.drawImage(this.sel, -D.x - this.x, -D.y - this.y); }
    w.save(); w.beginPath(); w.rect(D.x, D.y, D.w, D.h); w.clip(); w.clearRect(D.x, D.y, D.w, D.h); w.drawImage(this.base, 0, 0); w.globalAlpha = this.op;
    if (this.kind === 'erase') { w.globalCompositeOperation = 'destination-out'; w.drawImage(t, D.x, D.y); }
    else if (this.kind === 'reveal') { w.globalCompositeOperation = 'destination-out'; w.drawImage(t, D.x, D.y); q.globalCompositeOperation = 'source-in'; if (this.value != null) { q.fillStyle = `rgba(0,0,0,${this.value})`; q.fillRect(0, 0, D.w, D.h); } else q.drawImage(this.from.cv, this.from.x - this.x - D.x, this.from.y - this.y - D.y); w.globalCompositeOperation = 'lighter'; w.drawImage(t, D.x, D.y); }
    else { w.globalCompositeOperation = this.lock ? 'source-atop' : this.blend === 'normal' ? 'source-over' : this.blend; w.drawImage(t, D.x, D.y); }
    w.restore();
  }
  end(label) { if (this.wet && this.sel && this.all) { const c = copyOf(this.work), q = cx(c); q.globalCompositeOperation = 'destination-in'; q.drawImage(this.sel, -this.x, -this.y); const k = copyOf(this.base), z = cx(k); z.globalCompositeOperation = 'destination-out'; z.drawImage(this.sel, -this.x, -this.y); z.globalCompositeOperation = 'lighter'; z.drawImage(c, 0, 0); this.w.globalCompositeOperation = 'copy'; this.w.drawImage(k, 0, 0); this.w.globalCompositeOperation = 'source-over'; } if (S.live === this.id) set({ live: null, area: null, rev: S.rev + 1 }); push(this.before, label); }
  cancel() { set({ doc: this.before, live: null, area: null, rev: S.rev + 1 }); }
}
// ---- Sources for the retouching brushes: a changed copy of the whole layer that the brush then uncovers
const fresh = (r, w, h) => { if (!r) return null; const c = mk(w, h); cx(c).drawImage(r, 0, 0); return c; };
export function changed(cv, how, k = 0.5, range = 'mid') {
  const W = { dark: 'float w=pow(1.-l,2.);', mid: 'float w=1.-pow(abs(2.*l-1.),2.);', light: 'float w=l*l;' }[range], T = (body) => [{ f: `void main(){vec4 z=texture(t,v);vec3 k=U(z);float l=L(k);${W}${body}o=vec4(clamp(k,0.,1.)*z.a,z.a);}`, a: [k] }];
  const st = { dodge: () => T('k=k+(1.-k)*w*a.x*.75*(.35+.65*k);'), burn: () => T('k=k*(1.-w*a.x*.6);'), satup: () => T('k=l+(k-l)*(1.+a.x*1.6);'), satdown: () => T('k=l+(k-l)*(1.-a.x);'), blur: () => [...blur(2 + k * 8), { f: 'void main(){o=texture(t,v);}' }], sharp: () => [...blur(1.4), { f: 'void main(){vec4 z=texture(t0,v),q=texture(t,v);o=vec4(clamp(z.rgb+(z.rgb-q.rgb)*a.x*2.2,0.,z.a),z.a);}', a: [k] }] }[how](); return fresh(run(cv, st), cv.width, cv.height);
}
// Healing: keeps the fine texture of the source and the light and colour around the spot
export function blendSource(dest, src, hole, r) { const low = mk(dest.width, dest.height), g = cx(low); g.drawImage(dest, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(hole, 0, 0); const a = fresh(run(low, blur(r)), dest.width, dest.height); if (!a) return src; return fresh(run(src, [...blur(r), { f: 'void main(){vec4 z=texture(t0,v),q=texture(t,v),e=texture(t1,v);o=vec4(clamp(U(z)-U(q)+(e.a>.002?U(e):U(q)),0.,1.)*z.a,z.a);}' }], { img: a }), dest.width, dest.height); }
export const needLayer = () => { const n = active(); if (!n) { toast('Choose a layer first'); return null; } if (n.type === 'adjust' && S.paintOn !== 'mask') { toast('That is an adjustment. Choose a picture layer to paint on.'); return null; } if (n.type === 'group') { toast('Choose one layer inside the group'); return null; } if (n.lock || n.hide) { toast(n.lock ? 'This layer is locked' : 'This layer is hidden'); return null; } return n; };
export { change, inter, emit };
