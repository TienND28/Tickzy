import cron from "node-cron";
import { Session } from "../models/session.model";
import { LoginLog } from "../models/loginLog.model";
import { AUTH_CONFIG } from "../configs/auth.config";

/**
 * ───────────────────────────────────────────────
 *  SESSION CLEANUP JOB
 * Xóa các phiên đăng nhập đã hết hạn
 * Chạy mỗi 10 phút
 * ───────────────────────────────────────────────
 */
cron.schedule("*/10 * * * *", async () => {
  try {
    const now = new Date();
    const result = await Session.deleteMany({ expiresAt: { $lt: now } });

    if (result.deletedCount > 0) {
      console.log(
        `[Session Cleanup]  Removed ${result.deletedCount} expired session(s) at ${now.toLocaleString()}`
      );
    }
  } catch (err) {
    console.error("[Session Cleanup]  Error:", err);
  }
});

/**
 * ───────────────────────────────────────────────
 *  LOGIN LOG CLEANUP JOB
 * Xóa log đăng nhập cũ theo retention config
 * Chạy mỗi giờ
 * ───────────────────────────────────────────────
 */
cron.schedule("0 * * * *", async () => {
  try {
    const cutoff = new Date(
      Date.now() - AUTH_CONFIG.LOGIN_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000
    );

    const result = await LoginLog.deleteMany({ createdAt: { $lt: cutoff } });

    if (result.deletedCount > 0) {
      console.log(
        `[LoginLog Cleanup] Deleted ${result.deletedCount} old log(s) before ${cutoff.toLocaleString()}`
      );
    }
  } catch (err) {
    console.error("[LoginLog Cleanup] Error:", err);
  }
});

console.log("[Cron Jobs] Session & LoginLog cleanup jobs scheduled successfully.");
