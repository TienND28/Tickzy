import type { Request, Response, NextFunction } from "express";

export const forceQueryStatusActive = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  req.query.status = "active";
  next();
};