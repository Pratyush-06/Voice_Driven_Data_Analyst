import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import queryRoutes from "./routes/query.routes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api", queryRoutes);

app.get("/", (req, res) => {
  res.send("Server running");
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
