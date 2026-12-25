import { config } from "dotenv";
import { join, resolve } from "path";

export const ROOT = resolve(__dirname, "..");
/* always this folder's own .env, wherever the program is started from (PM2 may start it from anywhere) */
config({ path: join(ROOT, ".env"), quiet: true });

const need = (key: string) => {
  const v = process.env[key];
  if (!v) throw new Error(`${key} is missing. Run "npm run setup" in the backend folder first.`);
  return v;
};

export const env = {
  get port() {
    return Number(process.env.PORT || 4000);
  },
  /** 127.0.0.1 keeps the backend private to this machine; visitors reach it through the website's address */
  get host() {
    return process.env.HOST || "127.0.0.1";
  },
  get databaseUrl() {
    return need("DATABASE_URL");
  },
  get jwtSecret() {
    const v = need("JWT_SECRET");
    if (v.length < 32) throw new Error('JWT_SECRET must be at least 32 characters. "npm run setup" makes a good one.');
    return v;
  },
  get cookieSecure() {
    return process.env.COOKIE_SECURE === "true";
  },
  get uploadsDir() {
    return resolve(ROOT, process.env.UPLOADS_DIR || "uploads");
  },
  seedDir: join(ROOT, "seed"),
};
