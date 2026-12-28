import type { Pic } from "@/lib/compose";
import { findRug, straighten } from "@/lib/straighten";

type Make = { pic: Pic; W: number; H: number; inset: number; widthFt: number; lengthFt: number };

/* the slow work on photos, away from the page so that it never freezes */
const jobs = {
  /** how well a photo shows the whole rug: 0 = no rug with floor around it; the more edges are in the photo, the better */
  look: ({ pic }: { pic: Pic }) => {
    const f = findRug(pic);
    return f
      ? f.score + (f.sees.far ? 0.6 : 0) + (f.sees.near ? 0.2 : 0) + (f.sees.left ? 0.2 : 0) + (f.sees.right ? 0.2 : 0)
      : 0;
  },
  make: ({ pic, W, H, inset, widthFt, lengthFt }: Make) => straighten(pic, W, H, inset, widthFt, lengthFt),
};
export type Jobs = typeof jobs;

onmessage = (e: MessageEvent<{ id: number; name: keyof Jobs; data: never }>) => {
  const { id, name, data } = e.data;
  try {
    postMessage({ id, result: jobs[name](data) });
  } catch (x) {
    postMessage({ id, error: String(x) });
  }
};
