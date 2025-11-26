import { IsEmail, IsNotEmpty, IsString, Length } from "class-validator";

export class SendOtpDto {
  @IsEmail()
  email!: string;
}

export class VerifyOtpDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Length(4, 6)
  otp!: string;
}

export class ResetPasswordDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  resetToken!: string;

  @IsString()
  @Length(8, 64)
  newPassword!: string;
}




