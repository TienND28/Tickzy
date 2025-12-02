import {
  IsOptional,
  IsString,
  IsUrl,
  Length,
  IsNumber,
  ValidateNested,
  IsMongoId,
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
  @Length(2, 150)
  name!: string;

  @IsMongoId()
  province!: string;

  @IsMongoId()
  district!: string;

  @IsMongoId()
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
