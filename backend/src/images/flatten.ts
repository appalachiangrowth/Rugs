import sharp from "sharp";
import type { Point } from "../rugs/rug.entity";

/** 3x3 matrix that maps the unit square onto four points (top left, top right, bottom right, bottom left) */
export function squareToQuad([a, b, c, d]: Point[]) {
  const sx = a.x - b.x + c.x - d.x,
    sy = a.y - b.y + c.y - d.y,
    dx1 = b.x - c.x,
    dx2 = d.x - c.x,
    dy1 = b.y - c.y,
    dy2 = d.y - c.y,
    det = dx1 * dy2 - dx2 * dy1,
    g = (sx * dy2 - dx2 * sy) / det,
    h = (dx1 * sy - sx * dy1) / det;
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h, 1];
}

const dist = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);

/**
 * Takes the area between four corners of a photo and lays it flat in a W x H picture (RGBA).
 * `inset` leaves that share of the height empty at both ends, for rugs photographed without fringe.
 */
export async function flatten(file: string, corners: Point[], W: number, H: number, inset: number) {
  const meta = await sharp(file).metadata();
  const px = corners.map((p) => ({ x: p.x * meta.width!, y: p.y * meta.height! }));
  /* shrink very large photos first, so fine knots don't turn into noise */
  const long = Math.max(dist(px[0], px[3]), dist(px[1], px[2])),
    wide = Math.max(dist(px[0], px[1]), dist(px[3], px[2])),
    k = Math.min(1, Math.max(H / long, W / wide) * 1.25),
    sw = Math.max(1, Math.round(meta.width! * k)),
    sh = Math.max(1, Math.round(meta.height! * k));
  const src = await sharp(file).ensureAlpha().resize(sw, sh, { fit: "fill" }).raw().toBuffer();
  const m = squareToQuad(corners.map((p) => ({ x: p.x * sw, y: p.y * sh })));
  const out = Buffer.alloc(W * H * 4),
    y0 = Math.round(H * inset),
    y1 = H - y0;
  for (let y = y0; y < y1; y++) {
    const v = (y - y0 + 0.5) / (y1 - y0);
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W,
        w = m[6] * u + m[7] * v + 1,
        fx = Math.min(sw - 1, Math.max(0, (m[0] * u + m[1] * v + m[2]) / w - 0.5)),
        fy = Math.min(sh - 1, Math.max(0, (m[3] * u + m[4] * v + m[5]) / w - 0.5)),
        x0 = Math.floor(fx),
        yy = Math.floor(fy),
        x1 = Math.min(sw - 1, x0 + 1),
        yn = Math.min(sh - 1, yy + 1),
        tx = fx - x0,
        ty = fy - yy,
        i = (yy * sw + x0) * 4,
        j = (yy * sw + x1) * 4,
        p = (yn * sw + x0) * 4,
        q = (yn * sw + x1) * 4,
        o = (y * W + x) * 4;
      for (let c = 0; c < 4; c++)
        out[o + c] = (src[i + c] * (1 - tx) + src[j + c] * tx) * (1 - ty) + (src[p + c] * (1 - tx) + src[q + c] * tx) * ty + 0.5;
    }
  }
  return out;
}
