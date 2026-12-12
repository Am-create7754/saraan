import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Armchair, Bath, BedDouble, Box, Briefcase, Calculator, Camera, ChefHat, Eye, FileText, Image as ImageIcon, Layers, LayoutGrid, Maximize, PenTool, Ruler, RotateCcw, Sofa, SquareDashed, SlidersHorizontal, Upload, View } from 'lucide-react';
import { productById } from '../data/products';
import { ROOM_PRESETS, SURFACE_LABEL, SURFACES, toast, useStudio } from '../store/useStore';
import type { RoomType } from '../types';
import StudioLoader from '../components/StudioLoader';
import CatalogPanel from '../studio/panels/CatalogPanel';
import SurfacePanel from '../studio/panels/SurfacePanel';
import RoomPanel from '../studio/panels/RoomPanel';
import EstimatePanel from '../studio/panels/EstimatePanel';
import ComparePanel from '../studio/panels/ComparePanel';
import SummaryPanel from '../studio/panels/SummaryPanel';
import BeforeAfter from '../studio/BeforeAfter';
import { snapshot } from '../studio/runtime';
import { len } from '../lib/format';
import { asset } from '../lib/asset';

const Scene3D = lazy(() => import('../studio/Scene3D'));
const PhotoStudio = lazy(() => import('../studio/PhotoStudio'));

type Tab = 'tiles' | 'surface' | 'room' | 'estimate' | 'compare' | 'summary';
const TABS: { id: Tab; label: string; icon: typeof Box }[] = [
  { id: 'tiles', label: 'Tiles', icon: LayoutGrid },
  { id: 'surface', label: 'Surface', icon: SlidersHorizontal },
  { id: 'room', label: 'Room', icon: Ruler },
  { id: 'estimate', label: 'Estimate', icon: Calculator },
  { id: 'compare', label: 'Compare', icon: Layers },
  { id: 'summary', label: 'Summary', icon: FileText },
];

const ROOM_CHOICES: { id: RoomType; icon: typeof Bath; img: string; note: string }[] = [
  { id: 'bathroom', icon: Bath, img: asset('/showroom/mock_21_sm.jpg'), note: 'Vanity, WC & shower' },
  { id: 'bedroom', icon: BedDouble, img: asset('/images/room-bedroom.jpg'), note: 'Bed, side tables & rug' },
  { id: 'kitchen', icon: ChefHat, img: asset('/showroom/mock_18_sm.jpg'), note: 'Counters, backsplash & island' },
  { id: 'living', icon: Sofa, img: asset('/images/room-living.jpg'), note: 'Feature wall, sofa & TV unit' },
  { id: 'commercial', icon: Briefcase, img: asset('/images/room-commercial.jpg'), note: 'Lobby with reception desk' },
  { id: 'custom', icon: PenTool, img: asset('/tiles/kajaria-k-12682/thumb.jpg'), note: 'Empty room, your dimensions' },
];

function Welcome({ onPhoto }: { onPhoto: () => void }) {
  const start = useStudio((s) => s.start);
  return (
    <section className="min-h-[100dvh] bg-ivory pb-16 pt-28">
      <div className="container-x">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="max-w-3xl">
          <p className="eyebrow">SAARAN Tile Studio</p>
          <h1 className="mt-4 text-[48px] leading-[0.98] sm:text-[72px]">What space are we <em className="text-taupe">designing</em> today?</h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-charcoal/65">Choose a room to start with a furnished 3D model — you can change its size, pick any wall and apply tiles at their true scale. Or upload a photo of your own room.</p>
        </motion.div>
        <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-3">
          {ROOM_CHOICES.map((r, i) => (
            <motion.button
              key={r.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => start(r.id)}
              className="group relative aspect-[4/3.2] overflow-hidden bg-charcoal text-left text-ivory sm:aspect-[4/3]"
            >
              <img src={r.img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-75 transition-all duration-[1200ms] ease-lux group-hover:scale-105 group-hover:opacity-90" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-6">
                <span>
                  <r.icon size={20} strokeWidth={1.4} className="mb-2 text-sand" />
                  <span className="block font-serif text-2xl sm:text-3xl">{ROOM_PRESETS[r.id].label}</span>
                  <span className="hidden text-xs text-ivory/70 sm:block">{r.note} · {len(ROOM_PRESETS[r.id].dims.widthCm, 'cm')} × {len(ROOM_PRESETS[r.id].dims.lengthCm, 'cm')}</span>
                </span>
                <span className="btn btn-sm hidden bg-ivory text-charcoal sm:inline-flex">Start</span>
              </span>
            </motion.button>
          ))}
        </div>
        <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} onClick={onPhoto} className="mt-3 flex w-full items-center justify-between gap-4 border border-dashed border-charcoal/30 p-5 text-left transition-colors hover:border-copper hover:bg-paper sm:p-7">
          <span className="flex items-center gap-4">
            <Upload size={22} strokeWidth={1.4} className="text-copper" />
            <span>
              <span className="block font-serif text-2xl">Upload your room</span>
              <span className="text-sm text-taupe">Mark a wall or floor in your own photo and preview tiles on it, in perspective.</span>
            </span>
          </span>
          <span className="btn-ghost btn-sm hidden sm:inline-flex">Use a photo</span>
        </motion.button>
      </div>
    </section>
  );
}

