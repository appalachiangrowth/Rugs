import { Body, Controller, Get, Put, UseGuards } from "@nestjs/common";
import { IsNotEmpty, IsString, IsUrl, Matches, MaxLength, ValidateIf } from "class-validator";
import { AdminGuard } from "../auth/auth.guard";
import { Clean } from "../common/clean";
import { PrismaService } from "../prisma/prisma.service";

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
  constructor(private readonly db: PrismaService) {}

  @Get()
  get() {
    return this.db.siteSettings.findUniqueOrThrow({ where: { id: 1 } });
  }

  @Put()
  save(@Body() dto: SettingsDto) {
    return this.db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, ...dto }, update: { ...dto } });
  }
}
