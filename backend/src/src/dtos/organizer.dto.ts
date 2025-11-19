import { IsString, Length, IsOptional, IsUrl } from "class-validator";

export class CreateOrganizerDto {
  @IsString()
  @Length(2, 100)
  name!: string;

  @IsString()
  @IsUrl({}, { message: "Logo must be a valid URL" })
  logo!: string; // 275x275

  @IsOptional()
  @IsString()
  @Length(0, 300)
  description?: string;
}

export class UpdateOrganizerDto extends CreateOrganizerDto {}
