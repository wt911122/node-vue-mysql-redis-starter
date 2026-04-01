import Redis from "ioredis";
import { config } from "../config";

export const redis = new Redis(config.redisUrl);

redis.on("error", (error) => {
  console.error("Redis error:", error.message);
});
