import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { InjectRepository } from "@nestjs/typeorm";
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
import { Repository } from "typeorm";
import { AdminGuard } from "../auth/auth.guard";
import { Message, MESSAGE_TYPES } from "./message.entity";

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
  constructor(@InjectRepository(Message) private readonly messages: Repository<Message>) {}

  /** the website's forms */
  @Post("messages")
  @HttpCode(204)
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  async send(@Body() dto: MessageDto) {
    /* the same address signing up twice for the jewelry news is one sign-up */
    if (dto.type === "jewelry" && (await this.messages.existsBy({ type: "jewelry", email: dto.email }))) return;
    await this.messages.insert({ ...dto, phone: dto.phone || null, message: dto.message || null });
  }

  @Get("admin/messages")
  @UseGuards(AdminGuard)
  list() {
    return this.messages.find({ order: { createdAt: "DESC" }, take: 1000 });
  }

  @Patch("admin/messages/:id")
  @UseGuards(AdminGuard)
  @HttpCode(204)
  async done(@Param("id", ParseIntPipe) id: number, @Body() dto: DoneDto) {
    await this.messages.update(id, { done: dto.done });
  }

  @Delete("admin/messages/:id")
  @UseGuards(AdminGuard)
  @HttpCode(204)
  async remove(@Param("id", ParseIntPipe) id: number) {
    await this.messages.delete(id);
  }
}
