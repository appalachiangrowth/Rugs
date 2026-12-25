import { Column, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

/** pictures that can be replaced from the admin panel; without a row the website shows its own picture */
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

@Entity("site_images")
export class SiteImage {
  @PrimaryColumn({ length: 40 })
  slot: string;

  @Column({ length: 200 })
  url: string;

  @Column("int")
  width: number;

  @Column("int")
  height: number;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
