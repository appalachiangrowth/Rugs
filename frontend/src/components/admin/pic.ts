import type { Pic } from "@/lib/compose";

const cache = new Map<string, Promise<Pic>>();

/** a photo as plain pixels, small enough to work with quickly */
export function loadPic(url: string): Promise<Pic> {
  let p = cache.get(url);
  if (!p) {
    p = new Promise<Pic>((ok, no) => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)),
          c = document.createElement("canvas");
        c.width = Math.round(im.naturalWidth * k);
        c.height = Math.round(im.naturalHeight * k);
        const g = c.getContext("2d", { willReadFrequently: true })!;
        g.imageSmoothingQuality = "high";
        g.drawImage(im, 0, 0, c.width, c.height);
        ok({ w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data });
      };
      im.onerror = () => {
        cache.delete(url);
        no(new Error("unreadable photo"));
      };
      im.src = url;
    });
    cache.set(url, p);
    if (cache.size > 16) cache.delete(cache.keys().next().value!);
  }
  return p;
}
