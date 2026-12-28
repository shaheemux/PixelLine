// Small helpers for canvases
export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const cx = (c, read) => c.getContext('2d', read ? { willReadFrequently: true } : undefined);
export const copyOf = (c) => { const o = mk(c.width, c.height); cx(o).drawImage(c, 0, 0); return o; };
export const inter = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), X = Math.min(a.x + a.w, b.x + b.w), Y = Math.min(a.y + a.h, b.y + b.h); return X > x && Y > y ? { x, y, w: X - x, h: Y - y } : null; };
export const join = (a, b) => { if (!a) return b; if (!b) return a; const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
export const outer = (b, p = 0) => { const x = Math.floor(b.x - p), y = Math.floor(b.y - p); return { x, y, w: Math.ceil(b.x + b.w + p) - x, h: Math.ceil(b.y + b.h + p) - y }; };
export const clampBox = (b, w, h) => inter(b, { x: 0, y: 0, w, h });
export const alphaBox = (c) => { // the smallest box around everything that is not see-through
  const { width: w, height: h } = c, d = cx(c, true).getImageData(0, 0, w, h).data; let x = w, y = h, X = -1, Y = -1; for (let j = 0, i = 3; j < h; j++) for (let k = 0; k < w; k++, i += 4) if (d[i]) { if (k < x) x = k; if (k > X) X = k; if (j < y) y = j; if (j > Y) Y = j; } return X < 0 ? null : { x, y, w: X - x + 1, h: Y - y + 1 };
};
export const tinted = (mask, colour, w = mask.width, h = mask.height) => { const c = mk(w, h), g = cx(c); g.drawImage(mask, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, w, h); return c; };
export const flipped = (c) => { const o = mk(c.width, c.height), g = cx(o); g.fillStyle = '#000'; g.fillRect(0, 0, o.width, o.height); g.globalCompositeOperation = 'destination-out'; g.drawImage(c, 0, 0); return o; };
