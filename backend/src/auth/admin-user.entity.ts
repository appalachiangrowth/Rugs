import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity("admin_users")
export class AdminUser {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 200, unique: true })
  email: string;

  /** scrypt hash, never the password itself */
  @Column({ length: 200 })
  passwordHash: string;

  /** goes up when the password changes, which signs out every other device */
  @Column("int", { default: 1 })
  tokenVersion: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
