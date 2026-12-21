import { useCallback, useEffect, useMemo, useState } from 'react';
import Portal from '../components/Portal';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Box, Download, Heart, Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { collections, products, productById } from '../data/products';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { DemoTag, Reveal } from '../components/ui';
import type { Application, Product } from '../types';
import { toast, useShop, useStudio } from '../store/useStore';
import { fmt, inr, tileSize } from '../lib/format';

type Sort = 'featured' | 'price-asc' | 'price-desc' | 'name' | 'size';
const ROOMS: { id: Application; label: string }[] = [
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'living', label: 'Living room' },
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'commercial', label: 'Commercial' },
];
const LOOKS = [
  { id: 'marble', label: 'Marble finish', test: (p: Product) => p.look === 'marble' || p.look === 'onyx' || p.look === 'agate' },
  { id: 'wood', label: 'Wooden finish', test: (p: Product) => p.look === 'wood' },
  { id: 'stone', label: 'Stone finish', test: (p: Product) => p.look === 'stone' },
  { id: 'decor', label: 'Decor & pattern', test: (p: Product) => p.look === 'decor' },
];

export default function Collections() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('featured');
  const [room, setRoom] = useState<string | null>(params.get('room'));
  const [surface, setSurface] = useState<'floor' | 'wall' | null>(null);
  const [looks, setLooks] = useState<string[]>([]);
  const [finish, setFinish] = useState<string | null>(null);
  const [format, setFormat] = useState<'large' | 'small' | null>(null);
  const [brand, setBrand] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState<number | null>(null);
  const collection = params.get('c');
  const favOnly = params.get('fav') === '1';
  const favourites = useShop((s) => s.favourites);
  const compare = useShop((s) => s.compare);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 250);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => setRoom(params.get('room')), [params]);

  const open = productById(params.get('p'));
  const setOpen = useCallback(
    (p: Product | null) => {
      const n = new URLSearchParams(params);
      if (p) n.set('p', p.id);
      else n.delete('p');
      setParams(n, { replace: !p });
    },
    [params, setParams],
  );
  const setParam = (k: string, v: string | null) => {
    const n = new URLSearchParams(params);
    if (v) n.set(k, v);
    else n.delete(k);
    n.delete('p');
    setParams(n);
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    let l = products.filter((p) => {
      if (favOnly && !favourites.includes(p.id)) return false;
      if (collection && p.collection !== collection) return false;
      if (room && !p.applications.includes(room as Application)) return false;
      if (surface && !p.surfaces.includes(surface)) return false;
      if (looks.length && !LOOKS.filter((l) => looks.includes(l.id)).some((l) => l.test(p))) return false;
      if (finish && p.finish !== finish) return false;
      if (format === 'large' && Math.max(p.tileW, p.tileH) < 120) return false;
      if (format === 'small' && Math.max(p.tileW, p.tileH) >= 120) return false;
      if (brand && p.brand !== brand) return false;
      if (term && !`${p.name} ${p.sku} ${p.tagName ?? ''} ${p.brand} ${p.collection} ${p.tone} ${p.look}`.toLowerCase().includes(term)) return false;
      return true;
    });
    const price = (p: Product) => p.pricePerBox ?? Infinity;
    if (sort === 'price-asc') l = [...l].sort((a, b) => price(a) - price(b));
    if (sort === 'price-desc') l = [...l].sort((a, b) => (b.pricePerBox ?? -1) - (a.pricePerBox ?? -1));
    if (sort === 'name') l = [...l].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'size') l = [...l].sort((a, b) => b.tileW * b.tileH - a.tileW * a.tileH);
    return l;
  }, [q, sort, room, surface, looks, finish, format, brand, collection, favOnly, favourites]);

  const activeCount = [room, surface, finish, format, brand].filter(Boolean).length + looks.length;
  const clearAll = () => {
    setRoom(null);
    setSurface(null);
    setLooks([]);
    setFinish(null);
    setFormat(null);
    setBrand(null);
    setQ('');
    setParams(new URLSearchParams());
  };

  const downloadCatalogue = async () => {
    setPdfBusy(0);
    try {
      const { catalogue } = await import('../lib/pdf');
      await catalogue(list.length ? list : products, (n) => setPdfBusy(Math.round(n * 100)));
      toast('Catalogue PDF downloaded', 'success');
    } catch (e) {
      console.warn(e);
      toast('Could not create the catalogue — please try again', 'error');
    } finally {
      setPdfBusy(null);
    }
  };

  const chip = (on: boolean, label: string, onClick: () => void) => (
    <button key={label} onClick={onClick} aria-pressed={on} className={`chip ${on ? 'chip-on' : ''}`}>{label}</button>
  );

  const Filters = (
    <div className="space-y-7">
      <div>
        <p className="label">Room</p>
        <div className="flex flex-wrap gap-1.5">{ROOMS.map((r) => chip(room === r.id, r.label, () => setParam('room', room === r.id ? null : r.id)))}</div>
      </div>
      <div>
        <p className="label">Surface</p>
        <div className="flex flex-wrap gap-1.5">{chip(surface === 'floor', 'Floor tiles', () => setSurface(surface === 'floor' ? null : 'floor'))}{chip(surface === 'wall', 'Wall tiles', () => setSurface(surface === 'wall' ? null : 'wall'))}</div>
      </div>
      <div>
        <p className="label">Look</p>
        <div className="flex flex-wrap gap-1.5">{LOOKS.map((l) => chip(looks.includes(l.id), l.label, () => setLooks(looks.includes(l.id) ? looks.filter((x) => x !== l.id) : [...looks, l.id])))}</div>
      </div>
      <div>
        <p className="label">Finish</p>
        <div className="flex flex-wrap gap-1.5">{['Glossy', 'Matt', 'Rustic'].map((f) => chip(finish === f, f, () => setFinish(finish === f ? null : f)))}</div>
      </div>
      <div>
        <p className="label">Format</p>
        <div className="flex flex-wrap gap-1.5">{chip(format === 'large', 'Large format 60×120', () => setFormat(format === 'large' ? null : 'large'))}{chip(format === 'small', 'Standard 60×60', () => setFormat(format === 'small' ? null : 'small'))}</div>
      </div>
      <div>
        <p className="label">Brand</p>
        <div className="flex flex-wrap gap-1.5">{['Kajaria', 'Johnson'].map((b) => chip(brand === b, b, () => setBrand(brand === b ? null : b)))}</div>
      </div>
    </div>
  );

  return (
    <div className="pt-24">
      {/* header */}
      <section className="container-x pb-10 pt-10 sm:pt-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-7">
            <p className="eyebrow">{favOnly ? 'Your favourites' : 'The showroom catalogue'}</p>
            <h1 className="mt-4 text-[52px] leading-[0.98] sm:text-[76px]">{favOnly ? <>Saved <em className="text-taupe">surfaces</em></> : collection ? collection : <>Every tile, <em className="text-taupe">on display</em></>}</h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-charcoal/65">
              {products.length} designs photographed on SAARAN's showroom boards. Names and prices are taken from the showroom tags; box specifications are typical for each size. <DemoTag className="ml-1 align-middle">Confirm before purchase</DemoTag>
            </p>
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col gap-3 lg:col-span-5 lg:items-end">
            <button onClick={downloadCatalogue} disabled={pdfBusy != null} className="btn-ghost">
              {pdfBusy != null ? <><Loader2 size={15} className="animate-spin" /> Building PDF {pdfBusy}%</> : <><Download size={15} /> Download PDF catalogue{list.length !== products.length ? ` (${list.length})` : ''}</>}
            </button>
            <Link to="/studio" className="btn-primary"><Box size={15} /> Design my room</Link>
          </Reveal>
        </div>
      </section>

      {/* collection nav */}
      <div className="sticky top-[57px] z-30 border-y hairline bg-ivory/95 backdrop-blur">
        <div className="container-x scroll-thin flex gap-7 overflow-x-auto py-4 text-[12px] font-semibold uppercase tracking-[0.16em]">
          {[null, ...collections].map((c) => (
            <button key={c ?? 'all'} onClick={() => { setParam('c', c); if (favOnly) setParam('fav', null); }} className={`whitespace-nowrap pb-1 transition-colors ${collection === c && !favOnly ? 'border-b-2 border-copper text-charcoal' : 'text-charcoal/45 hover:text-charcoal'}`}>
              {c ?? 'All tiles'}
            </button>
          ))}
          <button onClick={() => setParam('fav', favOnly ? null : '1')} className={`flex items-center gap-1.5 whitespace-nowrap pb-1 ${favOnly ? 'border-b-2 border-copper text-charcoal' : 'text-charcoal/45 hover:text-charcoal'}`}>
            <Heart size={13} /> Favourites ({favourites.length})
          </button>
        </div>
      </div>

      <section className="container-x grid gap-10 py-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-36">{Filters}{activeCount > 0 && <button onClick={clearAll} className="link-u mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-copper">Clear all filters</button>}</div>
        </aside>
        <div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-taupe" />
              <span className="sr-only">Search tiles</span>
              <input value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or SKU (e.g. Oceano, SRN-KJ60120)" className="field !pl-10" />
              {q && <button onClick={() => setQ('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-taupe"><X size={15} /></button>}
            </label>
            <div className="flex gap-2">
              <button onClick={() => setFiltersOpen(true)} className="btn-ghost btn-sm lg:hidden"><SlidersHorizontal size={14} /> Filters {activeCount ? `(${activeCount})` : ''}</button>
              <label className="sr-only" htmlFor="sort">Sort</label>
              <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field !w-auto !py-2.5 text-xs font-semibold uppercase tracking-[0.12em]">
                <option value="featured">Featured</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name">Name A–Z</option>
                <option value="size">Largest format</option>
              </select>
            </div>
          </div>
          <p className="mt-4 text-xs text-taupe">{list.length} {list.length === 1 ? 'tile' : 'tiles'}{activeCount ? ` · ${activeCount} filter${activeCount > 1 ? 's' : ''}` : ''}</p>

          <motion.div layout className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3">
            {!ready
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div key={i}><div className="skeleton aspect-[4/5]" /><div className="skeleton mt-4 h-5 w-2/3" /><div className="skeleton mt-2 h-3 w-1/2" /></div>
                ))
              : (
                <AnimatePresence>
                  {list.map((p, i) => <ProductCard key={p.id} p={p} index={i} onOpen={setOpen} />)}
                </AnimatePresence>
              )}
          </motion.div>
          {ready && list.length === 0 && (
            <div className="border hairline py-20 text-center">
              <p className="font-serif text-3xl">{favOnly ? 'No favourites yet' : 'No tiles match'}</p>
              <p className="mt-2 text-sm text-taupe">{favOnly ? 'Tap the heart on any tile to save it here.' : 'Try removing a filter or searching another name.'}</p>
              <button onClick={clearAll} className="btn-primary btn-sm mt-6">Show all tiles</button>
            </div>
          )}
        </div>
      </section>

      {/* mobile filters */}
      <Portal><AnimatePresence>
        {filtersOpen && (
          <motion.div className="fixed inset-0 z-[60] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/60" onClick={() => setFiltersOpen(false)} />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.5 }} className="absolute bottom-0 right-0 top-0 flex w-[88vw] max-w-sm flex-col bg-ivory">
              <div className="flex items-center justify-between border-b hairline p-5"><p className="font-serif text-2xl">Filters</p><button onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X /></button></div>
              <div className="flex-1 overflow-y-auto p-5">{Filters}</div>
              <div className="grid grid-cols-2 gap-2 border-t hairline p-4"><button onClick={clearAll} className="btn-ghost btn-sm">Clear</button><button onClick={() => setFiltersOpen(false)} className="btn-primary btn-sm">Show {list.length}</button></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence></Portal>

      <CompareDrawer onOpen={setOpen} />
      <ProductModal p={open ?? null} onClose={() => setOpen(null)} />
    </div>
  );
}

