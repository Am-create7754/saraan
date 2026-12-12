import type { Product } from '../types';

/**
 * Builds a repeatable "tile block" canvas from a product's texture:
 *  - applies layout direction (horizontal / vertical tiles)
 *  - per-tile pattern rotation
 *  - stack or brick (half-offset) bond
 *  - grout lines at true scale (mm → px using the block's physical size)
 * Also returns a matching bump canvas (tile = white, grout = dark) for relief.
 */
export interface TileOpts {
  rotation: number; // 0 | 90 | 180 | 270 (per tile face)
  orientation: 'horizontal' | 'vertical';
  layout: 'stack' | 'brick';
  groutColor: string;
  groutMm: number;
}

export interface TileBlock {
  canvas: HTMLCanvasElement;
  bump: HTMLCanvasElement;
  /** physical size the canvas covers, cm */
  widthCm: number;
  heightCm: number;
  key: string;
}

const imgCache = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(src: string): Promise<HTMLImageElement> {
  if (!imgCache.has(src)) {
    imgCache.set(
      src,
      new Promise((res, rej) => {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => res(im);
        im.onerror = () => {
          imgCache.delete(src);
          rej(new Error('Image failed: ' + src));
        };
        im.src = src;
      }),
    );
  }
  return imgCache.get(src)!;
}

const blockCache = new Map<string, Promise<TileBlock>>();

export function tileBlock(p: Product, o: TileOpts, maxDim = 2048): Promise<TileBlock> {
  const key = [p.id, o.rotation, o.orientation, o.layout, o.groutColor, o.groutMm, maxDim].join('|');
  if (!blockCache.has(key)) {
    blockCache.set(key, build(p, o, maxDim, key));
    if (blockCache.size > 60) blockCache.delete(blockCache.keys().next().value as string);
  }
  return blockCache.get(key)!;
}

async function build(p: Product, o: TileOpts, maxDim: number, key: string): Promise<TileBlock> {
  const img = await loadImage(p.images.texture);
  const { cols, rows } = p.textureGrid;
  const vertical = o.orientation === 'vertical';

  // 1) oriented block
  const ow = vertical ? img.height : img.width;
  const oh = vertical ? img.width : img.height;
  const oriented = document.createElement('canvas');
  oriented.width = ow;
  oriented.height = oh;
  const octx = oriented.getContext('2d')!;
  if (vertical) {
    octx.translate(ow, 0);
    octx.rotate(Math.PI / 2);
  }
  octx.drawImage(img, 0, 0);
  const gC = vertical ? rows : cols;
  const gR = vertical ? cols : rows;
  const tW = vertical ? p.tileH : p.tileW; // cm of one tile in final orientation
  const tH = vertical ? p.tileW : p.tileH;
  const cellW = ow / gC;
  const cellH = oh / gR;

  // 2) brick needs an even number of rows to repeat seamlessly
  const repY = o.layout === 'brick' && gR % 2 === 1 ? 2 : 1;
  const totalRows = gR * repY;
  let W = ow;
  let H = oh * repY;
  const scale = Math.min(1, maxDim / Math.max(W, H));
  W = Math.round(W * scale);
  H = Math.round(H * scale);
  const cw = W / gC;
  const ch = H / totalRows;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  const square = Math.abs(cellW - cellH) < 2;
  const rot = square ? o.rotation : o.rotation === 180 ? 180 : 0;

  for (let r = 0; r < totalRows; r++) {
    const shift = o.layout === 'brick' && r % 2 === 1 ? cw / 2 : 0;
    for (let c = -1; c <= gC; c++) {
      const sc = ((c % gC) + gC) % gC;
      const sr = r % gR;
      const dx = c * cw + shift;
      if (dx + cw < 0 || dx > W) continue;
      ctx.save();
      ctx.translate(dx + cw / 2, r * ch + ch / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(oriented, sc * cellW, sr * cellH, cellW, cellH, -cw / 2, -ch / 2, cw, ch);
      ctx.restore();
    }
  }

  // 3) grout
  const pxPerCm = cw / tW;
  const g = Math.max(0.8, (o.groutMm / 10) * pxPerCm);
  const bump = document.createElement('canvas');
  bump.width = W;
  bump.height = H;
  const b = bump.getContext('2d')!;
  b.fillStyle = '#ffffff';
  b.fillRect(0, 0, W, H);

  const drawJoints = (cx: CanvasRenderingContext2D, width: number) => {
    // horizontal joints (straddle edges so the repeat shows a full joint)
    for (let r = 0; r <= totalRows; r++) {
      const y = r * ch;
      cx.fillRect(0, y - width / 2, W, width);
    }
    // vertical joints per row
    for (let r = 0; r < totalRows; r++) {
      const shift = o.layout === 'brick' && r % 2 === 1 ? cw / 2 : 0;
      for (let c = 0; c <= gC + 1; c++) {
        const x = c * cw + shift;
        cx.fillRect(x - width / 2, r * ch, width, ch);
        if (x > W) cx.fillRect(x - W - width / 2, r * ch, width, ch);
      }
    }
  };
  if (o.groutMm > 0) {
    // soft edge shading just inside each tile (bevel feel)
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    drawJoints(ctx, g + Math.max(1, g * 0.8));
    ctx.fillStyle = o.groutColor;
    drawJoints(ctx, g);
    b.fillStyle = '#3a3a3a';
    drawJoints(b, g + 1);
  }

  return { canvas, bump, widthCm: tW * gC, heightCm: tH * totalRows, key };
}

/** Plain colour block (for "before" surfaces). */
export function solidCanvas(color: string, noise = 0.03) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = color;
  x.fillRect(0, 0, 256, 256);
  const d = x.getImageData(0, 0, 256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * noise;
    d.data[i] += n;
    d.data[i + 1] += n;
    d.data[i + 2] += n;
  }
  x.putImageData(d, 0, 0);
  return c;
}