function SurfaceBar() {
  const surfaces = useStudio((s) => s.surfaces);
  const selected = useStudio((s) => s.selected);
  const select = useStudio((s) => s.select);
  return (
    <div className="scroll-thin flex gap-1.5 overflow-x-auto">
      {SURFACES.map((s) => {
        const p = productById(surfaces[s].productId);
        return (
          <button key={s} onClick={() => select(s)} aria-pressed={selected === s} className={`flex shrink-0 items-center gap-2 border py-1.5 pl-1.5 pr-3 text-[11px] font-semibold uppercase tracking-[0.12em] backdrop-blur transition-all ${selected === s ? 'border-copper bg-charcoal text-ivory' : 'border-charcoal/10 bg-ivory/85 text-charcoal hover:border-charcoal/40'}`}>
            <span className="h-7 w-7 shrink-0 bg-cover bg-center" style={{ backgroundImage: p ? `url(${p.images.thumb})` : undefined, backgroundColor: p ? undefined : '#d9d1c3' }}>
              {!p && <SquareDashed size={14} className="m-auto mt-1.5 text-taupe" />}
            </span>
            {SURFACE_LABEL[s]}
          </button>
        );
      })}
    </div>
  );
}

function Toolbar({ onCompareBA }: { onCompareBA: () => void }) {
  const view = useStudio((s) => s.view);
  const setView = useStudio((s) => s.setView);
  const resetCamera = useStudio((s) => s.resetCamera);
  const showBefore = useStudio((s) => s.showBefore);
  const showFurniture = useStudio((s) => s.showFurniture);
  const set = useStudio((s) => s.set);
  const btn = (on: boolean) => `grid h-9 min-w-9 place-items-center px-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors ${on ? 'bg-charcoal text-ivory' : 'bg-ivory/90 text-charcoal hover:bg-ivory'}`;
  const shot = async () => {
    const s = await snapshot(2000, 'image/png');
    if (!s) return;
    const a = document.createElement('a');
    a.href = s;
    a.download = 'SAARAN-tile-studio.png';
    a.click();
    toast('Image saved', 'success');
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      <div className="flex shadow-sm">
        <button className={btn(view === 'perspective')} onClick={() => setView('perspective')} title="Perspective view"><View size={15} /><span className="sr-only">Perspective</span></button>
        <button className={btn(view === 'front')} onClick={() => setView('front')} title="Face the selected surface"><Maximize size={15} /><span className="sr-only">Front-facing view</span></button>
        <button className={btn(view === 'top')} onClick={() => setView('top')} title="Top / plan view"><LayoutGrid size={15} /><span className="sr-only">Top view</span></button>
        <button className={btn(false)} onClick={resetCamera} title="Reset camera"><RotateCcw size={15} /><span className="sr-only">Reset camera</span></button>
      </div>
      <div className="flex shadow-sm">
        <button className={btn(showBefore)} onClick={() => set({ showBefore: !showBefore })} title="Toggle before / after"><Eye size={15} /><span className="ml-1.5 hidden sm:inline">{showBefore ? 'Before' : 'After'}</span></button>
        <button className={btn(false)} onClick={onCompareBA} title="Before & after slider"><ImageIcon size={15} /><span className="ml-1.5 hidden lg:inline">Compare</span></button>
        <button className={btn(showFurniture)} onClick={() => set({ showFurniture: !showFurniture })} title="Show or hide furniture"><Armchair size={15} /></button>
        <button className={btn(false)} onClick={shot} title="Save image"><Camera size={15} /></button>
      </div>
    </div>
  );
}

