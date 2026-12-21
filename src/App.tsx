import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Toasts from './components/Toasts';
import Home from './pages/Home';
import Collections from './pages/Collections';
import ReviewsPage from './pages/Reviews';
import NotFound from './pages/NotFound';
import StudioLoader from './components/StudioLoader';

const Studio = lazy(() => import('./pages/Studio'));

function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    // The target page may still be mounting (the old page fades out first), so wait for the section to exist.
    let cancelled = false;
    let tries = 0;
    const seek = () => {
      if (cancelled) return;
      const el = document.getElementById(hash.slice(1));
      if (el) {
        // Small delay lets the page-enter animation settle so the final position is right.
        setTimeout(() => !cancelled && el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
      } else if (++tries < 40) {
        setTimeout(seek, 50);
      }
    };
    seek();
    return () => {
      cancelled = true;
    };
  }, [pathname, hash, key]);
  return null;
}

const page = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.25 } },
};

export default function App() {
  const location = useLocation();
  const isStudio = location.pathname.startsWith('/studio');
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <AnimatePresence mode="wait">
        <motion.main key={location.pathname} variants={page} initial="initial" animate="animate" exit="exit">
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/collections" element={<Collections />} />
            <Route
              path="/studio"
              element={
                <Suspense fallback={<StudioLoader />}>
                  <Studio />
                </Suspense>
              }
            />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      {!isStudio && <Footer />}
      <Toasts />
    </>
  );
}
