import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";

const derive = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return salt.toString("hex") + ":" + (await derive(password, salt, 64)).toString("hex");
}

export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":").map((x) => Buffer.from(x, "hex"));
  return timingSafeEqual(hash, await derive(password, salt, 64));
}
