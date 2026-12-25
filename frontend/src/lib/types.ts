import type { Tag } from "./rugSurface";

export const COLLECTIONS = ["New Arrivals", "Wool", "Silk", "Tribal", "Runners"] as const;
export type Collection = (typeof COLLECTIONS)[number];

export type Unit = "ft" | "in" | "cm" | "m";
export type RugPhoto = {
  id: number;
  url: string;
  thumbUrl: string;
  tag: Tag;
  caption: string | null;
  isCover: boolean;
  /** feet of rug the photo shows from side to side; empty = a usual value for its tag */
  spanFt: number | null;
};

export type Rug = {
  id: number;
  slug: string;
  name: string;
  collection: Collection;
  widthFt: number;
  lengthFt: number;
  pattern: string;
  origin: string;
  material: string;
  availability: string;
  description: string | null;
  knotDensity: string | null;
  samplePicture: boolean;
  featured: boolean;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  /** the flat picture was made by repeating a close-up */
  tiledPicture: boolean;
  photos: RugPhoto[];
};

export type Point = { x: number; y: number };

export type AdminPhoto = RugPhoto & { corners: Point[] | null };

export type AdminRug = Omit<Rug, "photos"> & {
  photos: AdminPhoto[];
  unit: Unit;
  repeatMode: "auto" | "full" | "tile";
  published: boolean;
  originalUrl: string | null;
  corners: Point[] | null;
  hasFringe: boolean;
  updatedAt: string;
};

export type Settings = {
  addressLine1: string;
  addressLine2: string;
  streetShort: string;
  city: string;
  state: string;
  mapsQuery: string;
  phone: string;
  hours: string;
  facebookUrl: string;
  instagramUrl: string;
};

export type SiteImage = { url: string; width: number; height: number };

export type ImageSlot =
  "homeHero" | "storyHero" | "rugsHero" | "jewelryHero" | "cleaningHero" | "cleaningHeroPhone" | "contactHero" | "contactMap";

export type SiteData = {
  settings: Settings;
  images: Partial<Record<ImageSlot, SiteImage>>;
  rugs: Rug[];
  /** slugs of the rugs in "On the gallery floor now", in order */
  featured: string[];
};
