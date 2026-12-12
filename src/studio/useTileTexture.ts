import { useEffect, useState } from 'react';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import type { Product, SurfaceAssignment } from '../types';
import { tileBlock, type TileBlock } from '../lib/tileCanvas';

export interface SurfaceTex {
  map: CanvasTexture;
  bump: CanvasTexture;
  block: TileBlock;
}

/** Loads/composites a product into GPU textures; keeps the previous texture until the new one is ready. */
export function useTileTexture(product: Product | undefined, a: SurfaceAssignment, grout: { color: string; mm: number }, widthCm: number, heightCm: number, anisotropy = 8) {
  const [tex, setTex] = useState<SurfaceTex | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!product) {
      setTex((prev) => {
        prev?.map.dispose();
        prev?.bump.dispose();
        return null;
      });
      return;
    }
    setLoading(true);
    tileBlock(product, { rotation: a.rotation, orientation: a.orientation, layout: a.layout, groutColor: grout.color, groutMm: grout.mm })
      .then((block) => {
        if (!alive) return;
        const map = new CanvasTexture(block.canvas);
        map.colorSpace = SRGBColorSpace;
        map.wrapS = map.wrapT = RepeatWrapping;
        map.anisotropy = anisotropy;
        const bump = new CanvasTexture(block.bump);
        bump.wrapS = bump.wrapT = RepeatWrapping;
        setTex((prev) => {
          prev?.map.dispose();
          prev?.bump.dispose();
          return { map, bump, block };
        });
      })
      .catch((e) => console.warn(e))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [product?.id, a.rotation, a.orientation, a.layout, grout.color, grout.mm, anisotropy]);

  useEffect(() => () => {
    // dispose on unmount
    setTex((prev) => {
      prev?.map.dispose();
      prev?.bump.dispose();
      return null;
    });
  }, []);

  if (tex) {
    const rx = widthCm / tex.block.widthCm;
    const ry = heightCm / tex.block.heightCm;
    if (tex.map.repeat.x !== rx || tex.map.repeat.y !== ry) {
      tex.map.repeat.set(rx, ry);
      tex.bump.repeat.set(rx, ry);
    }
  }
  return { tex, loading };
}
