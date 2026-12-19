import { env } from "./env.js";

export const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser tools (Postman, curl) with no Origin header
    if (!origin) return callback(null, true);
    if (env.clientOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
