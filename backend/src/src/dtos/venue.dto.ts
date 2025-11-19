import {
  IsOptional,
  IsString,
  IsUrl,
  Length,
  IsNumber,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

class CoordinatesDto {
  @IsNumber({}, { message: "Latitude must be a number" })
  lat!: number;

  @IsNumber({}, { message: "Longitude must be a number" })
  lng!: number;
}

export class CreateVenueDto {
  @IsString()
  @Length(2, 100)
  country!: string;

  @IsString()
  @Length(2, 100)
  province!: string;

  @IsString()
  @Length(2, 100)
  district!: string;

  @IsString()
  @Length(2, 100)
  ward!: string;

  @IsString()
  @Length(2, 150)
  street!: string;

  @IsOptional()
  @IsUrl({}, { message: "Map URL must be valid" })
  mapUrl?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => CoordinatesDto)
  coordinates?: CoordinatesDto;
}

export class UpdateVenueDto extends CreateVenueDto {}
