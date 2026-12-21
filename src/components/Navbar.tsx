import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Menu, X } from 'lucide-react';
import { Logo } from './ui';
import { useShop } from '../store/useStore';
import { business } from '../config/business';

const links = [
  { to: '/', label: 'Home' },
  { to: '/collections', label: 'Collections' },
  { to: '/studio', label: 'Tile Studio' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/#contact', label: 'Showroom' },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const favs = useShop((s) => s.favourites.length);
  const overHero = (pathname === '/' || pathname.replace(/\/$/, '') === '/reviews') && !scrolled;
  const isStudio = pathname.startsWith('/studio');

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const light = overHero && !open;
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-700 ease-lux ${
        light ? 'bg-gradient-to-b from-black/45 to-transparent py-5' : 'border-b hairline bg-ivory/95 py-3 backdrop-blur-md'
      } ${isStudio ? '!py-2.5' : ''}`}
    >
      <nav className="container-x flex items-center justify-between" aria-label="Main">
        <Link to="/" aria-label={`${business.name} home`} className="relative z-10">
          <Logo light={light} />
        </Link>
        <ul className="hidden items-center gap-6 lg:flex xl:gap-10">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  `link-u text-[12px] font-semibold uppercase tracking-[0.2em] transition-colors ${light ? 'text-ivory/90 hover:text-ivory' : 'text-charcoal/75 hover:text-charcoal'} ${isActive && !l.to.includes('#') ? (light ? '!text-ivory after:scale-x-100' : '!text-charcoal after:scale-x-100') : ''}`
                }
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link to="/collections?fav=1" aria-label={`Favourites (${favs})`} className={`relative p-2 ${light ? 'text-ivory' : 'text-charcoal'}`}>
            <Heart size={19} strokeWidth={1.6} />
            {favs > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-copper px-1 text-[9px] font-bold text-ivory">{favs}</span>}
          </Link>
          <Link to="/studio" className={`hidden sm:inline-flex ${light ? 'btn-light btn-sm' : 'btn-primary btn-sm'}`}>
            Design my room
          </Link>
          <button className={`p-2 lg:hidden ${light ? 'text-ivory' : 'text-charcoal'}`} onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 top-0 -z-0 bg-ivory lg:hidden">
            <motion.ul initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } }} className="container-x flex h-full flex-col justify-center gap-6">
              {links.map((l) => (
                <motion.li key={l.to} variants={{ h: { opacity: 0, y: 20 }, s: { opacity: 1, y: 0 } }}>
                  <Link to={l.to} onClick={() => setOpen(false)} className="font-serif text-5xl">
                    {l.label}
                  </Link>
                </motion.li>
              ))}
              <motion.li variants={{ h: { opacity: 0 }, s: { opacity: 1 } }} className="pt-6">
                <Link to="/studio" className="btn-copper w-full">
                  Visualize your space
                </Link>
              </motion.li>
            </motion.ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
