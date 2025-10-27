import "dotenv/config";

function required(key: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

export const ENV = {
  PORT: parseInt(process.env.PORT || "3000"),
  MONGO_URI: required("MONGO_URI", process.env.MONGO_URI),
  NODE_ENV: process.env.NODE_ENV || "development",
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173",
  JWT_SECRET: required("JWT_SECRET", process.env.JWT_SECRET),

  GOOGLE_CLIENT_ID: required("GOOGLE_CLIENT_ID", process.env.GOOGLE_CLIENT_ID),
  GOOGLE_CLIENT_SECRET: required(
    "GOOGLE_CLIENT_SECRET",
    process.env.GOOGLE_CLIENT_SECRET
  ),
  GOOGLE_REDIRECT_URI: required(
    "GOOGLE_REDIRECT_URI",
    process.env.GOOGLE_REDIRECT_URI
  ),
  SERVER_URL: process.env.SERVER_URL || "http://localhost:3000",

  CLOUDINARY_CLOUD_NAME: required(
    "CLOUDINARY_CLOUD_NAME",
    process.env.CLOUDINARY_CLOUD_NAME
  ),
  CLOUDINARY_API_KEY: required(
    "CLOUDINARY_API_KEY",
    process.env.CLOUDINARY_API_KEY
  ),
  CLOUDINARY_API_SECRET: required(
    "CLOUDINARY_API_SECRET",
    process.env.CLOUDINARY_API_SECRET
  ),
};
