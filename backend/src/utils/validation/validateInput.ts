import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

export const validateInput = async <T extends object>(
  dtoClass: new () => T,
  inputData: any
): Promise<{ data: T }> => {
  const input = plainToInstance(dtoClass, inputData);
  const errors = await validate(input, { whitelist: true });

  if (errors.length > 0) {
    const details = errors.map((err) => ({
      field: err.property,
      messages: Object.values(err.constraints || {}),
    }));
    const message = "Validation failed";
    const err = new Error(message);
    (err as any).details = details;
    throw err;
  }

  return { data: input };
};
