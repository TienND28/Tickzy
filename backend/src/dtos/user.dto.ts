import {
  IsOptional,
  IsString,
  Length,
  Matches,
  IsIn,
  IsDateString,
  IsEnum,
} from "class-validator";

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 50, { message: "Name must be between 2 and 50 characters" })
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9]{9,11}$/, {
    message: "Phone number must be 9–11 digits",
  })
  phone?: string;

  @IsOptional()
  @IsString()
  avatar?: string | null;

  @IsOptional()
  @IsIn(["Male", "Female", "Other"], {
    message: "Gender must be 'Male', 'Female', or 'Other'",
  })
  gender?: string;

  @IsOptional()
  @IsDateString({}, { message: "Birthday must be a valid date (YYYY-MM-DD)" })
  birthday?: Date; // ISO format: "2001-04-15"
}

export type UserRole = "admin" | "organizer" | "attendee";

export class UpdateUserRoleDto {
  @IsString()
  @IsEnum(["admin", "organizer", "attendee"], {
    message: "Role must be one of the following: admin, organizer, attendee",
  })
  role!: UserRole;
}
