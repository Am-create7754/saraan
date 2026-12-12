import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';
import { isPlaceholder } from '../config/business';

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-3 ${light ? 'text-ivory' : 'text-charcoal'}`}>
      <svg width="26" height="26" viewBox="0 0 64 64" aria-hidden className="shrink-0">
        <rect x="6" y="6" width="25" height="25" fill="#A66F4D" />
        <rect x="33" y="6" width="25" height="25" fill="currentColor" opacity=".9" />
        <rect x="6" y="33" width="25" height="25" fill="currentColor" opacity=".9" />
        <rect x="33" y="33" width="25" height="25" fill="#C9BBA7" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[23px] font-medium tracking-[0.14em]">SAARAN</span>
        {!compact && <span className="mt-1 text-[8.5px] font-semibold uppercase tracking-[0.46em] opacity-70">Ceramics</span>}
      </span>
    </span>
  );
}

export function Reveal({ children, delay = 0, y = 26, className = '', ...rest }: { children: ReactNode; delay?: number; y?: number; className?: string } & HTMLMotionProps<'div'>) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function SectionHead({ eyebrow, title, intro, align = 'left', light = false }: { eyebrow: string; title: ReactNode; intro?: ReactNode; align?: 'left' | 'center'; light?: boolean }) {
  return (
    <Reveal className={`${align === 'center' ? 'mx-auto text-center' : ''} max-w-3xl`}>
      <p className={`eyebrow ${light ? '!text-sand' : ''}`}>{eyebrow}</p>
      <h2 className={`mt-4 text-[40px] leading-[1.02] sm:text-[54px] ${light ? 'text-ivory' : ''}`}>{title}</h2>
      {intro && <p className={`mt-5 max-w-xl text-[15px] leading-relaxed ${align === 'center' ? 'mx-auto' : ''} ${light ? 'text-ivory/70' : 'text-charcoal/65'}`}>{intro}</p>}
    </Reveal>
  );
}

/** Renders a config value; placeholders get a subtle "to be confirmed" style. */
export function Val({ v, className = '' }: { v: string; className?: string }) {
  if (isPlaceholder(v))
    return (
      <span className={`placeholder-val ${className}`} title="Placeholder — to be confirmed by SAARAN">
        {v.slice(1, -1)}
      </span>
    );
  return <span className={className}>{v}</span>;
}

export function DemoTag({ children = 'Demo data', className = '' }: { children?: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 border border-copper/40 bg-copper/5 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-copper ${className}`}>{children}</span>;
}

export function Img({ src, alt, className = '', imgClass = '', eager = false }: { src: string; alt: string; className?: string; imgClass?: string; eager?: boolean }) {
  return (
    <span className={`relative block overflow-hidden bg-sand/30 ${className}`}>
      <span className="skeleton absolute inset-0" aria-hidden />
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={(e) => ((e.currentTarget.previousSibling as HTMLElement).style.display = 'none')}
        onError={(e) => {
          e.currentTarget.style.opacity = '0';
        }}
        className={`relative h-full w-full object-cover ${imgClass}`}
      />
    </span>
  );
}
