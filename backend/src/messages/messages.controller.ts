import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from "class-validator";
import { AdminGuard } from "../auth/auth.guard";
import { PrismaService } from "../prisma/prisma.service";

const MESSAGE_TYPES = ["contact", "pickup", "jewelry"];

class MessageDto {
  @IsIn(MESSAGE_TYPES)
  type: string;

  @ValidateIf((o) => o.type !== "jewelry")
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @ValidateIf((o) => o.type !== "pickup")
  @IsEmail()
  @MaxLength(200)
  email?: string;

  @ValidateIf((o) => o.type === "pickup" || !!o.phone)
  @Matches(/^[\d+() .-]{7,40}$/)
  phone?: string;

  @ValidateIf((o) => o.type === "pickup")
  @IsString()
  @IsNotEmpty()
  @MaxLength(240)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  service?: string;

  @ValidateIf((o) => o.type === "pickup")
  @IsDateString()
  preferredDate?: string;

  @IsOptional()
  @IsIn(["morning", "afternoon"])
  preferredTime?: string;

  @ValidateIf((o) => o.type === "contact" || !!o.message)
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  message?: string;
}

class DoneDto {
  @IsBoolean()
  done: boolean;
}

@Controller()
export class MessagesController {
  constructor(private readonly db: PrismaService) {}

  /** the website's forms */
  @Post("messages")
  @HttpCode(204)
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  async send(@Body() dto: MessageDto) {
    /* the same address signing up twice for the jewelry news is one sign-up */
    if (dto.type === "jewelry" && (await this.db.message.count({ where: { type: "jewelry", email: dto.email } }))) return;
    const { preferredDate, ...fields } = dto;
    await this.db.message.create({
      data: {
        ...fields,
        phone: dto.phone || null,
        message: dto.message || null,
        preferredDate: preferredDate ? new Date(preferredDate) : null,
      },
    });
  }

  @Get("admin/messages")
  @UseGuards(AdminGuard)
  async list() {
    const all = await this.db.message.findMany({ orderBy: { createdAt: "desc" }, take: 1000 });
    /* a day without a time, for example 2026-12-28 */
    return all.map((m) => ({ ...m, preferredDate: m.preferredDate?.toISOString().slice(0, 10) ?? null }));
  }

  @Patch("admin/messages/:id")
  @UseGuards(AdminGuard)
  @HttpCode(204)
  async done(@Param("id", ParseIntPipe) id: number, @Body() dto: DoneDto) {
    await this.db.message.updateMany({ where: { id }, data: { done: dto.done } });
  }

  @Delete("admin/messages/:id")
  @UseGuards(AdminGuard)
  @HttpCode(204)
  async remove(@Param("id", ParseIntPipe) id: number) {
    await this.db.message.deleteMany({ where: { id } });
  }
}
