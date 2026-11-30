import { NextFunction, Request, Response } from "express";
import AppError from "../utils/appError";

interface ErrorDataBody {
  message?: string;
  statusCode?: number;
  code?: string;
  name?: string;
  body?: unknown;
}

const globalErrorHandler = async (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let isOperational = false;

  const errorMetaBody = (
    typeof err === "object" && err !== null ? err : {}
  ) as ErrorDataBody;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    isOperational = err.isOperational;
  } else if (err instanceof SyntaxError && "body" in errorMetaBody) {
    statusCode = 400;
    message = "Validation failure";
    isOperational = true;
  } else if (errorMetaBody.code === "23505") {
    statusCode = 409;
    message = "A record with unique value already exists";
    isOperational = true;
  } else if (errorMetaBody.code === "22P02") {
    statusCode = 400;
    message = "Invalid Input syntax";
    isOperational = true;
  } else if (errorMetaBody.code === "23503") {
    statusCode = 400;
    message = "Referenced record does not exist";
    isOperational = true;
  } else if (errorMetaBody.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid Authentication Token";
    isOperational = true;
  } else if (errorMetaBody.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication Token has Expired";
    isOperational = true;
  } else if (err instanceof Error) {
    message = err.message || message;
    isOperational = false;
  }

  if (err instanceof Error) console.error(err.stack);

  console.error("[GlobalErrorHandler]", err);

  return res.status(statusCode).json({
    success: false,
    message: !isOperational ? "Internal Server Error" : message,
  });
};

export default globalErrorHandler;
