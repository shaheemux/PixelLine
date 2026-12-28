// Saving in the browser, opening files and exporting.
import { S, set, watch, toast, emit, fit, newDoc, selected, addNodes } from './store.js';
import { mk, cx } from './pix.js';
import { uid, boxOf, corners } from './geo.js';
import { leaves, shape, worldBox } from './nodes.js';
import { addFont, loadFont } from './fonts.js';
import { flatten, finished, place, layersInto } from './compose.js';
import { addPicture, pixel, trim } from './actions.js';
import { printed, loadProfile } from './colour.js';
import { maxSide } from './gl.js';
import * as R from './raster.js';

let db; const memory = { docs: new Map(), fonts: new Map() };
const open = () => (db ||= new Promise((ok) => { try { const r = indexedDB.open('pixelline', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs', { keyPath: 'id' }); r.result.createObjectStore('fonts', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } }));
async function tx(store, mode, fn) { const d = await open(); if (!d) return undefined; return new Promise((ok, no) => { const t = d.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); }
export async function keep(store, v) { const d = await open(); if (!d) { memory[store].set(v.id, v); return false; } await tx(store, 'readwrite', (s) => s.put(v)); return true; }
export const all = async (store) => (await tx(store, 'readonly', (s) => s.getAll()).catch(() => null)) || [...memory[store].values()];
export const forget = (store, id) => { memory[store].delete(id); return tx(store, 'readwrite', (s) => s.delete(id)); };

// ---- A document as plain data plus a list of PNG pictures
const pngs = new WeakMap(); const toPng = (c) => { if (!pngs.has(c)) pngs.set(c, R.toBlob(c, 'image/png')); return pngs.get(c); };
async function pack(doc) { const list = [], put = (c) => { let i = list.indexOf(c); if (i < 0) { i = list.length; list.push(c); } return i; }, go = (k) => k.map((n) => { const o = { ...n }; if (n.cv) o.cv = put(n.cv); if (n.mask) o.mask = { ...n.mask, cv: put(n.mask.cv) }; if (n.ch) o.ch = go(n.ch); return o; }); const json = { ...doc, pick: null, kids: go(doc.kids) }; return { json, blobs: await Promise.all(list.map(toPng)) }; }
const toCanvas = async (b) => { const url = URL.createObjectURL(b), img = new Image(); img.src = url; await img.decode(); const c = mk(img.naturalWidth, img.naturalHeight); cx(c).drawImage(img, 0, 0); URL.revokeObjectURL(url); pngs.set(c, Promise.resolve(b)); return c; };
async function unpack({ json, blobs }) { const cs = await Promise.all(blobs.map(toCanvas)), go = (k) => k.map((n) => ({ ...n, ...(n.cv != null && { cv: cs[n.cv] }), ...(n.mask && { mask: { ...n.mask, cv: cs[n.mask.cv] } }), ...(n.ch && { ch: go(n.ch) }) })); return { guides: { x: [], y: [] }, ...json, pick: null, kids: go(json.kids) }; }

let timer, seen;
export async function saveNow() { clearTimeout(timer); const doc = S.doc; if (S.screen !== 'edit' || S.live) return; try { const p = await pack(doc), k = 360 / Math.max(doc.w, doc.h), thumb = flatten(doc, { scale: Math.min(1, k), bg: '#ffffff' }).toDataURL('image/jpeg', 0.8), ok = await keep('docs', { id: doc.id, name: doc.name, updated: Date.now(), w: doc.w, h: doc.h, thumb, ...p }); if (S.doc === doc) set({ saved: ok ? 'saved' : 'off' }); } catch (e) { console.error(e); set({ saved: 'off' }); } }
export function startAutosave() {
  seen = S.doc; const stop = watch(() => { if (S.doc !== seen) { const same = S.doc.kids === seen.kids && S.doc.name === seen.name && S.doc.id === seen.id; seen = S.doc; if (S.screen !== 'edit' || same) return; if (S.saved !== 'saving') set({ saved: 'saving' }); clearTimeout(timer); timer = setTimeout(function go() { if (S.live) timer = setTimeout(go, 800); else saveNow(); }, 1500); } });
  const hide = () => document.visibilityState === 'hidden' && S.saved === 'saving' && saveNow(); document.addEventListener('visibilitychange', hide);
  all('fonts').then((f) => f.forEach((x) => { try { addFont(x.buf, x.name, x.id); } catch { /* skip a damaged font */ } })); return () => { stop(); document.removeEventListener('visibilitychange', hide); };
}
export function openDoc(doc, extra = {}) { if (S.screen === 'edit' && S.saved === 'saving') saveNow(); clearTimeout(timer); seen = doc; set({ doc, screen: 'edit', sel: doc.kids.length ? [doc.kids.at(-1).id] : [], edit: null, past: [], future: [], label: 'Open', tool: 'move', lesson: null, tab: 'adjust', saved: 'saved', paintOn: 'layer', quick: false, crop: null, xf: null, liq: null, src: null, live: null, float: null, plates: null, chan: null, ...extra }); requestAnimationFrame(() => requestAnimationFrame(() => fit())); }
export const openSaved = async (d) => openDoc(await unpack(d));
export const docFonts = (doc) => Promise.all([...new Set(leaves(doc.kids).filter((n) => n.type === 'text').map((n) => `${n.font}|${n.weight}`))].map((k) => { const [f, w] = k.split('|'); return loadFont(f, +w).catch(() => {}); }));

// ---- Giving the person a file
export function download(blob, name) { if (window.plSave) return window.plSave(blob, name); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
const clean = (s) => (s || 'picture').replace(/[\\/:*?"<>|]+/g, '').trim() || 'picture', b64 = (buf) => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const MAGIC = 'PIXELLINE1\n';
// The PixelLine file: a short heading, the layers as text, then every picture as a PNG
export async function projectBlob(doc = S.doc) { const { json, blobs } = await pack(doc), used = new Set(leaves(doc.kids).filter((n) => n.type === 'text').map((n) => n.font)), own = (await all('fonts')).filter((f) => used.has(f.id)), head = new TextEncoder().encode(JSON.stringify({ app: 'PixelLine', doc: json, sizes: blobs.map((b) => b.size), fonts: own.map((f) => ({ id: f.id, name: f.name, data: b64(f.buf) })) })), n = new Uint8Array(4); new DataView(n.buffer).setUint32(0, head.length); return new Blob([MAGIC, n, head, ...blobs], { type: 'application/octet-stream' }); }
async function readProject(buf) { const u = new Uint8Array(buf); if (new TextDecoder().decode(u.subarray(0, MAGIC.length)) !== MAGIC) throw new Error('This is not a PixelLine file'); const at = MAGIC.length, n = new DataView(buf).getUint32(at), j = JSON.parse(new TextDecoder().decode(u.subarray(at + 4, at + 4 + n))); let p = at + 4 + n; const blobs = j.sizes.map((s) => { const b = new Blob([u.subarray(p, p + s)], { type: 'image/png' }); p += s; return b; }); for (const f of j.fonts || []) { const b = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0)).buffer; addFont(b, f.name, f.id); await keep('fonts', { id: f.id, name: f.name, buf: b }); } return { ...(await unpack({ json: j.doc, blobs })), id: uid() + uid() }; }

// o: { kind, what, space, id, scale, clear, bg, quality, marks, bleed }
export async function exportAs(o) {
  const doc = S.doc, { kind, space = 'rgb', id = 'srgb', scale = 1 } = o, name = clean(doc.name); if (kind === 'pixl') { await download(await projectBlob(), `${name}.pixl`); return emit('export'); }
  await docFonts(doc); if (space === 'cmyk') await loadProfile(id); const sel = selected().filter((n) => n.type !== 'adjust');
  if (kind === 'psd') { const page = { w: doc.w, h: doc.h }, get = (n) => { const f = finished(n, doc); return f && place(f); }, adj = leaves(doc.kids).some((n) => n.type === 'adjust' && !n.hide && (n.op ?? 1) > 0), full = flatten(doc), b = await R.psd({ kids: doc.kids, page, dpi: doc.dpi, space, id, doc, get, flatten: flatten(doc, { bg: '#ffffff' }), extra: adj && { name: 'Finished picture', cv: full } }); await download(b, `${name}.psd`); return emit('export'); }
  let box = { x: 0, y: 0, w: doc.w, h: doc.h }, kids = doc.kids; if (o.what === 'layer' && sel.length) { const f = sel.map((n) => finished(n, doc)).filter(Boolean).map(place); if (f.length) box = boxOf(f.flatMap((b) => corners({ x: b.x, y: b.y, w: b.cv.width, h: b.cv.height }))); kids = sel.map((n) => ({ ...n, clip: false })); }
  const k = Math.min(scale, Math.sqrt(R.MAX / (box.w * box.h)), maxSide() / Math.max(box.w, box.h)); if (k < scale) toast('That size is too big for a browser, so it was saved at the largest size that works');
  const solid = ['jpg', 'tiff', 'pdf'].includes(kind) || !o.clear, dpi = Math.round(doc.dpi * k); let c;
  if (k <= 1) { const full = mk(box.w, box.h); layersInto(cx(full), kids, box, 1, doc); c = mk(box.w * k, box.h * k); const g = cx(c, true); if (solid) { g.fillStyle = o.bg || '#ffffff'; g.fillRect(0, 0, c.width, c.height); } g.imageSmoothingQuality = 'high'; let s = full; while (s.width > c.width * 2) { const h = mk(s.width / 2, s.height / 2); cx(h).drawImage(s, 0, 0, h.width, h.height); s = h; } g.drawImage(s, 0, 0, c.width, c.height); } else c = flatten(doc, { box, scale: k, kids, bg: solid ? o.bg || '#ffffff' : null });
  let blob; if (kind === 'png') blob = await R.png(c, dpi, id); else if (kind === 'jpg') blob = await R.jpg(c, dpi, id, o.quality || 0.92); else if (kind === 'webp') blob = await R.toBlob(c, 'image/webp', o.quality || 0.9); else if (kind === 'tiff') blob = await R.tiff(c, dpi, space, id, doc);
  else { const { makePdf } = await import('./pdf.js'), P = 96 / dpi, w = c.width * P, h = c.height * P, bl = o.bleed || 0; blob = await makePdf([{ box: { x: bl, y: bl, w: w - 2 * bl, h: h - 2 * bl }, bg: null, kids: [{ id: 'p', type: 'image', cv: c, w, h, m: [1, 0, 0, 1, 0, 0], op: 1 }] }], { space, id, doc, bleed: bl, marks: o.marks, title: doc.name, dpi }); }
  await download(blob, `${name}.${{ tiff: 'tif' }[kind] || kind}`); emit('export');
}

// ---- Opening and placing files
const LIMIT = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 12e6 : 26e6;
export async function readImage(file) { const url = URL.createObjectURL(file), img = new Image(); img.src = url; try { await img.decode(); } catch { URL.revokeObjectURL(url); throw new Error('That picture could not be read. Try a JPG, PNG or WebP. HEIC photos need converting first.'); } let w = img.naturalWidth || 1000, h = img.naturalHeight || 1000; const k = Math.min(1, Math.sqrt(LIMIT / (w * h)), maxSide() / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); const c = mk(w, h), g = cx(c); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); if (k < 1) toast(`That picture is very large, so it was opened at ${w} × ${h} pixels`); return c; }
export async function openFile(file) {
  const name = file.name.replace(/\.\w+$/, ''); if (/\.pixl$/i.test(file.name)) return openDoc(await readProject(await file.arrayBuffer()));
  if (/\.psd$/i.test(file.name)) { const r = await R.readPsd(await file.arrayBuffer()); return openDoc({ ...newDoc(name, r.w, r.h, { dpi: r.dpi, ...(r.cmyk && { mode: 'cmyk', profile: 'fogra39' }) }), kids: r.kids }, { tab: 'layers' }); }
  if (!file.type.startsWith('image/')) throw new Error('Open a photo, a PSD or a PixelLine file'); const c = await readImage(file); openDoc({ ...newDoc(name, c.width, c.height), kids: [pixel(c, { name: 'Photo' })] });
}
export const placeFile = async (file, at) => { try { if (/\.psd$/i.test(file.name)) { const r = await R.readPsd(await file.arrayBuffer()), n = { id: uid(), type: 'group', name: file.name, op: 1, blend: 'normal', ch: r.kids }; addNodes([n]); return; } addPicture(await readImage(file), file.name.replace(/\.\w+$/, ''), at); } catch (e) { toast(e.message); } };
export async function ownFont(file) { const buf = await file.arrayBuffer(); try { const f = addFont(buf, file.name); await keep('fonts', { id: f.id, name: f.name, buf }).catch(() => {}); return f; } catch { throw new Error('That font could not be read. Use a .ttf, .otf or .woff file.'); } }
export { printed, shape, worldBox, trim };
