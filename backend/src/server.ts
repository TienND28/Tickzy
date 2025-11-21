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
import userProfileRoutes from "./routes/user/user.profile.route";
import organizationRoutes from "./routes/organizer/organization.route";
import venueRoutes from "./routes/venue.routes";
import eventTypeRouter from "./routes/eventType.route";
import eventRouter from "./routes/event.route";
import walletRoutes from "./routes/user/wallet.route";
import { payosRoutes } from "./routes/payos.routes";

const app = express();

app.use(helmet());
app.use(cookieParser());
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true }));

app.use("/api/payos", payosRoutes);

// === MIDDLEWARE TOÀN CỤC ===
app.use(express.json());

// === RATE LIMITER ===
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { error: "Too many authentication attempts, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/auth", authLimiter, authRouter);

app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin/organizations", adminOrganizationRoutes);
app.use("/api/admin/events", adminEventRoutes);
app.use("/api/organizer/organizations", organizationRoutes);
app.use("/api/user", userProfileRoutes);
app.use("/api/venues", venueRoutes);
app.use("/api/event-types", eventTypeRouter);
app.use("/api/events", eventRouter);
app.use("/api/user", walletRoutes);

app.get("/", (_req, res) => {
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