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

function todoDetailKey(id: number) {
  return `todo:detail:${id}`;
}

const todoListKey = "todo:list:all";

todosRouter.get("/", async (_req, res, next) => {
  try {
    const cached = await redis.get(todoListKey);
    if (cached) {
      return res.json({ data: JSON.parse(cached), source: "cache" });
    }

    const todos = await prisma.todo.findMany({ orderBy: { createdAt: "desc" } });
    await redis.set(todoListKey, JSON.stringify(todos), "EX", config.cacheTtlSeconds);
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

    const key = todoDetailKey(id);
    const cached = await redis.get(key);
    if (cached) {
      return res.json({ data: JSON.parse(cached), source: "cache" });
    }

    const todo = await prisma.todo.findUnique({ where: { id } });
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
    const body = todoCreateSchema.parse(req.body);
    const todo = await prisma.todo.create({ data: body });
    await redis.del(todoListKey);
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

    const body = todoUpdateSchema.parse(req.body);
    const todo = await prisma.todo.update({ where: { id }, data: body });
    await redis.del(todoListKey, todoDetailKey(id));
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

    await prisma.todo.delete({ where: { id } });
    await redis.del(todoListKey, todoDetailKey(id));
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export { todosRouter };
