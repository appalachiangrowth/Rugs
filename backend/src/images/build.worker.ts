import { parentPort, workerData } from "worker_threads";
import type { Pic } from "./compose";
import { straighten } from "./straighten";

export type Job = { pic: Pic; W: number; H: number; inset: number; widthFt: number; lengthFt: number };

/* straightening a rug takes a few seconds; here it doesn't hold up the website */
if (parentPort) {
  const { pic, W, H, inset, widthFt, lengthFt } = workerData as Job;
  parentPort.postMessage(straighten(pic, W, H, inset, widthFt, lengthFt)?.d ?? null);
}
