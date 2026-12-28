// Colour and gradient editor for fills and strokes
import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Icon, Range, Seg } from './ui.jsx';
import { S, use, change } from '../lib/store.js';
import { hexOf, inksOf, loadProfile, mix, printed, seen, shift } from '../lib/colour.js';
import { cssPaint, isGrad, isPat } from '../lib/render.js';
import { leaves } from '../lib/nodes.js';
import { PALETTES } from '../data/library.js';

const toHsv = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), d = M - Math.min(r, g, b); const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, M ? d / M : 0, M]; };
const toHex = (h, s, v) => `#${[5, 3, 1].map((n) => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, '0'); }).join('')}`;
export function Picker({ value, onChange }) {
  const [hsv, setHsv] = useState(() => toHsv(value)), [text, setText] = useState(null), box = useRef(), down = useRef(false);
  useEffect(() => { if (toHex(...hsv) !== value.toLowerCase()) setHsv(toHsv(value)); }, [value]);
  const [h, s, v] = hsv, go = (n) => { setHsv(n); onChange(toHex(...n)); };
  const pick = (e) => { const r = box.current.getBoundingClientRect(), c = (x) => Math.min(1, Math.max(0, x)); go([h, c((e.clientX - r.left) / r.width), 1 - c((e.clientY - r.top) / r.height)]); };
  return (
    <div>
      <div ref={box} role="slider" tabIndex={0} aria-label="Colour strength and brightness" aria-valuetext={value} aria-valuenow={Math.round(v * 100)} className="relative h-36 touch-none rounded" style={{ background: `linear-gradient(transparent,#000),linear-gradient(90deg,#fff,hsl(${h} 100% 50%))` }}
        onPointerDown={(e) => { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); pick(e); }} onPointerMove={(e) => down.current && pick(e)} onPointerUp={() => { down.current = false; }}
        onKeyDown={(e) => { const m = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[e.key]; if (m) { e.preventDefault(); e.stopPropagation(); go([h, Math.min(1, Math.max(0, s + m[0])), Math.min(1, Math.max(0, v + m[1]))]); } }}>
        <i className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_#000]" style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%`, background: value }} />
      </div>
      <input type="range" aria-label="Hue" className="slider hue mt-1" min="0" max="359" value={Math.round(h)} onChange={(e) => go([+e.target.value, s || 0.8, v || 0.8])} style={{ '--track': 'linear-gradient(90deg,red,#ff0,lime,#0ff,blue,#f0f,red)' }} />
      <label className="flex items-center gap-2 text-sm"><span className="size-9 shrink-0 rounded border border-[#a3a199]" style={{ background: value }} /><span className="text-mute">Hex</span>
        <input className="field uppercase" value={text ?? value} maxLength={7} onFocus={(e) => { setText(value); e.target.select(); }} onChange={(e) => { const t = e.target.value; setText(t); const m = /^#?([\da-f]{6}|[\da-f]{3})$/i.exec(t.trim()); if (m && (m[1].length === 6)) onChange(`#${m[1].toLowerCase()}`); }} onBlur={() => { const m = /^#?([\da-f]{3})$/i.exec((text || '').trim()); if (m) onChange(`#${[...m[1].toLowerCase()].map((c) => c + c).join('')}`); setText(null); }} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} /></label>
    </div>
  );
}
// Exact ink amounts, shown when the design is set up for print
function Inks({ value, onChange }) {
  const doc = use((s) => s.doc), adv = use((s) => s.level === 'advanced'); use((s) => s.fonts); const v = inksOf(value), id = doc.profile || 'fogra39', spot = doc.spots?.[value], [name, setName] = useState(null), full = ['#00a0e0', '#e0007a', '#ffe500', '#1b1a17'];
  useEffect(() => { loadProfile(id).catch(() => {}); }, [id]);
  return <div className="space-y-1">{v.map((x, i) => { const at = (k) => hexOf(seen(v.map((y, j) => (j === i ? k : y)), id)); return <label key={i} className="flex items-center gap-2 text-sm"><b className="w-3" style={{ color: i === 2 ? '#a08c00' : full[i] }}>{'CMYK'[i]}</b><input type="range" aria-label={['Cyan', 'Magenta', 'Yellow', 'Black'][i]} className="slider hue" min="0" max="100" value={Math.round(x * 100)} onChange={(e) => onChange(mix(v.map((y, j) => (j === i ? +e.target.value / 100 : Math.round(y * 100) / 100))))} style={{ '--track': `linear-gradient(90deg,${at(0)},${at(0.5)},${at(1)})` }} /><input aria-label={`${'CMYK'[i]} percent`} inputMode="numeric" className="field !h-8 !w-14 text-right" value={Math.round(x * 100)} onChange={(e) => { const n = parseFloat(e.target.value) || 0; onChange(mix(v.map((y, j) => (j === i ? Math.min(100, n) / 100 : Math.round(y * 100) / 100)))); }} /></label>; })}
    <div className="flex items-center gap-2 pt-1 text-sm"><span className="flex h-7 w-14 shrink-0 overflow-hidden rounded-sm border border-black/25"><i className="grow" style={{ background: value }} /><i className="grow" style={{ background: printed(value) }} /></span><span className="text-mute">{shift(value) > 0.3 ? 'Too bright for ink. The right half is how it prints.' : 'Prints close to what you see.'}</span></div>
    {adv && (spot ? <p className="text-sm">Spot colour: <b>{spot.name}</b></p> : name == null ? <button type="button" className="text-sm underline underline-offset-2 hover:text-accent" onClick={() => setName('')}>Make this a spot colour</button> : <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); if (name.trim()) change((d) => ({ ...d, spots: { ...d.spots, [value]: { name: name.trim(), cmyk: v } } })); setName(null); }}><input autoFocus className="field" placeholder="Name, such as PANTONE 185 C" value={name} onChange={(e) => setName(e.target.value)} /><button className="rounded bg-ink px-3 text-sm font-semibold text-white">Save</button></form>)}</div>;
}
export const Swatches = ({ list, value, onPick }) => <div className="flex flex-wrap gap-1.5">{list.map((c, i) => <button key={c + i} type="button" title={c} aria-label={`Use ${c}`} onClick={() => onPick(c)} className={`size-7 pointer-coarse:size-9 rounded-sm border ${value === c ? 'border-accent ring-2 ring-accent' : 'border-black/20'} hover:scale-110 transition-transform`} style={{ background: c }} />)}</div>;

