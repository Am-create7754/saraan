import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { RoomDims, RoomType, SavedDesign, SurfaceAssignment, SurfaceId } from '../types';
import { products } from '../data/products';
import { clampNum, cleanColor, cleanCustomer, cleanDims, cleanGrout, cleanIdList, cleanRoomType, cleanSavedDesigns, cleanSurfaces, cleanText, LIMITS } from '../lib/sanitize';

/** Every product id that really exists — anything else read from storage is discarded. */
const KNOWN_IDS = new Set(products.map((p) => p.id));

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */
export interface Toast { id: number; text: string; tone?: 'default' | 'success' | 'error' }
interface ToastState { toasts: Toast[]; push: (text: string, tone?: Toast['tone']) => void; dismiss: (id: number) => void }
export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  push: (text, tone = 'default') => {
    const id = Date.now() + Math.random();
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3200);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
export const toast = (text: string, tone?: Toast['tone']) => useToasts.getState().push(text, tone);

const safeStorage = createJSONStorage(() => {
  try {
    const k = '__saaran_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    const mem: Record<string, string> = {};
    return { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => void (mem[k] = v), removeItem: (k: string) => void delete mem[k] };
  }
});

/* Room presets: defined before the stores, whose saved-data validation runs as soon as they are created. */
export const ROOM_PRESETS: Record<RoomType, { label: string; dims: RoomDims; defaults: Partial<Record<SurfaceId, string>>; wallTileCm: number | null }> = {
  bathroom: { label: 'Bathroom', dims: { widthCm: 240, lengthCm: 270, heightCm: 270 }, defaults: { back: 'kajaria-black-marquino', left: 'johnson-gold-vein-statuario', right: 'johnson-gold-vein-statuario', floor: 'kajaria-glacier-white-matt' }, wallTileCm: 240 },
  bedroom: { label: 'Bedroom', dims: { widthCm: 420, lengthCm: 390, heightCm: 300 }, defaults: { floor: 'johnson-persian-timber', back: 'kajaria-onyx-crema' }, wallTileCm: null },
  kitchen: { label: 'Kitchen', dims: { widthCm: 360, lengthCm: 330, heightCm: 290 }, defaults: { back: 'johnson-sunba-nero', floor: 'kajaria-k-12682' }, wallTileCm: null },
  living: { label: 'Living Room', dims: { widthCm: 540, lengthCm: 480, heightCm: 310 }, defaults: { floor: 'kajaria-donari-pearl', back: 'kajaria-infinity-sapphire-blue' }, wallTileCm: null },
  commercial: { label: 'Commercial Lobby', dims: { widthCm: 720, lengthCm: 600, heightCm: 360 }, defaults: { floor: 'johnson-pietra-grey', back: 'kajaria-grey-elicpse' }, wallTileCm: null },
  custom: { label: 'Custom Room', dims: { widthCm: 400, lengthCm: 400, heightCm: 300 }, defaults: {}, wallTileCm: null },
};

export const SURFACE_LABEL: Record<SurfaceId, string> = { floor: 'Floor', back: 'Back wall', left: 'Left wall', right: 'Right wall', front: 'Front wall' };
export const SURFACES: SurfaceId[] = ['back', 'left', 'right', 'front', 'floor'];

const blank = (productId: string | null = null, tileHeightCm: number | null = null): SurfaceAssignment => ({ productId, rotation: 0, orientation: 'horizontal', layout: 'stack', tileHeightCm });

export function presetSurfaces(type: RoomType): Record<SurfaceId, SurfaceAssignment> {
  const p = ROOM_PRESETS[type];
  const out = {} as Record<SurfaceId, SurfaceAssignment>;
  for (const s of SURFACES) out[s] = blank(p.defaults[s] ?? null, s === 'floor' ? null : p.wallTileCm);
  return out;
}

/* ------------------------------------------------------------------ */
/* Shop: favourites, compare, saved designs, customer                  */
/* ------------------------------------------------------------------ */
interface ShopState {
  favourites: string[];
  compare: string[];
  saved: SavedDesign[];
  customer: { name: string; phone: string; city: string; note: string };
  toggleFavourite: (id: string) => void;
  toggleCompare: (id: string) => boolean;
  clearCompare: () => void;
  saveDesign: (d: SavedDesign) => void;
  removeDesign: (id: string) => void;
  setCustomer: (c: Partial<ShopState['customer']>) => void;
}

