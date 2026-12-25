import { BadRequestException, Injectable } from "@nestjs/common";
import { randomBytes } from "crypto";
import { mkdir, rm, writeFile } from "fs/promises";
import { basename, join } from "path";
import sharp, { type Sharp } from "sharp";
import { Worker } from "worker_threads";
import { env } from "../env";
import type { Point } from "../rugs/rug";
import { isPart, partSpan, type Part, type PartTag } from "./compose";
import { flatten } from "./flatten";
import type { Job } from "./straighten";
import { tile } from "./tile";

export const UPLOAD = { limits: { fileSize: 25 * 1024 * 1024, files: 1 } };

/* every rug picture is the rug's length plus 4.5% fringe at each end; the 3D engine counts on this */
export const FRINGE = 0.045;
const RUG_HEIGHT = 1560;

export function rugPictureSize(widthFt: number, lengthFt: number) {
  const shape = widthFt / (lengthFt * (1 + 2 * FRINGE)),
    height = Math.round(Math.min(RUG_HEIGHT, 3200 / shape));
  return { width: Math.max(40, Math.round(height * shape)), height };
}

@Injectable()
export class PicturesService {
  /** reads any photo format, turns it the right way up and leaves out hidden data such as the location */
  private async open(file: Buffer) {
    try {
      const image = sharp(file, { limitInputPixels: 120_000_000 }).rotate();
      const { format } = await sharp(file).metadata();
      if (!["jpeg", "png", "webp", "avif", "heif", "tiff", "gif"].includes(format ?? "")) throw new Error();
      return image;
    } catch {
      throw new BadRequestException("This file is not a picture we can read. Please use a JPG, PNG or WebP photo.");
    }
  }

  private async store(folder: string, name: string, data: Buffer) {
    const file = `${name}-${randomBytes(5).toString("hex")}.webp`;
    await mkdir(join(env.uploadsDir, folder), { recursive: true });
    await writeFile(join(env.uploadsDir, folder, file), data);
    return `/uploads/${folder}/${file}`;
  }

  path(url: string) {
    const [, , folder, file] = url.split("/");
    return join(env.uploadsDir, basename(folder), basename(file));
  }

  async remove(url: string | null | undefined) {
    if (url?.startsWith("/uploads/")) await rm(this.path(url), { force: true });
  }

  async saveHero(slot: string, file: Buffer) {
    const image = await this.open(file);
    const { data, info } = await this.encode(
      image.resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }),
      86,
    );
    return { url: await this.store("site", slot, data), width: info.width, height: info.height };
  }

  /** a photo as it was uploaded, and a small copy for lists */
  async savePhoto(file: Buffer) {
    const image = await this.open(file);
    const { data } = await this.encode(image.resize({ width: 3200, height: 3200, fit: "inside", withoutEnlargement: true }), 88);
    const small = await this.encode(sharp(data).resize({ width: 520, height: 520, fit: "inside", withoutEnlargement: true }), 80);
    return { url: await this.store("photos", "photo", data), thumbUrl: await this.store("photos", "small", small.data) };
  }

  /** cuts the rug out of its photo, straightens it and gives it the exact shape of its real size */
  async saveRug(slug: string, original: string, corners: Point[], hasFringe: boolean, widthFt: number, lengthFt: number) {
    const size = rugPictureSize(widthFt, lengthFt);
    const flat = await flatten(this.path(original), corners, size.width, size.height, hasFringe ? 0 : FRINGE / (1 + 2 * FRINGE));
    const { data } = await this.encode(sharp(flat, { raw: { ...size, channels: 4 } }), 88);
    return { imageUrl: await this.store("rugs", slug, data), imageWidth: size.width, imageHeight: size.height };
  }

  /** makes the whole rug from a photo of the room, or from photos of its centre, field, border and corner */
  async saveBuilt(
    slug: string,
    photos: { url: string; tag: string; corners: Point[] | null; spanFt: number | null }[],
    widthFt: number,
    lengthFt: number,
  ) {
    const size = rugPictureSize(widthFt, lengthFt);
    const read = async (url: string, most: number) => {
      const { data, info } = await sharp(this.path(url))
        .resize({ width: most, height: most, fit: "inside", withoutEnlargement: true })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { w: info.width, h: info.height, d: new Uint8ClampedArray(data) };
    };
    const room = photos.find((p) => p.tag === "angle" && p.corners?.length === 4);
    const parts: Part[] = [];
    for (const p of photos.filter((p) => isPart(p.tag)))
      parts.push({
        pic: await read(p.url, 1600),
        tag: p.tag as PartTag,
        spot: p.corners?.length === 1 ? p.corners[0] : null,
        spanFt: p.spanFt,
      });
    const job: Job = {
      view: room ? { pic: await read(room.url, 2400), quad: room.corners! } : null,
      parts,
      W: size.width,
      H: size.height,
      inset: FRINGE / (1 + 2 * FRINGE),
      widthFt,
      lengthFt,
    };
    const rug = await new Promise<Uint8ClampedArray>((ok, no) => {
      const w = new Worker(join(__dirname, "build.worker.js"), { workerData: job });
      w.once("message", ok);
      w.once("error", no);
      w.once("exit", (code) => code && no(new Error("The rug picture could not be made.")));
    });
    const { data } = await this.encode(sharp(Buffer.from(rug.buffer), { raw: { ...size, channels: 4 } }), 88);
    return { imageUrl: await this.store("rugs", slug, data), imageWidth: size.width, imageHeight: size.height };
  }

  /** repeats one close-up over the rug at its real scale */
  async saveTiled(slug: string, original: string, span: number | null, widthFt: number, lengthFt: number) {
    const size = rugPictureSize(widthFt, lengthFt);
    const meta = await sharp(this.path(original)).metadata();
    const spanFt = span ?? partSpan(meta.width!, meta.height!);
    const flat = await tile(this.path(original), size.width, size.height, FRINGE / (1 + 2 * FRINGE), widthFt, spanFt);
    const { data } = await this.encode(sharp(flat, { raw: { ...size, channels: 4 } }), 88);
    return { imageUrl: await this.store("rugs", slug, data), imageWidth: size.width, imageHeight: size.height };
  }

  /** a rug without an uploaded photo got a new size: stretch its sample picture to match */
  async reshapeRug(slug: string, current: string, widthFt: number, lengthFt: number) {
    const size = rugPictureSize(widthFt, lengthFt);
    const { data } = await this.encode(sharp(this.path(current)).resize({ ...size, fit: "fill" }), 88);
    return { imageUrl: await this.store("rugs", slug, data), imageWidth: size.width, imageHeight: size.height };
  }

  private async encode(image: Sharp, quality: number) {
    try {
      return await image.webp({ quality, smartSubsample: true }).toBuffer({ resolveWithObject: true });
    } catch {
      throw new BadRequestException("This picture seems to be damaged. Please try another one.");
    }
  }
}
