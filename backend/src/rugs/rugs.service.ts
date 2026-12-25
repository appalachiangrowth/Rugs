import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PicturesService } from "../images/pictures.service";
import { PrismaService } from "../prisma/prisma.service";
import { isPart } from "../images/compose";
import { MAX_PHOTOS, PHOTOS, pictureKind, type Point, type Rug, type RugPhoto, toPhoto, toRug } from "./rug";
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
    return (await this.db.rug.findMany({ orderBy: [{ position: "asc" }, { id: "asc" }], include: PHOTOS })).map(toRug);
  }

  async get(id: number) {
    const rug = await this.db.rug.findUnique({ where: { id }, include: PHOTOS });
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

  private checkCorners(c: Point[] | null) {
    if (c?.length !== 4) throw new BadRequestException("Please mark the four corners of the rug on the main photo.");
    /* the four corners must go round the rug without crossing */
    const turns = c.map((p, i) => {
      const q = c[(i + 1) % 4],
        r = c[(i + 2) % 4];
      return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
    });
    if (!turns.every((t) => t > 0.0005))
      throw new BadRequestException("Please put the four points on the four corners of the rug.");
  }

  /** keeps an uploaded photo until the rug is saved. Photos nobody used within a day are thrown away */
  async addPhoto(file?: Buffer) {
    if (!file) throw new BadRequestException("Please choose a photo.");
    const old = await this.db.rugPhoto.findMany({ where: { rugId: null, createdAt: { lt: new Date(Date.now() - 86400_000) } } });
    await this.db.rugPhoto.deleteMany({ where: { id: { in: old.map((p) => p.id) }, rugId: null } });
    await this.removeFiles(old);
    return toPhoto(await this.db.rugPhoto.create({ data: await this.pictures.savePhoto(file) }));
  }

  private async removeFiles(photos: { url: string; thumbUrl: string }[]) {
    for (const p of photos) {
      await this.pictures.remove(p.url);
      await this.pictures.remove(p.thumbUrl);
    }
  }

  async create(dto: RugDto, file?: Buffer) {
    if (!file && !dto.photos?.length) throw new BadRequestException("Please add at least one photo of the rug.");
    const first = await this.db.rug.findFirst({ orderBy: { position: "asc" } });
    return this.apply(
      { slug: await this.newSlug(dto.name), position: (first?.position ?? 1) - 1, featured: false, photos: [] },
      dto,
      file,
    );
  }

  async update(id: number, dto: RugDto, file?: Buffer) {
    return this.apply(await this.get(id), dto, file);
  }

  /** the photos the rug should have after saving, in order, with exactly one main photo */
  private async choosePhotos(rug: Draft, dto: RugDto, file?: Buffer): Promise<RugPhoto[]> {
    let list = rug.photos!;
    if (dto.photos) {
      const ids = dto.photos.map((p) => p.id);
      const rows = await this.db.rugPhoto.findMany({
        where: { id: { in: ids }, OR: [{ rugId: null }, { rugId: rug.id ?? -1 }] },
      });
      if (rows.length !== ids.length) throw new BadRequestException("A photo is missing. Please remove it and upload it again.");
      list = dto.photos.map((p) => ({
        ...toPhoto(rows.find((r) => r.id === p.id)!),
        tag: p.tag,
        caption: p.caption || null,
        isCover: !!p.isCover,
        spanFt: p.spanFt ?? null,
        corners: p.corners?.map(({ x, y }) => ({ x, y })) ?? null,
      }));
      if (!list.length && rug.photos!.length) throw new BadRequestException("Please keep at least one photo of the rug.");
    }
    if (file) {
      /* a single photo sent along with the form becomes the new main photo */
      if (!dto.corners) throw new BadRequestException("Please mark the four corners of the rug on the photo.");
      this.checkCorners(dto.corners);
      const added = await this.addPhoto(file);
      list = [{ ...added, tag: "cover", isCover: true }, ...list.filter((p) => !p.isCover)].slice(0, MAX_PHOTOS);
    }
    const cover = list.find((p) => p.isCover) ?? list[0];
    return list.map((p, sortOrder) => ({
      ...p,
      sortOrder,
      isCover: p === cover,
      corners: p === cover && dto.corners && !dto.photos ? dto.corners.map(({ x, y }) => ({ x, y })) : p.corners,
    }));
  }

  /** everything the flat picture depends on; the same text means the picture can stay */
  private recipe(rug: Pick<Rug, "widthFt" | "lengthFt" | "hasFringe" | "repeatMode" | "photos">, cover: RugPhoto) {
    const kind = pictureKind(rug.repeatMode, rug.photos);
    return JSON.stringify([
      cover.url,
      rug.widthFt,
      rug.lengthFt,
      kind,
      kind === "tile" ? cover.spanFt : [rug.hasFringe, cover.corners?.map((c) => [c.x, c.y])],
    ]);
  }

  private async apply(rug: Draft, dto: RugDto, file?: Buffer) {
    const { corners: _c, photos: _p, featured, hasFringe, description, knotDensity, unit, repeatMode, ...fields } = dto;
    const before = { ...rug, cover: rug.photos!.find((p) => p.isCover) };
    const photos = await this.choosePhotos(rug, dto, file);
    const cover = photos.find((p) => p.isCover);
    await this.setFeatured(rug, featured);
    Object.assign(rug, fields, {
      description: description || null,
      knotDensity: knotDensity || null,
      unit: unit ?? rug.unit ?? "ft",
      repeatMode: repeatMode ?? rug.repeatMode ?? "auto",
      hasFringe: cover || !rug.id ? hasFringe : rug.hasFringe,
    });
    const now = rug as Draft & Rug;

    let saved: Rug;
    let fresh: string | undefined;
    try {
      if (cover) {
        const kind = pictureKind(now.repeatMode, photos);
        if (kind === "flat") this.checkCorners(cover.corners);
        if (
          kind === "build" ||
          !before.cover ||
          this.recipe(before as Rug, before.cover) !== this.recipe({ ...now, photos }, cover)
        ) {
          Object.assign(
            rug,
            kind === "build"
              ? await this.pictures.saveBuilt(
                  rug.slug,
                  photos.filter((p) => isPart(p.tag)),
                  dto.widthFt,
                  dto.lengthFt,
                )
              : kind === "tile"
                ? await this.pictures.saveTiled(rug.slug, cover.url, cover.spanFt, dto.widthFt, dto.lengthFt)
                : await this.pictures.saveRug(rug.slug, cover.url, cover.corners!, hasFringe, dto.widthFt, dto.lengthFt),
          );
          fresh = rug.imageUrl;
        }
        Object.assign(rug, {
          tiledPicture: kind !== "flat",
          samplePicture: false,
          originalUrl: cover.url,
          corners: cover.corners,
        });
      } else if (before.widthFt !== dto.widthFt || before.lengthFt !== dto.lengthFt) {
        Object.assign(rug, await this.pictures.reshapeRug(rug.slug, rug.imageUrl!, dto.widthFt, dto.lengthFt));
        fresh = rug.imageUrl;
      }
      saved = await this.save(rug, photos);
    } catch (e) {
      await this.pictures.remove(fresh);
      throw e;
    }
    if (before.imageUrl && before.imageUrl !== saved.imageUrl) await this.pictures.remove(before.imageUrl);
    await this.removeFiles(before.photos!.filter((o) => !photos.some((p) => p.id === o.id)));
    return saved;
  }

  /** the rug and its photos together, or nothing at all */
  private async save(draft: Draft, photos: RugPhoto[]) {
    const { id, createdAt: _c, updatedAt: _u, photos: _p, widthM: _w, lengthM: _l, aspect: _a, ...rug } = draft;
    const data = { ...rug, corners: rug.corners ?? Prisma.DbNull };
    return this.db.$transaction(async (t) => {
      const row = id ? await t.rug.update({ where: { id }, data }) : await t.rug.create({ data: data as Prisma.RugCreateInput });
      await t.rugPhoto.deleteMany({ where: { rugId: row.id, id: { notIn: photos.map((p) => p.id) } } });
      for (const { id: photo, sortOrder, tag, caption, isCover, spanFt, corners } of photos)
        await t.rugPhoto.update({
          where: { id: photo },
          data: { rugId: row.id, sortOrder, tag, caption, isCover, spanFt, corners: corners ?? Prisma.DbNull },
        });
      return toRug(await t.rug.findUniqueOrThrow({ where: { id: row.id }, include: PHOTOS }));
    });
  }

  async flags(id: number, dto: FlagsDto) {
    const rug = await this.get(id);
    if (dto.published !== undefined) rug.published = dto.published;
    if (dto.featured !== undefined) await this.setFeatured(rug, dto.featured);
    const { published, featured, featuredOrder } = rug;
    return toRug(await this.db.rug.update({ where: { id }, data: { published, featured, featuredOrder }, include: PHOTOS }));
  }

  async reorder(ids: number[]) {
    await this.db.$transaction(ids.map((id, position) => this.db.rug.updateMany({ where: { id }, data: { position } })));
  }

  async remove(id: number) {
    const rug = await this.get(id);
    await this.db.rug.deleteMany({ where: { id } });
    await this.pictures.remove(rug.imageUrl);
    await this.removeFiles(rug.photos);
  }
}