export default function Colour({ value, onChange, none = true, flat }) {
  const doc = use((s) => s.doc), [stop, setStop] = useState(0), [pal, setPal] = useState(0);
  const adv = use((s) => s.level === 'advanced'), print = doc.mode === 'cmyk', pat = isPat(value) ? value : null, g = isGrad(value) ? value : null, kind = !value ? 'none' : pat ? 'pat' : g ? g.t : 'solid', at = g ? Math.min(stop, g.s.length - 1) : 0, base = g ? g.s[at].c : pat ? pat.tile.bg || '#e01e5a' : value || '#e01e5a';
  const used = useMemo(() => { const c = new Set(); for (const n of leaves(doc.kids)) for (const p of [n.fill, n.stroke]) { if (isGrad(p)) p.s.forEach((s) => c.add(s.c)); else if (typeof p === 'string') c.add(p); } return [...c].slice(0, 14); }, [doc]);
  const setK = (k) => { if (k === 'none') onChange(null); else if (k === 'solid') onChange(base); else onChange(g ? { ...g, v: undefined, t: k } : { t: k, a: 90, s: [{ o: 0, c: base }, { o: 1, c: base.toLowerCase() === '#ffffff' ? '#e01e5a' : '#ffffff' }] }); };
  const setC = (c) => onChange(g ? { ...g, s: g.s.map((x, i) => (i === at ? { ...x, c } : x)) } : c);
  const setS = (p) => onChange({ ...g, s: g.s.map((x, i) => (i === at ? { ...x, ...p } : x)) });
  return (
    <div className="space-y-3">
      {!flat && <Seg label="Kind of colour" value={kind} onChange={setK} options={[...(none ? [['none', 'None']] : []), ['solid', 'Solid'], ['lin', 'Linear'], ['rad', 'Radial']]} />}
      {g && <div className="space-y-2">
        <div className="checks relative mx-2 h-6 rounded-sm"><div className="absolute inset-0 rounded-sm border border-black/20" style={{ background: cssPaint({ ...g, t: 'lin', a: 0, s: [...g.s].sort((a, b) => a.o - b.o) }) }} />{g.s.map((s, i) => <button key={i} type="button" aria-label={`Gradient colour ${i + 1}`} aria-pressed={i === at} onClick={() => setStop(i)} className={`absolute top-1/2 size-5 -translate-1/2 rounded-full border-2 border-white ${i === at ? 'shadow-[0_0_0_2.5px_#e01e5a]' : 'shadow-[0_0_0_1.5px_#1b1a17]'}`} style={{ left: `${s.o * 100}%`, background: s.c }} />)}</div>
        <div className="flex items-center justify-between text-sm text-mute"><span>Editing colour {at + 1} of {g.s.length}</span><span className="flex"><Icon i={Plus} label="Add a colour to the gradient" disabled={g.s.length > 7} onClick={() => { const n = g.s[at + 1] || g.s[at - 1]; onChange({ ...g, s: [...g.s, { o: (g.s[at].o + n.o) / 2, c: g.s[at].c, a: 1 }].sort((a, b) => a.o - b.o) }); }} /><Icon i={Trash2} label="Remove this colour" disabled={g.s.length < 3} onClick={() => { onChange({ ...g, s: g.s.filter((_, i) => i !== at) }); setStop(0); }} /></span></div>
        <Range label="Position" value={g.s[at].o * 100} unit="%" onChange={(v) => setS({ o: v / 100 })} /><Range label="Opacity" value={(g.s[at].a ?? 1) * 100} unit="%" onChange={(v) => setS({ a: v / 100 })} />{g.t === 'lin' && <Range label="Angle" value={g.a} min={-180} max={180} unit="°" onChange={(a) => onChange({ ...g, a, v: undefined })} />}
      </div>}
      {value && !pat && <Picker value={base} onChange={setC} />}{value && !pat && print && <Inks value={base} onChange={setC} />}
      {!pat && adv && <div><p className="mb-1.5 flex items-center justify-between text-sm text-mute">Saved swatches<button type="button" className="underline underline-offset-2 hover:text-accent" onClick={() => change((d) => ({ ...d, swatches: (d.swatches || []).includes(base) ? d.swatches.filter((c) => c !== base) : [...(d.swatches || []), base] }))}>{(doc.swatches || []).includes(base) ? 'Remove this colour' : 'Save this colour'}</button></p><Swatches list={doc.swatches || []} value={base} onPick={setC} /></div>}
      {!pat && used.length > 0 && <div><p className="mb-1.5 text-sm text-mute">In this design</p><Swatches list={used} value={base} onPick={setC} /></div>}
      {!pat && <div><label className="mb-1.5 flex items-center gap-2 text-sm text-mute">Palette<select className="field !w-auto grow" value={pal} onChange={(e) => setPal(+e.target.value)}>{PALETTES.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}</select></label><Swatches list={PALETTES[pal].c} value={base} onPick={setC} /></div>}
    </div>
  );
}
