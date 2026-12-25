import type { ImageSlot, SiteImage } from "./types";

/* Pictures the website uses until another one is uploaded in the admin panel */
export const DEFAULT_IMAGES: Record<ImageSlot, SiteImage> = {
  homeHero: { url: "/images/tribal-rugs-gallery-a-man-in-a-light-blue-shirt-sitt.webp", width: 2177, height: 938 },
  storyHero: { url: "/images/our-story-hero.webp", width: 1672, height: 941 },
  rugsHero: { url: "/images/our-rugs-hero.webp", width: 2400, height: 400 },
  jewelryHero: { url: "/images/turquoise-necklace-and-earrings-displayed-on-a-stand.webp", width: 2000, height: 1145 },
  cleaningHero: { url: "/images/cleaning-hero.webp", width: 1672, height: 941 },
  cleaningHeroPhone: { url: "/images/cleaning-hero-phone.webp", width: 780, height: 1400 },
  contactHero: { url: "/images/contact-hero.webp", width: 2200, height: 533 },
  contactMap: { url: "/images/contact-map.webp", width: 800, height: 531 },
};
