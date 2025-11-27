import { IsString, MaxLength } from "class-validator";

export class CreateFeedbackDto {
  @IsString({ message: "Event ID must be a string" })
  eventId!: string;

  @IsString({ message: "Comment must be a string" })
  @MaxLength(2000, { message: "Comment must not exceed 2000 characters" })
  comment!: string;

}
