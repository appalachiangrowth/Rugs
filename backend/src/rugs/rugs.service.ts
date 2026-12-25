import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IsNull, Not, Repository } from "typeorm";
import { PicturesService } from "../images/pictures.service";
import type { FlagsDto, RugDto } from "./rug.dto";
import { Point, Rug } from "./rug.entity";

@Injectable()
export class RugsService {
  constructor(
    @InjectRepository(Rug) private readonly rugs: Repository<Rug>,
    private readonly pictures: PicturesService,
  ) {}

  list() {
    return this.rugs.find({ order: { position: "ASC", id: "ASC" } });
  }

  async get(id: number) {
    const rug = await this.rugs.findOneBy({ id });
    if (!rug) throw new NotFoundException("This rug no longer exists.");
    return rug;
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
      if (!(await this.rugs.existsBy({ slug }))) return slug;
    }
  }

  private async nextFeatured() {
    const last = await this.rugs.findOne({ where: { featuredOrder: Not(IsNull()) }, order: { featuredOrder: "DESC" } });
    return (last?.featuredOrder ?? -1) + 1;
  }

  private async setFeatured(rug: Rug, on: boolean) {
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
    const first = await this.rugs.findOne({ where: {}, order: { position: "ASC" } });
    const rug = this.rugs.create({ slug: await this.newSlug(dto.name), position: (first?.position ?? 1) - 1, featured: false });
    return this.apply(rug, dto, file);
  }

  async update(id: number, dto: RugDto, file?: Buffer) {
    return this.apply(await this.get(id), dto, file);
  }

  private async apply(rug: Rug, dto: RugDto, file?: Buffer) {
    const { corners, featured, hasFringe, description, knotDensity, ...fields } = dto;
    const old = { image: rug.imageUrl, original: rug.originalUrl };
    const resized = rug.widthFt !== dto.widthFt || rug.lengthFt !== dto.lengthFt;
    const recut = corners && (JSON.stringify(corners) !== JSON.stringify(rug.corners) || hasFringe !== rug.hasFringe);
    if (file && !corners) throw new BadRequestException("Please mark the four corners of the rug on the photo.");
    if (corners) this.checkCorners(corners);
    await this.setFeatured(rug, featured);
    Object.assign(rug, fields, { description: description || null, knotDensity: knotDensity || null });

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
          await this.pictures.saveRug(rug.slug, rug.originalUrl, rug.corners, hasFringe, rug.widthFt, rug.lengthFt),
        );
        fresh.push(rug.imageUrl);
      } else if (resized) {
        Object.assign(rug, await this.pictures.reshapeRug(rug.slug, rug.imageUrl, rug.widthFt, rug.lengthFt));
        fresh.push(rug.imageUrl);
      }
      await this.rugs.save(rug);
    } catch (e) {
      for (const url of fresh) await this.pictures.remove(url);
      throw e;
    }
    if (old.image && old.image !== rug.imageUrl) await this.pictures.remove(old.image);
    if (old.original && old.original !== rug.originalUrl) await this.pictures.remove(old.original);
    return rug;
  }

  async flags(id: number, dto: FlagsDto) {
    const rug = await this.get(id);
    if (dto.published !== undefined) rug.published = dto.published;
    if (dto.featured !== undefined) await this.setFeatured(rug, dto.featured);
    return this.rugs.save(rug);
  }

  async reorder(ids: number[]) {
    await this.rugs.manager.transaction(async (m) => {
      for (let i = 0; i < ids.length; i++) await m.update(Rug, ids[i], { position: i });
    });
  }

  async remove(id: number) {
    const rug = await this.get(id);
    await this.rugs.delete(id);
    await this.pictures.remove(rug.imageUrl);
    await this.pictures.remove(rug.originalUrl);
  }
}
