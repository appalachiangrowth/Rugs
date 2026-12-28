import sharp from "sharp";

/** how much of a rug (in feet, from side to side) a close-up usually shows */
export const partSpan = (w: number, h: number) => (3.5 * w) / Math.max(w, h);

/**
 * Covers a W x H picture (RGBA) with a close-up photo, at the size it has on the real rug.
 * Every second copy is mirrored, so the edges always meet. The first copy sits in the middle.
 * The website draws its previews the same way (frontend/src/lib/rugSurface.ts).
 */
export async function tile(file: string, W: number, H: number, inset: number, widthFt: number, spanFt: number) {
  const meta = await sharp(file).metadata();
  const tw = Math.max(W / 60, (W * spanFt) / widthFt),
    th = (tw * meta.height!) / meta.width!,
    sw = Math.max(1, Math.min(meta.width!, Math.round(tw))),
    sh = Math.max(1, Math.min(meta.height!, Math.round(th)));
  const src = await sharp(file).ensureAlpha().resize(sw, sh, { fit: "fill" }).raw().toBuffer();
  const out = Buffer.alloc(W * H * 4),
    y0 = Math.round(H * inset),
    y1 = H - y0;
  const at = (v: number, middle: number, size: number, px: number) => {
    const t = (v + 0.5 - middle) / size + 0.5,
      n = Math.floor(t),
      f = t - n;
    return Math.min(px - 1, Math.floor((n % 2 ? 1 - f : f) * px));
  };
  const xs = Array.from({ length: W }, (_, x) => at(x, W / 2, tw, sw) * 4);
  for (let y = y0; y < y1; y++) {
    const row = at(y, H / 2, th, sh) * sw * 4;
    for (let x = 0; x < W; x++) src.copy(out, (y * W + x) * 4, row + xs[x], row + xs[x] + 4);
  }
  return out;
}
