import { asset } from '../lib/asset';
/**
 * SAARAN Ceramics — central business configuration.
 * Every customer-facing business detail is read from here.
 * Values wrapped in [brackets] are PLACEHOLDERS and are shown with a "to be confirmed" style in the UI.
 */
export const business = {
  name: 'SAARAN Ceramics',
  legalName: 'SAARAN Ceramics Pvt. Ltd.',
  tagline: 'Premium surfaces. Personal spaces.',
  logoText: 'SAARAN',

  // ---- Contact (address, phone and hours: from the shop's business profile; map pin: Google Maps listing) ----
  phone: '+91 73199 61229',
  /** Digits only incl. country code, e.g. "919876543210". Empty = WhatsApp opens and lets the customer pick the chat. */
  whatsappNumber: '917319961229',
  /** Still needed. While it is in [brackets] the email row and email button stay hidden. */
  email: '[email@saaranceramics.example]',
  address: {
    line1: 'Mahamda, Purbari Telpa',
    line2: 'Chapra',
    state: 'Bihar 841302',
  },
  mapsEmbedUrl: 'https://www.google.com/maps?cid=17887321155109368512&hl=en&output=embed',
  mapsLink: 'https://www.google.com/maps?cid=17887321155109368512',
  mapIsConfirmed: true,

  hours: [
    { days: 'Monday – Sunday', time: '9:00 AM – 7:00 PM' },
  ],

  social: [
    { label: 'Instagram', url: '#', placeholder: true },
    { label: 'Facebook', url: '#', placeholder: true },
    { label: 'YouTube', url: '#', placeholder: true },
  ],

  /** Google rating and review highlights. Update rating, count and asOf together when they change. */
  googleReviews: {
    rating: 3.9,
    count: 15,
    asOf: 'December 2026',
    url: 'https://www.google.com/maps?cid=17887321155109368512',
    quote: { text: 'All brands in 1 showroom at affordable price.', author: 'Piyush Ranjan' },
    themes: [
      { icon: 'brands', title: 'Many brands', text: 'Different tile brands to compare in a single visit.' },
      { icon: 'price', title: 'Fair prices', text: 'Customers describe the pricing as affordable.' },
      { icon: 'local', title: 'Close to home', text: 'A local tile showroom right here in Chapra.' },
    ],
  },

  // ---- Media ----
  heroVideo: asset('/media/hero.mp4'),
  heroVideoMobile: asset('/media/hero-mobile.mp4'),
  heroPoster: asset('/media/hero-poster.jpg'),
  storefront: asset('/media/storefront.jpg'),

  /** Brands seen on the showroom display boards */
  brands: ['Kajaria', 'Johnson'],

  /** Optional installation estimate in INR per sq ft (0 = hidden by default) */
  installationRatePerSqft: 0,
  currency: 'INR',
  demoMode: true,
} as const;

export const isPlaceholder = (v: string) => /^\[.*\]$/.test(v.trim());

/** Link for tapping to call, e.g. tel:+917319961229 */
export const telHref = `tel:${business.phone.replace(/[^+\d]/g, '')}`;
