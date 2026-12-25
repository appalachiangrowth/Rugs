import { Module, OnApplicationBootstrap } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { TypeOrmModule } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { AdminUser } from "./auth/admin-user.entity";
import { AuthController } from "./auth/auth.controller";
import { options } from "./database/data-source";
import { seed } from "./database/seed";
import { env } from "./env";
import { ImagesController } from "./images/images.controller";
import { PicturesService } from "./images/pictures.service";
import { SiteImage } from "./images/site-image.entity";
import { Message } from "./messages/message.entity";
import { MessagesController } from "./messages/messages.controller";
import { Rug } from "./rugs/rug.entity";
import { RugsController } from "./rugs/rugs.controller";
import { RugsService } from "./rugs/rugs.service";
import { SettingsController } from "./settings/settings.controller";
import { SiteSettings } from "./settings/settings.entity";
import { SiteController } from "./site/site.controller";

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: () => ({ ...options(), retryAttempts: 3 }) }),
    TypeOrmModule.forFeature([Rug, SiteSettings, SiteImage, Message, AdminUser]),
    JwtModule.registerAsync({ useFactory: () => ({ secret: env.jwtSecret }) }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
  ],
  controllers: [SiteController, AuthController, RugsController, ImagesController, SettingsController, MessagesController],
  providers: [RugsService, PicturesService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule implements OnApplicationBootstrap {
  constructor(private readonly db: DataSource) {}

  async onApplicationBootstrap() {
    await seed(this.db);
  }
}
