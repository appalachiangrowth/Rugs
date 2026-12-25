import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PicturesService } from "../images/pictures.service";
import { PrismaService } from "../prisma/prisma.service";
import { type Point, type Rug, toRug } from "./rug";
import type { FlagsDto, RugDto } from "./rug.dto";

/** a rug that is being added or changed; a new one has no id and no picture yet */
type Draft = Partial<Rug> & { slug: string };

@Injectable()
export class RugsService {
  constructor(
    private readonly db: PrismaService,
    private readonly pictures: PicturesService,
  ) {}

  async list() {
    return (await this.db.rug.findMany({ orderBy: [{ position: "asc" }, { id: "asc" }] })).map(toRug);
  }

  async get(id: number) {
    const rug = await this.db.rug.findUnique({ where: { id } });
    if (!rug) throw new NotFoundException("This rug no longer exists.");
    return toRug(rug);
  }

  private async newSlug(name: string) {
    const base =
      name
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 100) || "rug";
    for (let n = 1; ; n++) {
      const slug = n === 1 ? base : `${base}-${n}`;
      if (!(await this.db.rug.count({ where: { slug } }))) return slug;
    }
  }

  private async nextFeatured() {
    const last = await this.db.rug.findFirst({ where: { featuredOrder: { not: null } }, orderBy: { featuredOrder: "desc" } });
    return (last?.featuredOrder ?? -1) + 1;
  }

  private async setFeatured(rug: Draft, on: boolean) {
    if (on && !rug.featured) rug.featuredOrder = await this.nextFeatured();
    if (!on) rug.featuredOrder = null;
    rug.featured = on;
  }

  private checkCorners(c: Point[]) {
    /* the four corners must go round the rug without crossing */
    const turns = c.map((p, i) => {
      const q = c[(i + 1) % 4],
        r = c[(i + 2) % 4];
      return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
    });
    if (!turns.every((t) => t > 0.0005))
      throw new BadRequestException("Please put the four points on the four corners of the rug.");
  }

  async create(dto: RugDto, file?: Buffer) {
    if (!file) throw new BadRequestException("Please choose a photo of the rug.");
    const first = await this.db.rug.findFirst({ orderBy: { position: "asc" } });
    return this.apply({ slug: await this.newSlug(dto.name), position: (first?.position ?? 1) - 1, featured: false }, dto, file);
  }

  async update(id: number, dto: RugDto, file?: Buffer) {
    return this.apply(await this.get(id), dto, file);
  }

  private async apply(rug: Draft, dto: RugDto, file?: Buffer) {
    const { corners, featured, hasFringe, description, knotDensity, ...fields } = dto;
    const old = { image: rug.imageUrl, original: rug.originalUrl };
    const resized = rug.widthFt !== dto.widthFt || rug.lengthFt !== dto.lengthFt;
    const recut = corners && (JSON.stringify(corners) !== JSON.stringify(rug.corners) || hasFringe !== rug.hasFringe);
    if (file && !corners) throw new BadRequestException("Please mark the four corners of the rug on the photo.");
    if (corners) this.checkCorners(corners);
    await this.setFeatured(rug, featured);
    Object.assign(rug, fields, { description: description || null, knotDensity: knotDensity || null });

    let saved: Rug;
    const fresh: string[] = [];
    try {
      if (file) {
        rug.originalUrl = await this.pictures.saveOriginal(rug.slug, file);
        fresh.push(rug.originalUrl);
        rug.samplePicture = false;
      }
      if (rug.originalUrl && (file || recut || resized)) {
        rug.corners = (corners ?? rug.corners)!.map(({ x, y }) => ({ x, y }));
        rug.hasFringe = hasFringe;
        Object.assign(
          rug,
          await this.pictures.saveRug(rug.slug, rug.originalUrl, rug.corners, hasFringe, dto.widthFt, dto.lengthFt),
        );
        fresh.push(rug.imageUrl!);
      } else if (resized) {
        Object.assign(rug, await this.pictures.reshapeRug(rug.slug, rug.imageUrl!, dto.widthFt, dto.lengthFt));
        fresh.push(rug.imageUrl!);
      }
      saved = await this.save(rug);
    } catch (e) {
      for (const url of fresh) await this.pictures.remove(url);
      throw e;
    }
    if (old.image && old.image !== saved.imageUrl) await this.pictures.remove(old.image);
    if (old.original && old.original !== saved.originalUrl) await this.pictures.remove(old.original);
    return saved;
  }

  private async save({ id, createdAt: _c, updatedAt: _u, ...rug }: Draft) {
    const data = { ...rug, corners: rug.corners ?? undefined };
    return toRug(
      id ? await this.db.rug.update({ where: { id }, data }) : await this.db.rug.create({ data: data as Prisma.RugCreateInput }),
    );
  }

  async flags(id: number, dto: FlagsDto) {
    const rug = await this.get(id);
    if (dto.published !== undefined) rug.published = dto.published;
    if (dto.featured !== undefined) await this.setFeatured(rug, dto.featured);
    return this.save(rug);
  }

  async reorder(ids: number[]) {
    await this.db.$transaction(ids.map((id, position) => this.db.rug.updateMany({ where: { id }, data: { position } })));
  }

  async remove(id: number) {
    const rug = await this.get(id);
    await this.db.rug.deleteMany({ where: { id } });
    await this.pictures.remove(rug.imageUrl);
    await this.pictures.remove(rug.originalUrl);
  }
}
