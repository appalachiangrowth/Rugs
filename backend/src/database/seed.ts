import { cp, mkdir, readFile } from "fs/promises";
import { join } from "path";
import { DataSource } from "typeorm";
import { env } from "../env";
import { Rug } from "../rugs/rug.entity";
import { SiteSettings } from "../settings/settings.entity";

/** first start only: puts in the contact details and the 30 rugs the website was designed with */
export async function seed(db: DataSource) {
  if (await db.getRepository(SiteSettings).existsBy({ id: 1 })) return false;
  const rugs = JSON.parse(await readFile(join(env.seedDir, "rugs.json"), "utf8")) as Partial<Rug>[];
  await mkdir(join(env.uploadsDir, "rugs"), { recursive: true });
  for (const r of rugs) await cp(join(env.seedDir, "rugs", `${r.slug}.webp`), join(env.uploadsDir, "rugs", `${r.slug}.webp`));
  await db.transaction(async (m) => {
    await m.insert(Rug, rugs.map((r, position) => ({ ...r, position, imageUrl: `/uploads/rugs/${r.slug}.webp` })) as Rug[]);
    await m.insert(SiteSettings, { id: 1 });
  });
  return true;
}
