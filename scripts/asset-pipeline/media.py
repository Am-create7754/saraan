import cv2, numpy as np, os, sys, glob
import imageio_ffmpeg

PUB = sys.argv[1]
SRC = 'pdfimg'
STORE = sys.argv[2]
os.makedirs(f'{PUB}/showroom', exist_ok=True)
os.makedirs(f'{PUB}/media', exist_ok=True)

# 1) showroom photos for the site
for f in sorted(glob.glob(f'{SRC}/mock_*.jpeg')):
    im = cv2.imread(f)
    h, w = im.shape[:2]
    s = 1800 / max(h, w)
    im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    cv2.imwrite(f"{PUB}/showroom/{os.path.basename(f).replace('.jpeg', '.jpg')}", im, [cv2.IMWRITE_JPEG_QUALITY, 82])
    # small version for grids
    sm = cv2.resize(im, None, fx=0.45, fy=0.45, interpolation=cv2.INTER_AREA)
    cv2.imwrite(f"{PUB}/showroom/{os.path.basename(f).replace('.jpeg', '_sm.jpg')}", sm, [cv2.IMWRITE_JPEG_QUALITY, 78])

# storefront: upscale + gentle sharpen
st = cv2.imread(STORE) if not STORE.endswith('.webp') else cv2.cvtColor(np.array(__import__('PIL.Image', fromlist=['Image']).open(STORE).convert('RGB')), cv2.COLOR_RGB2BGR)
st = cv2.resize(st, None, fx=2.2, fy=2.2, interpolation=cv2.INTER_LANCZOS4)
bl = cv2.GaussianBlur(st, (0, 0), 2)
st = cv2.addWeighted(st, 1.5, bl, -0.5, 0)
cv2.imwrite(f'{PUB}/media/storefront.jpg', st, [cv2.IMWRITE_JPEG_QUALITY, 88])


# 2) hero video
def grade(fr):
    f = fr.astype(np.float32) / 255
    f = f * np.array([0.96, 1.0, 1.04])  # BGR: warm
    f = np.clip((f - 0.5) * 1.06 + 0.5, 0, 1)
    return f


def make_shot(img, kind, n, W, H):
    h, w = img.shape[:2]
    frames = []
    for i in range(n):
        t = i / (n - 1)
        e = t * t * (3 - 2 * t) * 0.6 + t * 0.4
        if kind == 'zoom':
            z = 1.0 + 0.14 * e
            cw = min(w, h * W / H) / z; ch = cw * H / W
            cx, cy = w / 2, h * 0.48
        elif kind == 'zoomout':
            z = 1.16 - 0.14 * e
            cw = min(w, h * W / H) / z; ch = cw * H / W
            cx, cy = w / 2, h / 2
        elif kind == 'tilt_down' or kind == 'tilt_up':
            cw = w / 1.04; ch = cw * H / W
            a, b = ch / 2 + h * 0.05, h - ch / 2 - h * 0.05
            cy = a + (b - a) * (e if kind == 'tilt_down' else 1 - e); cx = w / 2
        elif kind == 'pan':
            ch = h / 1.04; cw = ch * W / H
            if cw > w: cw = w / 1.02; ch = cw * H / W
            a, b = cw / 2, w - cw / 2
            cx = a + (b - a) * e; cy = h / 2
        x0, y0 = cx - cw / 2, cy - ch / 2
        M = np.array([[W / cw, 0, -x0 * W / cw], [0, H / ch, -y0 * H / ch]], np.float32)
        fr = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_AREA if cw > W else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        frames.append(fr)
    return frames


def vignette(W, H):
    y, x = np.mgrid[0:H, 0:W]
    d = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
    return np.clip(1 - 0.32 * np.clip(d - 0.45, 0, 1) ** 1.4, 0, 1)[..., None].astype(np.float32)


def render(W, H, out, fps=30):
    shots = [
        (st, 'zoom', 5.0),
        (cv2.imread(f'{SRC}/mock_00.jpeg'), 'tilt_down', 4.2),
        (cv2.imread(f'{SRC}/mock_21.jpeg'), 'zoom', 4.0),
        (cv2.imread(f'{SRC}/mock_34.jpeg'), 'pan', 4.2),
        (cv2.imread(f'{SRC}/mock_01.jpeg'), 'tilt_up', 4.0),
        (cv2.imread(f'{SRC}/mock_37.jpeg'), 'tilt_down', 4.0),
        (cv2.imread(f'{SRC}/mock_03.jpeg'), 'tilt_up', 4.0),
        (cv2.imread(f'{SRC}/mock_28.jpeg'), 'zoomout', 4.0),
    ]
    xf = int(0.9 * fps)
    vig = vignette(W, H)
    gen = imageio_ffmpeg.write_frames(out, (W, H), fps=fps, codec='libx264', quality=None,
                                      output_params=['-crf', '23', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an'],
                                      macro_block_size=8)
    gen.send(None)
    seq = []
    for img, kind, dur in shots:
        seq.append(make_shot(img, kind, int(dur * fps), W, H))
    # loop: crossfade last shot into first shot head
    allf = []
    for si, fr in enumerate(seq):
        if si == 0:
            allf.extend(fr[xf:])  # head kept for final loop crossfade
        else:
            prev_tail = allf[-xf:]; del allf[-xf:]
            for k in range(xf):
                a = (k + 1) / (xf + 1)
                allf.append(cv2.addWeighted(prev_tail[k], 1 - a, fr[k], a, 0))
            allf.extend(fr[xf:])
    tail = allf[-xf:]; del allf[-xf:]
    head = seq[0][:xf]
    for k in range(xf):
        a = (k + 1) / (xf + 1)
        allf.append(cv2.addWeighted(tail[k], 1 - a, head[k], a, 0))
    for fr in allf:
        g = grade(fr) * vig
        rgb = (np.clip(g, 0, 1) * 255).astype(np.uint8)[..., ::-1]
        gen.send(np.ascontiguousarray(rgb).tobytes())
    gen.close()
    return allf[len(allf) // 30]


poster = render(1600, 900, f'{PUB}/media/hero.mp4')
render(960, 540, f'{PUB}/media/hero-mobile.mp4')
# poster = storefront frame
p = make_shot(st, 'zoom', 2, 1600, 900)[0]
g = (np.clip(grade(p) * vignette(1600, 900), 0, 1) * 255).astype(np.uint8)
cv2.imwrite(f'{PUB}/media/hero-poster.jpg', g, [cv2.IMWRITE_JPEG_QUALITY, 84])
print('ok')