export const useShop = create<ShopState>()(
  persist(
    (set, get) => ({
      favourites: [],
      compare: [],
      saved: [],
      customer: { name: '', phone: '', city: '', note: '' },
      toggleFavourite: (id) =>
        set((s) => {
          const on = s.favourites.includes(id);
          toast(on ? 'Removed from favourites' : 'Saved to favourites', on ? 'default' : 'success');
          return { favourites: on ? s.favourites.filter((f) => f !== id) : [...s.favourites, id] };
        }),
      toggleCompare: (id) => {
        const s = get();
        if (s.compare.includes(id)) {
          set({ compare: s.compare.filter((c) => c !== id) });
          return false;
        }
        if (s.compare.length >= 3) {
          toast('You can compare up to three tiles', 'error');
          return false;
        }
        set({ compare: [...s.compare, id] });
        toast('Added to comparison', 'success');
        return true;
      },
      clearCompare: () => set({ compare: [] }),
      saveDesign: (d) => set((s) => ({ saved: [d, ...s.saved.filter((x) => x.id !== d.id)].slice(0, 12) })),
      removeDesign: (id) => set((s) => ({ saved: s.saved.filter((x) => x.id !== id) })),
      setCustomer: (c) =>
        set((s) => {
          const next = { ...s.customer };
          for (const k of Object.keys(c) as (keyof ShopState['customer'])[]) next[k] = cleanText(c[k], LIMITS[k]);
          return { customer: next };
        }),
    }),
    {
      name: 'saaran-shop',
      storage: safeStorage,
      version: 1,
      partialize: (s) => ({ favourites: s.favourites, compare: s.compare, saved: s.saved, customer: s.customer }),
      // Never trust what comes back from localStorage: validate every field before using it.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Record<string, unknown>;
        return {
          ...current,
          favourites: cleanIdList(p.favourites, KNOWN_IDS, 200),
          compare: cleanIdList(p.compare, KNOWN_IDS, 3),
          saved: cleanSavedDesigns(p.saved, KNOWN_IDS, (t) => ({ dims: ROOM_PRESETS[t].dims, surfaces: presetSurfaces(t) })),
          customer: cleanCustomer(p.customer),
        };
      },
    },
  ),
);

/* ------------------------------------------------------------------ */
/* Studio                                                              */
/* ------------------------------------------------------------------ */
export type ViewMode = 'perspective' | 'front' | 'top';

interface StudioState {
  started: boolean;
  roomType: RoomType;
  dims: RoomDims;
  surfaces: Record<SurfaceId, SurfaceAssignment>;
  selected: SurfaceId;
  grout: { color: string; mm: number };
  wallPaint: string;
  floorBase: string;
  showFurniture: boolean;
  showBefore: boolean;
  wastage: number;
  deductOpenings: boolean;
  unit: 'cm' | 'ft';
  view: ViewMode;
  camNonce: number;
  start: (t: RoomType) => void;
  setRoomType: (t: RoomType) => void;
  setDims: (d: Partial<RoomDims>) => void;
  select: (s: SurfaceId) => void;
  applyProduct: (id: string, surface?: SurfaceId) => void;
  applyToAllWalls: (id: string) => void;
  updateSurface: (s: SurfaceId, patch: Partial<SurfaceAssignment>) => void;
  clearSurface: (s: SurfaceId) => void;
  setGrout: (g: Partial<StudioState['grout']>) => void;
  set: (patch: Partial<StudioState>) => void;
  setView: (v: ViewMode) => void;
  resetCamera: () => void;
  resetRoom: () => void;
  loadDesign: (d: SavedDesign) => void;
}

