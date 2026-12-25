import { Expose, plainToInstance, Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";
import { applyDecorators } from "@nestjs/common";
import { Clean, ToBool } from "../common/clean";
import { COLLECTIONS, MAX_PHOTOS, PATTERNS, REPEAT_MODES, TAGS, UNITS, type Unit } from "./rug";

/** 0 to 1 is inside the photo; a corner of a large rug may lie outside it */
export class PointDto {
  @IsNumber()
  @Min(-4)
  @Max(5)
  x: number;

  @IsNumber()
  @Min(-4)
  @Max(5)
  y: number;
}

/** lists arrive as text inside the form; anything that can't be read is refused by the checks below */
const FromJson = (key: string, type: new () => object) =>
  Transform(({ obj }) => {
    try {
      const list: unknown = typeof obj[key] === "string" ? (obj[key] ? JSON.parse(obj[key]) : undefined) : obj[key];
      return Array.isArray(list) ? list.map((p) => plainToInstance(type, p)) : list;
    } catch {
      return "unreadable";
    }
  });

/** a size in feet, from "width" + "unit" or, as before, straight from "widthFt" */
const Feet = (key: "width" | "length") =>
  applyDecorators(
    /* without this, the value is only worked out when the form has a field called "widthFt" */
    Expose(),
    Transform(({ obj }) => {
      const typed = obj[key] ?? "",
        feet = typed === "" ? Number(obj[key + "Ft"] || NaN) : Number(typed) * (UNITS[(obj.unit || "ft") as Unit] ?? NaN);
      return Number(feet.toFixed(4));
    }),
  );

/** one photo of the rug, uploaded before through POST admin/photos. Their order in the list is their order on the site */
export class PhotoDto {
  @IsInt()
  id: number;

  @IsIn(TAGS)
  tag: string;

  @Clean()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  caption?: string | null;

  @IsOptional()
  @IsBoolean()
  isCover?: boolean;

  @IsOptional()
  @IsNumber({}, { message: "Please check how much of the rug each close-up shows." })
  @Min(0.1, { message: "A close-up should show at least 0.1 ft (3 cm) of the rug." })
  @Max(40)
  spanFt?: number | null;

  @IsOptional()
  @Type(() => PointDto)
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  corners?: PointDto[] | null;
}

/** sent as a form, because a photo can come with it */
export class RugDto {
  @Clean()
  @IsString()
  @IsNotEmpty({ message: "Please give the rug a name." })
  @MaxLength(100)
  name: string;

  @IsIn(COLLECTIONS)
  collection: string;

  @Feet("width")
  @IsNumber({}, { message: "Please enter the width as a number." })
  @Min(1, { message: "The width should be at least 1 ft (30.5 cm)." })
  @Max(30, { message: "The width can be up to 30 ft (9.14 m)." })
  widthFt: number;

  @Feet("length")
  @IsNumber({}, { message: "Please enter the length as a number." })
  @Min(1, { message: "The length should be at least 1 ft (30.5 cm)." })
  @Max(40, { message: "The length can be up to 40 ft (12.19 m)." })
  lengthFt: number;

  @IsOptional()
  @IsIn(Object.keys(UNITS))
  unit?: Unit;

  @IsOptional()
  @IsIn(REPEAT_MODES)
  repeatMode?: string;

  @IsOptional()
  @FromJson("photos", PhotoDto)
  @IsArray({ message: "The list of photos could not be read." })
  @ArrayMaxSize(MAX_PHOTOS, { message: `A rug can have up to ${MAX_PHOTOS} photos.` })
  @ValidateNested({ each: true })
  photos?: PhotoDto[];

  @IsIn(PATTERNS)
  pattern: string;

  @Clean()
  @IsString()
  @IsNotEmpty({ message: "Please enter where the rug was made." })
  @MaxLength(120)
  origin: string;

  @Clean()
  @IsString()
  @IsNotEmpty({ message: "Please enter the material." })
  @MaxLength(160)
  material: string;

  @Clean()
  @IsString()
  @IsNotEmpty({ message: "Please enter the availability, for example Available or Sold." })
  @MaxLength(80)
  availability: string;

  @Clean()
  @IsOptional()
  @IsString()
  @MaxLength(1200)
  description?: string;

  @Clean()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  knotDensity?: string;

  @ToBool()
  @IsBoolean()
  featured: boolean;

  @ToBool()
  @IsBoolean()
  published: boolean;

  @ToBool()
  @IsBoolean()
  hasFringe: boolean;

  @IsOptional()
  @FromJson("corners", PointDto)
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  corners?: PointDto[];
}

export class OrderDto {
  @IsInt({ each: true })
  @ArrayMaxSize(2000)
  ids: number[];
}

export class FlagsDto {
  @IsOptional()
  @IsBoolean()
  published?: boolean;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;
}
