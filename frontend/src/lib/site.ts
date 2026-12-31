import { cache } from "react";
import { DEFAULT_IMAGES } from "./images";
import type { ImageSlot, Settings, SiteData, SiteImage } from "./types";

const BACKEND = process.env.BACKEND_URL || "http://127.0.0.1:4110";

/* Everything the admin panel can change. Read fresh on every visit, so a change shows straight away. */
export const getSite = cache(async (): Promise<SiteData> => {
  const r = await fetch(`${BACKEND}/api/site`, { cache: "no-store" });
  if (!r.ok) throw new Error(`Backend answered ${r.status}`);
  return r.json();
});

export function resolveImages(custom: SiteData["images"]): Record<ImageSlot, SiteImage> {
  const out = { ...DEFAULT_IMAGES, ...custom };
  /* a new cleaning picture without its own phone version is used on phones too */
  if (custom.cleaningHero && !custom.cleaningHeroPhone) out.cleaningHeroPhone = custom.cleaningHero;
  return out;
}

export function telUrl(phone: string) {
  const d = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return "tel:+" + d;
  return "tel:" + (d.length === 10 ? "+1" + d : d.length === 11 && d[0] === "1" ? "+" + d : d);
}

export const mapsUrl = (s: Settings) =>
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s.mapsQuery || `${s.addressLine1}, ${s.addressLine2}`);

export const TITLES = {
  home: "Handmade Rugs in Roanoke, VA · Tribal Rugs Gallery",
  story: "Our Story · Tribal Rugs Gallery",
  rugs: "Our Rugs · Tribal Rugs Gallery",
  jewelry: "Jewelry · Tribal Rugs Gallery",
  cleaning: "Rug Cleaning & Repair · Tribal Rugs Gallery",
  contact: "Contact Us · Tribal Rugs Gallery",
  privacy: "Privacy Policy · Tribal Rugs Gallery",
  terms: "Terms of Service · Tribal Rugs Gallery",
  waiver: "Rug Cleaning Waiver · Tribal Rugs Gallery",
};

export type PageKey = keyof typeof TITLES | "rug";
