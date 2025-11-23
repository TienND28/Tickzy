import { IsEnum, IsMongoId, IsOptional } from "class-validator";
import type { OrgRole, MembershipStatus } from "../models/membership.model";

export class CreateMembershipDto {
  @IsMongoId()
  organization!: string;

  @IsMongoId()
  user!: string;

  @IsOptional()
  @IsEnum(["owner", "manager", "readonly"])
  role?: OrgRole;

  @IsOptional()
  @IsEnum(["pending", "active", "rejected", "removed"])
  status?: MembershipStatus;
}

export class UpdateMembershipDto {
  @IsOptional()
  @IsEnum(["owner", "manager", "readonly"])
  role?: OrgRole;
}