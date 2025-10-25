import { IsString, IsOptional, IsNotEmpty } from "class-validator";

export class CreateEventTypeDto {
  @IsString()
  @IsNotEmpty({ message: "Name is required" })
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateEventTypeDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: "Name cannot be empty" })
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  // isActive handled by deactivate endpoint; allow update if needed
  isActive?: boolean;
}
