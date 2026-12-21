import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ROOM_PRESETS, SURFACE_LABEL, toast, useStudio } from '../../store/useStore';
import type { RoomDims, RoomType } from '../../types';
import { CM_PER_FT, len } from '../../lib/format';
import { Seg } from './SurfacePanel';

const PAINTS = ['#e9e3d8', '#f4f1ea', '#d9cfc0', '#c9bba7', '#b7c0b5', '#a9b4bd', '#5f5a53'];
const FLOORS = ['#cfc6b8', '#b8ab98', '#8f8679', '#e6e0d5'];

function DimInput({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: 'cm' | 'ft'; onChange: (cm: number) => void }) {
  const toDisp = (cm: number) => (unit === 'ft' ? +(cm / CM_PER_FT).toFixed(2) : Math.round(cm));
  const [txt, setTxt] = useState(String(toDisp(value)));
  useEffect(() => setTxt(String(toDisp(value))), [value, unit]); // eslint-disable-line react-hooks/exhaustive-deps
  const commit = () => {
    const n = parseFloat(txt);
    if (!isFinite(n)) return setTxt(String(toDisp(value)));
    const cm = unit === 'ft' ? n * CM_PER_FT : n;
    onChange(Math.min(max, Math.max(min, cm)));
  };
  return (
    <div>
      <div className="flex items-end justify-between">
        <label className="label !mb-0" htmlFor={`dim-${label}`}>{label}</label>
        <span className="flex items-center gap-1">
          <input id={`dim-${label}`} inputMode="decimal" maxLength={8} value={txt} onChange={(e) => setTxt(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} className="w-20 border-b border-charcoal/20 bg-transparent py-0.5 text-right text-sm font-semibold outline-none focus:border-copper" />
          <span className="w-6 text-xs text-taupe">{unit}</span>
        </span>
      </div>
      <input type="range" className="range mt-3" min={min} max={max} step={unit === 'ft' ? CM_PER_FT / 4 : 5} value={value} onChange={(e) => onChange(+e.target.value)} aria-label={label} />
      <div className="mt-1 flex justify-between text-[10px] text-taupe"><span>{len(min, unit)}</span><span>{len(max, unit)}</span></div>
    </div>
  );
}

export default function RoomPanel() {
  const s = useStudio();
  const d = s.dims;
  const set = (p: Partial<RoomDims>) => s.setDims(p);
  const sel = s.selected;
  const changeType = (t: RoomType) => {
    s.setRoomType(t);
    toast(`Switched to ${ROOM_PRESETS[t].label}`, 'success');
  };
  return (
    <div className="space-y-8 p-5">
      <div>
        <p className="label">Room type</p>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(ROOM_PRESETS) as RoomType[]).map((t) => (
            <button key={t} onClick={() => changeType(t)} aria-pressed={s.roomType === t} className={`chip justify-center !py-2 ${s.roomType === t ? 'chip-on' : ''}`}>{ROOM_PRESETS[t].label.replace(' Lobby', '')}</button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-taupe">Changing type loads that room's preset size and starter tiles.</p>
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <p className="label !mb-0">Room dimensions</p>
          <div className="w-28"><Seg value={s.unit} onChange={(u) => s.set({ unit: u })} options={[{ v: 'cm', l: 'cm / m' }, { v: 'ft', l: 'feet' }]} /></div>
        </div>
        <div className="space-y-6">
          <DimInput label="Width" value={d.widthCm} min={120} max={1500} unit={s.unit} onChange={(v) => set({ widthCm: v })} />
          <DimInput label="Length" value={d.lengthCm} min={120} max={1500} unit={s.unit} onChange={(v) => set({ lengthCm: v })} />
          <DimInput label="Height" value={d.heightCm} min={210} max={600} unit={s.unit} onChange={(v) => set({ heightCm: v })} />
        </div>
      </div>

      <div className="border hairline p-4">
        <p className="label">Selected: {SURFACE_LABEL[sel]}</p>
        {sel === 'floor' ? (
          <div className="space-y-5">
            <DimInput label="Floor width" value={d.widthCm} min={120} max={1500} unit={s.unit} onChange={(v) => set({ widthCm: v })} />
            <DimInput label="Floor length" value={d.lengthCm} min={120} max={1500} unit={s.unit} onChange={(v) => set({ lengthCm: v })} />
          </div>
        ) : (
          <div className="space-y-5">
            <DimInput label={`${SURFACE_LABEL[sel]} length`} value={sel === 'back' || sel === 'front' ? d.widthCm : d.lengthCm} min={120} max={1500} unit={s.unit} onChange={(v) => set(sel === 'back' || sel === 'front' ? { widthCm: v } : { lengthCm: v })} />
            <DimInput label={`${SURFACE_LABEL[sel]} height`} value={d.heightCm} min={210} max={600} unit={s.unit} onChange={(v) => set({ heightCm: v })} />
            <p className="text-[11px] text-taupe">Opposite walls share a length, so the room stays rectangular.</p>
          </div>
        )}
      </div>

      <div>
        <p className="label">Wall paint (untiled areas)</p>
        <div className="flex gap-2">{PAINTS.map((c) => <button key={c} aria-label={`Paint ${c}`} onClick={() => s.set({ wallPaint: c })} className={`h-8 w-8 border border-charcoal/15 ring-offset-2 ring-offset-ivory ${s.wallPaint === c ? 'ring-2 ring-charcoal' : ''}`} style={{ background: c }} />)}</div>
        <p className="label mt-5">Floor base (untiled)</p>
        <div className="flex gap-2">{FLOORS.map((c) => <button key={c} aria-label={`Floor ${c}`} onClick={() => s.set({ floorBase: c })} className={`h-8 w-8 border border-charcoal/15 ring-offset-2 ring-offset-ivory ${s.floorBase === c ? 'ring-2 ring-charcoal' : ''}`} style={{ background: c }} />)}</div>
      </div>

      <div className="space-y-3">
        <label className="flex cursor-pointer items-center justify-between text-sm">Show furniture & fixtures<input type="checkbox" checked={s.showFurniture} onChange={(e) => s.set({ showFurniture: e.target.checked })} className="h-4 w-4 accent-[#A66F4D]" /></label>
        <label className="flex cursor-pointer items-center justify-between text-sm">Deduct door & window openings<input type="checkbox" checked={s.deductOpenings} onChange={(e) => s.set({ deductOpenings: e.target.checked })} className="h-4 w-4 accent-[#A66F4D]" /></label>
      </div>

      <button onClick={() => { s.resetRoom(); toast('Room reset', 'default'); }} className="btn-ghost btn-sm w-full"><RotateCcw size={14} /> Reset room</button>
    </div>
  );
}
