import type { RoomDims, RoomType, SurfaceId } from '../types';

export interface Opening {
  surface: SurfaceId;
  kind: 'door' | 'window';
  wCm: number;
  hCm: number;
  /** centre position along the wall, measured from the wall's left edge as seen from inside the room */
  xCm: number;
  /** bottom edge from floor */
  yCm: number;
}

/** Wall/floor size in cm: [width, height] as seen when facing the surface. */
export function surfaceSize(s: SurfaceId, d: RoomDims): [number, number] {
  switch (s) {
    case 'floor':
      return [d.widthCm, d.lengthCm];
    case 'back':
    case 'front':
      return [d.widthCm, d.heightCm];
    default:
      return [d.lengthCm, d.heightCm];
  }
}

/** Fixed architectural openings per room type; positions scale with the room. */
export function openingsFor(type: RoomType, d: RoomDims): Opening[] {
  const doorX = Math.min(d.lengthCm - 70, Math.max(70, d.lengthCm * 0.78));
  const door: Opening = { surface: 'left', kind: 'door', wCm: type === 'commercial' ? 160 : 90, hCm: 210, xCm: doorX, yCm: 0 };
  const win = (w: number, h: number, sill: number): Opening => ({ surface: 'right', kind: 'window', wCm: Math.min(w, d.lengthCm - 60), hCm: Math.min(h, d.heightCm - sill - 20), xCm: d.lengthCm * 0.42, yCm: sill });
  switch (type) {
    case 'bathroom':
      return [door, win(70, 55, 180)];
    case 'kitchen':
      return [door, win(120, 110, 105)];
    case 'commercial':
      return [door, win(260, 200, 60)];
    case 'custom':
      return [door, win(120, 140, 90)];
    default:
      return [door, win(160, 150, 80)];
  }
}

/** Tiled area of a surface in m², optionally deducting openings within the tiled band. */
export function tiledAreaM2(s: SurfaceId, d: RoomDims, tileHeightCm: number | null, openings: Opening[], deduct: boolean) {
  const [w, h] = surfaceSize(s, d);
  if (s === 'floor') return (w * h) / 10000;
  const band = Math.min(h, tileHeightCm ?? h);
  let a = w * band;
  if (deduct) {
    for (const o of openings) {
      if (o.surface !== s) continue;
      const top = Math.min(o.yCm + o.hCm, band);
      const bottom = Math.max(o.yCm, 0);
      if (top > bottom) a -= o.wCm * (top - bottom);
    }
  }
  return Math.max(0, a) / 10000;
}
