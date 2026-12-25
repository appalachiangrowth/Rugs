import type { Point } from "@/lib/types";

/* The website counts on every rug picture being the rug's length plus 4.5% fringe at each end.
   The backend makes the final picture the same way (backend/src/images/flatten.ts). */
export const FRINGE = 0.045;
export const rugShape = (w: number, l: number) => w / (l * (1 + 2 * FRINGE));

function squareToQuad([a, b, c, d]: Point[]) {
  const sx = a.x - b.x + c.x - d.x,
    sy = a.y - b.y + c.y - d.y,
    dx1 = b.x - c.x,
    dx2 = d.x - c.x,
    dy1 = b.y - c.y,
    dy2 = d.y - c.y,
    det = dx1 * dy2 - dx2 * dy1,
    g = (sx * dy2 - dx2 * sy) / det,
    h = (dx1 * sy - sx * dy1) / det;
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h];
}

/* the rug cut out of its photo and laid flat, for the previews */
export function flatRug(photo: HTMLImageElement, corners: Point[], widthFt: number, lengthFt: number, hasFringe: boolean) {
  const H = 1000,
    W = Math.max(30, Math.round(H * rugShape(widthFt, lengthFt))),
    k = Math.min(1, 1800 / Math.max(photo.naturalWidth, photo.naturalHeight)),
    sw = Math.round(photo.naturalWidth * k),
    sh = Math.round(photo.naturalHeight * k);
  const from = document.createElement("canvas");
  from.width = sw;
  from.height = sh;
  const fg = from.getContext("2d", { willReadFrequently: true })!;
  fg.imageSmoothingQuality = "high";
  fg.drawImage(photo, 0, 0, sw, sh);
  const src = fg.getImageData(0, 0, sw, sh).data;
  const m = squareToQuad(corners.map((p) => ({ x: p.x * sw, y: p.y * sh })));
  const to = document.createElement("canvas");
  to.width = W;
  to.height = H;
  const tg = to.getContext("2d")!,
    img = tg.createImageData(W, H),
    y0 = hasFringe ? 0 : Math.round((H * FRINGE) / (1 + 2 * FRINGE)),
    y1 = H - y0;
  for (let y = y0; y < y1; y++) {
    const v = (y - y0 + 0.5) / (y1 - y0);
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W,
        w = m[6] * u + m[7] * v + 1,
        fx = Math.min(sw - 1.001, Math.max(0, (m[0] * u + m[1] * v + m[2]) / w - 0.5)),
        fy = Math.min(sh - 1.001, Math.max(0, (m[3] * u + m[4] * v + m[5]) / w - 0.5)),
        ix = fx | 0,
        iy = fy | 0,
        tx = fx - ix,
        ty = fy - iy,
        i = (iy * sw + ix) * 4,
        p = i + sw * 4,
        o = (y * W + x) * 4;
      for (let c = 0; c < 4; c++)
        img.data[o + c] =
          (src[i + c] * (1 - tx) + src[i + 4 + c] * tx) * (1 - ty) + (src[p + c] * (1 - tx) + src[p + 4 + c] * tx) * ty;
    }
  }
  tg.putImageData(img, 0, 0);
  return { url: to.toDataURL("image/webp", 0.9), width: W, height: H };
}

/* true when the four points go round the rug without crossing */
export const goodCorners = (c: Point[]) =>
  c.every((p, i) => {
    const q = c[(i + 1) % 4],
      r = c[(i + 2) % 4];
    return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x) > 0.0005;
  });
