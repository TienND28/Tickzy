import { IsString, IsNotEmpty, IsOptional, IsUrl } from "class-validator";

export class CreateOrganizationDto {
  @IsString()
  @IsNotEmpty({ message: "Organization name is required" })
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsUrl({}, { message: "Logo must be a valid URL" })
  logo!: string;
}

export class UpdateOrganizationDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUrl({}, { message: "Logo must be a valid URL" })
  logo?: string;
}
