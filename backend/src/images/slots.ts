/** pictures that can be replaced from the admin panel */
export const SLOTS = [
  "homeHero",
  "storyHero",
  "rugsHero",
  "jewelryHero",
  "cleaningHero",
  "cleaningHeroPhone",
  "contactHero",
  "contactMap",
] as const;
export type Slot = (typeof SLOTS)[number];
