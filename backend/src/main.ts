import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { env } from "./env";

async function start() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  /* visitors come through Nginx or the Next.js server on the same machine; take their address from it */
  app.set("trust proxy", "loopback");
  app.disable("x-powered-by");
  /* finish open requests and close the database when PM2 stops or restarts it */
  app.enableShutdownHooks();
  app.setGlobalPrefix("api");
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  /* every upload gets a new file name, so browsers may keep them for good */
  app.useStaticAssets(env.uploadsDir, {
    prefix: "/uploads/",
    index: false,
    maxAge: "365d",
    immutable: true,
    setHeaders: (res: { setHeader(k: string, v: string): void }) => res.setHeader("X-Content-Type-Options", "nosniff"),
  });
  await app.listen(env.port, env.host);
  console.log(`Backend is running on http://${env.host}:${env.port}`);
}
void start();
