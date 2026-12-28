// One small store for the whole app, plus undo and redo.
// Pictures are never changed in place: a brush stroke makes a new canvas, so an undo step only has to remember the old one.
import { useSyncExternalStore } from 'react';
import { uid } from './geo.js';
import { STYLE, TYPE, find, mapIds, pathTo } from './nodes.js';
import { onFont } from './fonts.js';

export const newDoc = (name, w, h, more = {}) => ({ v: 1, id: uid() + uid(), name, unit: 'px', dpi: 72, w: Math.round(w), h: Math.round(h), kids: [], guides: { x: [], y: [] }, pick: null, ...more });
export let S = {
  screen: 'home', doc: newDoc('Untitled', 1000, 1000), sel: [], tool: 'move', view: { x: 0, y: 0, z: 1 }, size: { w: 800, h: 600 },
  fg: '#1b1a17', bg: '#ffffff', style: { ...STYLE, fill: '#e01e5a', stroke: null }, type: { ...TYPE }, poly: { n: 6 }, star: { n: 5, ratio: 0.45 }, target: 'fill', custom: 0,
  brush: { size: 40, hard: 80, op: 100, flow: 100, tip: 'round', blend: 'normal' }, tones: { range: 'mid', amount: 30 }, wand: { tol: 32, near: true, all: true }, pickMode: 'new', soft: 0, grad: { kind: 'lin', to: 'bg' }, paintOn: 'layer', quick: false, src: null, crop: null, xf: null, liq: null,
  edit: null, past: [], future: [], label: 'Open', fonts: 0, ev: {}, saved: 'saved', snap: true, grid: false, ants: true, chan: null, live: null, rev: 0,
  level: null, proof: null, plates: null, tab: 'adjust', sheet: false, lesson: null, dialog: null, float: null, toast: null, menu: null, busy: null, shift: false, alt: false,
};
try { S.level = localStorage.getItem('pl-level'); } catch { /* private window */ }
const subs = new Set();
export const set = (p) => { S = { ...S, ...(typeof p === 'function' ? p(S) : p) }; subs.forEach((f) => f()); };
export const use = (pick) => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => pick(S));
export const watch = (f) => { subs.add(f); return () => subs.delete(f); };
onFont(() => set({ fonts: S.fonts + 1 }));
export const setLevel = (level) => { try { localStorage.setItem('pl-level', level); } catch { /* not kept */ } set({ level, tool: 'move', ...(level === 'simple' && ['print', 'history'].includes(S.tab) && { tab: 'adjust' }) }); };
export const emit = (name) => set({ ev: { ...S.ev, [name]: (S.ev[name] || 0) + 1 } });
let timer; export const toast = (text) => { set({ toast: text }); clearTimeout(timer); timer = setTimeout(() => set({ toast: null }), 4200); };

