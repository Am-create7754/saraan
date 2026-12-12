import { RotateCw, Trash2, Wand2 } from 'lucide-react';
import { productById } from '../../data/products';
import { SURFACE_LABEL, toast, useStudio } from '../../store/useStore';
import { len, tileSize } from '../../lib/format';
import { surfaceSize } from '../../lib/room';

const GROUTS = [
  { c: '#f3efe8', n: 'Bright white' },
  { c: '#d9d3c7', n: 'Ivory' },
  { c: '#b8ad9c', n: 'Sand' },
  { c: '#8c8780', n: 'Grey' },
  { c: '#5e5a55', n: 'Charcoal' },
  { c: '#2b2a28', n: 'Black' },
  { c: '#b9955c', n: 'Gold epoxy' },
];

export function Seg<T extends string | number>({ value, options, onChange, disabled }: { value: T; options: { v: T; l: string; disabled?: boolean }[]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div className={`grid border hairline ${disabled ? 'opacity-40' : ''}`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map((o) => (
        <button key={String(o.v)} disabled={disabled || o.disabled} onClick={() => onChange(o.v)} aria-pressed={value === o.v} className={`px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${value === o.v ? 'bg-charcoal text-ivory' : 'hover:bg-paper'}`}>
          {o.l}
        </button>
      ))}
    </div>
  );
}

export default function SurfacePanel({ onBrowse }: { onBrowse: () => void }) {
  const sel = useStudio((s) => s.selected);
  const a = useStudio((s) => s.surfaces[s.selected]);
  const dims = useStudio((s) => s.dims);
  const unit = useStudio((s) => s.unit);
  const grout = useStudio((s) => s.grout);
  const setGrout = useStudio((s) => s.setGrout);
  const update = useStudio((s) => s.updateSurface);
  const clear = useStudio((s) => s.clearSurface);
  const allWalls = useStudio((s) => s.applyToAllWalls);
  const p = productById(a.productId);
  const [w, h] = surfaceSize(sel, dims);
  const isFloor = sel === 'floor';
  const square = p ? p.tileW === p.tileH : false;
  const fullH = a.tileHeightCm == null || a.tileHeightCm >= dims.heightCm;

  return (
    <div className="space-y-7 p-5">
      {p ? (
        <div className="flex gap-4">
          <img src={p.images.thumb} alt="" className="h-24 w-24 object-cover" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-taupe">{SURFACE_LABEL[sel]}</p>
            <p className="font-serif text-2xl leading-tight">{p.name}</p>
            <p className="text-[11px] uppercase tracking-[0.1em] text-taupe">{p.sku} · {tileSize(p.tileW, p.tileH)} · {p.finish}</p>
            <div className="mt-2 flex gap-3 text-[11px] font-semibold uppercase tracking-[0.1em]">
              <button onClick={onBrowse} className="link-u text-copper">Change</button>
              <button onClick={() => clear(sel)} className="link-u flex items-center gap-1 text-charcoal/60"><Trash2 size={12} /> Remove</button>
            </div>
          </div>
        </div>
      ) : (
        <div className="border border-dashed border-charcoal/25 p-6 text-center">
          <p className="font-serif text-2xl">No tile on the {SURFACE_LABEL[sel].toLowerCase()}</p>
          <p className="mt-1 text-sm text-taupe">Pick a tile from the catalogue to apply it here.</p>
          <button onClick={onBrowse} className="btn-primary btn-sm mt-4">Browse tiles</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="bg-paper p-3"><p className="label !mb-0.5">{isFloor ? 'Width' : 'Wall length'}</p>{len(w, unit)}</div>
        <div className="bg-paper p-3"><p className="label !mb-0.5">{isFloor ? 'Length' : 'Wall height'}</p>{len(h, unit)}</div>
      </div>

      <div className={p ? '' : 'pointer-events-none opacity-40'}>
        <p className="label">Layout direction</p>
        <Seg value={a.orientation} onChange={(v) => update(sel, { orientation: v })} options={[{ v: 'horizontal', l: 'Horizontal' }, { v: 'vertical', l: 'Vertical' }]} disabled={square} />
        {square && <p className="mt-1 text-[11px] text-taupe">Square tiles look the same either way — use pattern rotation instead.</p>}

        <p className="label mt-5">Laying pattern</p>
        <Seg value={a.layout} onChange={(v) => update(sel, { layout: v })} options={[{ v: 'stack', l: 'Straight grid' }, { v: 'brick', l: 'Brick ½ offset' }]} />
        {p?.pattern && a.layout === 'brick' && <p className="mt-1 text-[11px] text-copper">Pattern tiles are designed to align — a straight grid usually looks best.</p>}

        <p className="label mt-5 flex items-center gap-1.5"><RotateCw size={12} /> Pattern rotation (each tile)</p>
        <Seg value={a.rotation} onChange={(v) => update(sel, { rotation: v })} options={[0, 90, 180, 270].map((r) => ({ v: r, l: `${r}°`, disabled: !square && (r === 90 || r === 270) }))} />

        {!isFloor && (
          <>
            <p className="label mt-5">Tiled height</p>
            <Seg value={fullH ? 'full' : 'part'} onChange={(v) => update(sel, { tileHeightCm: v === 'full' ? null : Math.min(dims.heightCm, 210) })} options={[{ v: 'full', l: 'Full height' }, { v: 'part', l: 'Up to height' }]} />
            {!fullH && (
              <div className="mt-3">
                <div className="flex justify-between text-xs"><span className="text-taupe">Tiles up to</span><span className="font-semibold">{len(a.tileHeightCm ?? dims.heightCm, unit)}</span></div>
                <input type="range" className="range mt-2" min={60} max={dims.heightCm} step={5} value={a.tileHeightCm ?? dims.heightCm} onChange={(e) => update(sel, { tileHeightCm: +e.target.value })} aria-label="Tiled height" />
              </div>
            )}
          </>
        )}
        {!isFloor && p && (
          <button onClick={() => { allWalls(p.id); toast('Applied to all walls', 'success'); }} className="btn-ghost btn-sm mt-5 w-full"><Wand2 size={14} /> Use {p.name} on all walls</button>
        )}
      </div>

      <div>
        <p className="label">Grout colour <span className="normal-case tracking-normal text-taupe">(all surfaces)</span></p>
        <div className="flex flex-wrap items-center gap-2">
          {GROUTS.map((g) => (
            <button key={g.c} title={g.n} aria-label={`Grout ${g.n}`} onClick={() => setGrout({ color: g.c })} className={`h-8 w-8 border border-charcoal/15 ring-offset-2 ring-offset-ivory ${grout.color === g.c ? 'ring-2 ring-charcoal' : ''}`} style={{ background: g.c }} />
          ))}
          <label className="relative h-8 w-8 cursor-pointer overflow-hidden border border-charcoal/15 bg-[conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]" title="Custom colour">
            <input type="color" value={grout.color} onChange={(e) => setGrout({ color: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Custom grout colour" />
          </label>
        </div>
        <div className="mt-5 flex justify-between text-xs"><span className="label !mb-0">Grout spacing</span><span className="font-semibold">{grout.mm} mm</span></div>
        <input type="range" className="range mt-2" min={0} max={10} step={0.5} value={grout.mm} onChange={(e) => setGrout({ mm: +e.target.value })} aria-label="Grout spacing in millimetres" />
        <p className="mt-2 text-[11px] text-taupe">Large-format vitrified tiles are usually laid with 1.5–3 mm joints.</p>
      </div>
    </div>
  );
}
