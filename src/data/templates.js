// Starting designs. Every part is a normal layer, so all of it can be changed.
import { newDoc } from '../lib/store.js';
import { make } from '../lib/nodes.js';
import { move } from '../lib/geo.js';
import { pixel } from '../lib/actions.js';
import { bay, mug, BACKS, back } from './scenes.js';
import { backdrop, grow, softer } from '../lib/select.js';
import { flipped } from '../lib/pix.js';

const B = { op: 1, blend: 'normal' };
const T = (text, x, y, size, font, weight, fill, p) => make('text', { text, font, weight, size, lead: 1.05, track: 0, align: 'left', slant: 0, upper: false, curve: 0, fill, m: move(x, y), ...B, ...p });
const Rr = (x, y, w, h, fill, p) => make('rect', { w, h, fill, r: 0, m: move(x, y), ...B, ...p });
const E = (x, y, w, h, fill, p) => make('ellipse', { w, h, fill, m: move(x, y), ...B, ...p });
const P = (cv, x, y, k, p) => ({ ...pixel(cv, p), m: [k, 0, 0, k, x, y] });
const D = (name, w, h, kids, more) => ({ ...newDoc(name, w, h, more), kids });
export const cutMug = () => { const c = mug(); return pixel(c, { name: 'Mug', mask: { cv: flipped(softer(grow(backdrop(c), 1.2), 1.2)), x: 0, y: 0, out: false } }); };
const light = (p, more) => ({ id: Math.random().toString(36).slice(2, 9), type: 'adjust', adj: 'light', name: 'Light and colour', p, op: 1, blend: 'normal', ...more });
export const TEMPLATES = [
  { id: 'travel', name: 'Travel post', kind: 'Social post', make: () => D('Travel post', 1080, 1350, [P(bay(), -470, 0, 1.35, { name: 'Photo' }), light({ exposure: 6, contrast: 18, vib: 35, temp: 14 }), Rr(0, 820, 1080, 530, { t: 'lin', a: 90, s: [{ o: 0, c: '#0b2a3a', a: 0 }, { o: 1, c: '#0b2a3a', a: 0.92 }] }, { name: 'Shade' }), T('Weekend\nby the bay', 70, 1044, 146, 'dm-serif-display', 400, '#ffffff', { lead: 0.92 }), T('3 days, 2 nights, from R2 400', 74, 1274, 42, 'figtree', 800, '#ffd27a')]) },
  { id: 'product', name: 'Product advert', kind: 'Social post', make: () => { const m = cutMug(); return D('Product advert', 1080, 1080, [pixel(back(BACKS[5], 1080, 1080), { name: 'Rays' }), T('HOT', 540, 420, 430, 'anton', 400, '#c4261f', { align: 'center' }), { ...m, m: [0.72, 0, 0, 0.72, 105, 235], mask: undefined, cv: cut(m), fx: [{ k: 'shadow', x: 0, y: 26, b: 46, c: '#5a2a00', o: 0.45 }] }, T('Fresh mugs, every morning', 540, 1010, 54, 'poppins', 700, '#5a1410', { align: 'center' })]); } },
  { id: 'film', name: 'Film poster', kind: 'Print, A3', make: () => D('Film poster', 1754, 2480, [P(bay({ air: false }), -1120, -40, 2.56, { name: 'Photo' }), { id: 'gm1', type: 'adjust', adj: 'gradmap', name: 'Gradient map', p: { c1: '#12062e', c2: '#d0224f', c3: '#ffd48a' }, op: 1, blend: 'normal' }, Rr(0, 0, 1754, 2480, { t: 'lin', a: 90, s: [{ o: 0, c: '#12062e', a: 0.85 }, { o: 0.4, c: '#12062e', a: 0 }, { o: 0.62, c: '#12062e', a: 0 }, { o: 1, c: '#12062e', a: 0.95 }] }, { name: 'Shade' }), E(1130, 420, 330, 330, '#ffe2ab', { name: 'Moon', fx: [{ k: 'glow', b: 120, c: '#ffc46b', o: 0.9 }] }), T('THE LAST\nFERRY', 877, 1960, 330, 'big-shoulders', 900, '#fff1d6', { align: 'center', lead: 0.86 }), T('Some journeys only go one way', 877, 2330, 58, 'syne', 500, '#ffc9a1', { align: 'center' })], { dpi: 150 }) },
  { id: 'thumb', name: 'Video thumbnail', kind: '1280 × 720 px', make: () => D('Video thumbnail', 1280, 720, [P(bay(), 0, -120, 0.86, { name: 'Photo' }), light({ contrast: 42, vib: 55, exposure: -6 }), Rr(-60, 420, 1060, 300, '#e01e5a', { name: 'Band', slant: 0 }), T('EDIT PHOTOS\nIN 5 MINUTES', 50, 550, 122, 'archivo-black', 400, '#ffffff', { lead: 1, track: -20 }), { ...make('poly', { n: 5, star: true, ratio: 0.8, w: 210, h: 210, fill: '#ffd91a', m: move(1010, 60), ...B }), n: 16 }, T('FREE', 1115, 188, 58, 'anton', 400, '#1b1a17', { align: 'center' })]) },
  { id: 'quote', name: 'Quote card', kind: 'Social post', make: () => D('Quote card', 1080, 1080, [pixel(back(BACKS[4], 1080, 1080), { name: 'Paper' }), P(bay({ w: 1200, h: 800 }), 90, 90, 0.75, { name: 'Photo', filters: [{ id: 'oil', p: { r: 5 } }], fx: [{ k: 'stroke', w: 14, c: '#ffffff', o: 1 }, { k: 'shadow', x: 0, y: 12, b: 30, c: '#3a2a14', o: 0.35 }] }), T('Go slowly.\nLook properly.', 90, 850, 104, 'playfair-display', 700, '#2b2118', { lead: 1.08 })]) },
];
import { mk, cx } from '../lib/pix.js';
function cut(m) { const c = mk(m.cv.width, m.cv.height), g = cx(c); g.drawImage(m.cv, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(m.mask.cv, 0, 0); return c; }