// ---- History, kept within a memory budget
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, BUDGET = touch ? 260e6 : 1100e6;
const canvases = (kids, set2) => { for (const n of kids) { if (n.cv) set2.add(n.cv); if (n.mask?.cv) set2.add(n.mask.cv); if (n.ch) canvases(n.ch, set2); } };
export const weight = (docs) => { const s = new Set(); for (const d of docs) { canvases(d.kids, s); if (d.pick) s.add(d.pick.cv); } let b = 0; s.forEach((c) => { b += c.width * c.height * 4; }); return b; };
let lastKey = null, lastAt = 0;
export function push(before = S.doc, label = 'Change', key = null) {
  const now = Date.now(); if (key && key === lastKey && now - lastAt < 900) { lastAt = now; return; } lastKey = key; lastAt = now;
  let past = [...S.past.slice(-99), { doc: before, label: S.label }]; while (past.length > 3 && weight([...past.map((p) => p.doc), S.doc]) > BUDGET) past = past.slice(1);
  set({ past, future: [], label });
}
export function change(fn, { label = 'Change', key = null, ...extra } = {}) {
  const doc = typeof fn === 'function' ? fn(S.doc) : fn; if (doc === S.doc) { if (Object.keys(extra).length) set(extra); return; }
  push(S.doc, label, key); set({ doc, ...extra });
}
const tidy = (doc) => ({ doc, sel: S.sel.filter((id) => find(doc.kids, id)).length ? S.sel.filter((id) => find(doc.kids, id)) : doc.kids.length ? [doc.kids.at(-1).id] : [], edit: null, xf: null, liq: null, crop: null, live: null, paintOn: 'layer' });
export function undo() { if (S.liq || S.xf?.quad) { set({ xf: null, liq: null }); return; } if (!S.past.length) return; lastKey = null; const p = S.past.at(-1); set({ past: S.past.slice(0, -1), future: [{ doc: S.doc, label: S.label }, ...S.future], label: p.label, ...tidy(p.doc) }); emit('undo'); }
export function redo() { if (!S.future.length) return; lastKey = null; const p = S.future[0]; set({ future: S.future.slice(1), past: [...S.past, { doc: S.doc, label: S.label }], label: p.label, ...tidy(p.doc) }); }
export function jump(i) { const all = [...S.past, { doc: S.doc, label: S.label }, ...S.future]; if (i === S.past.length || !all[i]) return; lastKey = null; set({ past: all.slice(0, i), future: all.slice(i + 1), label: all[i].label, ...tidy(all[i].doc) }); }

// ---- Reading and changing layers
export const node = (id) => find(S.doc.kids, id);
let selCache = {};
export const selected = (s = S) => { if (selCache.d === s.doc && selCache.s === s.sel) return selCache.r; const r = s.sel.map((id) => find(s.doc.kids, id)).filter(Boolean); selCache = { d: s.doc, s: s.sel, r }; return r; };
export const active = (s = S) => selected(s).at(-1);
export const withKids = (kids) => (d) => (kids === d.kids ? d : { ...d, kids });
export const editNodes = (ids, fn, opt) => { const s = new Set(ids); change((d) => withKids(mapIds(d.kids, s, fn))(d), opt); };
export const liveNodes = (base, ids, fn) => { const s = new Set(ids); set({ doc: { ...S.doc, kids: mapIds(base.kids, s, fn) } }); };
// New layers go above the one that is selected
export const addNodes = (nodes, extra) => change((d) => { const top = S.sel.at(-1); if (!top || !find(d.kids, top)) return { ...d, kids: [...d.kids, ...nodes] }; return { ...d, kids: mapIds(d.kids, new Set([top]), (n) => [n, ...nodes]) }; }, { label: 'New layer', sel: nodes.map((n) => n.id), paintOn: 'layer', ...extra });
export const canEdit = (id) => { const t = pathTo(S.doc.kids, id); return t && !t.some((n) => n.lock || n.hide); };

// ---- View
export const toWorld = (x, y) => ({ x: (x - S.view.x) / S.view.z, y: (y - S.view.y) / S.view.z });
export function zoomTo(z, x = S.size.w / 2, y = S.size.h / 2) { const n = Math.min(64, Math.max(0.02, z)), v = S.view, k = n / v.z; set({ view: { z: n, x: x - (x - v.x) * k, y: y - (y - v.y) * k } }); }
export function fit(box = { x: 0, y: 0, w: S.doc.w, h: S.doc.h }, pad = 40) { const { w, h } = S.size, p = Math.min(pad, w * 0.06), z = Math.min((w - 2 * p) / Math.max(box.w, 1), (h - 2 * p) / Math.max(box.h, 1), 24); set({ view: { z, x: (w - box.w * z) / 2 - box.x * z, y: (h - box.h * z) / 2 - box.y * z } }); }
export const board = (s = S) => ({ id: 'page', name: s.doc.name, x: 0, y: 0, w: s.doc.w, h: s.doc.h, bg: null });
