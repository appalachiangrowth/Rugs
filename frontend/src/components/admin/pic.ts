import type { Pic } from "@/lib/compose";
import type { Jobs } from "./rug.worker";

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

let worker: Worker | null = null;
let last = 0;
const waiting = new Map<number, { ok: (v: never) => void; no: (e: Error) => void }>();

/** runs one of the slow jobs in the background */
export function work<K extends keyof Jobs>(name: K, data: Parameters<Jobs[K]>[0]): Promise<ReturnType<Jobs[K]>> {
  if (!worker) {
    worker = new Worker(new URL("./rug.worker.ts", import.meta.url));
    worker.onmessage = (e: MessageEvent<{ id: number; result?: never; error?: string }>) => {
      const w = waiting.get(e.data.id);
      waiting.delete(e.data.id);
      if (e.data.error) w?.no(new Error(e.data.error));
      else w?.ok(e.data.result as never);
    };
  }
  return new Promise((ok, no) => {
    waiting.set(++last, { ok: ok as (v: never) => void, no });
    worker!.postMessage({ id: last, name, data });
  });
}
