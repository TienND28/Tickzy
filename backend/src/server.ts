import "reflect-metadata";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { connectDB } from "./configs/db";
import { ENV } from "./configs/env";
import authRouter from "./routes/auth.route";
// import "./jobs/sessionCleanup.job";
// import "./jobs/loginLogCleanup.job";

const app = express();

app.use(helmet());
app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true }));

app.use("/api/auth", authRouter);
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
