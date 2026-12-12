import type { Product, RoomDims, RoomType, SurfaceAssignment, SurfaceId } from '../types';
import { productById } from '../data/products';
import { openingsFor, surfaceSize, tiledAreaM2 } from './room';
import { SQFT_PER_M2 } from './format';

export interface QuantityInput {
  areaM2: number;
  tileWcm: number;
  tileHcm: number;
  tilesPerBox: number;
  coveragePerBoxM2: number;
  weightPerBoxKg: number;
  pricePerBox: number | null;
  wastagePct: number;
  installRatePerSqft?: number;
}

export interface QuantityResult {
  areaM2: number;
  requiredM2: number;
  boxes: number;
  tiles: number;
  tilesPurchased: number;
  purchasedM2: number;
  extraM2: number;
  cost: number | null;
  weightKg: number;
  installCost: number;
  pricePerSqft: number | null;
}

/** Core estimate. All formulas follow the brief exactly. */
export function estimate(i: QuantityInput): QuantityResult {
  const requiredM2 = i.areaM2 * (1 + i.wastagePct / 100);
  const coverage = i.coveragePerBoxM2 > 0 ? i.coveragePerBoxM2 : (i.tileWcm * i.tileHcm * i.tilesPerBox) / 10000;
  const boxes = requiredM2 > 0 ? Math.ceil(requiredM2 / coverage - 1e-9) : 0;
  const tileM2 = (i.tileWcm * i.tileHcm) / 10000;
  const tiles = requiredM2 > 0 ? Math.ceil(requiredM2 / tileM2 - 1e-9) : 0;
  const purchasedM2 = boxes * coverage;
  return {
    areaM2: i.areaM2,
    requiredM2,
    boxes,
    tiles,
    tilesPurchased: boxes * i.tilesPerBox,
    purchasedM2,
    extraM2: purchasedM2 - requiredM2,
    cost: i.pricePerBox == null ? null : boxes * i.pricePerBox,
    weightKg: boxes * i.weightPerBoxKg,
    installCost: (i.installRatePerSqft ?? 0) * i.areaM2 * SQFT_PER_M2,
    pricePerSqft: i.pricePerBox == null ? null : i.pricePerBox / (coverage * SQFT_PER_M2),
  };
}

export interface SurfaceLine {
  surface: SurfaceId;
  product: Product;
  widthCm: number;
  heightCm: number;
  areaM2: number;
}
export interface ProductLine {
  product: Product;
  surfaces: SurfaceId[];
  result: QuantityResult;
}

/** Estimate for the whole designed room, grouped by product. */
export function roomEstimate(
  roomType: RoomType,
  dims: RoomDims,
  surfaces: Record<SurfaceId, SurfaceAssignment>,
  wastagePct: number,
  deductOpenings: boolean,
  installRatePerSqft = 0,
) {
  const openings = openingsFor(roomType, dims);
  const lines: SurfaceLine[] = [];
  (Object.keys(surfaces) as SurfaceId[]).forEach((s) => {
    const a = surfaces[s];
    const p = productById(a.productId);
    if (!p) return;
    const [w, h] = surfaceSize(s, dims);
    const hh = s === 'floor' ? h : Math.min(h, a.tileHeightCm ?? h);
    lines.push({ surface: s, product: p, widthCm: w, heightCm: hh, areaM2: tiledAreaM2(s, dims, a.tileHeightCm, openings, deductOpenings) });
  });
  const byProduct = new Map<string, SurfaceLine[]>();
  lines.forEach((l) => byProduct.set(l.product.id, [...(byProduct.get(l.product.id) ?? []), l]));
  const products: ProductLine[] = Array.from(byProduct.values()).map((ls) => {
    const p = ls[0].product;
    const areaM2 = ls.reduce((t, l) => t + l.areaM2, 0);
    return {
      product: p,
      surfaces: ls.map((l) => l.surface),
      result: estimate({ areaM2, tileWcm: p.tileW, tileHcm: p.tileH, tilesPerBox: p.tilesPerBox, coveragePerBoxM2: p.coveragePerBoxM2, weightPerBoxKg: p.weightPerBoxKg, pricePerBox: p.pricePerBox, wastagePct, installRatePerSqft }),
    };
  });
  const totals = products.reduce(
    (t, l) => ({
      areaM2: t.areaM2 + l.result.areaM2,
      requiredM2: t.requiredM2 + l.result.requiredM2,
      boxes: t.boxes + l.result.boxes,
      tiles: t.tiles + l.result.tiles,
      weightKg: t.weightKg + l.result.weightKg,
      cost: l.result.cost == null ? t.cost : t.cost + l.result.cost,
      installCost: t.installCost + l.result.installCost,
      unpriced: t.unpriced + (l.result.cost == null ? 1 : 0),
    }),
    { areaM2: 0, requiredM2: 0, boxes: 0, tiles: 0, weightKg: 0, cost: 0, installCost: 0, unpriced: 0 },
  );
  return { lines, products, totals, openings };
}
