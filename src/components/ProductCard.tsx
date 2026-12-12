import { motion } from 'framer-motion';
import { Heart, Layers } from 'lucide-react';
import type { Product } from '../types';
import { useShop } from '../store/useStore';
import { inr, tileSize } from '../lib/format';
import { Img } from './ui';

export default function ProductCard({ p, onOpen, index = 0 }: { p: Product; onOpen: (p: Product) => void; index?: number }) {
  const fav = useShop((s) => s.favourites.includes(p.id));
  const toggleFav = useShop((s) => s.toggleFavourite);
  const inCompare = useShop((s) => s.compare.includes(p.id));
  const toggleCompare = useShop((s) => s.toggleCompare);
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.55, delay: Math.min(index, 8) * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <button onClick={() => onOpen(p)} className="block w-full text-left" aria-label={`View ${p.name}`}>
        <div className="relative aspect-[4/5] overflow-hidden">
          <Img src={p.images.thumb} alt={`${p.name} tile surface`} className="absolute inset-0" imgClass="transition-transform duration-[1400ms] ease-lux group-hover:scale-[1.06]" />
          <Img src={p.images.board} alt={`${p.name} on the SAARAN showroom display`} className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
          <span className="absolute left-3 top-3 bg-ivory/90 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-charcoal">{tileSize(p.tileW, p.tileH)}</span>
          <span className="absolute bottom-3 left-3 translate-y-2 bg-charcoal/85 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-ivory opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            As displayed in showroom
          </span>
        </div>
        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-serif text-[22px] leading-tight">{p.name}</h3>
            <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-taupe">
              {p.brand} · {p.finish} · {p.sku}
            </p>
          </div>
          <p className="shrink-0 pt-1 text-sm font-semibold">{p.pricePerBox ? <>{inr(p.pricePerBox)}<span className="text-[10px] font-normal text-taupe">/box</span></> : <span className="text-[12px] font-normal text-taupe">On request</span>}</p>
        </div>
      </button>
      <div className="absolute right-3 top-3 flex flex-col gap-1.5">
        <button onClick={() => toggleFav(p.id)} aria-pressed={fav} aria-label={fav ? 'Remove from favourites' : 'Add to favourites'} className={`grid h-9 w-9 place-items-center backdrop-blur transition-colors ${fav ? 'bg-copper text-ivory' : 'bg-ivory/85 text-charcoal hover:bg-ivory'}`}>
          <Heart size={16} fill={fav ? 'currentColor' : 'none'} />
        </button>
        <button onClick={() => toggleCompare(p.id)} aria-pressed={inCompare} aria-label={inCompare ? 'Remove from comparison' : 'Add to comparison'} title="Compare" className={`grid h-9 w-9 place-items-center backdrop-blur transition-all ${inCompare ? 'bg-charcoal text-ivory' : 'bg-ivory/85 text-charcoal opacity-100 hover:bg-ivory md:opacity-0 md:group-hover:opacity-100'}`}>
          <Layers size={15} />
        </button>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[4/5]" />
      <div className="skeleton mt-4 h-5 w-2/3" />
      <div className="skeleton mt-2 h-3 w-1/2" />
    </div>
  );
}
