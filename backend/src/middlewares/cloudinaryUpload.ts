import type { Request, Response, NextFunction } from "express";
import { upload, uploadToCloudinary } from "../utils/uploadCloudinary";

export function cloudinaryUpload(
  fields: { name: string; maxCount: number }[],
  folder: string
) {
  const multerMiddleware = upload.fields(fields);

  return async (req: Request, res: Response, next: NextFunction) => {
    multerMiddleware(req, res, async (err: any) => {
      if (err)
        return res.status(400).json({ status: false, message: err.message });

      try {
        if (req.files) {
          const files = req.files as { [key: string]: Express.Multer.File[] };

          for (const field of fields) {
            if (files[field.name]?.[0]) {
              const url = await uploadToCloudinary(
                files[field.name][0].buffer,
                folder
              );
              req.body[field.name] = url;
            }
          }
        }

        next();
      } catch (error: any) {
        return res
          .status(500)
          .json({
            status: false,
            message: "Upload failed",
            details: error.message,
          });
      }
    });
  };
}
