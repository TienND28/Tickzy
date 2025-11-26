import {
  IsNumber,
  IsOptional,
  IsString,
  IsMongoId,
  Min,
} from "class-validator";
import { Type } from "class-transformer";

export class DepositDto {
  @IsNumber({}, { message: "Amount must be a number" })
  @Type(() => Number)
  @Min(1, { message: "Amount must be greater than 0" })
  amount!: number;

  @IsOptional()
  @IsString()
  description?: string;
}

export class PaymentDto {
  @IsNumber({}, { message: "Amount must be a number" })
  @Type(() => Number)
  @Min(1, { message: "Amount must be greater than 0" })
  amount!: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsMongoId()
  eventId?: string;
}