export default function Studio() {
  const [params, setParams] = useSearchParams();
  const started = useStudio((s) => s.started);
  const roomType = useStudio((s) => s.roomType);
  const selected = useStudio((s) => s.selected);
  const dims = useStudio((s) => s.dims);
  const unit = useStudio((s) => s.unit);
  const [tab, setTab] = useState<Tab>((params.get('panel') as Tab) || 'tiles');
  const [ba, setBa] = useState<{ before: string; after: string } | null>(null);
  const mode = params.get('mode') === 'photo' ? 'photo' : '3d';
  const setMode = (m: '3d' | 'photo') => {
    const n = new URLSearchParams(params);
    if (m === 'photo') n.set('mode', 'photo');
    else n.delete('mode');
    setParams(n, { replace: true });
  };

  useEffect(() => {
    const p = params.get('panel') as Tab | null;
    if (p) setTab(p);
  }, [params]);
  useEffect(() => {
    document.title = 'Tile Studio — SAARAN Ceramics';
    return () => void (document.title = 'SAARAN Ceramics — Premium Tiles & Tile Studio');
  }, []);

  const compareBA = async () => {
    const st = useStudio.getState();
    const prev = st.showBefore;
    st.set({ showBefore: false });
    const after = await snapshot(1600);
    st.set({ showBefore: true });
    const before = await snapshot(1600);
    st.set({ showBefore: prev });
    if (after && before) setBa({ before, after });
  };

  if (mode === 'photo')
    return (
      <Suspense fallback={<StudioLoader label="Opening photo mode" />}>
        <PhotoStudio onExit={() => setMode('3d')} />
      </Suspense>
    );
  if (!started) return <Welcome onPhoto={() => setMode('photo')} />;

  return (
    <div className="flex h-[100dvh] flex-col bg-ivory pt-[53px] lg:flex-row">
      {/* canvas */}
      <div className="relative h-[50dvh] shrink-0 lg:h-auto lg:flex-1">
        <Suspense fallback={<StudioLoader label="Building your room" />}>
          <Scene3D />
        </Suspense>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:p-4">
          <div className="pointer-events-auto"><Toolbar onCompareBA={compareBA} /></div>
          <div className="pointer-events-auto hidden text-right sm:block">
            <p className="font-serif text-2xl leading-none">{ROOM_PRESETS[roomType].label}</p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-taupe">{len(dims.widthCm, unit)} × {len(dims.lengthCm, unit)} × {len(dims.heightCm, unit)}</p>
            <button onClick={() => setMode('photo')} className="link-u mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-copper">Upload your room →</button>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
          <p className="mb-2 hidden text-[11px] text-charcoal/60 sm:block">Click a wall or the floor to select it · drag to rotate · right-drag / two fingers to pan · scroll to zoom</p>
          <SurfaceBar />
        </div>
      </div>

      {/* panel */}
      <aside className="flex min-h-0 flex-1 flex-col border-t hairline bg-ivory lg:w-[440px] lg:flex-none lg:border-l lg:border-t-0">
        <div className="scroll-thin flex shrink-0 overflow-x-auto border-b hairline">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className={`flex flex-1 flex-col items-center gap-1 px-3 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${tab === t.id ? 'border-b-2 border-copper text-charcoal' : 'text-charcoal/45 hover:text-charcoal'}`}>
              <t.icon size={16} strokeWidth={1.6} />
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between border-b hairline bg-paper px-5 py-2.5 text-[11px]">
          <span className="uppercase tracking-[0.14em] text-taupe">Selected surface</span>
          <span className="font-semibold">{SURFACE_LABEL[selected]}</span>
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.25 }}>
              {tab === 'tiles' && <CatalogPanel onNext={() => setTab('surface')} />}
              {tab === 'surface' && <SurfacePanel onBrowse={() => setTab('tiles')} />}
              {tab === 'room' && <RoomPanel />}
              {tab === 'estimate' && <EstimatePanel onSummary={() => setTab('summary')} />}
              {tab === 'compare' && <ComparePanel onBrowse={() => setTab('tiles')} />}
              {tab === 'summary' && <SummaryPanel />}
            </motion.div>
          </AnimatePresence>
        </div>
      </aside>
      <BeforeAfter data={ba} onClose={() => setBa(null)} />
    </div>
  );
}
