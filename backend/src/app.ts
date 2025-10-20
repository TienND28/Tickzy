import express from "express";
import cors from "cors";
import { connectDB } from "./configs/db";
import { ENV } from "./configs/env";
import authRouter from "./routes/auth.route";

const app = express();

app.use(express.json());
app.use(cors({ origin: ENV.CLIENT_URL }));

//Mount router ở đây
app.use("/api/auth", authRouter);

app.get("/", (req, res) => {
  res.send("Server running...");
});

const PORT = ENV.PORT || 3000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Server running on port: ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to connect DB:", err);
    process.exit(1);
  });

export default app;
