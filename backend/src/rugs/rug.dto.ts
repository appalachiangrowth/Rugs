import { plainToInstance, Transform } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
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
import { Clean, ToBool, ToNumber } from "../common/clean";
import { COLLECTIONS, PATTERNS } from "./rug.entity";

export class PointDto {
  @IsNumber()
  @Min(0)
  @Max(1)
  x: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  y: number;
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

  @ToNumber()
  @IsNumber({ maxDecimalPlaces: 2 }, { message: "Please enter the width in feet, for example 8 or 2.5." })
  @Min(1)
  @Max(30)
  widthFt: number;

  @ToNumber()
  @IsNumber({ maxDecimalPlaces: 2 }, { message: "Please enter the length in feet, for example 10." })
  @Min(1)
  @Max(40)
  lengthFt: number;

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
  @Transform(({ obj }) => {
    /* arrives as text inside the form; anything that can't be read is refused by the checks below */
    try {
      const list: unknown = obj.corners ? JSON.parse(obj.corners) : undefined;
      return Array.isArray(list) ? list.map((p) => plainToInstance(PointDto, p)) : list;
    } catch {
      return [];
    }
  })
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
