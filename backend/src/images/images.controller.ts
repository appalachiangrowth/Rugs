import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseEnumPipe,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { AdminGuard } from "../auth/auth.guard";
import { PrismaService } from "../prisma/prisma.service";
import { PicturesService, UPLOAD } from "./pictures.service";
import { SLOTS, type Slot } from "./slots";

const slotPipe = new ParseEnumPipe(Object.fromEntries(SLOTS.map((s) => [s, s])));

@Controller("admin/images")
@UseGuards(AdminGuard)
export class ImagesController {
  constructor(
    private readonly db: PrismaService,
    private readonly pictures: PicturesService,
  ) {}

  @Get()
  async list() {
    return Object.fromEntries((await this.db.siteImage.findMany()).map((i) => [i.slot, i]));
  }

  @Put(":slot")
  @UseInterceptors(FileInterceptor("photo", UPLOAD))
  async replace(@Param("slot", slotPipe) slot: Slot, @UploadedFile() photo?: Express.Multer.File) {
    if (!photo) throw new BadRequestException("Please choose a picture.");
    const image = await this.pictures.saveHero(slot, photo.buffer);
    const old = await this.db.siteImage.findUnique({ where: { slot } });
    const saved = await this.db.siteImage.upsert({ where: { slot }, create: { slot, ...image }, update: image });
    await this.pictures.remove(old?.url);
    return saved;
  }

  /** back to the website's own picture */
  @Delete(":slot")
  @HttpCode(204)
  async reset(@Param("slot", slotPipe) slot: Slot) {
    const old = await this.db.siteImage.findUnique({ where: { slot } });
    await this.db.siteImage.deleteMany({ where: { slot } });
    await this.pictures.remove(old?.url);
  }
}
