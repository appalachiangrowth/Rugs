import { Controller, Get } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { SiteImage } from "../images/site-image.entity";
import { Rug } from "../rugs/rug.entity";
import { SiteSettings } from "../settings/settings.entity";

/** everything the public website needs, in one answer */
@Controller("site")
@SkipThrottle()
export class SiteController {
  constructor(
    @InjectRepository(Rug) private readonly rugs: Repository<Rug>,
    @InjectRepository(SiteImage) private readonly images: Repository<SiteImage>,
    @InjectRepository(SiteSettings) private readonly settings: Repository<SiteSettings>,
  ) {}

  @Get()
  async site() {
    const [rugs, images, settings] = await Promise.all([
      this.rugs.find({ where: { published: true }, order: { position: "ASC", id: "ASC" } }),
      this.images.find(),
      this.settings.findOneByOrFail({ id: 1 }),
    ]);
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
      })),
      featured: rugs
        .filter((r) => r.featured)
        .sort((a, b) => (a.featuredOrder ?? 0) - (b.featuredOrder ?? 0))
        .map((r) => r.slug),
    };
  }
}
