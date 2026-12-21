import { ArrowRight, IndianRupee, MapPin, Star, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { business } from '../config/business';
import { featuredReview } from '../data/reviews';
import { Reveal, SectionHead } from './ui';

const ICONS = { brands: Store, price: IndianRupee, local: MapPin } as const;

/** Stars filled to the real average (e.g. 3.9 fills 78%). */
export function Stars({ value, size = 20 }: { value: number; size?: number }) {
  const row = (cls: string) => <span className={`flex gap-1 ${cls}`}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} strokeWidth={1.2} className="shrink-0" fill="currentColor" />)}</span>;
  return (
    <span className="relative inline-block" role="img" aria-label={`${value} out of 5 stars`}>
      {row('text-sand/50')}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>{row('text-copper')}</span>
    </span>
  );
}

/** Google rating, one attributed customer quote and what reviewers mention most. Content lives in config/business.ts. */
export default function Reviews() {
  const g = business.googleReviews;
  return (
    <section id="reviews" className="scroll-mt-16 border-t hairline bg-ivory py-24 sm:py-32">
      <div className="container-x">
        <SectionHead eyebrow="Customer reviews" title={<>What Chapra says <em className="text-taupe">about us</em></>} />
        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-4">
            <p className="font-serif text-[88px] leading-none">{g.rating.toFixed(1)}</p>
            <div className="mt-4"><Stars value={g.rating} /></div>
            <p className="mt-3 text-sm text-charcoal/70">{g.count} reviews on Google · as of {g.asOf}</p>
            <Link to="/reviews" className="btn-ghost mt-8">See customer reviews <ArrowRight size={15} /></Link>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-8">
            <figure className="border-l-2 border-copper pl-6 sm:pl-8">
              <blockquote className="font-serif text-[30px] leading-[1.2] [font-variant-numeric:lining-nums] sm:text-[42px]">“{featuredReview.quote}”</blockquote>
              <figcaption className="mt-5 text-sm text-charcoal/70">{featuredReview.author} · Google review</figcaption>
            </figure>
            <p className="label mt-12">What reviewers mention</p>
            <ul className="mt-2 grid gap-px bg-charcoal/10 sm:grid-cols-3">
              {g.themes.map((t) => {
                const Icon = ICONS[t.icon];
                return (
                  <li key={t.title} className="bg-ivory py-5 sm:px-5 sm:first:pl-0">
                    <Icon size={20} strokeWidth={1.4} className="text-copper" />
                    <p className="mt-4 font-serif text-2xl">{t.title}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-charcoal/65">{t.text}</p>
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
