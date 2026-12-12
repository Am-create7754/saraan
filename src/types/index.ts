export type Finish = 'Glossy' | 'Matt' | 'Rustic';
export type Look = 'marble' | 'onyx' | 'agate' | 'stone' | 'wood' | 'decor';
export type RoomType = 'bathroom' | 'bedroom' | 'kitchen' | 'living' | 'commercial' | 'custom';
export type SurfaceId = 'floor' | 'back' | 'left' | 'right' | 'front';
export type Application = 'bathroom' | 'bedroom' | 'kitchen' | 'living' | 'outdoor' | 'commercial';

export interface ProductImages {
  /** Seamless 3D texture block (cols × rows tiles, joints removed) */
  texture: string;
  /** Square swatch cut from the cleanest tile */
  thumb: string;
  /** One full tile face */
  tile: string;
  /** Photo of the tile board as displayed in the SAARAN showroom */
  board: string;
  /** Close-up of the surface */
  detail: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  /** Name exactly as written on the showroom tag, if readable */
  tagName: string | null;
  nameVerified: boolean;
  brand: string;
  series: string;
  collection: string;
  description: string;
  look: Look;
  tone: string;
  finish: Finish;
  material: string;
  /** Tile face in cm (width × height as laid in the default horizontal orientation) */
  tileW: number;
  tileH: number;
  thicknessMm: number;
  /** Price per box in INR as read from the showroom tag; null = price on request */
  pricePerBox: number | null;
  priceUnit: 'box';
  priceSource: 'showroom-tag' | 'on-request';
  tilesPerBox: number;
  coveragePerBoxM2: number;
  weightPerBoxKg: number;
  /** Box specs are typical values for this size / body — confirm with the showroom */
  specsAreTypical: boolean;
  availability: 'On display' | 'On request';
  applications: Application[];
  surfaces: ('floor' | 'wall')[];
  pattern: boolean;
  images: ProductImages;
  textureGrid: { cols: number; rows: number };
}

export interface SurfaceAssignment {
  productId: string | null;
  /** 0 | 90 | 180 | 270 */
  rotation: number;
  orientation: 'horizontal' | 'vertical';
  layout: 'stack' | 'brick';
  /** tiled height for walls in cm (null = full height) */
  tileHeightCm: number | null;
}

export interface RoomDims {
  widthCm: number;
  lengthCm: number;
  heightCm: number;
}

export interface SavedDesign {
  id: string;
  name: string;
  createdAt: number;
  roomType: RoomType;
  dims: RoomDims;
  surfaces: Record<SurfaceId, SurfaceAssignment>;
  grout: { color: string; mm: number };
  wastage: number;
  snapshot?: string;
}
