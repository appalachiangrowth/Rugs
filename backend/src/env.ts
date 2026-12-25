import "dotenv/config";
import { join, resolve } from "path";

export const ROOT = resolve(__dirname, "..");

const need = (key: string) => {
  const v = process.env[key];
  if (!v) throw new Error(`${key} is missing. Run "npm run setup" in the backend folder first.`);
  return v;
};

export const env = {
  get port() {
    return Number(process.env.PORT || 4000);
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
