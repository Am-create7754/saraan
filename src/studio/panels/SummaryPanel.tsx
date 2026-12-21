import { useMemo, useState } from 'react';
import { Download, FolderOpen, Loader2, MessageCircle, Save, Trash2 } from 'lucide-react';
import { productById } from '../../data/products';
import { ROOM_PRESETS, SURFACE_LABEL, SURFACES, toast, useShop, useStudio } from '../../store/useStore';
import { roomEstimate } from '../../lib/calc';
import { area, fmt, inr, len, tileSize, uid } from '../../lib/format';
import { business } from '../../config/business';
import { designEnquiry, openWhatsApp } from '../../lib/whatsapp';
import { snapshot } from '../runtime';
import { Disclaimer } from './EstimatePanel';

export default function SummaryPanel() {
  const s = useStudio();
  const shop = useShop();
  const c = shop.customer;
  const [busy, setBusy] = useState<'pdf' | 'save' | null>(null);
  const [pdfDone, setPdfDone] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const est = useMemo(
    () => roomEstimate(s.roomType, s.dims, s.surfaces, s.wastage, s.deductOpenings, business.installationRatePerSqft),
    [s.roomType, s.dims, s.surfaces, s.wastage, s.deductOpenings],
  );
  const u = s.unit;

  const validate = () => {
    const e: typeof errors = {};
    if (!c.name.trim()) e.name = 'Please enter your name';
    if (c.phone && !/^[+\d][\d\s-]{6,}$/.test(c.phone.trim())) e.phone = 'Enter a valid phone number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    setBusy('save');
    try {
      const shot = await snapshot(480);
      const n = shop.saved.length + 1;
      shop.saveDesign({ id: uid(), name: `${ROOM_PRESETS[s.roomType].label} · design ${n}`, createdAt: Date.now(), roomType: s.roomType, dims: s.dims, surfaces: s.surfaces, grout: s.grout, wastage: s.wastage, snapshot: shot ?? undefined });
      toast('Saved to My Design Collection', 'success');
    } catch {
      toast('Could not save — browser storage may be full', 'error');
    } finally {
      setBusy(null);
    }
  };

  const pdf = async () => {
    if (!validate()) return;
    setBusy('pdf');
    try {
      const shots: string[] = [];
      const a = await snapshot(1600);
      if (a) shots.push(a);
      const { designReport } = await import('../../lib/pdf');
      const ref = await designReport({ customer: c, roomType: s.roomType, dims: s.dims, est, wastage: s.wastage, unit: u, grout: s.grout, snapshots: shots, surfaces: s.surfaces });
      setPdfDone(true);
      toast(`PDF downloaded · ${ref}`, 'success');
    } catch (e) {
      console.warn(e);
      toast('Could not create the PDF. Please try again.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const enquire = () => {
    if (!validate()) return;
    openWhatsApp(designEnquiry({ customer: c, roomType: s.roomType, dims: s.dims, est, wastage: s.wastage, unit: u, grout: s.grout, savedCount: shop.saved.length, pdfDownloaded: pdfDone }));
  };

  return (
    <div className="space-y-7 p-5">
      <div>
        <p className="font-serif text-3xl">Project summary</p>
        <p className="mt-1 text-sm text-taupe">Save your design, download a branded report and send an enquiry.</p>
      </div>

      <section>
        <p className="label">Room</p>
        <p className="font-serif text-2xl">{ROOM_PRESETS[s.roomType].label}</p>
        <p className="text-sm text-taupe">{len(s.dims.widthCm, u)} W × {len(s.dims.lengthCm, u)} L × {len(s.dims.heightCm, u)} H · floor {area((s.dims.widthCm * s.dims.lengthCm) / 10000, u)}</p>
        <ul className="mt-3 divide-y divide-charcoal/10 border-y hairline">
          {SURFACES.map((k) => {
            const p = s.surfaces[k].productId ? productById(s.surfaces[k].productId!) : null;
            return (
              <li key={k} className="flex items-center gap-3 py-2 text-[13px]">
                {p ? <img src={p.images.thumb} alt="" className="h-9 w-9 object-cover" /> : <span className="h-9 w-9 border border-dashed border-charcoal/25" />}
                <span className="w-20 shrink-0 font-semibold">{SURFACE_LABEL[k]}</span>
                <span className="min-w-0 flex-1 truncate">{p ? `${p.name} · ${tileSize(p.tileW, p.tileH)}` : <span className="text-taupe">Painted — no tile</span>}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {est.lines.length > 0 && (
        <section className="bg-charcoal p-5 text-ivory">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sand">Estimate · {s.wastage}% wastage</p>
          <p className="mt-1 font-serif text-4xl">{inr(est.totals.cost)}{est.totals.unpriced ? '+' : ''}</p>
          <p className="mt-1 text-sm text-ivory/70">{est.totals.boxes} boxes · {est.totals.tiles} tiles · ~{fmt(est.totals.weightKg, 0)} kg · {area(est.totals.areaM2, u)} tiled</p>
        </section>
      )}

      <section className="space-y-3">
        <p className="label">Your details</p>
        <div>
          <input className="field !py-2 text-sm" placeholder="Name *" aria-label="Your name" maxLength={80} value={c.name} onChange={(e) => shop.setCustomer({ name: e.target.value })} />
          {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <input className="field !py-2 text-sm" placeholder="Phone" inputMode="tel" aria-label="Phone" maxLength={20} value={c.phone} onChange={(e) => shop.setCustomer({ phone: e.target.value })} />
            {errors.phone && <p className="mt-1 text-xs text-red-700">{errors.phone}</p>}
          </div>
          <input className="field !py-2 text-sm" placeholder="City" aria-label="City" maxLength={60} value={c.city} onChange={(e) => shop.setCustomer({ city: e.target.value })} />
        </div>
        <textarea className="field !py-2 text-sm" rows={2} placeholder="Note (optional)" aria-label="Note" maxLength={500} value={c.note} onChange={(e) => shop.setCustomer({ note: e.target.value })} />
      </section>

      <div className="grid gap-2">
        <button onClick={pdf} disabled={busy != null} className="btn-primary w-full">{busy === 'pdf' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Download PDF design report</button>
        <button onClick={enquire} className="btn-copper w-full"><MessageCircle size={15} /> Send enquiry on WhatsApp</button>
        <p className="text-[11px] text-taupe">WhatsApp opens with your design details pre-filled — nothing is sent until you press send.{pdfDone ? ' Attach the downloaded PDF in the chat if you like.' : ''}</p>
        <button onClick={save} disabled={busy != null} className="btn-ghost w-full">{busy === 'save' ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save to My Design Collection</button>
      </div>

      <section>
        <p className="label">My Design Collection ({shop.saved.length})</p>
        {shop.saved.length === 0 ? (
          <p className="text-sm text-taupe">No saved designs yet. Saved designs stay in this browser.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3">
            {shop.saved.map((d) => (
              <li key={d.id} className="border hairline">
                {d.snapshot ? <img src={d.snapshot} alt={d.name} className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] bg-paper" />}
                <div className="p-2">
                  <p className="truncate text-[12px] font-semibold">{d.name}</p>
                  <p className="text-[10.5px] text-taupe">{new Date(d.createdAt).toLocaleDateString('en-IN')}</p>
                  <div className="mt-2 flex gap-1">
                    <button onClick={() => { s.loadDesign(d); toast('Design loaded', 'success'); }} className="btn-ghost btn-sm flex-1"><FolderOpen size={12} /> Load</button>
                    <button onClick={() => shop.removeDesign(d.id)} className="btn-ghost btn-sm" aria-label={`Delete ${d.name}`}><Trash2 size={12} /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Disclaimer />
    </div>
  );
}
