import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

export const MESSAGE_TYPES = ["contact", "pickup", "jewelry"] as const;

/** everything sent through the website's forms */
@Entity("messages")
export class Message {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 20 })
  type: string;

  @Column("varchar", { length: 120, nullable: true })
  name: string | null;

  @Column("varchar", { length: 200, nullable: true })
  email: string | null;

  @Column("varchar", { length: 40, nullable: true })
  phone: string | null;

  @Column("varchar", { length: 240, nullable: true })
  address: string | null;

  @Column("varchar", { length: 80, nullable: true })
  service: string | null;

  @Column("date", { nullable: true })
  preferredDate: string | null;

  @Column("varchar", { length: 20, nullable: true })
  preferredTime: string | null;

  @Column("text", { nullable: true })
  message: string | null;

  @Column({ default: false })
  done: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
