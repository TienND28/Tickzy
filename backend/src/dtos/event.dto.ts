import { IsDefined } from "class-validator";
import {
  IsString,
  IsOptional,
  IsDate,
  ValidateNested,
  IsMongoId,
  IsArray,
  ArrayNotEmpty,
  IsNumber,
} from "class-validator";
import { Type } from "class-transformer";

// TicketType DTO
class TicketTypeDto {
  @IsString() name!: string;
  @IsNumber() price!: number;
  @IsNumber() quantity!: number;
}

// CustomVenue DTO
class CustomVenueDto {
  @IsString() country!: string;
  @IsString() province!: string;
  @IsString() district!: string;
  @IsString() ward!: string;
  @IsString() street!: string;
  @IsOptional() @IsString() mapUrl?: string;

  @IsOptional() @IsNumber() lat?: number;
  @IsOptional() @IsNumber() lng?: number;
}

// Organizer DTO
class OrganizerDto {
  @IsString() name!: string;
  @IsString() logo!: string;
  @IsOptional() @IsString() description?: string;
}
export class CreateEventDto {
  @IsString() name!: string;
  @IsOptional() @IsString() description?: string;

  @IsOptional() @IsMongoId() venue?: string;
  @IsOptional()
  @ValidateNested()
  @Type(() => CustomVenueDto)
  customVenue?: CustomVenueDto;

  @IsMongoId() eventType!: string;
  @IsOptional() @IsString() eventImage?: string;
  @IsString() coverImage!: string;

  @ValidateNested()
  @Type(() => OrganizerDto)
  organizer!: OrganizerDto;

  @IsDate()
  @Type(() => Date)
  startTime!: Date;

  @IsDate()
  @Type(() => Date)
  endTime!: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  saleStartTime?: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  saleEndTime?: Date;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => TicketTypeDto)
  ticketTypes!: TicketTypeDto[];

  @IsOptional() @IsMongoId() organizerId?: string;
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
  @IsOptional()
  @ValidateNested()
  @Type(() => OrganizerDto)
  organizer?: OrganizerDto;
  @IsOptional() @IsDate() @Type(() => Date) startTime?: Date;
  @IsOptional() @IsDate() @Type(() => Date) endTime?: Date;
  @IsOptional() @IsDate() @Type(() => Date) saleStartTime?: Date;
  @IsOptional() @IsDate() @Type(() => Date) saleEndTime?: Date;
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => TicketTypeDto)
  ticketTypes?: TicketTypeDto[];

  @IsOptional() @IsMongoId() organizerId?: string;
}
