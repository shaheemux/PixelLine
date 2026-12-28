import { fillHole } from './inpaint.js';
self.onmessage = ({ data }) => { const o = fillHole(data); self.postMessage(o, [o.buffer]); };
