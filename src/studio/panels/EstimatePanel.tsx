import { useMemo, useState } from 'react';
import { ArrowRight, Info } from 'lucide-react';
import { productById, products } from '../../data/products';
import { SURFACE_LABEL, useStudio } from '../../store/useStore';
import { estimate, roomEstimate } from '../../lib/calc';
import { area, fmt, inr, len, SQFT_PER_M2, tileSize } from '../../lib/format';
import { business } from '../../config/business';
import { Seg } from './SurfacePanel';

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 py-1.5 text-[13px] ${strong ? 'font-semibold' : ''}`}>
      <span className={strong ? '' : 'text-charcoal/65'}>{k}</span>
      <span className="text-right tabular-nums">{v}</span>
    </div>
  );
}

export const Disclaimer = () => (
  <p className="flex gap-2 bg-paper p-3 text-[11px] leading-relaxed text-taupe">
    <Info size={14} className="mt-0.5 shrink-0 text-copper" />
    Estimates only. Actual requirements vary with cutting, breakage, laying pattern and site conditions. Prices are per box as shown on showroom tags; box specs are typical — confirm with SAARAN before ordering.
  </p>
);

function RoomMode({ onSummary }: { onSummary: () => void }) {
  const s = useStudio();
  const [rate, setRate] = useState<number>(business.installationRatePerSqft);
  const est = useMemo(() => roomEstimate(s.roomType, s.dims, s.surfaces, s.wastage, s.deductOpenings, rate), [s.roomType, s.dims, s.surfaces, s.wastage, s.deductOpenings, rate]);
  const u = s.unit;
  if (est.lines.length === 0)
    return <p className="border border-dashed border-charcoal/25 p-6 text-center text-sm text-taupe">Apply a tile to at least one surface to see quantities and cost.</p>;
  return (
    <div className="space-y-6">
      <div>
        <div className="flex justify-between"><p className="label !mb-0">Wastage allowance</p><span className="text-sm font-semibold">{s.wastage}%</span></div>
        <input type="range" className="range mt-3" min={0} max={25} step={1} value={s.wastage} onChange={(e) => s.set({ wastage: +e.target.value })} aria-label="Wastage percentage" />
        <p className="mt-1 text-[11px] text-taupe">8–10% is typical for straight lay; 12–15% for diagonal or patterned layouts.</p>
      </div>

      <div>
        <p className="label">Surfaces</p>
        <div className="divide-y divide-charcoal/10 border-y hairline">
          {est.lines.map((l) => (
            <div key={l.surface} className="flex items-center justify-between py-2 text-[13px]">
              <span><span className="font-semibold">{SURFACE_LABEL[l.surface]}</span> <span className="text-taupe">· {len(l.widthCm, u)} × {len(l.heightCm, u)}</span></span>
              <span className="tabular-nums">{area(l.areaM2, u)}</span>
            </div>
          ))}
        </div>
        {s.deductOpenings && <p className="mt-1 text-[11px] text-taupe">Door and window openings are deducted from wall areas.</p>}
      </div>

      {est.products.map((pl) => {
        const p = pl.product;
        const r = pl.result;
        return (
          <div key={p.id} className="border hairline p-4">
            <div className="mb-3 flex gap-3">
              <img src={p.images.thumb} alt="" className="h-12 w-12 object-cover" />
              <div className="min-w-0">
                <p className="truncate font-serif text-xl leading-tight">{p.name}</p>
                <p className="text-[10.5px] uppercase tracking-[0.1em] text-taupe">{p.sku} · {tileSize(p.tileW, p.tileH)} · {pl.surfaces.map((x) => SURFACE_LABEL[x]).join(', ')}</p>
              </div>
            </div>
            <Row k="Tiled area" v={area(r.areaM2, u)} />
            <Row k={`Required (+${s.wastage}% wastage)`} v={area(r.requiredM2, u)} />
            <Row k="Individual tiles needed" v={`${r.tiles}`} />
            <Row k={`Boxes (${p.tilesPerBox} tiles · ${fmt(p.coveragePerBoxM2)} m² each)`} v={`${r.boxes}`} strong />
            <Row k="Coverage purchased" v={area(r.purchasedM2, u)} />
            <Row k="Extra from full boxes" v={area(r.extraM2, u)} />
            <Row k="Estimated weight" v={`${fmt(r.weightKg, 0)} kg`} />
            <Row k={p.pricePerBox ? `Material cost (${inr(p.pricePerBox)}/box)` : 'Material cost'} v={r.cost == null ? 'Price on request' : inr(r.cost)} strong />
          </div>
        );
      })}

      <div className="bg-charcoal p-5 text-ivory">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sand">Estimated total</p>
        <p className="mt-1 font-serif text-4xl">{inr(est.totals.cost)}{est.totals.unpriced ? <span className="ml-1 align-top text-base">+</span> : null}</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-ivory/5 p-2"><p className="text-lg font-semibold">{est.totals.boxes}</p>boxes</div>
          <div className="bg-ivory/5 p-2"><p className="text-lg font-semibold">{est.totals.tiles}</p>tiles</div>
          <div className="bg-ivory/5 p-2"><p className="text-lg font-semibold">{fmt(est.totals.weightKg, 0)}</p>kg</div>
        </div>
        {est.totals.unpriced > 0 && <p className="mt-3 text-[11px] text-ivory/60">+ {est.totals.unpriced} tile{est.totals.unpriced > 1 ? 's are' : ' is'} priced on request and not included.</p>}
        {rate > 0 && <p className="mt-2 text-sm">Installation (est.): {inr(est.totals.installCost)} · Grand total {inr(est.totals.cost + est.totals.installCost)}</p>}
      </div>

      <div>
        <div className="flex items-end justify-between"><label className="label !mb-0" htmlFor="inst">Optional installation rate</label><span className="text-xs text-taupe">₹ per sq ft</span></div>
        <input id="inst" type="number" min={0} value={rate || ''} placeholder="0 — not included" onChange={(e) => setRate(Math.max(0, +e.target.value || 0))} className="field mt-2 !py-2 text-sm" />
      </div>
      <Disclaimer />
      <button onClick={onSummary} className="btn-copper w-full">Review summary, PDF & WhatsApp <ArrowRight size={14} /></button>
    </div>
  );
}

function ManualMode() {
  const sel = useStudio((s) => s.surfaces[s.selected].productId);
  const dims = useStudio((s) => s.dims);
  const [pid, setPid] = useState(sel ?? products[0].id);
  const p = productById(pid)!;
  const [f, setF] = useState(() => ({
    width: dims.widthCm / 100,
    height: dims.heightCm / 100,
    count: 1,
    tileW: p.tileW,
    tileH: p.tileH,
    tilesPerBox: p.tilesPerBox,
    coverage: p.coveragePerBoxM2,
    weight: p.weightPerBoxKg,
    priceMode: 'box' as 'box' | 'sqft' | 'm2',
    price: p.pricePerBox ?? 0,
    wastage: 10,
  }));
  const loadProduct = (id: string) => {
    const q = productById(id)!;
    setPid(id);
    setF((x) => ({ ...x, tileW: q.tileW, tileH: q.tileH, tilesPerBox: q.tilesPerBox, coverage: q.coveragePerBoxM2, weight: q.weightPerBoxKg, priceMode: 'box', price: q.pricePerBox ?? 0 }));
  };
  const perBox = f.priceMode === 'box' ? f.price : f.priceMode === 'sqft' ? f.price * f.coverage * SQFT_PER_M2 : f.price * f.coverage;
  const r = estimate({ areaM2: f.width * f.height * f.count, tileWcm: f.tileW, tileHcm: f.tileH, tilesPerBox: f.tilesPerBox, coveragePerBoxM2: f.coverage, weightPerBoxKg: f.weight, pricePerBox: perBox > 0 ? perBox : null, wastagePct: f.wastage });
  const num = (k: keyof typeof f, label: string, step = 0.01, suffix = '') => (
    <label className="block">
      <span className="label">{label}</span>
      <span className="relative block">
        <input type="number" step={step} min={0} value={f[k] as number} onChange={(e) => setF({ ...f, [k]: Math.max(0, +e.target.value) })} className="field !py-2 pr-10 text-sm" />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-taupe">{suffix}</span>}
      </span>
    </label>
  );
  return (
    <div className="space-y-5">
      <label className="block">
        <span className="label">Prefill from tile</span>
        <select value={pid} onChange={(e) => loadProduct(e.target.value)} className="field !py-2 text-sm">
          {products.map((x) => <option key={x.id} value={x.id}>{x.name} — {x.sku}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-3">{num('width', 'Surface width', 0.01, 'm')}{num('height', 'Surface height', 0.01, 'm')}{num('count', 'No. of surfaces', 1)}</div>
      <div className="grid grid-cols-2 gap-3">{num('tileW', 'Tile width', 1, 'cm')}{num('tileH', 'Tile height', 1, 'cm')}{num('tilesPerBox', 'Tiles per box', 1)}{num('coverage', 'Coverage per box', 0.01, 'm²')}{num('weight', 'Weight per box', 0.5, 'kg')}{num('wastage', 'Wastage', 1, '%')}</div>
      <div>
        <p className="label">Price entered as</p>
        <Seg value={f.priceMode} onChange={(v) => setF({ ...f, priceMode: v })} options={[{ v: 'box', l: 'Per box' }, { v: 'sqft', l: 'Per sq ft' }, { v: 'm2', l: 'Per m²' }]} />
        <div className="mt-2">{num('price', 'Price (₹)', 1)}</div>
        {!productById(pid)?.pricePerBox && f.priceMode === 'box' && f.price === 0 && <p className="mt-1 text-[11px] text-copper">This tile is priced on request — enter a rate to estimate cost.</p>}
      </div>
      <div className="border hairline p-4">
        <Row k="Surface area" v={`${fmt(r.areaM2)} m² · ${fmt(r.areaM2 * SQFT_PER_M2, 1)} sq ft`} />
        <Row k={`Required (+${f.wastage}%)`} v={`${fmt(r.requiredM2)} m²`} />
        <Row k="Tiles required" v={`${r.tiles}`} />
        <Row k="Boxes required" v={`${r.boxes}`} strong />
        <Row k="Coverage purchased" v={`${fmt(r.purchasedM2)} m²`} />
        <Row k="Extra material" v={`${fmt(r.extraM2)} m²`} />
        <Row k="Total weight" v={`${fmt(r.weightKg, 0)} kg`} />
        <Row k="Estimated cost" v={r.cost == null ? '—' : inr(r.cost)} strong />
        {r.pricePerSqft != null && <Row k="Effective rate" v={`${inr(r.pricePerSqft)}/sq ft`} />}
      </div>
      <Disclaimer />
    </div>
  );
}

export default function EstimatePanel({ onSummary }: { onSummary: () => void }) {
  const [mode, setMode] = useState<'room' | 'manual'>('room');
  return (
    <div className="space-y-6 p-5">
      <div>
        <p className="font-serif text-3xl">Quantity & cost</p>
        <p className="mt-1 text-sm text-taupe">Calculated from each tile's real size and box specification.</p>
      </div>
      <Seg value={mode} onChange={setMode} options={[{ v: 'room', l: 'From my design' }, { v: 'manual', l: 'Manual calculator' }]} />
      {mode === 'room' ? <RoomMode onSummary={onSummary} /> : <ManualMode />}
    </div>
  );
}
