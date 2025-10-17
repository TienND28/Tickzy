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
};
