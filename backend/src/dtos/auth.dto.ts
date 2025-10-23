import {
  IsString,
  IsNotEmpty,
  MinLength,
  Matches,
  IsOptional,
  IsEmail,
} from "class-validator";

export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: "Email is required" })
  @Matches(/^([^@\s]+@[^@\s]+\.[^@\s]+)$/, {
    message: "Invalid email format",
  })
  email!: string;

  @IsString()
  @MinLength(6, { message: "Password must be at least 6 characters long" })
  password!: string;
}

export class RegisterDto {
  @IsString()
  @IsNotEmpty({ message: "Full name is required" })
  fullName!: string;

  @IsEmail({}, { message: "Invalid email format" })
  @IsNotEmpty({ message: "Email is required" })
  email!: string;

  @IsString()
  @MinLength(6, { message: "Password must be at least 6 characters long" })
  password!: string;
}