export const useStudio = create<StudioState>()(
  persist(
    (set, get) => ({
      started: false,
      roomType: 'bathroom',
      dims: ROOM_PRESETS.bathroom.dims,
      surfaces: presetSurfaces('bathroom'),
      selected: 'back',
      grout: { color: '#d9d3c7', mm: 2 },
      wallPaint: '#e9e3d8',
      floorBase: '#cfc6b8',
      showFurniture: true,
      showBefore: false,
      wastage: 10,
      deductOpenings: true,
      unit: 'cm',
      view: 'perspective',
      camNonce: 0,
      start: (t) => set({ started: true, roomType: t, dims: ROOM_PRESETS[t].dims, surfaces: presetSurfaces(t), selected: 'back', view: 'perspective', camNonce: get().camNonce + 1, showBefore: false }),
      setRoomType: (t) => set({ roomType: t, dims: ROOM_PRESETS[t].dims, surfaces: presetSurfaces(t), camNonce: get().camNonce + 1 }),
      setDims: (d) =>
        set((s) => {
          const dims = { ...s.dims, ...d };
          const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(v)));
          dims.widthCm = clamp(dims.widthCm, 120, 1500);
          dims.lengthCm = clamp(dims.lengthCm, 120, 1500);
          dims.heightCm = clamp(dims.heightCm, 210, 600);
          const surfaces = { ...s.surfaces };
          for (const k of SURFACES) {
            const th = surfaces[k].tileHeightCm;
            if (th != null && th > dims.heightCm) surfaces[k] = { ...surfaces[k], tileHeightCm: dims.heightCm };
          }
          return { dims, surfaces };
        }),
      select: (s) => set({ selected: s }),
      applyProduct: (id, surface) =>
        set((s) => {
          const target = surface ?? s.selected;
          return { surfaces: { ...s.surfaces, [target]: { ...s.surfaces[target], productId: id } }, showBefore: false };
        }),
      applyToAllWalls: (id) =>
        set((s) => {
          const surfaces = { ...s.surfaces };
          (['back', 'left', 'right', 'front'] as SurfaceId[]).forEach((k) => (surfaces[k] = { ...surfaces[k], productId: id }));
          return { surfaces, showBefore: false };
        }),
      updateSurface: (k, patch) => set((s) => ({ surfaces: { ...s.surfaces, [k]: { ...s.surfaces[k], ...patch } } })),
      clearSurface: (k) => set((s) => ({ surfaces: { ...s.surfaces, [k]: { ...s.surfaces[k], productId: null } } })),
      setGrout: (g) => set((s) => ({ grout: { ...s.grout, ...g } })),
      set: (patch) => set(patch),
      setView: (v) => set({ view: v, camNonce: get().camNonce + 1 }),
      resetCamera: () => set({ view: 'perspective', camNonce: get().camNonce + 1 }),
      resetRoom: () => {
        const t = get().roomType;
        set({ dims: ROOM_PRESETS[t].dims, surfaces: presetSurfaces(t), grout: { color: '#d9d3c7', mm: 2 }, showFurniture: true, showBefore: false, wastage: 10, camNonce: get().camNonce + 1, view: 'perspective' });
      },
      loadDesign: (raw) => {
        const [d] = cleanSavedDesigns([raw], KNOWN_IDS, (t) => ({ dims: ROOM_PRESETS[t].dims, surfaces: presetSurfaces(t) }));
        if (!d) return;
        set({ started: true, roomType: d.roomType, dims: d.dims, surfaces: d.surfaces, grout: d.grout, wastage: d.wastage, camNonce: get().camNonce + 1, view: 'perspective', showBefore: false });
      },
    }),
    {
      name: 'saaran-studio',
      storage: safeStorage,
      version: 2,
      partialize: (s) => ({ roomType: s.roomType, dims: s.dims, surfaces: s.surfaces, grout: s.grout, wastage: s.wastage, unit: s.unit, wallPaint: s.wallPaint, floorBase: s.floorBase, showFurniture: s.showFurniture, deductOpenings: s.deductOpenings }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Record<string, unknown>;
        const roomType = cleanRoomType(p.roomType, current.roomType);
        return {
          ...current,
          roomType,
          dims: cleanDims(p.dims, ROOM_PRESETS[roomType].dims),
          surfaces: cleanSurfaces(p.surfaces, KNOWN_IDS, presetSurfaces(roomType)),
          grout: cleanGrout(p.grout, current.grout),
          wastage: Math.round(clampNum(p.wastage, 0, 25, current.wastage)),
          unit: p.unit === 'ft' ? 'ft' : 'cm',
          wallPaint: cleanColor(p.wallPaint, current.wallPaint),
          floorBase: cleanColor(p.floorBase, current.floorBase),
          showFurniture: typeof p.showFurniture === 'boolean' ? p.showFurniture : current.showFurniture,
          deductOpenings: typeof p.deductOpenings === 'boolean' ? p.deductOpenings : current.deductOpenings,
        };
      },
    },
  ),
);
