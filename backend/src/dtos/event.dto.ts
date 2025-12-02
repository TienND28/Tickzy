import {
  IsString,
  IsOptional,
  IsDate,
  ValidateNested,
  IsMongoId,
  IsArray,
  ArrayNotEmpty,
  IsNumber,
  IsBoolean,
  ValidateIf,
} from "class-validator";
import { Type } from "class-transformer";

// TicketType DTO
class TicketTypeDto {
  @IsString() name!: string;
  @IsNumber() price!: number;
  @IsNumber() quantity!: number;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() image?: string;
}

class CoordinatesDto {
  @IsNumber() lat!: number;
  @IsNumber() lng!: number;
}

// CustomVenue DTO
class CustomVenueDto {
  @IsString() country!: string;
  @IsString() province!: string;
  @IsString() district!: string;
  @IsString() ward!: string;
  @IsString() street!: string;
  @IsOptional() @IsString() mapUrl?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => CoordinatesDto)
  coordinates?: CoordinatesDto;
}


export class CreateEventDto {
  @ValidateIf((o) => !o.saveAsDraft)
  @IsString()
  name!: string;
  @IsOptional() @IsString() description?: string;

  @IsOptional() @IsMongoId() venue?: string;
  @IsOptional()
  @ValidateNested()
  @Type(() => CustomVenueDto)
  customVenue?: CustomVenueDto;

  @ValidateIf((o) => !o.saveAsDraft)
  @IsMongoId()
  eventType!: string;
  @IsOptional() @IsString() eventImage?: string;
  @ValidateIf((o) => !o.saveAsDraft)
  @IsString()
  coverImage!: string;

  @ValidateIf((o) => !o.saveAsDraft)
  @IsString()
  nameOrganization!: string;

  @ValidateIf((o) => !o.saveAsDraft)
  @IsString()
  logoOrganization!: string;

  @IsOptional()
  @IsString()
  descriptionOrganization?: string;

  @ValidateIf((o) => !o.saveAsDraft)
  @IsDate()
  @Type(() => Date)
  startTime!: Date;

  @ValidateIf((o) => !o.saveAsDraft)
  @IsDate()
  @Type(() => Date)
  endTime!: Date;

  @ValidateIf((o) => !o.saveAsDraft)
  @IsDate()
  @Type(() => Date)
  ticketSaleStartDate!: Date;

  @ValidateIf((o) => !o.saveAsDraft)
  @IsDate()
  @Type(() => Date)
  ticketSaleEndDate!: Date;

  @ValidateIf((o) => !o.saveAsDraft)
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => TicketTypeDto)
  ticketTypes!: TicketTypeDto[];

  @IsOptional() @IsMongoId() organizerId?: string;
  @IsOptional() @IsBoolean() saveAsDraft?: boolean;
  @IsOptional() @IsString() draftTitle?: string;
}

// UpdateEvent DTO
export class UpdateEventDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsMongoId() venue?: string;
  @IsOptional()
  @ValidateNested()
  @Type(() => CustomVenueDto)
  customVenue?: CustomVenueDto;
  @IsOptional() @IsMongoId() eventType?: string;
  @IsOptional() @IsString() eventImage?: string;
  @IsOptional() @IsString() coverImage?: string;
  @IsOptional() @IsString() nameOrganization?: string;
  @IsOptional() @IsString() logoOrganization?: string;
  @IsOptional() @IsString() descriptionOrganization?: string;
  @IsOptional() @IsDate() @Type(() => Date) startTime?: Date;
  @IsOptional() @IsDate() @Type(() => Date) endTime?: Date;
  @IsOptional() @IsDate() @Type(() => Date) ticketSaleStartDate?: Date;
  @IsOptional() @IsDate() @Type(() => Date) ticketSaleEndDate?: Date;
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => TicketTypeDto)
  ticketTypes?: TicketTypeDto[];

  @IsOptional() @IsMongoId() organizerId?: string;
  @IsOptional() @IsString() draftTitle?: string;
}
