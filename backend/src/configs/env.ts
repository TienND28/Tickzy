import "dotenv/config";

function required(key: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

const EMAIL_ENABLED = process.env.EMAIL_ENABLED === "true";

export const ENV = {
  // ===== Core server =====
  PORT: parseInt(process.env.PORT || "8000"),
  MONGO_URI: required("MONGO_URI", process.env.MONGO_URI),
  NODE_ENV: process.env.NODE_ENV || "development",
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",
  PUBLIC_CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",
  API_URL: process.env.API_URL || "http://localhost:8000",
  JWT_SECRET: required("JWT_SECRET", process.env.JWT_SECRET),

  // ===== Google OAuth =====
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

  // ===== Cloudinary =====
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

  // ===== Email/Nodemailer =====
  EMAIL_ENABLED,
  SMTP_HOST: EMAIL_ENABLED ? required("SMTP_HOST", process.env.SMTP_HOST) : "",
  SMTP_PORT: EMAIL_ENABLED ? parseInt(process.env.SMTP_PORT || "465") : 465,
  SMTP_SECURE: EMAIL_ENABLED ? process.env.SNTP_SECURE === "true" : true, // giữ nguyên logic cũ
  SMTP_USER: EMAIL_ENABLED ? required("SMTP_USER", process.env.SMTP_USER) : "",
  SMTP_PASS: EMAIL_ENABLED ? required("SMTP_PASS", process.env.SMTP_PASS) : "",
  EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME || "EventHub",

  // ===== (NEW) payOS – optional, KHÔNG bắt buộc nếu bạn chưa cấu hình =====
  // Giữ mặc định rỗng để không phá môi trường dev cũ.
  PAYOS_CLIENT_ID: process.env.PAYOS_CLIENT_ID || "",
  PAYOS_API_KEY: process.env.PAYOS_API_KEY || "",
  PAYOS_CHECKSUM_KEY: process.env.PAYOS_CHECKSUM_KEY || "",
  PAYOS_RETURN_URL: process.env.PAYOS_RETURN_URL || "",
  PAYOS_CANCEL_URL: process.env.PAYOS_CANCEL_URL || "",

  // === THÊM DÒNG NÀY ĐỂ FIX LỖI TYPESCRIPT ===
  PAYOS_WEBHOOK_PATH: process.env.PAYOS_WEBHOOK_PATH || "/api/payos/webhook", // Thêm giá trị mặc định cho an toàn

  // ===== (NEW) Chính sách thanh toán – optional =====
  CURRENCY: process.env.CURRENCY || "VND",
  PLATFORM_FEE_RATE: parseFloat(process.env.PLATFORM_FEE_RATE || "0.10"),
  LISTING_FEE: parseInt(process.env.LISTING_FEE || "0"),
};