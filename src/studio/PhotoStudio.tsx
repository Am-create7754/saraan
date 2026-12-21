import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download, ImagePlus, Info, Loader2, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { products, productById } from '../data/products';
import { tileBlock, type TileBlock } from '../lib/tileCanvas';
import { tileSize } from '../lib/format';
import { toast, useStudio } from '../store/useStore';
import { CompareSlider } from './BeforeAfter';
import { Seg } from './panels/SurfacePanel';
import { asset } from '../lib/asset';

type Pt = { x: number; y: number }; // normalised 0..1
interface Quad {
  id: string;
  label: string;
  pts: [Pt, Pt, Pt, Pt]; // TL, TR, BR, BL of the real surface
  productId: string;
  widthCm: number;
  heightCm: number;
  layout: 'stack' | 'brick';
  orientation: 'horizontal' | 'vertical';
}

const SAMPLE = asset('/images/room-living.jpg');
const MAX_W = 1400;

/* -------- homography: solve for H mapping src(x,y) -> dst(u,v) -------- */
function homography(src: Pt[], dst: Pt[]): number[] | null {
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  // Gaussian elimination
  for (let c = 0; c < 8; c++) {
    let piv = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    if (Math.abs(A[piv][c]) < 1e-10) return null;
    [A[c], A[piv]] = [A[piv], A[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  const h = A.map((row, i) => row[8] / row[i]);
  return [...h, 1];
}

const defaultQuads = (): Quad[] => [
  {
    id: 'floor',
    label: 'Floor',
    pts: [{ x: 0.3, y: 0.63 }, { x: 0.74, y: 0.63 }, { x: 0.99, y: 0.99 }, { x: 0.01, y: 0.99 }],
    productId: 'kajaria-donari-pearl',
    widthCm: 400,
    heightCm: 400,
    layout: 'stack',
    orientation: 'horizontal',
  },
];

function inside(poly: Pt[], x: number, y: number) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

export default function PhotoStudio({ onExit }: { onExit: () => void }) {
  const grout = useStudio((s) => s.grout);
  const [src, setSrc] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quads, setQuads] = useState<Quad[]>(defaultQuads);
  const [active, setActive] = useState('floor');
  const [strength, setStrength] = useState(0.92);
  const [view, setView] = useState<'edit' | 'compare'>('edit');
  const [rendering, setRendering] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ qi: number; pi: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const original = useRef<ImageData | null>(null);

  const cur = quads.find((x) => x.id === active) ?? quads[0];

  /* load image */
  const load = useCallback((url: string) => {
    setError(null);
    const im = new Image();
    im.onload = () => {
      if (im.naturalWidth < 200 || im.naturalHeight < 150) {
        setError('That image is too small. Please use a photo at least 800 px wide.');
        return;
      }
      // Guard against "decompression bomb" images that are small on disk but enormous in memory.
      if (im.naturalWidth * im.naturalHeight > 60_000_000 || im.naturalWidth > 16000 || im.naturalHeight > 16000) {
        setError('That image is too large to process (over 60 megapixels). Please use a smaller photo.');
        return;
      }
      setImg(im);
      setSrc(url);
      setResult(null);
    };
    im.onerror = () => setError('We could not read that file. Please upload a JPG, PNG or WebP photo.');
    im.src = url;
  }, []);

  const onFile = (f?: File | null) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setError('Please choose a JPG, PNG or WebP photo.');
    if (f.size > 25 * 1024 * 1024) return setError('That photo is larger than 25 MB. Please use a smaller one.');
    const r = new FileReader();
    r.onload = () => load(r.result as string);
    r.onerror = () => setError('We could not read that file.');
    r.readAsDataURL(f);
  };

  /* draw original into canvas once */
  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const sc = Math.min(1, MAX_W / img.naturalWidth);
    const c = canvasRef.current;
    c.width = Math.round(img.naturalWidth * sc);
    c.height = Math.round(img.naturalHeight * sc);
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    try {
      original.current = ctx.getImageData(0, 0, c.width, c.height);
    } catch {
      setError('This image cannot be processed in the browser. Please upload it from your device.');
      original.current = null;
    }
  }, [img]);

  /* render tiles */
  const blocks = useRef(new Map<string, ImageData>());
  const getBlock = async (qd: Quad): Promise<{ data: ImageData; b: TileBlock } | null> => {
    const p = productById(qd.productId);
    if (!p) return null;
    const b = await tileBlock(p, { rotation: 0, orientation: qd.orientation, layout: qd.layout, groutColor: grout.color, groutMm: grout.mm }, 1536);
    let data = blocks.current.get(b.key);
    if (!data) {
      data = b.canvas.getContext('2d')!.getImageData(0, 0, b.canvas.width, b.canvas.height);
      blocks.current.set(b.key, data);
    }
    return { data, b };
  };

  useEffect(() => {
    if (!img || !original.current) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setRendering(true);
      const c = canvasRef.current!;
      const W = c.width, H = c.height;
      const orig = original.current!;
      const out = new ImageData(new Uint8ClampedArray(orig.data), W, H);
      for (const qd of quads) {
        const blk = await getBlock(qd);
        if (!blk || cancelled) continue;
        const { data: bd, b } = blk;
        const px = qd.pts.map((p) => ({ x: p.x * W, y: p.y * H }));
        const h = homography(px, [{ x: 0, y: 0 }, { x: qd.widthCm, y: 0 }, { x: qd.widthCm, y: qd.heightCm }, { x: 0, y: qd.heightCm }]);
        if (!h) continue;
        const minX = Math.max(0, Math.floor(Math.min(...px.map((p) => p.x)))), maxX = Math.min(W - 1, Math.ceil(Math.max(...px.map((p) => p.x))));
        const minY = Math.max(0, Math.floor(Math.min(...px.map((p) => p.y)))), maxY = Math.min(H - 1, Math.ceil(Math.max(...px.map((p) => p.y))));
        // mean luminance of the region for relative shading
        let sum = 0, n = 0;
        for (let y = minY; y <= maxY; y += 4) for (let x = minX; x <= maxX; x += 4) if (inside(px, x, y)) { const i = (y * W + x) * 4; sum += 0.299 * orig.data[i] + 0.587 * orig.data[i + 1] + 0.114 * orig.data[i + 2]; n++; }
        const mean = n ? sum / n : 128;
        const bw = bd.width, bh = bd.height;
        const sx = bw / b.widthCm, sy = bh / b.heightCm;
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            if (!inside(px, x + 0.5, y + 0.5)) continue;
            const X = x + 0.5, Y = y + 0.5;
            const w = h[6] * X + h[7] * Y + h[8];
            const u = (h[0] * X + h[1] * Y + h[2]) / w;
            const v = (h[3] * X + h[4] * Y + h[5]) / w;
            let tx = Math.floor((u % b.widthCm) * sx); if (tx < 0) tx += bw;
            let ty = Math.floor((v % b.heightCm) * sy); if (ty < 0) ty += bh;
            const ti = (Math.min(bh - 1, ty) * bw + Math.min(bw - 1, tx)) * 4;
            const i = (y * W + x) * 4;
            const lum = 0.299 * orig.data[i] + 0.587 * orig.data[i + 1] + 0.114 * orig.data[i + 2];
            const shade = Math.min(1.35, Math.max(0.35, 0.55 + 0.45 * (lum / mean)));
            for (let k = 0; k < 3; k++) out.data[i + k] = orig.data[i + k] * (1 - strength) + Math.min(255, bd.data[ti + k] * shade) * strength;
          }
        }
      }
      if (cancelled) return;
      c.getContext('2d')!.putImageData(out, 0, 0);
      setResult(c.toDataURL('image/jpeg', 0.9));
      setRendering(false);
    }, 140);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, quads, strength, grout.color, grout.mm]);

  /* dragging corners */
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    const { qi, pi } = drag.current;
    setQuads((qs) => qs.map((qd, i) => (i === qi ? { ...qd, pts: qd.pts.map((p, j) => (j === pi ? { x, y } : p)) as Quad['pts'] } : qd)));
  };

  const WALL_PTS: Quad['pts'] = [{ x: 0.3, y: 0.12 }, { x: 0.7, y: 0.12 }, { x: 0.7, y: 0.58 }, { x: 0.3, y: 0.58 }];
  const resetCorners = () => update({ pts: cur.id === 'floor' ? defaultQuads()[0].pts : WALL_PTS });
  const update = (patch: Partial<Quad>) => setQuads((qs) => qs.map((x) => (x.id === cur.id ? { ...x, ...patch } : x)));
  const addWall = () => {
    const id = 'wall-' + Math.random().toString(36).slice(2, 6);
    setQuads((qs) => [...qs, { id, label: `Wall ${qs.filter((x) => x.id !== 'floor').length + 1}`, pts: WALL_PTS, productId: 'kajaria-onyx-crema', widthCm: 300, heightCm: 270, layout: 'stack', orientation: 'vertical' }]);
    setActive(id);
  };
  const removeQuad = (id: string) => {
    setQuads((qs) => qs.filter((x) => x.id !== id));
    setActive(quads.find((x) => x.id !== id)?.id ?? '');
  };

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter((p) => !s || p.name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s));
  }, [q]);

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result;
    a.download = 'SAARAN-photo-preview.jpg';
    a.click();
  };

  /* ---------- upload screen ---------- */
  if (!src)
    return (
      <div className="min-h-[100dvh] bg-ivory pt-[53px]">
        <div className="container-x max-w-3xl py-16 text-center">
          <button onClick={onExit} className="link-u mb-10 inline-flex items-center gap-2 text-sm"><ArrowLeft size={14} /> Back to 3D studio</button>
          <p className="eyebrow">Upload your room</p>
          <h1 className="mt-3 font-serif text-5xl">See SAARAN tiles in your own space.</h1>
          <p className="mx-auto mt-4 max-w-xl text-taupe">Upload a photo of your floor or wall, drag the four corners onto the surface, and tiles are laid in true perspective at their real size.</p>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }}
            className="mt-10 border border-dashed border-charcoal/30 bg-paper p-10"
          >
            <ImagePlus className="mx-auto text-copper" size={34} />
            <p className="mt-3 font-semibold">Drop a photo here</p>
            <p className="text-sm text-taupe">JPG, PNG or WebP · up to 25 MB · stays on your device</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button onClick={() => fileRef.current?.click()} className="btn-primary">Choose photo</button>
              <button onClick={() => load(SAMPLE)} className="btn-ghost">Try a sample room</button>
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
          <p className="mx-auto mt-8 flex max-w-xl gap-2 text-left text-xs text-taupe"><Info size={14} className="mt-0.5 shrink-0 text-copper" />Photo preview is an approximation: it keeps your photo's light and shadow but cannot detect furniture automatically, so tiles also cover objects inside the marked area. For full control, use the 3D room studio.</p>
        </div>
      </div>
    );

  /* ---------- editor ---------- */
  return (
    <div className="flex min-h-[100dvh] flex-col bg-ivory pt-[53px] lg:h-[100dvh] lg:flex-row">
      <div className="relative flex flex-1 flex-col p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button onClick={onExit} className="btn-ghost btn-sm"><ArrowLeft size={13} /> 3D studio</button>
          <button onClick={() => { setSrc(null); setImg(null); }} className="btn-ghost btn-sm"><ImagePlus size={13} /> New photo</button>
          <Seg value={view} onChange={setView} options={[{ v: 'edit', l: 'Adjust corners' }, { v: 'compare', l: 'Original vs preview' }]} />
          {view === 'edit' && cur && <button onClick={resetCorners} className="btn-ghost btn-sm"><RotateCcw size={13} /> Reset corners</button>}
          <button onClick={download} disabled={!result} className="btn-ghost btn-sm ml-auto"><Download size={13} /> Save image</button>
          {rendering && <Loader2 size={16} className="animate-spin text-copper" aria-label="Rendering" />}
        </div>
        <div className="grid flex-1 place-items-center overflow-visible p-4 sm:p-6">
          {view === 'compare' && result && (
            <div className="w-full max-w-5xl"><CompareSlider before={src} after={result} labels={['Original', 'With SAARAN tiles']} /></div>
          )}
          {(
            <div ref={boxRef} className={`relative max-h-full ${view === 'compare' && result ? 'hidden' : ''} touch-none select-none`} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerLeave={() => (drag.current = null)}>
              <canvas ref={canvasRef} className="block max-h-[66dvh] w-auto max-w-full lg:max-h-[calc(100dvh-190px)]" />
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none">
                {quads.map((qd) => (
                  <polygon key={qd.id} points={qd.pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={qd.id === cur?.id ? '#A66F4D' : '#ffffff'} strokeWidth={qd.id === cur?.id ? 2 : 1} strokeDasharray={qd.id === cur?.id ? '0' : '4 3'} vectorEffect="non-scaling-stroke" onPointerDown={() => setActive(qd.id)} style={{ pointerEvents: 'stroke', cursor: 'pointer' }} />
                ))}
              </svg>
              {quads.map((qd, qi) =>
                qd.pts.map((p, pi) => (
                  <button
                    key={qd.id + pi}
                    aria-label={`${qd.label} corner ${pi + 1}`}
                    onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); drag.current = { qi, pi }; setActive(qd.id); }}
                    onPointerUp={() => (drag.current = null)}
                    onPointerMove={onMove}
                    title={['Top-left', 'Top-right', 'Bottom-right', 'Bottom-left'][pi]}
                    className={`absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-[11px] font-bold shadow-[0_2px_10px_rgba(0,0,0,0.45)] ring-2 ring-black/20 ${qd.id === cur?.id ? 'z-20 border-white bg-copper text-ivory' : 'z-10 border-copper bg-white text-copper'}`}
                    style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, cursor: 'grab' }}
                  >
                    {pi + 1}
                  </button>
                )),
              )}
            </div>
          )}
        </div>
        {view === 'edit' && <p className="mt-2 text-center text-xs text-taupe">Drag the numbered dots onto the corners of the real surface: 1 top-left · 2 top-right · 3 bottom-right · 4 bottom-left. Lost a dot? Use Reset corners.</p>}
      </div>

      <aside className="scroll-thin w-full shrink-0 space-y-6 overflow-y-auto border-l hairline bg-paper p-5 lg:w-[400px]">
        <div>
          <p className="label">Surfaces</p>
          <div className="flex flex-wrap gap-2">
            {quads.map((qd) => (
              <span key={qd.id} className={`chip ${qd.id === cur?.id ? 'chip-on' : ''}`}>
                <button onClick={() => setActive(qd.id)}>{qd.label}</button>
                {quads.length > 1 && <button onClick={() => removeQuad(qd.id)} aria-label={`Remove ${qd.label}`} className="ml-1 opacity-60 hover:opacity-100"><Trash2 size={11} /></button>}
              </span>
            ))}
            {quads.length < 4 && <button onClick={addWall} className="chip"><Plus size={12} /> Add wall</button>}
          </div>
        </div>
        {cur && (
          <>
            <div>
              <p className="label">Real size of marked area</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-taupe">Width (cm)<input type="number" min={30} max={3000} value={cur.widthCm} onChange={(e) => update({ widthCm: Math.max(30, +e.target.value || 30) })} className="field mt-1 !py-2 text-sm" /></label>
                <label className="text-xs text-taupe">{cur.id === 'floor' ? 'Depth' : 'Height'} (cm)<input type="number" min={30} max={3000} value={cur.heightCm} onChange={(e) => update({ heightCm: Math.max(30, +e.target.value || 30) })} className="field mt-1 !py-2 text-sm" /></label>
              </div>
              <p className="mt-1 text-[11px] text-taupe">Tiles repeat by their real size, so accurate measurements give a true-to-scale preview.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><p className="label">Pattern</p><Seg value={cur.layout} onChange={(v) => update({ layout: v })} options={[{ v: 'stack', l: 'Stack' }, { v: 'brick', l: 'Brick' }]} /></div>
              <div><p className="label">Orientation</p><Seg value={cur.orientation} onChange={(v) => update({ orientation: v })} options={[{ v: 'horizontal', l: 'Horiz.' }, { v: 'vertical', l: 'Vert.' }]} /></div>
            </div>
            <div>
              <div className="flex justify-between"><p className="label">Blend with photo light</p><span className="text-xs">{Math.round(strength * 100)}%</span></div>
              <input type="range" className="range" min={0.5} max={1} step={0.01} value={strength} onChange={(e) => setStrength(+e.target.value)} aria-label="Tile opacity" />
            </div>
            <div>
              <p className="label">Tile · {productById(cur.productId)?.name}</p>
              <label className="relative block">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
                <input value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} placeholder="Search name or SKU" className="field !py-2 pl-9 text-sm" aria-label="Search tiles" />
              </label>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {list.map((p) => (
                  <button key={p.id} onClick={() => { update({ productId: p.id }); toast(`${p.name} on ${cur.label.toLowerCase()}`); }} title={`${p.name} · ${tileSize(p.tileW, p.tileH)}`} className={`relative aspect-square overflow-hidden outline-offset-2 ${p.id === cur.productId ? 'outline outline-2 outline-copper' : ''}`}>
                    <img src={p.images.thumb} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </aside>
    </div>
  );
}
