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

  // ---- Contact (placeholders — replace with verified details) ----
  phone: '[+91 XXXXX XXXXX]',
  /** Digits only incl. country code, e.g. "919876543210". Empty = WhatsApp opens and lets the customer pick the chat. */
  whatsappNumber: '',
  email: '[email@saaranceramics.example]',
  address: {
    line1: '[Showroom address line 1]',
    line2: '[Area, City]',
    state: '[State] [PIN]',
  },
  /** Google Maps embed. Replace `q=` with the exact showroom coordinates once confirmed. */
  mapsEmbedUrl: 'https://www.google.com/maps?q=SAARAN%20Ceramics%20Pvt%20Ltd&output=embed',
  mapsLink: 'https://www.google.com/maps/search/?api=1&query=SAARAN%20Ceramics%20Pvt%20Ltd',
  mapIsConfirmed: false,

  hours: [
    { days: 'Monday – Saturday', time: '[10:00 AM – 8:00 PM]' },
    { days: 'Sunday', time: '[By appointment]' },
  ],

  social: [
    { label: 'Instagram', url: '#', placeholder: true },
    { label: 'Facebook', url: '#', placeholder: true },
    { label: 'YouTube', url: '#', placeholder: true },
  ],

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
