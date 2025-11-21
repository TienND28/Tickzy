import "reflect-metadata";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { connectDB } from "./configs/db";
import { ENV } from "./configs/env";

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
import walletRoutes from "./routes/user/wallet.route";
import { payosRoutes } from "./routes/payos.routes";
import { payOSWebhook } from "./controllers/payment/payos.controller";

const app = express();

app.use(helmet());
app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true }));

app.post(
  ENV.PAYOS_WEBHOOK_PATH || "/api/payos/webhook", // Lấy path từ file .env
  express.raw({ type: "*/*" }),   // Giữ raw body
  (req, _res, next) => {          // Lưu raw body vào req.rawBody
    if (Buffer.isBuffer((req as any).body)) {
      (req as any).rawBody = (req as any).body.toString("utf8");
    } else if (typeof (req as any).body === "string") {
      (req as any).rawBody = (req as any).body;
    } else {
      (req as any).rawBody = "";
    }
    next();
  },
  payOSWebhook // Gọi thẳng controller xử lý
);

app.use(express.json());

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
app.use("/api/payos", payosRoutes);

app.get("/", (req, res) => {
  res.send("Event Management System API is running");
});

const PORT = ENV.PORT || 8000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log("Server running on port:" + PORT);
      console.log("Environment:", ENV.NODE_ENV);
      console.log("Client URL:", ENV.CLIENT_URL);
      console.log("Google Redirect URI:", ENV.GOOGLE_REDIRECT_URI);
    });
  })
  .catch((error) => {
    console.error("Failed to connect to database:", error);
    process.exit(1);
  });
