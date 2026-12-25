import { findSpot, type Pic, type PartTag } from "@/lib/compose";
import { findRug, fullView, recognise, type Job } from "@/lib/straighten";

/* the slow work on photos, away from the page so that it never freezes */
const jobs = {
  look: ({ pic }: { pic: Pic }) => recognise(pic),
  spot: ({ pic, tag }: { pic: Pic; tag: PartTag }) => findSpot(pic, tag),
  find: ({ pic, w, l }: { pic: Pic; w: number; l: number }) => findRug(pic, w, l),
  make: (job: Job) => fullView(job),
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
