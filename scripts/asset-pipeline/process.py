import cv2, numpy as np, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from detect import run
from catalog import P

OUT = sys.argv[1]  # project public dir
SRC = 'pdfimg'
LABELS = {  # (side, f-in-strip) -> label point, used to patch label stickers out of textures
 "kgvt_00": ("R", .68), "kgvt_01": ("L", .66), "kgvt_02": ("L", .16), "kgvt_05": ("L", .17), "kgvt_06": ("L", .63), "kgvt_10": ("L", .62), "kgvt_11": ("R", .6), "kgvt_13": ("L", .62), "kgvt_14": ("L", .6), "kgvt_15": ("L", .07), "kgvt_16": ("L", .08), "kgvt_17": ("L", .65), "kgvt_19": ("L", .65), "kgvt_26": ("L", .08), "kgvt_27": ("R", .44), "jgvt_12": ("L", .54), "jgvt_13": ("L", .07),
 "jgvt_15": ("L", .65), "jgvt_16": ("R", .6), "jgvt_17": ("R", .55), "jgvt_19": ("R", .23), "jgvt_20": ("L", .55), "jgvt_22": ("R", .54), "jgvt_24": ("L", .52), "jgvt_27": ("R", .55), "jgvt_29": ("R", .57), "jgvt_30": ("L", .55), "jgvt_33": ("L", .29), "jgvt_34": ("R", .55), "jgvt_35": ("L", .88), "jgvt_36": ("L", .52), "jgvt_37": ("R", .55), "jgvt_38": ("L", .55), "jgvt_40": ("R", .24), "k24m_00": ("R", .44),
 "k24m_04": ("L", .49), "k24m_05": ("L", .34), "k24m_06": ("L", .52), "k24m_07": ("L", .47), "k24m_08": ("L", .47), "k24m_09": ("L", .34), "k24m_10": ("L", .41), "k22_01": ("R", .44), "k22_05": ("R", .5), "k22_11": ("R", .52), "k22_13": ("R", .52), "k22_14": ("R", .44), "kdcm_01": ("L", .6), "kdcm_05": ("R", .62), "kdcm_13": ("L", .36)}


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def label_rect(name, W, H):
    if name not in LABELS: return None
    side, f = LABELS[name]
    cy = (0.2 + 0.52 * f) * H
    cx = 0.085 * W if side == 'L' else 0.915 * W
    return (cx - 0.1 * W, cy - 0.05 * H, cx + 0.1 * W, cy + 0.05 * H)


def deglare(cell):
    lab = cv2.cvtColor(cell, cv2.COLOR_BGR2LAB)
    L = lab[..., 0]
    k = max(31, (min(cell.shape[:2]) // 8) | 1)
    bg = cv2.medianBlur(L, min(k, 101) if min(k, 101) % 2 else min(k, 101) + 1)
    hsv = cv2.cvtColor(cell, cv2.COLOR_BGR2HSV)
    m = ((L.astype(int) > bg.astype(int) + 20) & (L > 175) & (hsv[..., 1] < 60)).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((5, 5), np.uint8), iterations=2)
    frac = m.mean() / 255
    if 0 < frac < 0.2:
        cell = cv2.inpaint(cell, m, 7, cv2.INPAINT_TELEA)
    return cell, frac


def flatten(img, strength):
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0]
    s = 0.16 * min(img.shape[:2])
    big = cv2.GaussianBlur(L, (0, 0), s)
    lab[..., 0] = np.clip(L - strength * (big - big.mean()), 0, 255)
    out = cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2BGR)
    blur = cv2.GaussianBlur(out, (0, 0), 1.2)
    return cv2.addWeighted(out, 1.35, blur, -0.35, 0)



def kill_labels(cell):
    hsv = cv2.cvtColor(cell, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 2] > 195) & (hsv[..., 1] < 40)).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    A = cell.shape[0] * cell.shape[1]
    out = np.zeros_like(m); hit = False
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if 0.0015 * A < a < 0.07 * A and a > 0.7 * w * h and 0.6 < w / max(h, 1) < 4.0:
            cv2.rectangle(out, (x - 6, y - 6), (x + w + 6, y + h + 6), 255, -1); hit = True
    if hit:
        cell = cv2.inpaint(cell, out, 9, cv2.INPAINT_TELEA)
    return cell, hit


