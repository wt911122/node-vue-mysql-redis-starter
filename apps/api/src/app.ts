import cors from "cors";
import express from "express";
import session from "express-session";
import morgan from "morgan";
import { RedisStore } from "connect-redis";
import { createClient } from "redis";
import { config } from "./config";
import { errorHandler } from "./middlewares/errorHandler";
import { requireAuth } from "./middlewares/requireAuth";
import { authRouter } from "./routes/auth";
import { healthRouter } from "./routes/health";
import { todosRouter } from "./routes/todos";

export const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.use(express.json());
app.use(morgan("dev"));

let redisStore: RedisStore | undefined;
if (process.env.NODE_ENV !== "test") {
  const sessionRedisClient = createClient({ url: config.redisUrl });
  sessionRedisClient.connect().catch((error) => {
    console.error("Session Redis connection error:", error);
  });
  redisStore = new RedisStore({
    client: sessionRedisClient,
    prefix: "sess:",
  });
}

app.use(
  session({
    name: "sid",
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: config.sessionTtlSeconds * 1000,
      sameSite: "lax",
    },
    store: redisStore,
  }),
);

app.get("/", (_req, res) => {
  res.json({ message: "API is running" });
});

app.use("/health", healthRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/todos", requireAuth, todosRouter);

app.use(errorHandler);
