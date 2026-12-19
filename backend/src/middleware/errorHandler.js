import { ApiError } from "../utils/ApiError.js";
import { isProduction } from "../config/env.js";

export function notFoundHandler(req, _res, next) {
  next(
    new ApiError(
      404,
      `Route not found: ${req.method} ${req.originalUrl}`,
      "ROUTE_NOT_FOUND"
    )
  );
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || (statusCode === 500 ? "INTERNAL_SERVER_ERROR" : "API_ERROR");

  if (!isProduction && statusCode >= 500) {
    console.error("[MediQueue Error]", err);
  }

  const payload = {
    success: false,
    error: {
      code,
      message:
        statusCode === 500 && isProduction
          ? "Something went wrong. Please try again later."
          : err.message || "Unexpected error",
    },
  };

  if (err.details) {
    payload.error.details = err.details;
  }

  res.status(statusCode).json(payload);
}
