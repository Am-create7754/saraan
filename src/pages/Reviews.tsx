import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Quote } from 'lucide-react';
import { business } from '../config/business';
import { featuredReview, reviews, reviewTags, type Review, type ReviewTag } from '../data/reviews';
import { Stars } from '../components/Reviews';

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

function Author({ r, light = false }: { r: Review; light?: boolean }) {
  return (
    <figcaption className="mt-8 flex items-center gap-4">
      <span aria-hidden className={`grid h-12 w-12 shrink-0 place-items-center font-serif text-lg ${light ? 'bg-copper text-ivory' : 'bg-charcoal text-ivory'}`}>{initials(r.author)}</span>
      <span>
        <span className="block text-[15px] font-semibold">{r.author}</span>
        <span className={`mt-0.5 block text-[13px] ${light ? 'text-ivory/70' : 'text-charcoal/65'}`}>Google review · {r.tags.join(' · ')}</span>
      </span>
    </figcaption>
  );
}

function ReviewCard({ r }: { r: Review }) {
  return (
    <figure className="border hairline bg-paper p-7 transition-colors duration-500 hover:border-copper/50 sm:p-8">
      <div className="flex items-center justify-between">
        <Stars value={r.stars} size={16} />
        {r.quote && <Quote size={24} strokeWidth={1.2} className="text-copper/50" aria-hidden />}
      </div>
      {r.quote ? (
        <blockquote className="mt-6 font-serif text-[27px] leading-[1.25] [font-variant-numeric:lining-nums]">“{r.quote}”</blockquote>
      ) : (
        <div className="mt-6">
          <p className="label">In short</p>
          <p className="text-[16px] leading-relaxed text-charcoal/80">{r.summary}</p>
        </div>
      )}
      <Author r={r} />
    </figure>
  );
}

export default function ReviewsPage() {
  const g = business.googleReviews;
  const [tag, setTag] = useState<ReviewTag | 'All'>('All');
  const list = tag === 'All' ? reviews : reviews.filter((r) => r.tags.includes(tag));

  useEffect(() => {
    const before = document.title;
    document.title = 'Customer Reviews — SAARAN Ceramics';
    return () => void (document.title = before);
  }, []);

  return (
    <>
      <section className="relative overflow-hidden bg-ink text-ivory">
        <img src={business.storefront} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/60" />
        <div className="container-x relative grid items-center gap-14 pb-20 pt-36 sm:pb-24 sm:pt-44 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="eyebrow flex items-center gap-4 !text-sand"><span className="h-px w-10 bg-copper" />Reviews</p>
            <h1 className="mt-6 text-[52px] font-light leading-[1.02] sm:text-[76px]">Our showroom, <em className="text-sand">as customers see it.</em></h1>
            <div className="mt-12 flex flex-wrap items-end gap-x-10 gap-y-6">
              <div>
                <p className="font-serif text-[84px] leading-none [font-variant-numeric:lining-nums]">{g.rating.toFixed(1)}</p>
                <div className="mt-4"><Stars value={g.rating} size={22} /></div>
              </div>
              <div className="text-[15px] leading-relaxed text-ivory/75">
                <p><span className="font-serif text-[32px] text-ivory [font-variant-numeric:lining-nums]">{g.count}</span> Google reviews</p>
                <p>Tile distributor and dealer in Chapra · as of {g.asOf}</p>
              </div>
            </div>
          </div>
          <figure className="border border-ivory/15 bg-ivory/5 p-7 backdrop-blur-sm sm:p-10 lg:col-span-5 lg:col-start-8">
            <div className="flex items-center justify-between">
              <Stars value={featuredReview.stars} size={18} />
              <Quote size={28} strokeWidth={1.2} className="text-sand/60" aria-hidden />
            </div>
            <blockquote className="mt-7 font-serif text-[34px] leading-[1.18] [font-variant-numeric:lining-nums] sm:text-[42px]">“{featuredReview.quote}”</blockquote>
            <Author r={featuredReview} light />
          </figure>
        </div>
      </section>

      <section className="py-16 sm:py-24" aria-label="Customer reviews">
        <div className="container-x">
          <div className="flex flex-wrap gap-2.5" role="group" aria-label="Filter reviews by topic">
            {(['All', ...reviewTags] as const).map((t) => (
              <button key={t} onClick={() => setTag(t)} aria-pressed={tag === t} className={`chip !px-5 !py-3 !text-[13px] ${tag === t ? 'chip-on' : ''}`}>{t}</button>
            ))}
          </div>
          <p className="mt-6 text-sm text-charcoal/65" aria-live="polite">
            Showing {list.length} of {g.count} Google reviews.{' '}
            <a href={g.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-charcoal underline decoration-copper underline-offset-4">Read them all on Google</a>
          </p>
          <div className="mt-10 gap-5 md:columns-2 lg:columns-3">
            <AnimatePresence initial={false}>
              {list.map((r) => (
                <motion.div key={r.id} className="mb-5 break-inside-avoid" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}>
                  <ReviewCard r={r} />
                </motion.div>
              ))}
            </AnimatePresence>
            <div className="mb-5 break-inside-avoid bg-copper p-7 text-ivory sm:p-8">
              <p className="font-serif text-[32px] leading-[1.12]">Bought your tiles from us?</p>
              <p className="mt-4 text-[15px] leading-relaxed">Tell others in Chapra how it went. Open our Google listing and choose “Write a review”.</p>
              <a href={g.url} target="_blank" rel="noopener noreferrer" className="btn mt-7 bg-ivory text-charcoal hover:bg-ink hover:text-ivory">Review us on Google <ArrowUpRight size={15} /></a>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t hairline bg-paper py-20 sm:py-24">
        <div className="container-x flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <h2 className="max-w-xl text-[38px] leading-[1.06] sm:text-[50px]">See the tiles <em className="text-taupe">for yourself</em></h2>
          <div className="flex flex-wrap gap-3">
            <Link to="/#contact" className="btn-primary">Visit the showroom</Link>
            <Link to="/collections" className="btn-ghost">Browse collections</Link>
          </div>
        </div>
      </section>
    </>
  );
}
