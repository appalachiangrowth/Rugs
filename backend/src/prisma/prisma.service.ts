import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { env } from "../env";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: env.databaseUrl }) });
  }

  /** after a server restart PostgreSQL can be a little later than PM2, so wait for it for up to 30 seconds */
  async onModuleInit() {
    for (let tries = 1; ; tries++) {
      try {
        await this.$queryRaw`SELECT 1`;
        return;
      } catch (e) {
        if (tries === 10) throw e;
        new Logger("Database").warn("PostgreSQL does not answer yet, trying again in 3 seconds.");
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
