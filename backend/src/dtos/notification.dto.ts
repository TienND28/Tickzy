import { IsMongoId, IsString, IsOptional } from "class-validator";

export class CreateNotificationDto {
  @IsString()
  title!: string;

  @IsString()
  content!: string;

  @IsMongoId({ message: "Invalid notification type ID" })
  type!: string;

  @IsMongoId({ message: "Invalid notification target ID" })
  target!: string;

  @IsOptional()
  @IsString()
  image?: string;
}

export class UpdateNotificationDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsMongoId({ message: "Invalid notification type ID" })
  type?: string;

  @IsOptional()
  @IsMongoId({ message: "Invalid notification target ID" })
  target?: string;
}
