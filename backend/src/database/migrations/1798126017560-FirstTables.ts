import { MigrationInterface, QueryRunner } from "typeorm";

export class FirstTables1798126017560 implements MigrationInterface {
  name = "FirstTables1798126017560";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "admin_users" ("id" SERIAL NOT NULL, "email" character varying(200) NOT NULL, "passwordHash" character varying(200) NOT NULL, "tokenVersion" integer NOT NULL DEFAULT '1', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_dcd0c8a4b10af9c986e510b9ecc" UNIQUE ("email"), CONSTRAINT "PK_06744d221bb6145dc61e5dc441d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "site_images" ("slot" character varying(40) NOT NULL, "url" character varying(200) NOT NULL, "width" integer NOT NULL, "height" integer NOT NULL, "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6e1dc788d51b5e3e9042b12abd5" PRIMARY KEY ("slot"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "messages" ("id" SERIAL NOT NULL, "type" character varying(20) NOT NULL, "name" character varying(120), "email" character varying(200), "phone" character varying(40), "address" character varying(240), "service" character varying(80), "preferredDate" date, "preferredTime" character varying(20), "message" text, "done" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "rugs" ("id" SERIAL NOT NULL, "slug" character varying(120) NOT NULL, "name" character varying(120) NOT NULL, "collection" character varying(40) NOT NULL, "widthFt" numeric(5,2) NOT NULL, "lengthFt" numeric(5,2) NOT NULL, "pattern" character varying(20) NOT NULL DEFAULT 'persian', "origin" character varying(120) NOT NULL, "material" character varying(160) NOT NULL, "availability" character varying(80) NOT NULL DEFAULT 'Available', "description" text, "knotDensity" character varying(120), "imageUrl" character varying(200) NOT NULL, "imageWidth" integer NOT NULL, "imageHeight" integer NOT NULL, "originalUrl" character varying(200), "corners" jsonb, "hasFringe" boolean NOT NULL DEFAULT true, "samplePicture" boolean NOT NULL DEFAULT false, "featured" boolean NOT NULL DEFAULT false, "featuredOrder" integer, "position" integer NOT NULL DEFAULT '0', "published" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_6349159dd0c88fdce08d013d194" UNIQUE ("slug"), CONSTRAINT "PK_e723cb8c780410f7624ce23c1b9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_666c46ea4865a111c63a348421" ON "rugs" ("position") `);
    await queryRunner.query(
      `CREATE TABLE "site_settings" ("id" integer NOT NULL, "addressLine1" character varying(160) NOT NULL DEFAULT '2214 Unit 1, 2 & 3 Electric Rd', "addressLine2" character varying(160) NOT NULL DEFAULT 'Roanoke, VA 24018', "streetShort" character varying(80) NOT NULL DEFAULT 'Electric Rd', "city" character varying(80) NOT NULL DEFAULT 'Roanoke', "state" character varying(80) NOT NULL DEFAULT 'Virginia', "mapsQuery" character varying(240) NOT NULL DEFAULT '2214 Electric Rd, Roanoke, VA 24018', "phone" character varying(40) NOT NULL DEFAULT '(540) 685‑4360', "hours" character varying(120) NOT NULL DEFAULT 'Mon – Sat: 10 AM – 6 PM', "facebookUrl" character varying(240) NOT NULL DEFAULT '', "instagramUrl" character varying(240) NOT NULL DEFAULT '', "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_e4290e8371a166d7e066d131f6e" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "site_settings"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_666c46ea4865a111c63a348421"`);
    await queryRunner.query(`DROP TABLE "rugs"`);
    await queryRunner.query(`DROP TABLE "messages"`);
    await queryRunner.query(`DROP TABLE "site_images"`);
    await queryRunner.query(`DROP TABLE "admin_users"`);
  }
}
