import type { Rug as RugRow } from "@prisma/client";

export const COLLECTIONS = ["New Arrivals", "Wool", "Silk", "Tribal", "Runners"] as const;
export const PATTERNS = [
  "persian",
  "heriz",
  "kazak",
  "bokhara",
  "gabbeh",
  "lattice",
  "prayer",
  "kilim",
  "runner",
  "runnerk",
] as const;

export type Point = { x: number; y: number };
export type Rug = Omit<RugRow, "widthFt" | "lengthFt" | "corners"> & {
  widthFt: number;
  lengthFt: number;
  corners: Point[] | null;
};

/** a database row as the website and the admin panel expect it: sizes as plain numbers */
export const toRug = (r: RugRow): Rug => ({
  ...r,
  widthFt: r.widthFt.toNumber(),
  lengthFt: r.lengthFt.toNumber(),
  corners: r.corners as Point[] | null,
});
