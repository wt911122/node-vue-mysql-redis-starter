import { Router } from "express";
import { prisma } from "../lib/prisma";
import { redis } from "../lib/redis";

const healthRouter = Router();

healthRouter.get("/", async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await redis.ping();
    res.json({
      status: "ok",
      mysql: "connected",
      redis: "connected",
    });
  } catch (error) {
    next(error);
  }
});

export { healthRouter };
