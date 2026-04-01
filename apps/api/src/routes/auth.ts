import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { config } from "../config";
import { prisma } from "../lib/prisma";

const authRouter = Router();

const authSchema = z.object({
  account: z.string().min(3).max(50),
  password: z.string().min(6).max(100),
});

authRouter.post("/register", async (req, res, next) => {
  try {
    const body = authSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(body.password, config.bcryptSaltRounds);
    const user = await prisma.user.create({
      data: {
        account: body.account,
        passwordHash,
      },
      select: {
        id: true,
        account: true,
        createdAt: true,
      },
    });
    req.session.userId = user.id;
    return res.status(201).json({ data: user });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = authSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { account: body.account } });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const matched = await bcrypt.compare(body.password, user.passwordHash);
    if (!matched) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    req.session.userId = user.id;
    return res.json({
      data: {
        id: user.id,
        account: user.account,
      },
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/logout", async (req, res, next) => {
  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }
    res.clearCookie("sid");
    return res.status(204).send();
  });
});

authRouter.get("/me", async (req, res, next) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.session.userId },
      select: { id: true, account: true, createdAt: true },
    });
    if (!user) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: "Unauthorized" });
    }

    return res.json({ data: user });
  } catch (error) {
    return next(error);
  }
});

export { authRouter };
