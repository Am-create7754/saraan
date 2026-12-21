import type { jsPDF as JsPDF } from 'jspdf';
import { business, isPlaceholder } from '../config/business';
import type { Product, RoomDims, RoomType, SurfaceId } from '../types';
import { ROOM_PRESETS, SURFACE_LABEL } from '../store/useStore';
import { area, fmt, inr, len, tileSize } from './format';
import type { roomEstimate } from './calc';
import { loadImage } from './tileCanvas';

const C = { ivory: [237, 231, 220], sand: [201, 187, 167], taupe: [140, 120, 99], charcoal: [41, 42, 38], copper: [166, 111, 77], paper: [246, 242, 235] } as const;
type RGB = readonly [number, number, number];

async function jspdf() {
  const { jsPDF } = await import('jspdf');
  return new jsPDF({ unit: 'mm', format: 'a4', compress: true });
}

async function imgData(src: string, maxW = 900, crop?: 'square'): Promise<{ data: string; w: number; h: number } | null> {
  try {
    const im = src.startsWith('data:') ? await new Promise<HTMLImageElement>((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; }) : await loadImage(src);
    let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
    if (crop === 'square') { const s = Math.min(sw, sh); sx = (sw - s) / 2; sy = (sh - s) / 2; sw = sh = s; }
    const sc = Math.min(1, maxW / sw);
    const c = document.createElement('canvas');
    c.width = Math.round(sw * sc);
    c.height = Math.round(sh * sc);
    c.getContext('2d')!.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return { data: c.toDataURL('image/jpeg', 0.86), w: c.width, h: c.height };
  } catch {
    return null;
  }
}

const fill = (d: JsPDF, c: RGB) => d.setFillColor(c[0], c[1], c[2]);
const text = (d: JsPDF, c: RGB) => d.setTextColor(c[0], c[1], c[2]);
const draw = (d: JsPDF, c: RGB) => d.setDrawColor(c[0], c[1], c[2]);

function header(d: JsPDF, title: string, sub: string) {
  fill(d, C.charcoal);
  d.rect(0, 0, 210, 34, 'F');
  text(d, C.ivory);
  d.setFont('times', 'normal');
  d.setFontSize(24);
  d.text('SAARAN', 16, 17);
  d.setFont('helvetica', 'normal');
  d.setFontSize(7.5);
  d.setCharSpace(1.6);
  d.text('CERAMICS', 16.4, 23);
  d.setCharSpace(0);
  d.setFontSize(10);
  d.text(title, 194, 15, { align: 'right' });
  text(d, C.sand);
  d.setFontSize(8);
  d.text(sub, 194, 21, { align: 'right' });
  fill(d, C.copper);
  d.rect(0, 34, 210, 1.2, 'F');
}

function footer(d: JsPDF, page: number, pages: number) {
  const y = 284;
  draw(d, C.sand);
  d.setLineWidth(0.2);
  d.line(16, y - 4, 194, y - 4);
  text(d, C.taupe);
  d.setFont('helvetica', 'normal');
  d.setFontSize(7);
  const contact = [business.legalName, business.phone, business.email].filter((v) => !isPlaceholder(v)).join('  ·  ');
  d.text(contact || business.legalName, 16, y);
  d.text(`${page} / ${pages}`, 194, y, { align: 'right' });
}

function sectionTitle(d: JsPDF, t: string, y: number) {
  text(d, C.copper);
  d.setFont('helvetica', 'bold');
  d.setFontSize(7.5);
  d.setCharSpace(1.2);
  d.text(t.toUpperCase(), 16, y);
  d.setCharSpace(0);
  draw(d, C.sand);
  d.setLineWidth(0.2);
  d.line(16, y + 2, 194, y + 2);
  return y + 8;
}

function kv(d: JsPDF, k: string, v: string, x: number, y: number, w = 60) {
  text(d, C.taupe);
  d.setFont('helvetica', 'normal');
  d.setFontSize(7);
  d.text(k.toUpperCase(), x, y);
  text(d, C.charcoal);
  d.setFontSize(9.5);
  const lines = d.splitTextToSize(v, w);
  d.text(lines, x, y + 4.6);
  return y + 4.6 + lines.length * 4.2;
}

