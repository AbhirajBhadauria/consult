import type { ErrorRequestHandler } from "express";
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error?.status === 400 ? 400 : error?.status === 413 ? 413 : 500;
  res.status(status).json({ message: status === 500 ? "Internal server error" : "Invalid request body" });
};