def norm_cell(cell, pattern):
    lab = cv2.cvtColor(cell, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0]
    if not pattern:
        k = max(5, int(cell.shape[1] * 0.03)) | 1
        col = np.convolve(L.mean(0), np.ones(k) / k, mode='same'); col[:k] = col[k]; col[-k:] = col[-k - 1]
        L = L - 0.85 * (col - col.mean())[None, :]
        k = max(5, int(cell.shape[0] * 0.03)) | 1
        row = np.convolve(L.mean(1), np.ones(k) / k, mode='same'); row[:k] = row[k]; row[-k:] = row[-k - 1]
        L = L - 0.85 * (row - row.mean())[:, None]
        big = cv2.GaussianBlur(L, (0, 0), 0.07 * min(cell.shape[:2]))
        L = L - 0.7 * (big - big.mean())
    lab[..., 0] = np.clip(L, 0, 255)
    return cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2BGR)


def match_cells(cells, amt):
    Ls = [cv2.cvtColor(c, cv2.COLOR_BGR2LAB)[..., 0].mean() for c in cells]
    tgt = float(np.median(Ls))
    out = []
    for c, l in zip(cells, Ls):
        lab = cv2.cvtColor(c, cv2.COLOR_BGR2LAB).astype(np.float32)
        lab[..., 0] = np.clip(lab[..., 0] + amt * (tgt - l), 0, 255)
        out.append(cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2BGR))
    return out

