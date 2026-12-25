/* Turns any photo of a rug into a picture in the exact shape of the rug's real size.
   Used by the 3D showroom, the room views and the admin preview. The backend makes the saved picture the same way
   (backend/src/images/flatten.ts, compose.ts and tile.ts). */

import { isPart } from "./compose";

/** the rug's length plus 4.5% fringe at each end; the 3D views count on it */
export const FRINGE = 0.045;
const INSET = FRINGE / (1 + 2 * FRINGE);
export const METRES = 0.3048;
export const rugShape = (w: number, l: number) => w / (l * (1 + 2 * FRINGE));

export const TAGS = {
  cover: "Whole rug",
  centre: "Centre of the rug",
  detail: "Field pattern / weave",
  border: "Side border",
  corner: "Corner",
  angle: "At an angle",
  room: "In a room",
} as const;
export type Tag = keyof typeof TAGS;
/** the field pattern is the only part that can be shown over the whole rug on its own */
export const isPatch = (tag: string) => tag === "detail";

/**
 * How the rug's flat picture is made.
 * flat: cut out of one photo of the whole rug; view: straightened from a photo of the room, sharpened with the close-ups;
 * build: put together from photos of its parts; tile: one close-up repeated
 */
export type Kind = "flat" | "view" | "build" | "tile";
export function pictureKind(mode: string, photos: { tag: string; isCover: boolean; corners?: unknown[] | null }[]): Kind {
  const tag = photos.find((p) => p.isCover)?.tag ?? "cover";
  if (mode === "tile") return "tile";
  if (mode === "full" || tag === "cover") return "flat";
  if (photos.some((p) => p.tag === "angle" && p.corners?.length === 4)) return "view";
  return photos.some((p) => isPart(p.tag)) ? "build" : "flat";
}

/** how often a close-up fits on the rug, from the rug's real size and the part of it that the photo shows */
export function repeats(widthFt: number, lengthFt: number, spanFt: number, photoAspect: number) {
  const x = Math.min(60, widthFt / Math.max(0.1, spanFt));
  return { x, y: (x * lengthFt * photoAspect) / widthFt };
}

export type SurfaceMode = "tile" | "fill" | "full";
type Size = { widthFt: number; lengthFt: number };

/**
 * tile: repeats the photo at its real scale, every second copy mirrored so the edges meet
 * fill: covers the rug with the middle of the photo, never stretched
 * full: shows the whole photo, never cropped or stretched
 */
export function surface(photo: HTMLImageElement, { widthFt, lengthFt }: Size, mode: SurfaceMode, spanFt: number, height = 1000) {
  const H = height,
    W = Math.max(30, Math.round(H * rugShape(widthFt, lengthFt))),
    cv = document.createElement("canvas"),
    g = cv.getContext("2d")!,
    pw = photo.naturalWidth,
    ph = photo.naturalHeight,
    y0 = Math.round(H * INSET),
    bh = H - 2 * y0;
  cv.width = W;
  cv.height = H;
  g.imageSmoothingQuality = "high";
  g.beginPath();
  g.rect(0, y0, W, bh);
  g.clip();
  if (mode === "tile") {
    const n = repeats(widthFt, lengthFt, spanFt, pw / ph),
      tw = W / n.x,
      th = bh / n.y,
      one = shrink(photo, Math.ceil(tw), Math.ceil(th)),
      nx = Math.ceil(n.x / 2 + 0.5),
      ny = Math.ceil(n.y / 2 + 0.5);
    for (let j = -ny; j <= ny; j++)
      for (let i = -nx; i <= nx; i++) {
        const x = Math.round(W / 2 + (i - 0.5) * tw),
          y = Math.round(H / 2 + (j - 0.5) * th),
          w = Math.round(W / 2 + (i + 0.5) * tw) - x,
          h = Math.round(H / 2 + (j + 0.5) * th) - y;
        if (x > W || y > H || x + w < 0 || y + h < 0 || !w || !h) continue;
        g.save();
        g.translate(x + w / 2, y + h / 2);
        g.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
        g.drawImage(one, -w / 2, -h / 2, w, h);
        g.restore();
      }
  } else {
    const k = mode === "fill" ? Math.max(W / pw, bh / ph) : Math.min(W / pw, bh / ph);
    if (mode === "full") {
      /* a calm ground in the photo's own colour behind it */
      g.drawImage(shrink(photo, 1, 1), 0, 0, W, H);
    }
    g.drawImage(photo, (W - pw * k) / 2, (H - ph * k) / 2, pw * k, ph * k);
  }
  return cv;
}

/** makes a photo smaller in halves, so fine knots don't turn into noise */
function shrink(photo: HTMLImageElement, w: number, h: number): HTMLImageElement | HTMLCanvasElement {
  let from: HTMLImageElement | HTMLCanvasElement = photo,
    cw = photo.naturalWidth,
    ch = photo.naturalHeight;
  while (cw > w || ch > h) {
    cw = Math.max(w, Math.floor(cw / 2));
    ch = Math.max(h, Math.floor(ch / 2));
    const c: HTMLCanvasElement = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    const g = c.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(from, 0, 0, cw, ch);
    from = c;
  }
  return from;
}