function CompareDrawer({ onOpen }: { onOpen: (p: Product) => void }) {
  const ids = useShop((s) => s.compare);
  const toggle = useShop((s) => s.toggleCompare);
  const clear = useShop((s) => s.clearCompare);
  const [expanded, setExpanded] = useState(false);
  const nav = useNavigate();
  const list = ids.map((id) => productById(id)!).filter(Boolean);
  useEffect(() => {
    if (list.length === 0) setExpanded(false);
  }, [list.length]);
  const toStudio = () => {
    const st = useStudio.getState();
    if (!st.started) st.start(st.roomType);
    nav('/studio?panel=compare');
  };
  return (
    <Portal><AnimatePresence>
      {list.length > 0 && (
        <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.5 }} className="fixed inset-x-0 bottom-0 z-40 border-t border-charcoal/20 bg-charcoal text-ivory shadow-[0_-20px_50px_-20px_rgba(0,0,0,.5)]">
          <div className="container-x flex items-center gap-4 py-3">
            <p className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-sand sm:block">Compare {list.length}/3</p>
            <div className="flex flex-1 gap-2">
              {list.map((p) => (
                <span key={p.id} className="relative">
                  <img src={p.images.thumb} alt={p.name} className="h-11 w-11 object-cover" />
                  <button onClick={() => toggle(p.id)} className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-ivory text-charcoal" aria-label={`Remove ${p.name}`}><X size={10} /></button>
                </span>
              ))}
            </div>
            <button onClick={() => setExpanded((e) => !e)} className="btn-light btn-sm">{expanded ? 'Hide' : 'Compare'}</button>
            <button onClick={toStudio} className="btn-copper btn-sm hidden sm:inline-flex"><Box size={14} /> Preview in 3D</button>
            <button onClick={clear} className="text-xs text-ivory/50 hover:text-ivory">Clear</button>
          </div>
          <AnimatePresence>
            {expanded && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden border-t border-ivory/10">
                <div className="container-x scroll-thin max-h-[60dvh] overflow-auto py-6">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <tbody>
                      <tr>
                        <th className="w-32" />
                        {list.map((p) => (
                          <td key={p.id} className="pb-4 pr-4 align-top">
                            <button onClick={() => onOpen(p)} className="text-left">
                              <img src={p.images.thumb} alt="" className="aspect-[4/3] w-full object-cover" />
                              <p className="mt-2 font-serif text-xl">{p.name}</p>
                            </button>
                          </td>
                        ))}
                      </tr>
                      {(
                        [
                          ['SKU', (p: Product) => p.sku],
                          ['Brand', (p: Product) => p.brand],
                          ['Size', (p: Product) => tileSize(p.tileW, p.tileH)],
                          ['Finish', (p: Product) => p.finish],
                          ['Material', (p: Product) => p.material],
                          ['Price / box', (p: Product) => inr(p.pricePerBox)],
                          ['Coverage / box', (p: Product) => `${fmt(p.coveragePerBoxM2)} m²`],
                          ['Tiles / box', (p: Product) => String(p.tilesPerBox)],
                          ['Weight / box', (p: Product) => `${p.weightPerBoxKg} kg`],
                          ['Use', (p: Product) => p.applications.join(', ')],
                        ] as [string, (p: Product) => string][]
                      ).map(([k, f]) => (
                        <tr key={k} className="border-t border-ivory/10">
                          <th className="py-2.5 pr-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-sand">{k}</th>
                          {list.map((p) => <td key={p.id} className="py-2.5 pr-4 capitalize text-ivory/85">{f(p)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence></Portal>
  );
}
