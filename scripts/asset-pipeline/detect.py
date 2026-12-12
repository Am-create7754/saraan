"""Detect tile grid (joints) on board photos, extract clean per-tile cells, rebuild textures."""
import cv2, numpy as np, json, sys, os
from PIL import Image, ImageDraw

SRC = 'pdfimg'


def profile(gray, axis, band=(0.1, 0.9)):
    """Joint-line strength profile. axis=0 -> horizontal lines (profile over y)."""
    g = gray.astype(np.float32)
    if axis == 0:
        k = cv2.GaussianBlur(g, (1, 15), 4, sigmaY=4)
        line = np.clip(k - g, 0, None) + np.abs(cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)) * 0.15
        w = g.shape[1]
        p = np.median(line[:, int(w * band[0]):int(w * band[1])], axis=1) * 0.5 + line[:, int(w * band[0]):int(w * band[1])].mean(axis=1) * 0.5
    else:
        k = cv2.GaussianBlur(g, (15, 1), 4)
        line = np.clip(k - g, 0, None) + np.abs(cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)) * 0.15
        h = g.shape[0]
        p = np.median(line[int(h * band[0]):int(h * band[1]), :], axis=0) * 0.5 + line[int(h * band[0]):int(h * band[1]), :].mean(axis=0) * 0.5
    p = np.convolve(p, np.ones(3) / 3, mode='same')
    return p


def edge_profile(gray, axis):
    g = cv2.GaussianBlur(gray.astype(np.float32), (5, 5), 0)
    if axis == 0:
        e = np.abs(cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=5))
        return np.median(e, axis=1)
    e = np.abs(cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=5))
    return np.median(e, axis=0)


def find_lines(gray, n, axis, lo=None, hi=None, win=0.05):
    L = gray.shape[0] if axis == 0 else gray.shape[1]
    ep = edge_profile(gray, axis)
    lp = profile(gray, axis)
    if lo is None:
        seg = ep[:int(L * 0.07)]
        lo = int(np.argmax(seg)) if seg.max() > np.median(ep) * 4 else 0
    if hi is None:
        seg = ep[int(L * 0.93):]
        hi = int(L * 0.93) + int(np.argmax(seg)) if seg.max() > np.median(ep) * 4 else L - 1
    lines = [lo]
    for i in range(1, n):
        exp = lo + (hi - lo) * i / n
        a, b = int(exp - L * win), int(exp + L * win)
        seg = lp[a:b]
        lines.append(a + int(np.argmax(seg)))
    lines.append(hi)
    return lines


def run(name, cols, rows, xr=None, yr=None, overrides=None):
    im = cv2.imread(f'{SRC}/{name}.jpeg')
    H, W = im.shape[:2]
    x0, x1 = (int(xr[0] * W), int(xr[1] * W)) if xr else (0, W)
    y0, y1 = (int(yr[0] * H), int(yr[1] * H)) if yr else (0, H)
    sub = im[y0:y1, x0:x1]
    scale = 700 / sub.shape[1]
    small = cv2.resize(sub, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    ys = find_lines(gray, rows, 0)
    xs = find_lines(gray, cols, 1)
    ys = [y0 + y / scale for y in ys]
    xs = [x0 + x / scale for x in xs]
    if overrides:
        if 'ys' in overrides: ys = [v * H for v in overrides['ys']]
        if 'xs' in overrides: xs = [v * W for v in overrides['xs']]
    return {'name': name, 'cols': cols, 'rows': rows, 'xs': [x / W for x in xs], 'ys': [y / H for y in ys], 'W': W, 'H': H}


if __name__ == '__main__':
    specs = json.load(open(sys.argv[1]))
    out = []
    for s in specs:
        r = run(s['name'], s['cols'], s['rows'], s.get('xr'), s.get('yr'), s.get('ov'))
        out.append(r)
    json.dump(out, open(sys.argv[2], 'w'), indent=1)
    # debug sheets
    TW, TH = 260, 500
    per = 12
    for si in range(0, len(out), per):
        ch = out[si:si + per]
        sheet = Image.new('RGB', (6 * (TW + 8), 2 * (TH + 20)), 'white')
        d = ImageDraw.Draw(sheet)
        for j, r in enumerate(ch):
            p = Image.open(f"{SRC}/{r['name']}.jpeg").convert('RGB').resize((TW, TH))
            dd = ImageDraw.Draw(p)
            for x in r['xs']: dd.line([(x * TW, 0), (x * TW, TH)], fill=(255, 0, 255), width=2)
            for y in r['ys']: dd.line([(0, y * TH), (TW, y * TH)], fill=(0, 255, 0), width=2)
            X = (j % 6) * (TW + 8); Y = (j // 6) * (TH + 20)
            sheet.paste(p, (X, Y)); d.text((X + 2, Y + TH + 3), r['name'], fill='black')
        sheet.save(f'dbg_{si // per}.jpg', quality=80)
    print('done', len(out))
