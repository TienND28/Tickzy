import "reflect-metadata";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectDB } from "./configs/db";
import { ENV } from "./configs/env";
import authRoutes from "./routers/auth.route";
// import "./jobs/sessionCleanup.job";
// import "./jobs/loginLogCleanup.job";

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: ENV.CLIENT_URL,
    credentials: true,
  })
);

app.use("/api/auth", authRoutes);

const PORT = ENV.PORT || 3000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log("Server running on port:" + PORT);
    });
  })
  .catch((error) => {
    console.error("Failed to connect to database:", error);
    process.exit(1);
  });
