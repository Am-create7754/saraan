import { business } from '../config/business';
import type { Product, RoomDims, RoomType, SurfaceId } from '../types';
import { ROOM_PRESETS, SURFACE_LABEL } from '../store/useStore';
import { area, fmt, inr, len, tileSize } from './format';
import type { roomEstimate } from './calc';

export function whatsappUrl(text: string) {
  const num = business.whatsappNumber.replace(/\D/g, '');
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

/** Opens WhatsApp Click-to-Chat with a pre-filled message. The customer reviews and sends it themselves. */
export function openWhatsApp(text: string) {
  // A link click, not window.open: with "noopener" that always returns null, so success can't be told from a blocked popup.
  const a = document.createElement('a');
  a.href = whatsappUrl(text);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function productEnquiry(p: Product, customer?: { name?: string; phone?: string }) {
  return [
    `Hello ${business.name},`,
    `I'm interested in this tile:`,
    ``,
    `• ${p.name} (${p.brand})`,
    `• SKU: ${p.sku}`,
    `• Size: ${tileSize(p.tileW, p.tileH)} · ${p.finish} · ${p.material}`,
    `• Price: ${p.pricePerBox ? inr(p.pricePerBox) + ' per box (showroom tag)' : 'please share price'}`,
    ``,
    `Please share availability and the best price.`,
    customer?.name ? `\nName: ${customer.name}` : '',
    customer?.phone ? `Phone: ${customer.phone}` : '',
  ]
    .filter((l) => l !== '')
    .join('\n');
}

export function designEnquiry(opts: {
  customer: { name: string; phone: string; city?: string; note?: string };
  roomType: RoomType;
  dims: RoomDims;
  est: ReturnType<typeof roomEstimate>;
  wastage: number;
  unit: 'cm' | 'ft';
  grout: { color: string; mm: number };
  savedCount: number;
  pdfDownloaded: boolean;
}) {
  const { customer, roomType, dims, est, wastage, unit } = opts;
  const L: string[] = [];
  L.push(`Hello ${business.name}, I'd like a quotation for my design from the SAARAN Tile Studio.`);
  L.push('');
  if (customer.name) L.push(`Name: ${customer.name}`);
  if (customer.phone) L.push(`Phone: ${customer.phone}`);
  if (customer.city) L.push(`City: ${customer.city}`);
  L.push(`Room: ${ROOM_PRESETS[roomType].label}`);
  L.push(`Size: ${len(dims.widthCm, unit)} W × ${len(dims.lengthCm, unit)} L × ${len(dims.heightCm, unit)} H`);
  L.push('');
  L.push('*Selected tiles*');
  est.products.forEach((pl, i) => {
    const p = pl.product;
    const r = pl.result;
    L.push(`${i + 1}. ${p.name} — ${p.sku} (${p.brand})`);
    L.push(`   ${tileSize(p.tileW, p.tileH)}, ${p.finish}, ${p.material}`);
    L.push(`   Surfaces: ${pl.surfaces.map((s: SurfaceId) => SURFACE_LABEL[s]).join(', ')}`);
    L.push(`   Area ${area(r.areaM2, unit)} → with ${wastage}% wastage ${area(r.requiredM2, unit)}`);
    L.push(`   ${r.boxes} boxes (${r.tiles} tiles) · ~${fmt(r.weightKg, 0)} kg · ${r.cost == null ? 'price on request' : inr(r.cost)}`);
  });
  L.push('');
  L.push(`*Estimated total*: ${est.totals.boxes} boxes · ~${fmt(est.totals.weightKg, 0)} kg · ${inr(est.totals.cost)}${est.totals.unpriced ? ' (+ items priced on request)' : ''}`);
  L.push(`Grout: ${opts.grout.mm} mm joint`);
  if (opts.savedCount) L.push(`Saved designs in my collection: ${opts.savedCount}`);
  if (opts.pdfDownloaded) L.push('I have downloaded the PDF design report and can share it here.');
  if (customer.note) L.push(`Note: ${customer.note}`);
  L.push('');
  L.push('(Estimate generated online — please confirm final quantities and pricing.)');
  return L.join('\n');
}
