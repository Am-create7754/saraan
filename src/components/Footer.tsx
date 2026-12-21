import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { business, isPlaceholder, telHref } from '../config/business';
import { Logo, Val } from './ui';
import { openWhatsApp } from '../lib/whatsapp';

export default function Footer() {
  return (
    <footer className="relative bg-ink text-ivory">
      <div className="container-x grid gap-14 py-20 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo light />
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-ivory/60">{business.tagline} A showroom of curated vitrified, double-charge and decor tiles — and a studio to see them in your own space first.</p>
          <button onClick={() => openWhatsApp(`Hello ${business.name}, I'd like to know more about your tiles.`)} className="btn-copper btn-sm mt-8">
            Chat on WhatsApp <ArrowUpRight size={14} />
          </button>
        </div>
        <div className="md:col-span-2">
          <p className="eyebrow !text-sand">Explore</p>
          <ul className="mt-5 space-y-3 text-sm text-ivory/75">
            <li><Link className="link-u" to="/">Home</Link></li>
            <li><Link className="link-u" to="/collections">Collections</Link></li>
            <li><Link className="link-u" to="/studio">Tile Studio</Link></li>
            <li><Link className="link-u" to="/#inspiration">Inspiration</Link></li>
            <li><Link className="link-u" to="/reviews">Reviews</Link></li>
            <li><Link className="link-u" to="/#contact">Contact</Link></li>
          </ul>
        </div>
        <div className="md:col-span-3">
          <p className="eyebrow !text-sand">Showroom</p>
          <ul className="mt-5 space-y-3.5 text-sm text-ivory/90">
            <li className="flex gap-3"><MapPin size={16} className="mt-0.5 shrink-0 text-copper" /><span><Val v={business.address.line1} /><br /><Val v={business.address.line2} />, <Val v={business.address.state} /></span></li>
            <li className="flex gap-3"><Phone size={16} className="mt-0.5 shrink-0 text-copper" /><a className="link-u" href={telHref}>{business.phone}</a></li>
            {!isPlaceholder(business.email) && <li className="flex gap-3"><Mail size={16} className="mt-0.5 shrink-0 text-copper" /><a className="link-u break-all" href={`mailto:${business.email}`}>{business.email}</a></li>}
          </ul>
        </div>
        <div className="md:col-span-3">
          <p className="eyebrow !text-sand">Hours</p>
          <ul className="mt-5 space-y-2 text-sm text-ivory/90">
            {business.hours.map((h) => (
              <li key={h.days} className="flex justify-between gap-4 border-b border-ivory/10 pb-2"><span>{h.days}</span><Val v={h.time} /></li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory/60">
            {business.social.filter((s) => !s.placeholder).map((s) => (
              <a key={s.label} href={s.url} className="link-u hover:text-ivory" target="_blank" rel="noopener noreferrer">
                {s.label}
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-x flex flex-col justify-between gap-3 py-6 text-[11px] text-ivory/60 sm:flex-row">
          <p>© {new Date().getFullYear()} {business.legalName} All rights reserved.</p>
          <p>Prices and box quantities are indicative; please confirm with the showroom · Some interior photography via Unsplash</p>
        </div>
      </div>
    </footer>
  );
}
