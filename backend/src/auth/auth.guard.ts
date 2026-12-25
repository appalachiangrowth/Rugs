import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import type { Request } from "express";
import { Repository } from "typeorm";
import { AdminUser } from "./admin-user.entity";

export const COOKIE = "trg_admin";
export type AdminRequest = Request & { admin: AdminUser };

/** lets a request through only with a valid admin sign-in cookie */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(AdminUser) private readonly users: Repository<AdminUser>,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AdminRequest>();
    try {
      const { sub, v } = await this.jwt.verifyAsync(req.cookies?.[COOKIE]);
      const user = await this.users.findOneBy({ id: sub });
      if (!user || user.tokenVersion !== v) throw new Error();
      req.admin = user;
      return true;
    } catch {
      throw new UnauthorizedException("Please sign in.");
    }
  }
}
