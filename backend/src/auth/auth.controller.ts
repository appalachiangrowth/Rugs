import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Throttle } from "@nestjs/throttler";
import type { AdminUser } from "@prisma/client";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";
import type { Response } from "express";
import { env } from "../env";
import { PrismaService } from "../prisma/prisma.service";
import { AdminGuard, COOKIE, type AdminRequest } from "./auth.guard";
import { checkPassword, hashPassword } from "./password";

class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MaxLength(200)
  password: string;
}

class PasswordDto {
  @IsString()
  @MaxLength(200)
  current: string;

  @IsString()
  @MinLength(10, { message: "The new password needs at least 10 characters." })
  @MaxLength(200)
  next: string;
}

class EmailDto {
  @IsString()
  @MaxLength(200)
  current: string;

  @IsEmail({}, { message: "Please check the new email address." })
  @MaxLength(200)
  email: string;
}

const DAYS = 7;
/* compared when the email is unknown, so both cases take the same time */
const NOBODY = hashPassword("nobody");

@Controller("auth")
export class AuthController {
  constructor(
    private readonly jwt: JwtService,
    private readonly db: PrismaService,
  ) {}

  private async signIn(res: Response, user: AdminUser) {
    const token = await this.jwt.signAsync({ sub: user.id, v: user.tokenVersion }, { expiresIn: `${DAYS}d` });
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: env.cookieSecure,
      path: "/api",
      maxAge: DAYS * 86400_000,
    });
    return { email: user.email };
  }

  @Post("login")
  @HttpCode(200)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const user = await this.db.adminUser.findUnique({ where: { email: dto.email.toLowerCase() } });
    const ok = await checkPassword(dto.password, user?.passwordHash ?? (await NOBODY));
    if (!user || !ok) throw new UnauthorizedException("The email or password is not right.");
    return this.signIn(res, user);
  }

  @Post("logout")
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE, { path: "/api" });
  }

  @Get("me")
  @UseGuards(AdminGuard)
  me(@Req() req: AdminRequest) {
    return { email: req.admin.email };
  }

  @Post("password")
  @HttpCode(200)
  @UseGuards(AdminGuard)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  async password(@Req() req: AdminRequest, @Body() dto: PasswordDto, @Res({ passthrough: true }) res: Response) {
    if (!(await checkPassword(dto.current, req.admin.passwordHash)))
      throw new UnauthorizedException("The current password is not right.");
    const user = await this.db.adminUser.update({
      where: { id: req.admin.id },
      data: { passwordHash: await hashPassword(dto.next), tokenVersion: { increment: 1 } },
    });
    return this.signIn(res, user);
  }
  /** changes the email the admin signs in with */
  @Post("email")
  @HttpCode(200)
  @UseGuards(AdminGuard)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  async email(@Req() req: AdminRequest, @Body() dto: EmailDto, @Res({ passthrough: true }) res: Response) {
    if (!(await checkPassword(dto.current, req.admin.passwordHash)))
      throw new UnauthorizedException("The current password is not right.");
    const email = dto.email.toLowerCase(),
      other = await this.db.adminUser.findUnique({ where: { email } });
    if (other && other.id !== req.admin.id) throw new ConflictException("Another admin already uses this email.");
    const user = await this.db.adminUser.update({
      where: { id: req.admin.id },
      data: { email, tokenVersion: { increment: 1 } },
    });
    return this.signIn(res, user);
  }
}