function table(d: JsPDF, y: number, cols: { h: string; w: number; align?: 'left' | 'right' }[], rows: string[][], opts: { bold?: number[] } = {}) {
  let x = 16;
  fill(d, C.paper);
  d.rect(16, y - 4.2, 178, 6.4, 'F');
  text(d, C.taupe);
  d.setFont('helvetica', 'bold');
  d.setFontSize(7);
  cols.forEach((c) => {
    d.text(c.h, c.align === 'right' ? x + c.w - 2 : x + 2, y, { align: c.align === 'right' ? 'right' : 'left' });
    x += c.w;
  });
  y += 7;
  rows.forEach((r, ri) => {
    x = 16;
    const isBold = opts.bold?.includes(ri);
    d.setFont('helvetica', isBold ? 'bold' : 'normal');
    d.setFontSize(8);
    text(d, C.charcoal);
    let maxLines = 1;
    const cells = r.map((cell, i) => {
      const l = d.splitTextToSize(cell, cols[i].w - 4);
      maxLines = Math.max(maxLines, l.length);
      return l;
    });
    cells.forEach((l, i) => {
      d.text(l, cols[i].align === 'right' ? x + cols[i].w - 2 : x + 2, y, { align: cols[i].align === 'right' ? 'right' : 'left' });
      x += cols[i].w;
    });
    y += maxLines * 3.8 + 2.4;
    draw(d, C.ivory);
    d.setLineWidth(0.2);
    d.line(16, y - 3.6, 194, y - 3.6);
  });
  return y;
}

function disclaimer(d: JsPDF, y: number) {
  fill(d, C.ivory);
  const t =
    'Important: this document is an indicative estimate generated online, not a final quotation. Actual tile requirement may vary with cutting, breakage, laying pattern, site conditions and batch/shade availability. Prices are as shown on showroom tags (per box) and box specifications are typical values for the tile size — please confirm all quantities, specifications and prices with SAARAN Ceramics before purchase.';
  d.setFontSize(7.5);
  const lines = d.splitTextToSize(t, 170);
  const h = lines.length * 3.6 + 7;
  d.rect(16, y, 178, h, 'F');
  text(d, C.taupe);
  d.setFont('helvetica', 'normal');
  d.text(lines, 20, y + 5.5);
  return y + h + 4;
}

const ref = () => 'SRN-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();

