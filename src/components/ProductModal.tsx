import { useEffect, useState } from 'react';
import Portal from './Portal';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Box, Download, Heart, Layers, Loader2, MessageCircle, X } from 'lucide-react';
import type { Product } from '../types';
import { toast, useShop, useStudio } from '../store/useStore';
import { fmt, inr, tileSize, tileSizeFt, SQFT_PER_M2 } from '../lib/format';
import { openWhatsApp, productEnquiry } from '../lib/whatsapp';
import { DemoTag } from './ui';

export default function ProductModal({ p, onClose }: { p: Product | null; onClose: () => void }) {
  const [img, setImg] = useState(0);
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const fav = useShop((s) => (p ? s.favourites.includes(p.id) : false));
  const toggleFav = useShop((s) => s.toggleFavourite);
  const inCompare = useShop((s) => (p ? s.compare.includes(p.id) : false));
  const toggleCompare = useShop((s) => s.toggleCompare);
  const customer = useShop((s) => s.customer);

  useEffect(() => {
    setImg(0);
    if (!p) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [p, onClose]);

  const shots = p
    ? [
        { src: p.images.tile, label: 'Tile face' },
        { src: p.images.board, label: 'Showroom display' },
        { src: p.images.detail, label: 'Close-up' },
        { src: p.images.texture, label: 'Laid pattern' },
      ]
    : [];

  const toStudio = () => {
    if (!p) return;
    const st = useStudio.getState();
    if (!st.started) st.start(st.roomType);
    st.applyProduct(p.id);
    toast(`${p.name} applied to the ${st.selected === 'floor' ? 'floor' : st.selected + ' wall'}`, 'success');
    onClose();
    nav('/studio');
  };

  const sheet = async () => {
    if (!p) return;
    setBusy(true);
    try {
      const { specSheet } = await import('../lib/pdf');
      await specSheet(p);
      toast('Specification sheet downloaded', 'success');
    } catch {
      toast('Could not create the PDF — please try again', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Portal><AnimatePresence>
      {p && (
        <motion.div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/70 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={p.name}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ y: 30, opacity: 0, transition: { duration: 0.2 } }}
            className="relative grid max-h-[94dvh] w-full max-w-6xl overflow-y-auto bg-ivory md:grid-cols-[1.15fr_1fr] md:overflow-hidden"
          >
            <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center bg-ivory/90 text-charcoal hover:bg-charcoal hover:text-ivory">
              <X size={18} />
            </button>
            {/* gallery */}
            <div className="flex flex-col bg-[#e3dccf]">
              <div className="relative aspect-square w-full overflow-hidden md:aspect-auto md:h-[64dvh]">
                <AnimatePresence mode="wait">
                  <motion.img key={shots[img].src} src={shots[img].src} alt={`${p.name} — ${shots[img].label}`} initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className={`absolute inset-0 h-full w-full ${img === 1 ? 'object-contain' : 'object-cover'}`} />
                </AnimatePresence>
                <span className="absolute bottom-3 left-3 bg-charcoal/80 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-ivory">{shots[img].label}</span>
              </div>
              <div className="grid grid-cols-4 gap-1 p-1">
                {shots.map((s, i) => (
                  <button key={s.src} onClick={() => setImg(i)} aria-label={s.label} className={`relative aspect-[4/3] overflow-hidden outline-none ring-copper transition ${img === i ? 'ring-2' : 'opacity-70 hover:opacity-100'}`}>
                    <img src={s.src} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
            {/* details */}
            <div className="flex flex-col p-6 sm:p-9 md:overflow-y-auto md:scroll-thin">
              <p className="eyebrow">{p.collection}</p>
              <h2 className="mt-3 text-[40px] leading-none">{p.name}</h2>
              <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-taupe">
                {p.brand} · {p.series} · SKU {p.sku}
              </p>
              {!p.nameVerified && <p className="mt-3 text-xs text-taupe"><DemoTag>Name to confirm</DemoTag> Tag not legible in the photo — descriptive name used.</p>}
              <p className="mt-5 text-[15px] leading-relaxed text-charcoal/75">{p.description}</p>

              <div className="mt-6 flex items-end justify-between border-y hairline py-4">
                <div>
                  <p className="label !mb-1">Price</p>
                  <p className="font-serif text-3xl">{p.pricePerBox ? inr(p.pricePerBox) : 'On request'}{p.pricePerBox && <span className="ml-1 font-sans text-xs text-taupe">per box</span>}</p>
                  {p.pricePerBox && <p className="mt-1 text-xs text-taupe">≈ {inr(p.pricePerBox / (p.coveragePerBoxM2 * SQFT_PER_M2))}/sq ft · as on showroom tag</p>}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4b6b4f]"><span className="h-1.5 w-1.5 rounded-full bg-[#4b6b4f]" />{p.availability} at showroom</span>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                {[
                  ['Size', `${tileSize(p.tileW, p.tileH)} (${tileSizeFt(p.tileW, p.tileH)})`],
                  ['Finish', p.finish],
                  ['Material', p.material],
                  ['Thickness', `${p.thicknessMm} mm*`],
                  ['Tiles / box', `${p.tilesPerBox}*`],
                  ['Coverage / box', `${fmt(p.coveragePerBoxM2)} m² · ${fmt(p.coveragePerBoxM2 * SQFT_PER_M2, 1)} sq ft`],
                  ['Weight / box', `${p.weightPerBoxKg} kg*`],
                  ['Use on', p.surfaces.map((s) => (s === 'floor' ? 'Floors' : 'Walls')).join(' & ')],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="label !mb-0.5">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[11px] text-taupe">* Typical box specification for this size — confirm with the showroom.</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {p.applications.map((a) => (
                  <span key={a} className="chip capitalize">{a === 'living' ? 'Living room' : a}</span>
                ))}
              </div>

              <div className="mt-auto pt-7">
                <button onClick={toStudio} className="btn-copper w-full">
                  <Box size={16} /> Add to visualizer
                </button>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button onClick={() => openWhatsApp(productEnquiry(p, customer))} className="btn-primary btn-sm">
                    <MessageCircle size={15} /> WhatsApp enquiry
                  </button>
                  <button onClick={sheet} disabled={busy} className="btn-ghost btn-sm">
                    {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Spec sheet
                  </button>
                  <button onClick={() => toggleFav(p.id)} className={`btn-ghost btn-sm ${fav ? '!bg-copper !text-ivory !border-copper' : ''}`}>
                    <Heart size={15} fill={fav ? 'currentColor' : 'none'} /> {fav ? 'Favourited' : 'Favourite'}
                  </button>
                  <button onClick={() => toggleCompare(p.id)} className={`btn-ghost btn-sm ${inCompare ? '!bg-charcoal !text-ivory' : ''}`}>
                    <Layers size={15} /> {inCompare ? 'Comparing' : 'Compare'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence></Portal>
  );
}
