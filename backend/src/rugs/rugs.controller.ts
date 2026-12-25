import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { AdminGuard } from "../auth/auth.guard";
import { UPLOAD } from "../images/pictures.service";
import { FlagsDto, OrderDto, RugDto } from "./rug.dto";
import { RugsService } from "./rugs.service";

@Controller("admin/rugs")
@UseGuards(AdminGuard)
export class RugsController {
  constructor(private readonly rugs: RugsService) {}

  @Get()
  list() {
    return this.rugs.list();
  }

  @Put("order")
  @HttpCode(204)
  order(@Body() dto: OrderDto) {
    return this.rugs.reorder(dto.ids);
  }

  @Get(":id")
  get(@Param("id", ParseIntPipe) id: number) {
    return this.rugs.get(id);
  }

  /** one photo at a time (each under the server's upload limit), before the rug itself is saved */
  @Post("photos")
  @UseInterceptors(FileInterceptor("photo", UPLOAD))
  addPhoto(@UploadedFile() photo?: Express.Multer.File) {
    return this.rugs.addPhoto(photo?.buffer);
  }

  @Post()
  @UseInterceptors(FileInterceptor("photo", UPLOAD))
  create(@Body() dto: RugDto, @UploadedFile() photo?: Express.Multer.File) {
    return this.rugs.create(dto, photo?.buffer);
  }

  @Put(":id")
  @UseInterceptors(FileInterceptor("photo", UPLOAD))
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: RugDto, @UploadedFile() photo?: Express.Multer.File) {
    return this.rugs.update(id, dto, photo?.buffer);
  }

  @Patch(":id")
  flags(@Param("id", ParseIntPipe) id: number, @Body() dto: FlagsDto) {
    return this.rugs.flags(id, dto);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.rugs.remove(id);
  }
}