/* ------------------------------------------------------------------ */
export async function designReport(o: {
  customer: { name: string; phone: string; city?: string };
  roomType: RoomType;
  dims: RoomDims;
  est: ReturnType<typeof roomEstimate>;
  wastage: number;
  unit: 'cm' | 'ft';
  grout: { color: string; mm: number };
  snapshots: string[];
  surfaces: Record<SurfaceId, { orientation: string; layout: string }>;
}) {
  const d = await jspdf();
  const reference = ref();
  const date = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  header(d, 'Design Report & Material Estimate', `${reference}  ·  ${date}`);

  // Intro
  let y = 48;
  text(d, C.charcoal);
  d.setFont('times', 'normal');
  d.setFontSize(20);
  d.text(`${ROOM_PRESETS[o.roomType].label} design`, 16, y);
  d.setFont('helvetica', 'normal');
  d.setFontSize(8.5);
  text(d, C.taupe);
  d.text('Prepared with the SAARAN Tile Studio', 16, y + 6);

  y = 64;
  kv(d, 'Customer', o.customer.name || '—', 16, y, 55);
  kv(d, 'Phone', o.customer.phone || '—', 76, y, 45);
  kv(d, 'Room size (W × L × H)', `${len(o.dims.widthCm, o.unit)} × ${len(o.dims.lengthCm, o.unit)} × ${len(o.dims.heightCm, o.unit)}`, 126, y, 68);
  y = 78;
  kv(d, 'Floor area', area((o.dims.widthCm * o.dims.lengthCm) / 10000, o.unit), 16, y, 55);
  kv(d, 'Wastage allowance', `${o.wastage}%`, 76, y, 45);
  kv(d, 'Grout joint', `${o.grout.mm} mm`, 126, y, 68);

  // Snapshot(s)
  y = 94;
  const shots = (await Promise.all(o.snapshots.slice(0, 2).map((s) => imgData(s, 1400)))).filter(Boolean) as { data: string; w: number; h: number }[];
  if (shots[0]) {
    const w = 178;
    const h = Math.min(98, (shots[0].h / shots[0].w) * w);
    d.addImage(shots[0].data, 'JPEG', 16, y, w, h);
    y += h + 4;
  }

  y = sectionTitle(d, 'Selected surfaces', y + 2);
  y = table(
    d,
    y,
    [
      { h: 'Surface', w: 28 },
      { h: 'Tile', w: 52 },
      { h: 'SKU', w: 32 },
      { h: 'Tile size', w: 26 },
      { h: 'Tiled size', w: 24 },
      { h: 'Area', w: 16, align: 'right' },
    ],
    o.est.lines.map((l) => [SURFACE_LABEL[l.surface], `${l.product.name} (${l.product.brand})`, l.product.sku, tileSize(l.product.tileW, l.product.tileH), `${len(l.widthCm, o.unit)} × ${len(l.heightCm, o.unit)}`, area(l.areaM2, o.unit)]),
  );
  if (o.est.lines.length === 0) {
    d.setFontSize(9);
    d.text('No tiles applied yet.', 16, y);
  }

  // Page 2 — products & estimate
  d.addPage();
  header(d, 'Design Report & Material Estimate', `${reference}  ·  ${date}`);
  y = 46;
  y = sectionTitle(d, 'Tile specifications', y);
  for (const pl of o.est.products) {
    const p = pl.product;
    if (y > 230) {
      d.addPage();
      header(d, 'Design Report & Material Estimate', reference);
      y = 46;
    }
    const th = await imgData(p.images.thumb, 300, 'square');
    if (th) d.addImage(th.data, 'JPEG', 16, y - 3, 26, 26);
    text(d, C.charcoal);
    d.setFont('times', 'normal');
    d.setFontSize(13);
    d.text(p.name, 47, y + 1);
    d.setFont('helvetica', 'normal');
    d.setFontSize(7.5);
    text(d, C.taupe);
    d.text(`${p.sku}  ·  ${p.brand} · ${p.series}${p.nameVerified ? '' : '  ·  name to be confirmed'}`, 47, y + 5.5);
    const specs = [
      ['Size', tileSize(p.tileW, p.tileH)],
      ['Finish', p.finish],
      ['Material', p.material],
      ['Price', p.pricePerBox ? `${inr(p.pricePerBox, { pdf: true })} / box` : 'On request'],
      ['Box', `${p.tilesPerBox} tiles · ${fmt(p.coveragePerBoxM2)} m² · ${p.weightPerBoxKg} kg`],
      ['Used on', pl.surfaces.map((s) => SURFACE_LABEL[s]).join(', ')],
    ];
    specs.forEach(([k, v], i) => {
      const cx = 47 + (i % 3) * 49;
      const cy = y + 11 + Math.floor(i / 3) * 8;
      text(d, C.taupe);
      d.setFontSize(6.5);
      d.text(k.toUpperCase(), cx, cy);
      text(d, C.charcoal);
      d.setFontSize(8);
      d.text(d.splitTextToSize(v, 47)[0], cx, cy + 3.6);
    });
    y += 32;
  }

  y = sectionTitle(d, 'Quantity & cost estimate', y + 2);
  const rows = o.est.products.map((pl) => {
    const r = pl.result;
    return [pl.product.name, area(r.areaM2, o.unit), area(r.requiredM2, o.unit), String(r.tiles), String(r.boxes), area(r.purchasedM2, o.unit), `${fmt(r.weightKg, 0)} kg`, r.cost == null ? 'On request' : inr(r.cost, { pdf: true })];
  });
  const T = o.est.totals;
  rows.push(['Total', area(T.areaM2, o.unit), area(T.requiredM2, o.unit), String(T.tiles), String(T.boxes), '', `${fmt(T.weightKg, 0)} kg`, inr(T.cost, { pdf: true }) + (T.unpriced ? ' +' : '')]);
  y = table(
    d,
    y,
    [
      { h: 'Tile', w: 40 },
      { h: 'Area', w: 20, align: 'right' },
      { h: `+${o.wastage}%`, w: 20, align: 'right' },
      { h: 'Tiles', w: 14, align: 'right' },
      { h: 'Boxes', w: 14, align: 'right' },
      { h: 'Purchased', w: 22, align: 'right' },
      { h: 'Weight', w: 20, align: 'right' },
      { h: 'Material cost', w: 28, align: 'right' },
    ],
    rows,
    { bold: [rows.length - 1] },
  );
  if (T.installCost > 0) {
    d.setFontSize(8.5);
    text(d, C.charcoal);
    d.text(`Optional installation estimate: ${inr(T.installCost, { pdf: true })}`, 16, y + 1);
    y += 7;
  }
  if (T.unpriced) {
    d.setFontSize(7.5);
    text(d, C.taupe);
    d.text('+ One or more tiles are priced on request and are not included in the total.', 16, y);
    y += 6;
  }
  if (shots[1] && y < 200) {
    const w = 86;
    const h = (shots[1].h / shots[1].w) * w;
    d.addImage(shots[1].data, 'JPEG', 108, y + 2, w, h);
  }
  y = disclaimer(d, Math.max(y + 4, 228));

  // contact block
  text(d, C.charcoal);
  d.setFont('times', 'normal');
  d.setFontSize(12);
  d.text(business.legalName, 16, y + 4);
  d.setFont('helvetica', 'normal');
  d.setFontSize(8);
  text(d, C.taupe);
  const addr = [business.address.line1, business.address.line2, business.address.state].join(', ');
  d.text([addr, business.phone, business.email].filter((v) => !isPlaceholder(v)).join('  ·  '), 16, y + 9, { maxWidth: 178 });

  const pages = d.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    d.setPage(i);
    footer(d, i, pages);
  }
  d.save(`SAARAN-Design-Report-${reference}.pdf`);
  return reference;
}

