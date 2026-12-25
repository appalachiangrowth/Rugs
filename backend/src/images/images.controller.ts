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
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdminGuard } from "../auth/auth.guard";
import { PicturesService, UPLOAD } from "./pictures.service";
import { SiteImage, SLOTS, type Slot } from "./site-image.entity";

const slotPipe = new ParseEnumPipe(Object.fromEntries(SLOTS.map((s) => [s, s])));

@Controller("admin/images")
@UseGuards(AdminGuard)
export class ImagesController {
  constructor(
    @InjectRepository(SiteImage) private readonly images: Repository<SiteImage>,
    private readonly pictures: PicturesService,
  ) {}

  @Get()
  async list() {
    return Object.fromEntries((await this.images.find()).map((i) => [i.slot, i]));
  }

  @Put(":slot")
  @UseInterceptors(FileInterceptor("photo", UPLOAD))
  async replace(@Param("slot", slotPipe) slot: Slot, @UploadedFile() photo?: Express.Multer.File) {
    if (!photo) throw new BadRequestException("Please choose a picture.");
    const old = await this.images.findOneBy({ slot });
    const saved = await this.images.save({ slot, ...(await this.pictures.saveHero(slot, photo.buffer)) });
    await this.pictures.remove(old?.url);
    return saved;
  }

  /** back to the website's own picture */
  @Delete(":slot")
  @HttpCode(204)
  async reset(@Param("slot", slotPipe) slot: Slot) {
    const old = await this.images.findOneBy({ slot });
    await this.images.delete({ slot });
    await this.pictures.remove(old?.url);
  }
}
