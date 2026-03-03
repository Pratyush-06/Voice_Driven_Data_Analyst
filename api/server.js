import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import queryRoutes from "./routes/query.routes.js";
import voiceRoutes from "./routes/voice.routes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.join(__dirname, "../frontend"))); // Serve frontend

app.use("/api", queryRoutes);
app.use("/api", voiceRoutes);

app.get("/", (req, res) => {
  res.send("Server running");
});

if (process.env.NODE_ENV !== "production") {
  app.listen(3000, () => {
    console.log("Server running on port 3000");
  });
}

export default app;
