import { useEffect, useMemo, useRef, useState } from 'react';
import Portal from '../components/Portal';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, Box, Calculator, FileDown, Gem, Headset, Layers, MessageCircle, Ruler, ShieldCheck, Sparkles, X } from 'lucide-react';
import { business } from '../config/business';
import { products, productById } from '../data/products';
import { gallery, rooms, showroom } from '../data/site';
import { Img, Reveal, SectionHead } from '../components/ui';
import ContactSection from '../components/ContactSection';
import ProductModal from '../components/ProductModal';
import type { Product } from '../types';
import { useStudio } from '../store/useStore';
import { tileSize } from '../lib/format';
import { openWhatsApp } from '../lib/whatsapp';
import { asset } from '../lib/asset';

/* ------------------------------------------------------------------ */
function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const [videoOk, setVideoOk] = useState(true);
  const [ready, setReady] = useState(false);
  const [mobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches);
  const words = 'Transform Every Surface Into Something Extraordinary.'.split(' ');

  return (
    <section ref={ref} className="relative flex min-h-[100svh] flex-col overflow-hidden bg-ink text-ivory">
      <motion.div style={{ y }} className="absolute inset-0">
        <img src={business.heroPoster} alt="" aria-hidden className={`absolute inset-0 h-full w-full object-cover ${!videoOk ? 'animate-[kenburns_22s_ease-in-out_infinite_alternate]' : ''}`} />
        {videoOk && (
          <video
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1500ms] ${ready ? 'opacity-100' : 'opacity-0'}`}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster={business.heroPoster}
            onCanPlay={() => setReady(true)}
            onError={() => setVideoOk(false)}
          >
            <source src={mobile ? business.heroVideoMobile : business.heroVideo} type="video/mp4" onError={() => setVideoOk(false)} />
          </video>
        )}
        {/* Readability scrims: darker on the left where the text sits, top for the nav, bottom for the CTAs. */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/10" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
      </motion.div>
      <motion.div style={{ opacity: fade }} className="container-x relative flex w-full flex-1 flex-col justify-end pb-12 pt-28 sm:pb-16 sm:pt-32 lg:pb-20">
        <div className="max-w-[1040px] [text-shadow:0_2px_18px_rgba(0,0,0,0.35)]">
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8 }} className="flex items-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-ivory/85 sm:text-[11px]">
            <span className="h-px w-8 bg-copper-light sm:w-10" aria-hidden />
            <span>{business.legalName}<span className="hidden sm:inline"> <span className="text-copper-light">·</span> Tile Showroom & Studio</span></span>
          </motion.p>
          <h1 className="mt-5 font-serif text-[42px] font-light leading-[1.04] tracking-[-0.01em] sm:mt-6 sm:text-[clamp(44px,min(5.4vw,9vh),84px)]">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-1.5 align-bottom">
                <motion.span className={`inline-block ${w.startsWith('Extra') ? 'italic text-sand' : ''}`} initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: 0.45 + i * 0.07, duration: 1, ease: [0.22, 1, 0.36, 1] }}>
                  {w}&nbsp;
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.9 }}>
            <p className="mt-5 max-w-[540px] text-[15px] leading-[1.7] text-ivory/90 sm:mt-6 sm:text-[17px]">
              Marble, onyx, wood, stone and decor tiles from Kajaria and Johnson — {products.length} designs on display. Pick one and see it on your own walls in 3D before you buy.
            </p>
            <div className="mt-8 flex flex-col gap-3 [text-shadow:none] sm:flex-row sm:items-center">
              <Link to="/collections" className="btn bg-copper px-7 text-ivory shadow-lg shadow-black/25 hover:bg-copper-dark">
                Explore collections <ArrowRight size={15} />
              </Link>
              <Link to="/studio" className="btn border border-ivory/40 bg-white/10 px-7 text-ivory backdrop-blur-md hover:border-ivory hover:bg-ivory hover:text-charcoal">
                <Box size={15} /> Visualize your space
              </Link>
            </div>
            <ul className="mt-8 hidden flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-ivory/75 sm:flex [@media(max-height:760px)]:!hidden">
              <li>{products.length} designs in store</li>
              <li className="h-3 w-px bg-ivory/30" aria-hidden />
              <li>60×60 & 60×120 cm formats</li>
              <li className="h-3 w-px bg-ivory/30" aria-hidden />
              <li>Free 3D room preview & PDF estimate</li>
            </ul>
          </motion.div>
        </div>
      </motion.div>
      <motion.a href="#collections" aria-label="Scroll to collections" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }} className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-ivory/60 sm:block">
        <motion.span animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="block"><ArrowDown size={18} /></motion.span>
      </motion.a>
      <style>{`@keyframes kenburns{from{transform:scale(1)}to{transform:scale(1.12) translate(-1%,-1%)}}`}</style>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Strip() {
  const items = [`${products.length} designs on display`, 'Kajaria · Johnson', '60×60 & 60×120 cm formats', 'GVT · Double charge · Matt', '3D Tile Studio', 'PDF estimates', 'WhatsApp enquiries'];
  return (
    <div className="overflow-hidden border-b hairline bg-ivory py-5">
      <motion.div className="flex w-max gap-14 whitespace-nowrap" animate={{ x: ['0%', '-50%'] }} transition={{ repeat: Infinity, duration: 38, ease: 'linear' }}>
        {[...items, ...items].map((t, i) => (
          <span key={i} className="flex items-center gap-14 font-serif text-xl italic text-taupe">
            {t} <span className="h-1.5 w-1.5 rotate-45 bg-copper" />
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
const featured: { collection: string; hero: string; title: string; text: string; photo: string }[] = [
  { collection: 'Statuario & Whites', hero: 'johnson-gold-vein-statuario', title: 'Statuario & Whites', text: 'Bright marble looks with grey, gold and copper veining.', photo: showroom(21) },
  { collection: 'Onyx & Agate', hero: 'kajaria-lava', title: 'Onyx & Agate', text: 'Translucent figuring and saturated banded stone.', photo: showroom(3) },
  { collection: 'Dark & Dramatic', hero: 'kajaria-infinity-sapphire-blue', title: 'Dark & Dramatic', text: 'Nero, sapphire and storm tones for statement walls.', photo: showroom(0) },
  { collection: 'Decor & Pattern', hero: 'kajaria-monstera-blue-decor', title: 'Decor & Pattern', text: 'Botanical, bookmatched and geometric feature tiles.', photo: showroom(1) },
  { collection: 'Wood Collection', hero: 'johnson-persian-timber', title: 'Wood Collection', text: 'Timber looks in planks, parquet and herringbone.', photo: asset('/images/room-bedroom-2.jpg') },
  { collection: 'Stone & Texture', hero: 'kajaria-k-6201', title: 'Stone & Texture', text: 'Rustic double-charge and natural stone surfaces.', photo: showroom(33) },
];

function Featured() {
  const [active, setActive] = useState(0);
  const f = featured[active];
  const hero = productById(f.hero)!;
  const count = (c: string) => products.filter((p) => p.collection === c).length;
  return (
    <section id="collections" className="scroll-mt-16 py-24 sm:py-32">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHead eyebrow="Featured collections" title={<>Surfaces with <em className="text-taupe">character</em></>} intro="Six edits from the showroom floor. Hover a collection to see the tile itself, and a room it was styled in." />
          <Reveal><Link to="/collections" className="btn-ghost">View all {products.length} tiles <ArrowRight size={15} /></Link></Reveal>
        </div>
        <div className="mt-14 grid gap-10 lg:grid-cols-12">
          <ul className="lg:col-span-5">
            {featured.map((c, i) => (
              <li key={c.collection} className="border-t hairline last:border-b">
                <Link to={`/collections?c=${encodeURIComponent(c.collection)}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} className="group flex items-center gap-5 py-5">
                  <span className={`text-xs tabular-nums transition-colors ${active === i ? 'text-copper' : 'text-taupe'}`}>0{i + 1}</span>
                  <span className="flex-1">
                    <span className={`block font-serif text-3xl transition-all duration-500 sm:text-[38px] ${active === i ? 'translate-x-2 text-charcoal' : 'text-charcoal/45'}`}>{c.title}</span>
                    <span className={`block overflow-hidden text-sm text-taupe transition-all duration-500 ${active === i ? 'mt-1 max-h-10 opacity-100' : 'max-h-0 opacity-0'}`}>{c.text}</span>
                  </span>
                  <span className="text-xs text-taupe">{count(c.collection)}</span>
                  <ArrowUpRight size={18} className={`transition-all ${active === i ? 'text-copper' : 'text-charcoal/25'}`} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="relative grid grid-cols-5 gap-3 lg:col-span-7">
            <div className="relative col-span-3 aspect-[3/4] overflow-hidden">
              <AnimatePresence mode="popLayout">
                <motion.img key={hero.images.tile} src={hero.images.tile} alt={`${hero.name} tile`} initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0 h-full w-full object-cover" />
              </AnimatePresence>
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-5 text-ivory">
                <p className="text-[10px] uppercase tracking-[0.2em] text-sand">Featured tile</p>
                <p className="font-serif text-2xl">{hero.name}</p>
                <p className="text-xs text-ivory/70">{hero.brand} · {tileSize(hero.tileW, hero.tileH)} · {hero.finish}</p>
              </div>
            </div>
            <div className="relative col-span-2 mt-16 aspect-[3/5] overflow-hidden">
              <AnimatePresence mode="popLayout">
                <motion.img key={f.photo} src={f.photo} alt={`${f.title} styled in a room`} initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, delay: 0.08, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0 h-full w-full object-cover" />
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Rooms() {
  const nav = useNavigate();
  const start = useStudio((s) => s.start);
  return (
    <section className="bg-charcoal py-24 text-ivory sm:py-32">
      <div className="container-x">
        <SectionHead light eyebrow="Explore by room" title={<>Start with the <em className="text-sand">space</em></>} intro="Pick a room to see suitable tiles — or jump straight into the Tile Studio with that room already built." />
        <div className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((r, i) => (
            <Reveal key={r.id} delay={(i % 3) * 0.08}>
              <div className="group relative aspect-[4/5] overflow-hidden sm:aspect-[4/4.4]">
                <Img src={r.image} alt={`${r.title} interior`} className="absolute inset-0" imgClass="transition-transform duration-[1600ms] ease-lux group-hover:scale-[1.07]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-sand">0{i + 1}</p>
                  <h3 className="mt-1 text-[34px] leading-none">{r.title}</h3>
                  <p className="mt-2 text-sm text-ivory/70">{r.blurb}</p>
                  <div className="mt-5 flex gap-2 transition-all duration-500 sm:translate-y-3 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
                    <Link to={`/collections?room=${r.id}`} className="btn-light btn-sm">Tiles</Link>
                    <button onClick={() => { start(r.studio); nav('/studio'); }} className="btn btn-sm bg-ivory text-charcoal hover:bg-copper hover:text-ivory">Design in 3D</button>
                  </div>
                </div>
                {r.credit && <span className="absolute right-2 top-2 text-[9px] uppercase tracking-wider text-ivory/50">Photo: {r.credit}</span>}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
const demoWalls = ['kajaria-black-marquino', 'johnson-gold-vein-statuario', 'kajaria-monstera-blue-decor', 'kajaria-lava', 'johnson-sunba-nero', 'kajaria-onyx-aqua'];
const demoFloors = ['kajaria-glacier-white-matt', 'johnson-persian-timber', 'kajaria-k-12682', 'kajaria-boat-wood'];

function StudioIntro() {
  const [wall, setWall] = useState(demoWalls[0]);
  const [floor, setFloor] = useState(demoFloors[0]);
  const w = productById(wall)!;
  const fl = productById(floor)!;
  // scale: room 300cm wide → 100%
  const bg = (p: Product, widthPct: number) => ({ backgroundImage: `url(${p.images.texture})`, backgroundSize: `${((p.tileW * p.textureGrid.cols) / 300) * widthPct}% auto` });
  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div className="container-x grid items-center gap-16 lg:grid-cols-2">
        <div>
          <SectionHead eyebrow="The SAARAN Tile Studio" title={<>See it on your walls <em className="text-taupe">before</em> you buy</>} intro="Build your room to the centimetre, click a wall, and apply any tile from the showroom at its true size — with real grout, layout and finish. Then get boxes, weight and cost worked out for you." />
          <Reveal delay={0.1} className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 text-sm">
            {[
              [Ruler, 'Exact room dimensions', 'Geometry updates as you type'],
              [Layers, 'Wall-by-wall design', 'Different tiles per surface'],
              [Calculator, 'Smart quantities', 'Boxes, tiles, weight & cost'],
              [FileDown, 'PDF + WhatsApp', 'Share a ready quotation request'],
            ].map(([I, t, s]) => {
              const Icon = I as typeof Ruler;
              return (
                <div key={t as string} className="flex gap-3">
                  <Icon size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-copper" />
                  <div><p className="font-semibold">{t as string}</p><p className="text-taupe">{s as string}</p></div>
                </div>
              );
            })}
          </Reveal>
          <Reveal delay={0.2} className="mt-10 flex flex-wrap gap-3">
            <Link to="/studio" className="btn-primary"><Box size={15} /> Open Tile Studio</Link>
            <Link to="/studio?mode=photo" className="btn-ghost">Upload your room photo</Link>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="relative bg-[#ddd5c7] p-5 sm:p-8">
            <p className="mb-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe"><Sparkles size={13} className="text-copper" /> Try it — click a tile</p>
            <div className="relative aspect-[4/3] overflow-hidden bg-ivory" style={{ perspective: '900px' }}>
              <div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
                <div className="absolute left-[14%] right-[14%] top-0 h-[64%] transition-all duration-700" style={{ ...bg(w, 72), backgroundPosition: 'center bottom' }} />
                <div className="absolute left-0 top-0 h-[64%] w-[14%] origin-right brightness-[0.82] transition-all duration-700" style={{ ...bg(w, 72), transform: 'skewY(18deg)', transformOrigin: 'right top' }} />
                <div className="absolute right-0 top-0 h-[64%] w-[14%] brightness-[0.9] transition-all duration-700" style={{ ...bg(w, 72), transform: 'skewY(-18deg)', transformOrigin: 'left top' }} />
                <div className="absolute bottom-0 left-[-30%] right-[-30%] h-[60%] origin-top transition-all duration-700" style={{ ...bg(fl, 70), transform: 'rotateX(62deg)', transformOrigin: 'center top', top: '64%' }} />
                {/* vanity silhouette */}
                <div className="absolute bottom-[20%] left-1/2 h-[17%] w-[34%] -translate-x-1/2 bg-[#f4f0e8] shadow-[0_18px_30px_-10px_rgba(0,0,0,.45)]">
                  <div className="absolute -top-[30%] left-[36%] h-[30%] w-[28%] rounded-t-full bg-white shadow-inner" />
                  <div className="absolute inset-x-0 top-[22%] h-px bg-black/10" />
                  <div className="absolute left-1/2 top-[50%] h-[6%] w-[20%] -translate-x-1/2 bg-[#b9a27e]" />
                </div>
                <div className="absolute left-1/2 top-[10%] h-[30%] w-[20%] -translate-x-1/2 rounded-t-full border-4 border-[#c4a46b] bg-gradient-to-br from-white/70 to-white/20 shadow-lg" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/0 via-black/0 to-black/25" />
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-[1.5fr_1fr]">
              <div>
                <p className="label">Wall · {w.name}</p>
                <div className="flex gap-1.5">
                  {demoWalls.map((id) => {
                    const p = productById(id)!;
                    return <button key={id} onClick={() => setWall(id)} aria-label={`Wall: ${p.name}`} aria-pressed={wall === id} className={`h-11 w-11 bg-cover bg-center ring-offset-2 ring-offset-[#ddd5c7] transition ${wall === id ? 'ring-2 ring-charcoal' : 'hover:scale-105'}`} style={{ backgroundImage: `url(${p.images.thumb})` }} />;
                  })}
                </div>
              </div>
              <div>
                <p className="label">Floor · {fl.name}</p>
                <div className="flex gap-1.5">
                  {demoFloors.map((id) => {
                    const p = productById(id)!;
                    return <button key={id} onClick={() => setFloor(id)} aria-label={`Floor: ${p.name}`} aria-pressed={floor === id} className={`h-11 w-11 bg-cover bg-center ring-offset-2 ring-offset-[#ddd5c7] transition ${floor === id ? 'ring-2 ring-charcoal' : 'hover:scale-105'}`} style={{ backgroundImage: `url(${p.images.thumb})` }} />;
                  })}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Why() {
  const items = [
    { icon: Gem, t: 'Curated quality', d: 'Glazed vitrified, double-charge and matt tiles from established brands, selected for finish and consistency.' },
    { icon: ShieldCheck, t: 'Built to last', d: 'Vitrified bodies suited to everyday floors and walls — we help match the right tile to each room.' },
    { icon: Layers, t: 'Designs on display', d: 'See full-size boards and styled vignettes in person, from bookmatched decor to rustic stone.' },
    { icon: Headset, t: 'Guidance that stays', d: 'From measurements to delivery planning, our team supports you before and after purchase.' },
  ];
  return (
    <section className="border-y hairline bg-paper py-24 sm:py-28">
      <div className="container-x">
        <SectionHead align="center" eyebrow="Why SAARAN" title={<>A showroom built around <em className="text-taupe">your</em> decision</>} />
        <div className="mt-16 grid gap-px bg-charcoal/10 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((it, i) => (
            <Reveal key={it.t} delay={i * 0.08} className="group bg-paper p-8 transition-colors duration-500 hover:bg-ivory">
              <it.icon size={26} strokeWidth={1.3} className="text-copper transition-transform duration-500 group-hover:-translate-y-1" />
              <h3 className="mt-8 text-[26px]">{it.t}</h3>
              <p className="mt-3 text-sm leading-relaxed text-charcoal/65">{it.d}</p>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-center text-[11px] text-taupe">Benefit copy is a placeholder for SAARAN to edit — no certifications or guarantees are claimed.</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Inspiration() {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open == null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((o) => (o == null ? o : (o + 1) % gallery.length));
      if (e.key === 'ArrowLeft') setOpen((o) => (o == null ? o : (o - 1 + gallery.length) % gallery.length));
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  return (
    <section id="inspiration" className="scroll-mt-16 py-24 sm:py-32">
      <div className="container-x">
        <SectionHead eyebrow="Inspiration gallery" title={<>Styled at the <em className="text-taupe">showroom</em></>} intro="Real vignettes from the SAARAN display floor — vanities, kitchens, pooja alcoves and elevation walls you can walk into." />
        <div className="mt-14 columns-2 gap-3 md:columns-3 lg:columns-4">
          {gallery.map((g, i) => (
            <Reveal key={g.n} delay={(i % 4) * 0.05} className="mb-3 break-inside-avoid">
              <button onClick={() => setOpen(i)} className="group relative block w-full overflow-hidden text-left" aria-label={`Open ${g.title}`}>
                <Img src={showroom(g.n, true)} alt={g.title} className={g.tall ? 'aspect-[3/4.2]' : 'aspect-[4/3.4]'} imgClass="transition-transform duration-[1400ms] ease-lux group-hover:scale-[1.06]" />
                <span className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-transparent to-transparent p-4 text-ivory opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  <span className="font-serif text-xl">{g.title}</span>
                  <span className="text-xs text-ivory/75">{g.caption}</span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>
      <Portal><AnimatePresence>
        {open != null && (
          <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/95 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)} role="dialog" aria-modal="true">
            <motion.img key={open} src={showroom(gallery[open].n)} alt={gallery[open].title} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="max-h-[82dvh] max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
            <div className="absolute bottom-6 left-0 right-0 text-center text-ivory">
              <p className="font-serif text-2xl">{gallery[open].title}</p>
              <p className="text-sm text-ivory/60">{gallery[open].caption}</p>
            </div>
            <button className="absolute right-4 top-4 p-2 text-ivory" aria-label="Close"><X /></button>
          </motion.div>
        )}
      </AnimatePresence></Portal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function About() {
  return (
    <section className="bg-ink py-24 text-ivory sm:py-32">
      <div className="container-x grid items-center gap-14 lg:grid-cols-12">
        <Reveal className="relative lg:col-span-7">
          <Img src={business.storefront} alt="SAARAN Ceramics Pvt. Ltd. showroom entrance at night" className="aspect-[4/3]" />
          <div className="absolute -bottom-6 -right-2 hidden w-56 bg-copper p-6 sm:block lg:-right-8">
            <p className="font-serif text-5xl">{products.length}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-ivory/80">tile designs on display</p>
          </div>
        </Reveal>
        <div className="lg:col-span-5">
          <SectionHead light eyebrow="About SAARAN" title={<>A warehouse of surfaces, <em className="text-sand">a studio for ideas</em></>} />
          <Reveal delay={0.1}>
            <p className="mt-6 text-[15px] leading-relaxed text-ivory/70">
              {business.legalName} brings together large-format vitrified slabs, double-charge floors, matt essentials and decor walls under one roof — displayed as full boards and real room settings so you can judge colour, veining and scale in person.
            </p>
            <p className="mt-4 text-[15px] leading-relaxed text-ivory/70">
              Our digital Tile Studio extends that showroom to your phone: design your room, compare finishes and send us an exact requirement in minutes.
            </p>
            <p className="mt-4 text-[11px] text-ivory/40">[Brand story placeholder — replace with SAARAN's founding year, team and service area.]</p>
            <div className="mt-8 flex gap-3">
              <Link to="/#contact" className="btn-copper">Visit the showroom</Link>
              <button onClick={() => openWhatsApp(`Hello ${business.name}, I'd like to visit the showroom.`)} className="btn-light"><MessageCircle size={15} /> WhatsApp</button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function NewArrivals() {
  const [sel, setSel] = useState<Product | null>(null);
  const picks = useMemo(() => ['kajaria-oceano', 'johnson-eta-blue', 'kajaria-gilded-leaf-noir-decor', 'johnson-teal-agate', 'kajaria-kasmira-wood', 'johnson-centry-aqua', 'kajaria-bianco-copper-vein', 'johnson-breccia-gold'].map((id) => productById(id)!).filter(Boolean), []);
  return (
    <section className="pb-24 sm:pb-32">
      <div className="container-x">
        <div className="flex items-end justify-between gap-6">
          <Reveal><p className="eyebrow">Showroom favourites</p><h2 className="mt-3 text-4xl sm:text-5xl">Tiles people stop for</h2></Reveal>
          <Link to="/collections" className="link-u hidden text-xs font-semibold uppercase tracking-[0.18em] sm:block">All tiles</Link>
        </div>
        <div className="scroll-thin -mx-5 mt-10 flex snap-x gap-4 overflow-x-auto px-5 pb-4 sm:mx-0 sm:px-0">
          {picks.map((p) => (
            <button key={p.id} onClick={() => setSel(p)} className="group w-[62vw] shrink-0 snap-start text-left sm:w-[280px]">
              <Img src={p.images.thumb} alt={p.name} className="aspect-square" imgClass="transition-transform duration-[1200ms] ease-lux group-hover:scale-105" />
              <p className="mt-3 font-serif text-xl">{p.name}</p>
              <p className="text-[11px] uppercase tracking-[0.14em] text-taupe">{p.brand} · {tileSize(p.tileW, p.tileH)}</p>
            </button>
          ))}
        </div>
      </div>
      <ProductModal p={sel} onClose={() => setSel(null)} />
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Strip />
      <Featured />
      <NewArrivals />
      <Rooms />
      <StudioIntro />
      <Why />
      <Inspiration />
      <About />
      <ContactSection />
    </>
  );
}
