import express from "express";
import cors from "cors";
import { connectDB } from "./configs/db";
import { ENV } from "./configs/env";
import authRouter from "./routes/auth.route";

const app = express();

app.use(express.json());
app.use(cors({ origin: ENV.CLIENT_URL }));

app.use("/api/auth", authRouter);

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
