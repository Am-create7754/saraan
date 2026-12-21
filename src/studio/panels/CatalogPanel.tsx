import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Heart, Layers, Search, X } from 'lucide-react';
import { products } from '../../data/products';
import type { Product } from '../../types';
import { SURFACE_LABEL, toast, useShop, useStudio } from '../../store/useStore';
import { fmt, inr, tileSize, SQFT_PER_M2 } from '../../lib/format';
import { openWhatsApp, productEnquiry } from '../../lib/whatsapp';

const FILTERS: { id: string; label: string; test: (p: Product) => boolean }[] = [
  { id: 'bathroom', label: 'Bathroom', test: (p) => p.applications.includes('bathroom') },
  { id: 'bedroom', label: 'Bedroom', test: (p) => p.applications.includes('bedroom') },
  { id: 'kitchen', label: 'Kitchen', test: (p) => p.applications.includes('kitchen') },
  { id: 'living', label: 'Living room', test: (p) => p.applications.includes('living') },
  { id: 'floor', label: 'Floor', test: (p) => p.surfaces.includes('floor') },
  { id: 'wall', label: 'Wall', test: (p) => p.surfaces.includes('wall') },
  { id: 'marble', label: 'Marble', test: (p) => ['marble', 'onyx', 'agate'].includes(p.look) },
  { id: 'wood', label: 'Wooden', test: (p) => p.look === 'wood' },
  { id: 'stone', label: 'Stone', test: (p) => p.look === 'stone' },
  { id: 'decor', label: 'Decor', test: (p) => p.look === 'decor' },
  { id: 'glossy', label: 'Glossy', test: (p) => p.finish === 'Glossy' },
  { id: 'matt', label: 'Matte', test: (p) => p.finish !== 'Glossy' },
  { id: 'large', label: 'Large format', test: (p) => Math.max(p.tileW, p.tileH) >= 120 },
  { id: 'small', label: 'Small format', test: (p) => Math.max(p.tileW, p.tileH) < 120 },
];