/* ------------------------------------------------------------------ */
export async function specSheet(p: Product) {
  const d = await jspdf();
  header(d, 'Product Specification Sheet', p.sku);
  let y = 50;
  text(d, C.charcoal);
  d.setFont('times', 'normal');
  d.setFontSize(26);
  d.text(p.name, 16, y);
  d.setFont('helvetica', 'normal');
  d.setFontSize(9);
  text(d, C.taupe);
  d.text(`${p.brand} · ${p.series} · ${p.collection}`, 16, y + 7);
  y += 14;
  const [tile, board, detail] = await Promise.all([imgData(p.images.tile, 1200), imgData(p.images.board, 700), imgData(p.images.detail, 700)]);
  if (tile) {
    const w = 110;
    const h = Math.min(110, (tile.h / tile.w) * w);
    d.addImage(tile.data, 'JPEG', 16, y, w, h);
    if (detail) d.addImage(detail.data, 'JPEG', 16, y + h + 4, 53, 53);
    if (board) {
      const bh = 53;
      const bw = Math.min(53, (board.w / board.h) * bh);
      d.addImage(board.data, 'JPEG', 73, y + h + 4, bw, bh);
    }
  }
  let ky = y + 2;
  const specs: [string, string][] = [
    ['SKU (SAARAN demo code)', p.sku],
    ['Name on showroom tag', p.tagName ?? 'Not legible — to be confirmed'],
    ['Tile size', `${tileSize(p.tileW, p.tileH)}`],
    ['Thickness (typical)', `${p.thicknessMm} mm`],
    ['Finish', p.finish],
    ['Body / material', p.material],
    ['Price', p.pricePerBox ? `${inr(p.pricePerBox, { pdf: true })} per box (showroom tag)` : 'On request'],
    ['Tiles per box', `${p.tilesPerBox}`],
    ['Coverage per box', `${fmt(p.coveragePerBoxM2)} m² (${fmt(p.coveragePerBoxM2 * 10.7639, 1)} sq ft)`],
    ['Weight per box (typical)', `${p.weightPerBoxKg} kg`],
    ['Recommended for', p.applications.join(', ')],
    ['Use on', p.surfaces.join(' & ')],
    ['Availability', `${p.availability} at SAARAN showroom`],
  ];
  specs.forEach(([k, v]) => (ky = kv(d, k, v, 134, ky, 60) + 2.5));
  y = Math.max(ky, y + 170) + 4;
  text(d, C.charcoal);
  d.setFontSize(9);
  d.text(d.splitTextToSize(p.description, 178), 16, y);
  disclaimer(d, 246);
  footer(d, 1, 1);
  d.save(`SAARAN-${p.sku}-${p.id}.pdf`);
}

