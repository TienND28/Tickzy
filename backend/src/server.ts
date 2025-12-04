import "reflect-metadata";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { createServer } from "http";
import { connectDB } from "./configs/db";
import { ENV } from "./configs/env";
import { initSocketIO } from "./configs/socket";
import { initRevenueSettlementCron } from "./jobs/revenue-settlement.cron";
import { initEventReminderCron } from "./jobs/event-reminder.cron";


// Routers
import authRouter from "./routes/auth.route";
import adminUserRoutes from "./routes/admin/admin.user.route";
import adminOrganizationRoutes from "./routes/admin/admin.organization.route";
import adminEventRoutes from "./routes/admin/admin.event.route";
import adminEventTypeRoutes from "./routes/admin/admin.eventType.route";
import userProfileRoutes from "./routes/user/user.profile.route";
import organizationRoutes from "./routes/organizer/organization.route";
import venueRoutes from "./routes/venue.routes";
import eventTypeRouter from "./routes/eventType.route";
import eventRouter from "./routes/event.route";
import provinceRoutes from "./routes/location/province.route";
import districtRoutes from "./routes/location/district.route";
import wardRoutes from "./routes/location/ward.route";
import emailRouter from "./routes/email.route";
import chatRouter from "./routes/chat.routes";
import sessionRouter from "./routes/session.route";
import walletRoutes from "./routes/user/wallet.route";
import { payosWebhookRoutes } from "./routes/payos.routes";
import notificationRoutes from "./routes/notification.route";
import feedbackRoutes from "./routes/feedback.route";
import orderRoutes from "./routes/order.route";
import adminWalletRoutes from "./routes/admin.wallet.routes";
import adminRevenueRoutes from "./routes/admin.revenue.routes";
import organizerRevenueRoutes from "./routes/organizer/organizer.revenue.routes";


const app = express();
const httpServer = createServer(app);

// Initialize Socket.IO
initSocketIO(httpServer);

app.use(helmet());
app.use(cookieParser());
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true }));

// PayOS webhook MUST come BEFORE express.json() - needs raw body
app.use("/api/payos", payosWebhookRoutes);

// === MIDDLEWARE TOÀN CỤC ===
app.use(express.json());
// Parse FormData với nested objects (cần đặt trước express.json để parse multipart/form-data)
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// === RATE LIMITER ===
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: {
    error: "Too many authentication attempts, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/auth", authLimiter, authRouter);
app.use("/api/email", emailRouter);
app.use("/api/chat", chatRouter);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin/organizations", adminOrganizationRoutes);
app.use("/api/admin/events", adminEventRoutes);
app.use("/api/admin/event-types", adminEventTypeRoutes);
app.use("/api/organizer/organizations", organizationRoutes);
app.use("/api/user", userProfileRoutes);
app.use("/api/venues", venueRoutes);
app.use("/api/provinces", provinceRoutes);
app.use("/api/districts", districtRoutes);
app.use("/api/wards", wardRoutes);
app.use("/api/event-types", eventTypeRouter);
app.use("/api/events", eventRouter);
app.use("/api/user", walletRoutes);
app.use("/api/sessions", sessionRouter);
app.use("/api/notifications", notificationRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/order", orderRoutes);
app.use("/api/admin/wallet", adminWalletRoutes);
app.use("/api/admin/revenue", adminRevenueRoutes);
app.use("/api/organizer/revenue", organizerRevenueRoutes);


app.get("/", (_req, res) => {
  res.json({ message: "Event Management System API is running" });
});

const PORT = ENV.PORT || 8000;

connectDB()
  .then(() => {
    httpServer.listen(PORT, () => {
      console.log("Server running on port:" + PORT);
      console.log("Environment:", ENV.NODE_ENV);
      console.log("Client URL:", ENV.CLIENT_URL);
      console.log("Google Redirect URI:", ENV.GOOGLE_REDIRECT_URI);

      // Initialize cron jobs
      initRevenueSettlementCron();
      initEventReminderCron();
    });
  })
  .catch((error) => {
    console.error("Failed to connect to database:", error);
    process.exit(1);
  });

