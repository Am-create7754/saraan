/**
 * Validation for anything that comes back from the browser's localStorage.
 *
 * Saved data lives on the visitor's own device and can be edited by them (DevTools) or corrupted
 * by an old version of the site. It is never trusted: every field is type-checked, clamped to a
 * sane range, and unknown keys are dropped, so a bad value can't crash the studio, break the PDF,
 * or inject anything into a link. (React already escapes all text it renders.)
 */
import type { RoomDims, RoomType, SavedDesign, SurfaceAssignment, SurfaceId } from '../types';

export const LIMITS = { name: 80, phone: 20, city: 60, note: 500, email: 120, message: 1000, search: 80 } as const;

const ROOM_TYPES: RoomType[] = ['bathroom', 'bedroom', 'kitchen', 'living', 'commercial', 'custom'];
const SURFACE_IDS: SurfaceId[] = ['back', 'left', 'right', 'front', 'floor'];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const clampNum = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
/** Plain text, control characters removed, length-limited. */
export const cleanText = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, max) : '';
export const cleanColor = (v: unknown, fallback: string) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback);
const cleanId = (v: unknown) => (typeof v === 'string' && /^[a-z0-9-]{1,80}$/.test(v) ? v : null);

export function cleanIdList(v: unknown, known: Set<string>, max: number): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.map(cleanId).filter((id): id is string => !!id && known.has(id)))].slice(0, max);
}

export function cleanRoomType(v: unknown, fallback: RoomType): RoomType {
  return ROOM_TYPES.includes(v as RoomType) ? (v as RoomType) : fallback;
}

export function cleanDims(v: unknown, fallback: RoomDims): RoomDims {
  if (!isObj(v)) return fallback;
  return {
    widthCm: Math.round(clampNum(v.widthCm, 120, 1500, fallback.widthCm)),
    lengthCm: Math.round(clampNum(v.lengthCm, 120, 1500, fallback.lengthCm)),
    heightCm: Math.round(clampNum(v.heightCm, 210, 600, fallback.heightCm)),
  };
}

export function cleanSurfaces(v: unknown, known: Set<string>, fallback: Record<SurfaceId, SurfaceAssignment>) {
  if (!isObj(v)) return fallback;
  const out = {} as Record<SurfaceId, SurfaceAssignment>;
  for (const k of SURFACE_IDS) {
    const s = v[k];
    const fb = fallback[k];
    if (!isObj(s)) {
      out[k] = fb;
      continue;
    }
    const pid = cleanId(s.productId);
    out[k] = {
      productId: pid && known.has(pid) ? pid : null,
      rotation: [0, 90, 180, 270].includes(s.rotation as number) ? (s.rotation as number) : 0,
      orientation: s.orientation === 'vertical' ? 'vertical' : 'horizontal',
      layout: s.layout === 'brick' ? 'brick' : 'stack',
      tileHeightCm: s.tileHeightCm == null ? null : Math.round(clampNum(s.tileHeightCm, 60, 600, 240)),
    };
  }
  return out;
}

export function cleanGrout(v: unknown, fallback: { color: string; mm: number }) {
  if (!isObj(v)) return fallback;
  return { color: cleanColor(v.color, fallback.color), mm: clampNum(v.mm, 0, 10, fallback.mm) };
}

/** Only a locally generated JPEG/PNG data URL is accepted as a design thumbnail, capped at ~1.5 MB. */
const cleanSnapshot = (v: unknown) =>
  typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 1_500_000 ? v : undefined;

export function cleanSavedDesigns(
  v: unknown,
  known: Set<string>,
  fallbackFor: (t: RoomType) => { dims: RoomDims; surfaces: Record<SurfaceId, SurfaceAssignment> },
): SavedDesign[] {
  if (!Array.isArray(v)) return [];
  const out: SavedDesign[] = [];
  for (const d of v.slice(0, 12)) {
    if (!isObj(d)) continue;
    const roomType = cleanRoomType(d.roomType, 'custom');
    const fb = fallbackFor(roomType);
    out.push({
      id: cleanText(d.id, 40) || String(Date.now() + out.length),
      name: cleanText(d.name, LIMITS.name) || 'Saved design',
      createdAt: clampNum(d.createdAt, 0, 8.64e15, Date.now()),
      roomType,
      dims: cleanDims(d.dims, fb.dims),
      surfaces: cleanSurfaces(d.surfaces, known, fb.surfaces),
      grout: cleanGrout(d.grout, { color: '#d9d3c7', mm: 2 }),
      wastage: clampNum(d.wastage, 0, 25, 10),
      snapshot: cleanSnapshot(d.snapshot),
    });
  }
  return out;
}

export function cleanCustomer(v: unknown) {
  const c = isObj(v) ? v : {};
  return {
    name: cleanText(c.name, LIMITS.name),
    phone: cleanText(c.phone, LIMITS.phone),
    city: cleanText(c.city, LIMITS.city),
    note: cleanText(c.note, LIMITS.note),
  };
}
