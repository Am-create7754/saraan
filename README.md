# SAARAN Ceramics — Showroom website & Tile Studio

React + TypeScript + Vite + Tailwind, Three.js (React Three Fiber / Drei), Framer Motion, Zustand, jsPDF.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build
```

Routes: `/` (home), `/collections` (catalogue), `/studio` (Tile Studio; `?mode=photo` opens "Upload your room").

## Things to fill in before going live

All business details live in **`src/config/business.ts`**. Values in `[square brackets]` are placeholders and are shown in a muted "to be confirmed" style on the site and left out of PDFs.

| Field | What to set |
|---|---|
| `email` | Still needed. The email row and button stay hidden until it is set |
| `googleReviews` | Rating, count and highlights from Google; update them together with `asOf`. The reviews on `/reviews` are in `src/data/reviews.ts` |
| `whatsappNumber` | Digits with country code, e.g. `919876543210`. While empty, WhatsApp opens its contact picker with the message pre-filled. Messages are never sent automatically — the customer reviews and presses send. |
| `mapsEmbedUrl`, `mapIsConfirmed` | Paste the Google Maps embed URL of the exact pin and set `mapIsConfirmed: true` (currently the shop listing) |
| `social` | Instagram / Facebook / YouTube URLs |
| `installationRatePerSqft` | Optional default labour rate for estimates (0 = not shown) |

## Product data

`src/data/products.ts` is generated, data-only and independent of the UI — it can be replaced by an API/database later (same `Product` type in `src/types`).

What is real vs demo:

- **Real:** tile photos (from the showroom PDFs), tile sizes, brand, and names/prices **as read from showroom tags** (`priceSource: 'showroom tag'`).
- **Needs confirming:** products with `nameVerified: false` (no legible tag — shown as "Name to confirm"); products with `pricePerBox: null` show "Price on request".
- **Typical, not verified:** box contents, coverage, weight, thickness (`specsAreTypical: true`): 120×60 → 2 tiles / 1.44 m² / 32 kg; 60×60 → 4 tiles / 1.44 m² / 30 kg.
- **SKUs** (`SRN-…`) are demo codes generated for the site.

## Asset pipeline (`scripts/asset-pipeline/`)

Python 3 + `pymupdf`, `opencv-python-headless`, `imageio-ffmpeg`.

1. Extract each PDF page to `pdfimg/` as JPEG (PyMuPDF).
2. `process.py <path-to-public>` detects tile joints on each board photo, crops every tile, removes glare and labels, evens out lighting, and writes seamless textures to `public/tiles/<id>/` (`texture`, `thumb`, `tile`, `board`, `detail`) plus `products.json`. Per-product names, prices and grid overrides live in `catalog.py`.
3. `media.py` builds the hero video (`public/media/hero.mp4`, `hero-mobile.mp4`, poster) from the storefront photo and exports the showroom images.

To add a tile manually: drop images into `public/tiles/<id>/` and add an entry in `src/data/products.ts`.

## Tile Studio notes

- Textures are composed on a canvas at the tile's real size (cm), so repeat = surface size ÷ tile size. Grout colour/width, orientation, stack/brick bond and pattern rotation are drawn into the texture.
- Calculator: area → +wastage → boxes = ceil(required ÷ coverage per box) → tiles, purchased coverage, extra, weight, cost. Door/window openings can be deducted.
- Saved designs, favourites and customer details are kept in the browser (localStorage) only.
- Photo mode uses a four-corner perspective (homography) mapping and keeps the photo's light and shade. It cannot detect furniture, so objects inside the marked area get tiled too.

## Known limitations

- A little vertical banding is visible on some high-contrast marble textures (from uneven light in the original board photos).
- Room photos on the home page are Unsplash images (credited in `src/data/site.ts`); replace them with real installation photos when available.
- "Why SAARAN" points are placeholders — no certifications or claims have been invented.

## Client demo (`demo/`)

`demo/SAARAN-Website-Demo.html` is a single offline file to send to someone who can't see the live site: 3D site map, page-by-page contents with real previews, customer journey, a mini 3D tile room, architecture and the pre-prototype checklist.

Rebuild it after changes (dev server running on :5173):

```bash
python demo/tools/capture.py   # screenshots via headless Chrome -> demo/shots/
python demo/tools/build.py     # bundles demo/src/index.html + images into the single HTML file
```

## Deploy (GitHub Pages)

Live site: https://am-create7754.github.io/saraan/

Every push to `main` runs `.github/workflows/deploy.yml`, which builds with `GH_PAGES=1` (base path `/saraan/`) and publishes `dist/` to the `gh-pages` branch. File paths in code go through `asset()` (`src/lib/asset.ts`) so the site works both at `/` locally and under `/saraan/` on GitHub.
