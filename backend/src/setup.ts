/* npm run setup : makes the .env file, the database, its tables, the first content and the admin sign-in.
   npm run admin : adds an admin or gives an existing one a new password. */
import { randomBytes } from "crypto";
import { existsSync, writeFileSync } from "fs";
import { join } from "path";
import { Client } from "pg";
import { createInterface } from "readline";

const FILE = join(__dirname, "..", ".env");
const rl = createInterface({ input: process.stdin, output: process.stdout });
const lines = rl[Symbol.asyncIterator]();

async function ask(question: string, fallback = "") {
  process.stdout.write(question + (fallback ? ` [${fallback}]` : "") + ": ");
  const { value, done } = await lines.next();
  if (done) throw new Error("Setup was stopped before it finished.");
  return String(value).trim() || fallback;
}

async function makeDatabase(address: string) {
  /* nothing to make if the database is already there (on a server it often is) */
  const ready = new Client({ connectionString: address });
  try {
    await ready.connect();
    return await ready.end();
  } catch (e) {
    if ((e as { code?: string }).code !== "3D000") throw e;
  }
  const url = new URL(address);
  const name = decodeURIComponent(url.pathname.slice(1));
  url.pathname = "/postgres";
  const client = new Client({ connectionString: url.href });
  await client.connect();
  const found = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
  if (!found.rowCount) await client.query(`CREATE DATABASE "${name.replace(/"/g, "")}"`);
  await client.end();
}

async function makeEnv() {
  console.log("\nPostgreSQL (the password is the one you chose when you installed it)\n");
  const host = await ask("  Host", "localhost");
  const port = await ask("  Port", "5432");
  const user = await ask("  User", "postgres");
  const password = await ask("  Password");
  const name = await ask("  Name for the new database", "tribal_rugs");
  if (!/^[a-z][a-z0-9_]*$/.test(name)) throw new Error("Use only small letters, numbers and _ for the database name.");
  console.log("\nWebsite\n");
  const site = await ask("  Address of the website", "http://localhost:3000");
  if (!/^https?:\/\/[^/\s]+\/?$/.test(site)) throw new Error("The address should look like https://www.example.com");
  const backendPort = await ask("  Port for the backend", "4000");
  if (!/^\d{4,5}$/.test(backendPort)) throw new Error("The port should be a number such as 4000.");
  const e = encodeURIComponent;
  const url = `postgres://${e(user)}:${e(password)}@${host}:${port}/${name}`;
  await makeDatabase(url);
  writeFileSync(
    FILE,
    `PORT=${backendPort}\nHOST=127.0.0.1\nDATABASE_URL=${url}\nJWT_SECRET=${randomBytes(48).toString("hex")}\nUPLOADS_DIR=uploads\nCOOKIE_SECURE=${site.startsWith("https:")}\n`,
    { mode: 0o600 },
  );
  console.log("\n  Database is ready and .env is saved.");
}

async function main() {
  const adminOnly = process.argv.includes("--admin");
  if (!existsSync(FILE)) await makeEnv();
  else if (!adminOnly) {
    console.log("\nUsing the .env file that is already here.");
    await makeDatabase((await import("./env.js")).env.databaseUrl);
  }
  const { default: db } = await import("./database/data-source.js");
  const { seed } = await import("./database/seed.js");
  const { AdminUser } = await import("./auth/admin-user.entity.js");
  const { hashPassword } = await import("./auth/password.js");
  await db.initialize();
  if (await seed(db)) console.log("  Tables are made and the 30 rugs are in.");
  const users = db.getRepository(AdminUser);
  if (adminOnly || !(await users.count())) {
    console.log("\nYour sign-in for the admin panel\n");
    const email = (await ask("  Email")).toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That does not look like an email address.");
    const password = await ask("  Password (at least 10 characters)");
    if (password.length < 10) throw new Error("The password needs at least 10 characters. Please run it again.");
    const user = (await users.findOneBy({ email })) ?? users.create({ email, tokenVersion: 0 });
    user.passwordHash = await hashPassword(password);
    user.tokenVersion++;
    await users.save(user);
  }
  await db.destroy();
  console.log("\nAll done. Start the backend with:  npm run dev  (on a server: npm run build, then npm start)\n");
}

main()
  .catch((e) => {
    console.error("\nSetup did not finish: " + (e?.message || e) + "\n");
    process.exitCode = 1;
  })
  .finally(() => rl.close());
