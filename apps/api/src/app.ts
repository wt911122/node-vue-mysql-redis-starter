import cors from "cors";
import express from "express";
import morgan from "morgan";
import { errorHandler } from "./middlewares/errorHandler";
import { healthRouter } from "./routes/health";
import { todosRouter } from "./routes/todos";

export const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/", (_req, res) => {
  res.json({ message: "API is running" });
});

app.use("/health", healthRouter);
app.use("/api/v1/todos", todosRouter);

app.use(errorHandler);
