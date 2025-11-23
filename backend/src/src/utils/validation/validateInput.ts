import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import type { Request } from "express";

export const validateInput = async <T extends object>(
  dtoClass: new () => T,
  req: Request
): Promise<{ data: T }> => {
  const input = plainToInstance(dtoClass, req.body);
  const errors = await validate(input, { whitelist: true });

  if (errors.length > 0) {
    const details = errors.flatMap((err) => Object.values(err.constraints || {}));
    const message = "Validation failed";

    const err = new Error(message);
    (err as any).details = details;
    throw err;
  }

  return { data: input };
};