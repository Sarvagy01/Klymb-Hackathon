import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (raw) =>
  (raw || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  clientOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "mediqueue_db",
  },
  jwt: {
    secret: process.env.JWT_SECRET || "dev_only_fallback_secret_change_in_env",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },
  googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY || "",
};

export const isProduction = env.nodeEnv === "production";
