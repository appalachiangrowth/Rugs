import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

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

const decimal = { from: (v: string) => Number(v), to: (v: number) => v };

@Entity("rugs")
export class Rug {
  @PrimaryGeneratedColumn()
  id: number;

  /** the rug's web address: /our-rugs/<slug> */
  @Column({ length: 120, unique: true })
  slug: string;

  @Column({ length: 120 })
  name: string;

  @Column({ length: 40 })
  collection: string;

  /** real size in feet: the 3D showroom and the room views are drawn from it */
  @Column("numeric", { precision: 5, scale: 2, transformer: decimal })
  widthFt: number;

  @Column("numeric", { precision: 5, scale: 2, transformer: decimal })
  lengthFt: number;

  @Column({ length: 20, default: "persian" })
  pattern: string;

  @Column({ length: 120 })
  origin: string;

  @Column({ length: 160 })
  material: string;

  @Column({ length: 80, default: "Available" })
  availability: string;

  @Column("text", { nullable: true })
  description: string | null;

  @Column("varchar", { length: 120, nullable: true })
  knotDensity: string | null;

  /** the flat picture used everywhere on the site: cut to the rug's edges, in the exact shape of its size */
  @Column({ length: 200 })
  imageUrl: string;

  @Column("int")
  imageWidth: number;

  @Column("int")
  imageHeight: number;

  /** the photo as it was uploaded, kept so the cut can be adjusted later */
  @Column("varchar", { length: 200, nullable: true })
  originalUrl: string | null;

  /** the rug's corners in that photo (0 to 1): top left, top right, bottom right, bottom left */
  @Column("jsonb", { nullable: true })
  corners: Point[] | null;

  /** true when the corners were set at the ends of the fringe */
  @Column({ default: true })
  hasFringe: boolean;

  /** an illustration instead of a photo of the real rug */
  @Column({ default: false })
  samplePicture: boolean;

  @Column({ default: false })
  featured: boolean;

  @Column("int", { nullable: true })
  featuredOrder: number | null;

  @Index()
  @Column("int", { default: 0 })
  position: number;

  @Column({ default: true })
  published: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
