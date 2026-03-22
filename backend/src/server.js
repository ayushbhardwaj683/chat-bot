import dotenv from "dotenv";
import cors from "cors";
import express from "express";
import { connectDB } from "./db.js";
import chatbotRoutes from "./routes/chatbotRoutes.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 6060;

app.use(
  cors({
    origin: true,
    credentials: false,
  })
);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/chatbot", chatbotRoutes);

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`Standalone AI chatbot backend running on ${port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exit(1);
  });
