import type { Rug as RugRow, RugPhoto as PhotoRow } from "@prisma/client";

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

/** one of each unit in feet */
export const UNITS = { ft: 1, in: 1 / 12, cm: 1 / 30.48, m: 1 / 0.3048 } as const;
export type Unit = keyof typeof UNITS;
export const METRES = 0.3048;

export const TAGS = ["cover", "centre", "detail", "border", "corner", "angle", "room"] as const;
export type Tag = (typeof TAGS)[number];
export const REPEAT_MODES = ["auto", "full", "tile"] as const;
export const MAX_PHOTOS = 12;

/**
 * How the rug's flat picture is made.
 * photo: the rug is found in the main photo and straightened, without help; flat: cut out of the main photo at four corners marked by
 * hand; tile: one close-up repeated
 */
export type Kind = "photo" | "flat" | "tile";
export function pictureKind(mode: string, photos: { tag: string; isCover: boolean; corners?: unknown[] | null }[]): Kind {
  const main = photos.find((p) => p.isCover);
  if (mode === "tile") return "tile";
  return mode === "full" || (main?.tag === "cover" && main.corners?.length === 4) ? "flat" : "photo";
}

export type Point = { x: number; y: number };
export type RugPhoto = Omit<PhotoRow, "spanFt" | "corners"> & { spanFt: number | null; corners: Point[] | null };
export type Rug = Omit<RugRow, "widthFt" | "lengthFt" | "corners"> & {
  widthFt: number;
  lengthFt: number;
  corners: Point[] | null;
  /** worked out from the size, so nobody has to do the maths */
  widthM: number;
  lengthM: number;
  aspect: number;
  photos: RugPhoto[];
};

export const PHOTOS = { photos: { orderBy: [{ sortOrder: "asc" as const }, { id: "asc" as const }] } };

export const toPhoto = (p: PhotoRow): RugPhoto => ({
  ...p,
  spanFt: p.spanFt?.toNumber() ?? null,
  corners: p.corners as Point[] | null,
});

const round = (n: number, d: number) => Number(n.toFixed(d));

/** a database row as the website and the admin panel expect it: sizes as plain numbers */
export const toRug = ({ photos, ...r }: RugRow & { photos: PhotoRow[] }): Rug => {
  const w = r.widthFt.toNumber(),
    l = r.lengthFt.toNumber();
  return {
    ...r,
    widthFt: w,
    lengthFt: l,
    widthM: round(w * METRES, 3),
    lengthM: round(l * METRES, 3),
    aspect: round(w / l, 4),
    corners: r.corners as Point[] | null,
    photos: photos.map(toPhoto),
  };
};
