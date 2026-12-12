import { useState } from 'react';
import { Check, Loader2, Plus, X } from 'lucide-react';
import { productById } from '../../data/products';
import { SURFACE_LABEL, toast, useShop, useStudio } from '../../store/useStore';
import { fmt, inr, tileSize } from '../../lib/format';
import { snapshot, nextFrames } from '../runtime';
import { tileBlock } from '../../lib/tileCanvas';

export default function ComparePanel({ onBrowse }: { onBrowse: () => void }) {
  const ids = useShop((s) => s.compare);
  const toggle = useShop((s) => s.toggleCompare);
  const selected = useStudio((s) => s.selected);
  const current = useStudio((s) => s.surfaces[s.selected].productId);
  const [shots, setShots] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const list = ids.map((id) => productById(id)!).filter(Boolean);

  const addCurrent = () => {
    if (current && !ids.includes(current)) toggle(current);
  };

  const preview = async () => {
    if (!list.length) return;
    setBusy(true);
    const st = useStudio.getState();
    const surf = st.selected;
    const original = st.surfaces[surf].productId;
    const a = st.surfaces[surf];
    const prevBefore = st.showBefore;
    st.set({ showBefore: false });
    const out: Record<string, string> = {};
    try {
      for (const p of list) {
        await tileBlock(p, { rotation: a.rotation, orientation: a.orientation, layout: a.layout, groutColor: st.grout.color, groutMm: st.grout.mm });
        useStudio.getState().applyProduct(p.id, surf);
        await nextFrames(4);
        await new Promise((r) => setTimeout(r, 120));
        const s = await snapshot(900);
        if (s) out[p.id] = s;
        setShots({ ...out });
      }
    } finally {
      const now = useStudio.getState();
      if (original) now.applyProduct(original, surf);
      else now.clearSurface(surf);
      now.set({ showBefore: prevBefore });
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 p-5">
      <div>
        <p className="font-serif text-3xl">Compare designs</p>
        <p className="mt-1 text-sm text-taupe">Pick up to three tiles and preview each on the <strong className="text-charcoal">{SURFACE_LABEL[selected].toLowerCase()}</strong> from the same camera angle.</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => {
          const p = list[i];
          return p ? (
            <div key={p.id} className="relative">
              <img src={shots[p.id] ?? p.images.thumb} alt={p.name} className={`aspect-square w-full object-cover ${shots[p.id] ? '' : ''}`} />
              <button onClick={() => toggle(p.id)} className="absolute right-1 top-1 grid h-6 w-6 place-items-center bg-ivory/90" aria-label={`Remove ${p.name}`}><X size={12} /></button>
              <p className="mt-1 truncate text-[12px] font-semibold">{p.name}</p>
            </div>
          ) : (
            <button key={i} onClick={i === list.length && current && !ids.includes(current) ? addCurrent : onBrowse} className="grid aspect-square place-items-center border border-dashed border-charcoal/25 text-center text-[11px] text-taupe hover:border-copper hover:text-copper">
              <span><Plus size={16} className="mx-auto mb-1" />{i === list.length && current && !ids.includes(current) ? 'Add current tile' : 'Add from Tiles'}</span>
            </button>
          );
        })}
      </div>
      <button onClick={preview} disabled={!list.length || busy} className="btn-primary w-full">{busy ? <><Loader2 size={15} className="animate-spin" /> Rendering previews…</> : `Preview on ${SURFACE_LABEL[selected].toLowerCase()}`}</button>

      {Object.keys(shots).length > 0 && (
        <div className="space-y-3">
          {list.filter((p) => shots[p.id]).map((p) => (
            <figure key={p.id} className="border hairline">
              <img src={shots[p.id]} alt={`${p.name} preview`} className="w-full" />
              <figcaption className="flex items-center justify-between gap-3 p-3">
                <span className="min-w-0"><span className="block truncate font-serif text-lg">{p.name}</span><span className="text-[11px] text-taupe">{p.sku}</span></span>
                <button onClick={() => { useStudio.getState().applyProduct(p.id); toast(`${p.name} applied`, 'success'); }} className={`btn-sm ${current === p.id ? 'btn-primary' : 'btn-ghost'}`}>{current === p.id ? <><Check size={13} /> Applied</> : 'Apply'}</button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {list.length > 0 && (
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[360px] text-left text-[12px]">
            <tbody>
              {(
                [
                  ['Size', (p) => tileSize(p.tileW, p.tileH)],
                  ['Finish', (p) => p.finish],
                  ['Brand', (p) => p.brand],
                  ['Price/box', (p) => inr(p.pricePerBox)],
                  ['Coverage', (p) => `${fmt(p.coveragePerBoxM2)} m²`],
                  ['Weight', (p) => `${p.weightPerBoxKg} kg`],
                ] as [string, (p: NonNullable<ReturnType<typeof productById>>) => string][]
              ).map(([k, fn]) => (
                <tr key={k} className="border-t hairline">
                  <th className="py-2 pr-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-taupe">{k}</th>
                  {list.map((p) => <td key={p.id} className="py-2 pr-2">{fn(p)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
