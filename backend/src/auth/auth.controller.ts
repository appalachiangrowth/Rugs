import { Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException, UseGuards } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Throttle } from "@nestjs/throttler";
import { InjectRepository } from "@nestjs/typeorm";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";
import type { Response } from "express";
import { Repository } from "typeorm";
import { env } from "../env";
import { AdminUser } from "./admin-user.entity";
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

const DAYS = 7;
/* compared when the email is unknown, so both cases take the same time */
const NOBODY = hashPassword("nobody");

@Controller("auth")
export class AuthController {
  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(AdminUser) private readonly users: Repository<AdminUser>,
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
    const user = await this.users.findOneBy({ email: dto.email.toLowerCase() });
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
    const user = req.admin;
    if (!(await checkPassword(dto.current, user.passwordHash)))
      throw new UnauthorizedException("The current password is not right.");
    user.passwordHash = await hashPassword(dto.next);
    user.tokenVersion++;
    await this.users.save(user);
    return this.signIn(res, user);
  }
}