/* ------------------------------------------------------------------ */
export async function catalogue(list: Product[], onProgress?: (n: number) => void) {
  const d = await jspdf();
  // cover
  fill(d, C.charcoal);
  d.rect(0, 0, 210, 297, 'F');
  const cover = await imgData(business.storefront, 1400);
  if (cover) {
    const h = (cover.h / cover.w) * 210;
    d.addImage(cover.data, 'JPEG', 0, 40, 210, h);
  }
  text(d, C.ivory);
  d.setFont('times', 'normal');
  d.setFontSize(44);
  d.text('SAARAN', 16, 210);
  d.setFont('helvetica', 'normal');
  d.setFontSize(10);
  d.setCharSpace(3);
  d.text('CERAMICS', 17, 220);
  d.setCharSpace(0);
  d.setFont('times', 'italic');
  d.setFontSize(16);
  text(d, C.sand);
  d.text('Showroom Tile Catalogue', 16, 236);
  d.setFont('helvetica', 'normal');
  d.setFontSize(8);
  d.text(`${list.length} designs on display  ·  ${new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`, 16, 244);
  d.setFontSize(7);
  d.text('Names and prices as read from showroom tags; box specifications are typical. Confirm before purchase.', 16, 282);

  const perPage = 6;
  for (let i = 0; i < list.length; i++) {
    if (i % perPage === 0) {
      d.addPage();
      header(d, 'Showroom Tile Catalogue', list[i].collection);
    }
    const p = list[i];
    const k = i % perPage;
    const x = 16 + (k % 2) * 91;
    const y = 44 + Math.floor(k / 2) * 79;
    const th = await imgData(p.images.thumb, 360, 'square');
    if (th) d.addImage(th.data, 'JPEG', x, y, 40, 40);
    const bd = await imgData(p.images.board, 260);
    if (bd) {
      const bw = (bd.w / bd.h) * 40;
      d.addImage(bd.data, 'JPEG', x + 42, y, Math.min(bw, 45), 40);
    }
    text(d, C.charcoal);
    d.setFont('times', 'normal');
    d.setFontSize(12.5);
    d.text(d.splitTextToSize(p.name, 86)[0], x, y + 47);
    d.setFont('helvetica', 'normal');
    d.setFontSize(7);
    text(d, C.taupe);
    d.text(`${p.sku} · ${p.brand}`, x, y + 52);
    text(d, C.charcoal);
    d.setFontSize(8);
    d.text(`${tileSize(p.tileW, p.tileH)} · ${p.finish}`, x, y + 57.5);
    d.text(p.material, x, y + 62);
    text(d, C.copper);
    d.setFont('helvetica', 'bold');
    d.text(p.pricePerBox ? `${inr(p.pricePerBox, { pdf: true })} / box` : 'Price on request', x, y + 67.5);
    onProgress?.((i + 1) / list.length);
  }
  const pages = d.getNumberOfPages();
  for (let i = 2; i <= pages; i++) {
    d.setPage(i);
    footer(d, i, pages);
  }
  d.save('SAARAN-Ceramics-Catalogue.pdf');
}
