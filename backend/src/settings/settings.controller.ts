import { Body, Controller, Get, Put, UseGuards } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IsNotEmpty, IsString, IsUrl, Matches, MaxLength, ValidateIf } from "class-validator";
import { Repository } from "typeorm";
import { AdminGuard } from "../auth/auth.guard";
import { Clean } from "../common/clean";
import { SiteSettings } from "./settings.entity";

const link = { protocols: ["https", "http"], require_protocol: true };

class SettingsDto {
  @Clean() @IsString() @IsNotEmpty() @MaxLength(160) addressLine1: string;
  @Clean() @IsString() @IsNotEmpty() @MaxLength(160) addressLine2: string;
  @Clean() @IsString() @IsNotEmpty() @MaxLength(80) streetShort: string;
  @Clean() @IsString() @IsNotEmpty() @MaxLength(80) city: string;
  @Clean() @IsString() @IsNotEmpty() @MaxLength(80) state: string;
  @Clean() @IsString() @MaxLength(240) mapsQuery: string;

  @Clean()
  @MaxLength(40)
  @Matches(/^\+?[\d\s().\u2010-\u2015-]{7,}$/, { message: "Please enter a phone number customers can call." })
  phone: string;

  @Clean() @IsString() @IsNotEmpty() @MaxLength(120) hours: string;

  @Clean()
  @ValidateIf((o) => o.facebookUrl !== "")
  @IsUrl(link, { message: "The Facebook link should start with https://" })
  @MaxLength(240)
  facebookUrl: string;

  @Clean()
  @ValidateIf((o) => o.instagramUrl !== "")
  @IsUrl(link, { message: "The Instagram link should start with https://" })
  @MaxLength(240)
  instagramUrl: string;
}

@Controller("admin/settings")
@UseGuards(AdminGuard)
export class SettingsController {
  constructor(@InjectRepository(SiteSettings) private readonly settings: Repository<SiteSettings>) {}

  @Get()
  get() {
    return this.settings.findOneByOrFail({ id: 1 });
  }

  @Put()
  async save(@Body() dto: SettingsDto) {
    await this.settings.save({ id: 1, ...dto });
    return this.get();
  }
}
