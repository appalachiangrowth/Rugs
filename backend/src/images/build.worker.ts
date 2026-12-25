import { parentPort, workerData } from "worker_threads";
import { fullView, type Job } from "./straighten";

/* putting a rug together takes a few seconds; here it doesn't hold up the website */
const { d } = fullView(workerData as Job);
parentPort!.postMessage(d, [d.buffer as ArrayBuffer]);
