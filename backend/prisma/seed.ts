/* npx prisma db seed      : the first contact details, the 30 starting rugs and the admin. Safe to run on every deploy:
                             it never changes or brings back anything that was edited or deleted in the admin panel.
   npm run admin:reset     : gives ADMIN_EMAIL the password in ADMIN_PASSWORD (for a forgotten password). */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@prisma/client";
import { cp, mkdir, readFile } from "fs/promises";
import { join } from "path";
import { hashPassword } from "../src/auth/password";
import { env } from "../src/env";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.databaseUrl }) });
const SEED = join(__dirname, "..", "seed");

async function content() {
  if (await db.siteSettings.findUnique({ where: { id: 1 } })) return console.log("Content: already there, nothing changed.");
  const rugs = JSON.parse(await readFile(join(SEED, "rugs.json"), "utf8")) as Omit<Prisma.RugCreateManyInput, "imageUrl">[];
  await mkdir(join(env.uploadsDir, "rugs"), { recursive: true });
  for (const r of rugs) await cp(join(SEED, "rugs", `${r.slug}.webp`), join(env.uploadsDir, "rugs", `${r.slug}.webp`));
  /* both or neither: the settings row marks the content as done */
  await db.$transaction([
    db.rug.createMany({ data: rugs.map((r, position) => ({ ...r, position, imageUrl: `/uploads/rugs/${r.slug}.webp` })) }),
    db.siteSettings.create({ data: { id: 1 } }),
  ]);
  console.log(`Content: contact details and ${rugs.length} rugs added.`);
}

async function admin(reset: boolean) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase(),
    password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    if (reset) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.");
    if (!(await db.adminUser.count()))
      console.warn("Admin: none yet. Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env and run this again.");
    return;
  }
  const found = await db.adminUser.findUnique({ where: { email } });
  if (found && !reset) return console.log("Admin: already there, password not changed.");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("ADMIN_EMAIL is not an email address.");
  if (password.length < 10) throw new Error("ADMIN_PASSWORD needs at least 10 characters.");
  const passwordHash = await hashPassword(password);
  await db.adminUser.upsert({
    where: { email },
    create: { email, passwordHash },
    update: { passwordHash, tokenVersion: { increment: 1 } },
  });
  console.log(found ? "Admin: password changed, other devices are signed out." : `Admin: ${email} added.`);
}

async function main() {
  const reset = process.argv.includes("--reset-admin");
  if (!reset) await content();
  await admin(reset);
}

main()
  .catch((e) => {
    console.error("Seed did not finish:", e?.message || e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
