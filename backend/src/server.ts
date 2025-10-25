import "reflect-metadata";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { connectDB } from "./configs/db";
import { ENV } from "./configs/env";
import authRouter from "./routes/auth.route";
import adminEventTypeRoutes from "./routes/admin/admin.eventType.route";
import eventTypeRoutes from "./routes/event-types.route.ts";
// import "./jobs/sessionCleanup.job";
// import "./jobs/loginLogCleanup.job";

const app = express();

app.use(helmet());
app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true }));

// Rate limiting for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  message: { error: "Too many authentication attempts, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/auth", authRouter);
app.use("/api/admin/event-types", adminEventTypeRoutes);
app.use("/api/event-types", eventTypeRoutes);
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
