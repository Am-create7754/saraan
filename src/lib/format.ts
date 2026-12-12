export const SQFT_PER_M2 = 10.7639;
export const CM_PER_FT = 30.48;

export const inr = (n: number | null | undefined, opts: { pdf?: boolean } = {}) => {
  if (n == null || !isFinite(n)) return 'On request';
  const s = Math.round(n).toLocaleString('en-IN');
  return opts.pdf ? `Rs. ${s}` : `₹${s}`;
};

export const fmt = (n: number, d = 2) => (isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : '—');

/** Length for display: cm → "3.60 m" or "11′ 10″" */
export const len = (cm: number, unit: 'cm' | 'ft') => {
  if (unit === 'ft') {
    const totalIn = cm / 2.54;
    const ft = Math.floor(totalIn / 12);
    const inch = Math.round(totalIn - ft * 12);
    return inch === 12 ? `${ft + 1}′ 0″` : `${ft}′ ${inch}″`;
  }
  return cm >= 100 ? `${(cm / 100).toFixed(2)} m` : `${Math.round(cm)} cm`;
};

export const area = (m2: number, unit: 'cm' | 'ft') => (unit === 'ft' ? `${fmt(m2 * SQFT_PER_M2, 1)} sq ft` : `${fmt(m2, 2)} m²`);

export const tileSize = (w: number, h: number) => `${Math.min(w, h)} × ${Math.max(w, h)} cm`;
export const tileSizeFt = (w: number, h: number) => `${Math.round(Math.min(w, h) / CM_PER_FT)}×${Math.round(Math.max(w, h) / CM_PER_FT)} ft`;

export const uid = () => Math.random().toString(36).slice(2, 10);
