import { Column, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

/** contact details shown on the website (always one row, id 1) */
@Entity("site_settings")
export class SiteSettings {
  @PrimaryColumn("int")
  id: number;

  @Column({ length: 160, default: "2214 Unit 1, 2 & 3 Electric Rd" })
  addressLine1: string;

  @Column({ length: 160, default: "Roanoke, VA 24018" })
  addressLine2: string;

  @Column({ length: 80, default: "Electric Rd" })
  streetShort: string;

  @Column({ length: 80, default: "Roanoke" })
  city: string;

  @Column({ length: 80, default: "Virginia" })
  state: string;

  /** what the "Get directions" buttons search for in Google Maps */
  @Column({ length: 240, default: "2214 Electric Rd, Roanoke, VA 24018" })
  mapsQuery: string;

  @Column({ length: 40, default: "(540) 685‑4360" })
  phone: string;

  @Column({ length: 120, default: "Mon – Sat: 10 AM – 6 PM" })
  hours: string;

  @Column({ length: 240, default: "" })
  facebookUrl: string;

  @Column({ length: 240, default: "" })
  instagramUrl: string;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
