import { IsMongoId, IsOptional, IsString } from "class-validator";

export class IdDto {
  @IsMongoId({ message: "Invalid ID" })
  id!: string;
}