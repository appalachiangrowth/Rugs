import type { ImageSlot, Rug, Settings, SiteImage } from "@/lib/types";
import type { PageKey } from "@/lib/site";

export type SiteProps = {
  page: PageKey;
  settings: Settings;
  images: Record<ImageSlot, SiteImage>;
  mapsUrl: string;
  telUrl: string;
  rugs: Rug[];
  featured: Rug[];
  maxLength: number;
};
