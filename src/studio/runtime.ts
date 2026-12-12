import type { Camera, Scene, WebGLRenderer } from 'three';

/** Bridge so DOM panels can grab snapshots from the R3F canvas. */
export const runtime: { gl: WebGLRenderer | null; scene: Scene | null; camera: Camera | null } = { gl: null, scene: null, camera: null };

/** Wait n animation frames; falls back to a timer when the tab is in the background (rAF paused). */
export const nextFrames = (n = 2) =>
  new Promise<void>((res) => {
    let i = 0;
    let done = false;
    const finish = () => { if (!done) { done = true; res(); } };
    const tick = () => (++i >= n ? finish() : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
    setTimeout(finish, 80 + n * 40);
  });

export async function snapshot(maxW = 1600, type: 'image/jpeg' | 'image/png' = 'image/jpeg') {
  const { gl, scene, camera } = runtime;
  if (!gl || !scene || !camera) return null;
  await nextFrames(2);
  gl.render(scene, camera);
  const src = gl.domElement;
  const sc = Math.min(1, maxW / src.width);
  const c = document.createElement('canvas');
  c.width = Math.round(src.width * sc);
  c.height = Math.round(src.height * sc);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EDE7DC';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL(type, 0.9);
}
