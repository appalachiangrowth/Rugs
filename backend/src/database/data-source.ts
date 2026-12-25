import "reflect-metadata";
import { join } from "path";
import { DataSource, DataSourceOptions } from "typeorm";
import { AdminUser } from "../auth/admin-user.entity";
import { env } from "../env";
import { SiteImage } from "../images/site-image.entity";
import { Message } from "../messages/message.entity";
import { Rug } from "../rugs/rug.entity";
import { SiteSettings } from "../settings/settings.entity";

export const options = (): DataSourceOptions => ({
  type: "postgres",
  url: env.databaseUrl,
  entities: [Rug, SiteSettings, SiteImage, Message, AdminUser],
  migrations: [join(__dirname, "migrations", "*.js")],
  migrationsRun: true,
});

export default new DataSource(options());
