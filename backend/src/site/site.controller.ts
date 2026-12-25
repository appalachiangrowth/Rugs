import { Controller, Get } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { PrismaService } from "../prisma/prisma.service";
import { PHOTOS, toRug } from "../rugs/rug";

/** everything the public website needs, in one answer */
@Controller("site")
@SkipThrottle()
export class SiteController {
  constructor(private readonly db: PrismaService) {}

  @Get()
  async site() {
    const [rows, images, settings] = await Promise.all([
      this.db.rug.findMany({ where: { published: true }, orderBy: [{ position: "asc" }, { id: "asc" }], include: PHOTOS }),
      this.db.siteImage.findMany(),
      this.db.siteSettings.findUniqueOrThrow({ where: { id: 1 } }),
    ]);
    const rugs = rows.map(toRug);
    const { id: _id, updatedAt: _at, ...contact } = settings;
    return {
      settings: contact,
      images: Object.fromEntries(images.map(({ slot, url, width, height }) => [slot, { url, width, height }])),
      rugs: rugs.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        collection: r.collection,
        widthFt: r.widthFt,
        lengthFt: r.lengthFt,
        widthM: r.widthM,
        lengthM: r.lengthM,
        aspect: r.aspect,
        pattern: r.pattern,
        origin: r.origin,
        material: r.material,
        availability: r.availability,
        description: r.description,
        knotDensity: r.knotDensity,
        samplePicture: r.samplePicture,
        featured: r.featured,
        imageUrl: r.imageUrl,
        imageWidth: r.imageWidth,
        imageHeight: r.imageHeight,
        tiledPicture: r.tiledPicture,
        photos: r.photos.map(({ id, url, thumbUrl, tag, caption, isCover, spanFt }) => ({
          id,
          url,
          thumbUrl,
          tag,
          caption,
          isCover,
          spanFt,
        })),
      })),
      featured: rugs
        .filter((r) => r.featured)
        .sort((a, b) => (a.featuredOrder ?? 0) - (b.featuredOrder ?? 0))
        .map((r) => r.slug),
    };
  }
}
