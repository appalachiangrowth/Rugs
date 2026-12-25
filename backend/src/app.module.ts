import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthController } from "./auth/auth.controller";
import { env } from "./env";
import { ImagesController } from "./images/images.controller";
import { PicturesService } from "./images/pictures.service";
import { MessagesController } from "./messages/messages.controller";
import { PrismaService } from "./prisma/prisma.service";
import { RugsController } from "./rugs/rugs.controller";
import { RugsService } from "./rugs/rugs.service";
import { SettingsController } from "./settings/settings.controller";
import { SiteController } from "./site/site.controller";

@Module({
  imports: [
    JwtModule.registerAsync({ useFactory: () => ({ secret: env.jwtSecret }) }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
  ],
  controllers: [SiteController, AuthController, RugsController, ImagesController, SettingsController, MessagesController],
  providers: [PrismaService, RugsService, PicturesService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
