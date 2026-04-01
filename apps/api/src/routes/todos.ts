import { Router } from "express";
import { z } from "zod";
import { config } from "../config";
import { prisma } from "../lib/prisma";
import { redis } from "../lib/redis";

const todosRouter = Router();

const todoCreateSchema = z.object({
  title: z.string().min(1).max(200),
  completed: z.boolean().optional(),
});

const todoUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  completed: z.boolean().optional(),
});

function userTodoListKey(userId: number) {
  return `todo:list:user:${userId}`;
}

function userTodoDetailKey(userId: number, id: number) {
  return `todo:detail:user:${userId}:${id}`;
}

todosRouter.get("/", async (req, res, next) => {
  try {
    const userId = req.session.userId!;
    const listKey = userTodoListKey(userId);
    const cached = await redis.get(listKey);
    if (cached) {
      return res.json({ data: JSON.parse(cached), source: "cache" });
    }

    const todos = await prisma.todo.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    await redis.set(listKey, JSON.stringify(todos), "EX", config.cacheTtlSeconds);
    return res.json({ data: todos, source: "db" });
  } catch (error) {
    return next(error);
  }
});

todosRouter.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const userId = req.session.userId!;
    const key = userTodoDetailKey(userId, id);
    const cached = await redis.get(key);
    if (cached) {
      return res.json({ data: JSON.parse(cached), source: "cache" });
    }

    const todo = await prisma.todo.findFirst({ where: { id, userId } });
    if (!todo) {
      return res.status(404).json({ message: "Todo not found" });
    }

    await redis.set(key, JSON.stringify(todo), "EX", config.cacheTtlSeconds);
    return res.json({ data: todo, source: "db" });
  } catch (error) {
    return next(error);
  }
});

todosRouter.post("/", async (req, res, next) => {
  try {
    const userId = req.session.userId!;
    const body = todoCreateSchema.parse(req.body);
    const todo = await prisma.todo.create({ data: { ...body, userId } });
    await redis.del(userTodoListKey(userId));
    return res.status(201).json({ data: todo });
  } catch (error) {
    return next(error);
  }
});

todosRouter.put("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const userId = req.session.userId!;
    const body = todoUpdateSchema.parse(req.body);
    const existing = await prisma.todo.findFirst({ where: { id, userId } });
    if (!existing) {
      return res.status(404).json({ message: "Todo not found" });
    }
    const todo = await prisma.todo.update({ where: { id }, data: body });
    await redis.del(userTodoListKey(userId), userTodoDetailKey(userId, id));
    return res.json({ data: todo });
  } catch (error) {
    return next(error);
  }
});

todosRouter.delete("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const userId = req.session.userId!;
    const existing = await prisma.todo.findFirst({ where: { id, userId } });
    if (!existing) {
      return res.status(404).json({ message: "Todo not found" });
    }
    await prisma.todo.delete({ where: { id } });
    await redis.del(userTodoListKey(userId), userTodoDetailKey(userId, id));
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export { todosRouter };