def main():
    products = []
    counters = {}
    for i, p in enumerate(P):
        name = p['src']
        img = cv2.imread(f'{SRC}/{name}.jpeg')
        H, W = img.shape[:2]
        tw, th = p['size']
        whole = p.get('whole')
        if p.get('square'):
            s = int(min(W, H) * 0.84)
            x0, y0 = (W - s) // 2, (H - s) // 2
            xs, ys = [x0 / W, (x0 + s) / W], [y0 / H, (y0 + s) / H]
            cols, rows = 1, 1
        else:
            cols = p.get('cols', 1); rows = p.get('rows', 4)
            if whole: cols, rows = whole
            r = run(name, cols, rows, None, p.get('yr'), p.get('ov'))
            xs, ys = r['xs'], r['ys']
            rows = len(ys) - 1; cols = len(xs) - 1
        cw = 1024 if (tw > th or p.get('square')) else 512
        ch = int(cw * th / tw)
        lr = label_rect(name, W, H)
        block = np.zeros((rows * ch, cols * cw, 3), np.uint8)
        cells, fracs, labelcells = [], [], []
        if whole:
            x0, x1, y0, y1 = int(xs[0] * W), int(xs[-1] * W), int(ys[0] * H), int(ys[-1] * H)
            crop = img[y0:y1, x0:x1].copy()
            if lr:
                m = np.zeros(crop.shape[:2], np.uint8)
                cv2.rectangle(m, (int(lr[0] - x0), int(lr[1] - y0)), (int(lr[2] - x0), int(lr[3] - y0)), 255, -1)
                crop = cv2.inpaint(crop, m, 9, cv2.INPAINT_TELEA)
            block = cv2.resize(crop, (cols * cw, rows * ch), interpolation=cv2.INTER_AREA)
            block, _ = deglare(block)
            cells = [block[r_ * ch:(r_ + 1) * ch, c * cw:(c + 1) * cw] for r_ in range(rows) for c in range(cols)]
            fracs = [0] * len(cells)
        else:
            for r_ in range(rows):
                for c in range(cols):
                    X0, X1 = xs[c] * W, xs[c + 1] * W
                    Y0, Y1 = ys[r_] * H, ys[r_ + 1] * H
                    ix, iy = (X1 - X0) * 0.008, (Y1 - Y0) * 0.008
                    cell = img[int(Y0 + iy):int(Y1 - iy), int(X0 + ix):int(X1 - ix)]
                    cell = cv2.resize(cell, (cw, ch), interpolation=cv2.INTER_AREA)
                    has_label = bool(lr and not (lr[2] < X0 or lr[0] > X1 or lr[3] < Y0 or lr[1] > Y1) and X0 <= (lr[0] + lr[2]) / 2 <= X1 and Y0 <= (lr[1] + lr[3]) / 2 <= Y1)
                    if has_label:
                        m = np.zeros((ch, cw), np.uint8)
                        sx, sy = cw / (X1 - X0), ch / (Y1 - Y0)
                        cv2.rectangle(m, (int((lr[0] - X0) * sx), int((lr[1] - Y0) * sy)), (int((lr[2] - X0) * sx), int((lr[3] - Y0) * sy)), 255, -1)
                        cell = cv2.inpaint(cell, m, 9, cv2.INPAINT_TELEA)
                    cell, lh = kill_labels(cell)
                    cell, fr = deglare(cell)
                    cell = norm_cell(cell, p.get('pattern'))
                    if lh: fr += 0.5
                    cells.append(cell); fracs.append(fr + (1 if has_label else 0)); labelcells.append(has_label)
            # replace label cells in non-pattern tiles by a flipped clean neighbour (avoids smudges)
            if not p.get('pattern'):
                clean = [k for k, f in enumerate(fracs) if f < 1]
                for k, f in enumerate(fracs):
                    if f >= 1 and clean:
                        cells[k] = cv2.flip(cells[clean[(k * 7) % len(clean)]], -1)
            cells = match_cells(cells, 0.6 if p.get('pattern') else 0.95)
            for k, cell in enumerate(cells):
                r_, c = divmod(k, cols)
                block[r_ * ch:(r_ + 1) * ch, c * cw:(c + 1) * cw] = cell
        block = flatten(block, 0.4 if p.get('pattern') else 0.5)
        best = int(np.argmin(fracs))
        bc = block[(best // cols) * ch:(best // cols + 1) * ch, (best % cols) * cw:(best % cols + 1) * cw]

        disp = p.get('name') or p['dname']
        pid = slug(f"{p['brand']}-{disp}")
        d = os.path.join(OUT, 'tiles', pid)
        os.makedirs(d, exist_ok=True)
        cv2.imwrite(f'{d}/texture.jpg', block, [cv2.IMWRITE_JPEG_QUALITY, 86])
        # thumbnail: square from best tile
        s = min(bc.shape[:2]); oy, ox = (bc.shape[0] - s) // 2, (bc.shape[1] - s) // 2
        thumb = cv2.resize(bc[oy:oy + s, ox:ox + s], (560, 560), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{d}/thumb.jpg', thumb, [cv2.IMWRITE_JPEG_QUALITY, 85])
        # single tile face
        cv2.imwrite(f'{d}/tile.jpg', cv2.resize(bc, (bc.shape[1], bc.shape[0])), [cv2.IMWRITE_JPEG_QUALITY, 86])
        # board photo (showroom display), cropped to board
        bx0, bx1 = max(0, int(xs[0] * W) - 6), min(W, int(xs[-1] * W) + 6)
        by0, by1 = max(0, int(ys[0] * H) - 6), min(H, int(ys[-1] * H) + 6)
        board = img[by0:by1, bx0:bx1]
        sc = 1500 / board.shape[0]
        board = cv2.resize(board, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{d}/board.jpg', board, [cv2.IMWRITE_JPEG_QUALITY, 82])
        # detail close-up from full-res original of best cell
        r_, c = divmod(best, cols) if not whole else (0, 0)
        X0, X1 = xs[c] * W, xs[min(c + 1, len(xs) - 1)] * W
        Y0, Y1 = ys[r_] * H, ys[min(r_ + 1, len(ys) - 1)] * H
        cx, cy = (X0 + X1) / 2, (Y0 + Y1) / 2
        hs = min(X1 - X0, Y1 - Y0) * 0.32
        det = img[int(cy - hs):int(cy + hs), int(cx - hs):int(cx + hs)]
        det = cv2.resize(det, (900, 900), interpolation=cv2.INTER_CUBIC)
        det = flatten(det, 0.5)
        cv2.imwrite(f'{d}/detail.jpg', det, [cv2.IMWRITE_JPEG_QUALITY, 84])

        products.append(dict(id=pid, src=name, brand=p['brand'], tagName=p.get('name'), displayName=disp,
                             nameVerified=bool(p.get('name')) and not p.get('nameNote'), tagPrice=p.get('price'),
                             tileW=tw, tileH=th, look=p['look'], tone=p['tone'], finish=p['finish'], family=p['fam'],
                             pattern=bool(p.get('pattern')), gridCols=cols, gridRows=rows,
                             texW=int(block.shape[1]), texH=int(block.shape[0])))
        print(i, pid, cols, rows, block.shape[:2], 'best', best)
    json.dump(products, open('products.json', 'w'), indent=1)


main()