export default function CatalogPanel({ onNext }: { onNext: () => void }) {
  const [q, setQ] = useState('');
  const [on, setOn] = useState<string[]>([]);
  const [favOnly, setFavOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const selected = useStudio((s) => s.selected);
  const current = useStudio((s) => s.surfaces[s.selected].productId);
  const applyProduct = useStudio((s) => s.applyProduct);
  const favs = useShop((s) => s.favourites);
  const toggleFav = useShop((s) => s.toggleFavourite);
  const compare = useShop((s) => s.compare);
  const toggleCompare = useShop((s) => s.toggleCompare);
  const customer = useShop((s) => s.customer);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return products.filter((p) => {
      if (favOnly && !favs.includes(p.id)) return false;
      if (t && !`${p.name} ${p.sku} ${p.brand} ${p.tagName ?? ''}`.toLowerCase().includes(t)) return false;
      // within groups OR, across groups AND
      const groups = [['bathroom', 'bedroom', 'kitchen', 'living'], ['floor', 'wall'], ['marble', 'wood', 'stone', 'decor'], ['glossy', 'matt'], ['large', 'small']];
      return groups.every((g) => {
        const act = FILTERS.filter((f) => g.includes(f.id) && on.includes(f.id));
        return act.length === 0 || act.some((f) => f.test(p));
      });
    });
  }, [q, on, favOnly, favs]);

  const apply = (p: Product) => {
    applyProduct(p.id);
    toast(`${p.name} → ${SURFACE_LABEL[selected]}`, 'success');
  };

  return (
    <div className="p-5">
      <label className="relative block">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
        <span className="sr-only">Search tiles</span>
        <input value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} placeholder="Search name or SKU" className="field !py-2.5 !pl-9 text-sm" />
        {q && <button onClick={() => setQ('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-taupe" aria-label="Clear search"><X size={14} /></button>}
      </label>
      <div className="mt-3 flex flex-wrap gap-1">
        <button onClick={() => setFavOnly(!favOnly)} className={`chip !px-2 !py-1 ${favOnly ? 'chip-on' : ''}`} aria-pressed={favOnly}><Heart size={11} /> {favs.length}</button>
        {FILTERS.map((f) => (
          <button key={f.id} onClick={() => setOn(on.includes(f.id) ? on.filter((x) => x !== f.id) : [...on, f.id])} aria-pressed={on.includes(f.id)} className={`chip !px-2 !py-1 ${on.includes(f.id) ? 'chip-on' : ''}`}>{f.label}</button>
        ))}
        {(on.length > 0 || favOnly) && <button onClick={() => { setOn([]); setFavOnly(false); }} className="px-2 text-[11px] font-semibold text-copper">Clear</button>}
      </div>
      <p className="mt-4 text-[11px] text-taupe">{list.length} tiles · click to apply to the <strong className="text-charcoal">{SURFACE_LABEL[selected].toLowerCase()}</strong></p>

      <ul className="mt-3 divide-y divide-charcoal/10 border-y hairline">
        {list.map((p) => {
          const active = current === p.id;
          const exp = open === p.id;
          return (
            <li key={p.id}>
              <div className={`flex items-center gap-3 py-2.5 transition-colors ${active ? 'bg-paper' : ''}`}>
                <button onClick={() => apply(p)} className="group relative h-16 w-16 shrink-0 overflow-hidden" aria-label={`Apply ${p.name} to ${SURFACE_LABEL[selected]}`}>
                  <img src={p.images.thumb} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  {active && <span className="absolute inset-0 grid place-items-center bg-charcoal/50 text-ivory"><Check size={18} /></span>}
                </button>
                <button onClick={() => apply(p)} className="min-w-0 flex-1 text-left">
                  <p className="truncate font-serif text-[18px] leading-tight">{p.name}</p>
                  <p className="truncate text-[10.5px] uppercase tracking-[0.1em] text-taupe">{p.sku} · {tileSize(p.tileW, p.tileH)} · {p.finish}</p>
                  <p className="text-xs font-semibold">{p.pricePerBox ? `${inr(p.pricePerBox)}/box` : <span className="font-normal text-taupe">Price on request</span>}</p>
                </button>
                <div className="flex shrink-0 flex-col items-center gap-0.5">
                  <button onClick={() => toggleFav(p.id)} aria-label="Favourite" className={`p-1.5 ${favs.includes(p.id) ? 'text-copper' : 'text-charcoal/35 hover:text-charcoal'}`}><Heart size={15} fill={favs.includes(p.id) ? 'currentColor' : 'none'} /></button>
                  <button onClick={() => setOpen(exp ? null : p.id)} aria-expanded={exp} aria-label="Show details" className="p-1.5 text-charcoal/50 hover:text-charcoal"><ChevronDown size={15} className={`transition-transform ${exp ? 'rotate-180' : ''}`} /></button>
                </div>
              </div>
              <AnimatePresence>
                {exp && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="grid grid-cols-[96px_1fr] gap-3 pb-4">
                      <img src={p.images.board} alt={`${p.name} showroom board`} className="h-36 w-24 object-cover" />
                      <div>
                        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px]">
                          {[
                            ['Brand', p.brand],
                            ['Material', p.material],
                            ['Finish', p.finish],
                            ['Size', tileSize(p.tileW, p.tileH)],
                            ['Tiles/box', `${p.tilesPerBox}*`],
                            ['Coverage', `${fmt(p.coveragePerBoxM2)} m²`],
                            ['Weight/box', `${p.weightPerBoxKg} kg*`],
                            ['Per sq ft', p.pricePerBox ? inr(p.pricePerBox / (p.coveragePerBoxM2 * SQFT_PER_M2)) : '—'],
                          ].map(([k, v]) => (
                            <div key={k}><dt className="text-[9.5px] uppercase tracking-[0.12em] text-taupe">{k}</dt><dd className="leading-tight">{v}</dd></div>
                          ))}
                        </dl>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <button onClick={() => toggleCompare(p.id)} className={`chip !px-2 !py-1 ${compare.includes(p.id) ? 'chip-on' : ''}`}><Layers size={11} /> {compare.includes(p.id) ? 'Comparing' : 'Compare'}</button>
                          <button onClick={() => openWhatsApp(productEnquiry(p, customer))} className="chip !px-2 !py-1">WhatsApp</button>
                        </div>
                        <p className="mt-2 text-[10px] text-taupe">* typical box spec</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <p className="py-10 text-center text-sm text-taupe">No tiles match these filters.</p>}
      <button onClick={onNext} className="btn-primary btn-sm mt-5 w-full">Adjust layout & grout <ArrowRight size={14} /></button>
    </div>
  );
}
