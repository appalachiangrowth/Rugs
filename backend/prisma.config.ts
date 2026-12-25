import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  /* empty is fine for "prisma generate" and "prisma validate", which never connect */
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
