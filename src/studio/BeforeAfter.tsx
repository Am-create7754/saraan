import { useEffect, useRef, useState } from 'react';
import Portal from '../components/Portal';
import { AnimatePresence, motion } from 'framer-motion';
import { MoveHorizontal, X } from 'lucide-react';

/** Draggable before/after comparison of two images. */
export function CompareSlider({ before, after, labels = ['Before', 'After'] }: { before: string; after: string; labels?: [string, string] }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const move = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <div
      ref={box}
      className="relative w-full select-none overflow-hidden bg-sand/40"
      onPointerDown={(e) => { drag.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); move(e.clientX); }}
      onPointerMove={(e) => drag.current && move(e.clientX)}
      onPointerUp={() => (drag.current = false)}
      style={{ touchAction: 'none' }}
    >
      <img src={after} alt={labels[1]} className="block w-full" draggable={false} />
      <img src={before} alt={labels[0]} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} draggable={false} />
      <div className="absolute inset-y-0 w-px bg-ivory shadow-[0_0_0_1px_rgba(0,0,0,.15)]" style={{ left: `${pos}%` }}>
        <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ivory text-charcoal shadow-lg"><MoveHorizontal size={18} /></span>
      </div>
      <span className="absolute left-3 top-3 bg-charcoal/80 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-ivory">{labels[0]}</span>
      <span className="absolute right-3 top-3 bg-copper px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-ivory">{labels[1]}</span>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(+e.target.value)} aria-label="Comparison position" className="sr-only" />
    </div>
  );
}

export default function BeforeAfter({ data, onClose }: { data: { before: string; after: string } | null; onClose: () => void }) {
  useEffect(() => {
    if (!data) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [data, onClose]);
  return (
    <Portal><AnimatePresence>
      {data && (
        <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/85 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Before and after comparison">
          <motion.div initial={{ scale: 0.97, y: 10 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-5xl bg-ivory p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="font-serif text-2xl">Before & after</p>
              <button onClick={onClose} aria-label="Close" className="p-1"><X /></button>
            </div>
            <CompareSlider before={data.before} after={data.after} labels={['Before — untiled', 'After — your design']} />
            <p className="mt-3 px-1 text-xs text-taupe">Drag the handle to compare. "Before" shows the room with plain painted walls and floor.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence></Portal>
  );
}
