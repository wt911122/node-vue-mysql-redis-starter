import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, redisMock } = vi.hoisted(() => ({
  prismaMock: {
    todo: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    $queryRaw: vi.fn(),
  },
  redisMock: {
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
    ping: vi.fn(),
  },
}));

vi.mock("../src/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("../src/lib/redis", () => ({ redis: redisMock }));

import { app } from "../src/app";

describe("Todo routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/v1/todos returns cache result when present", async () => {
    const cached = [{ id: 1, title: "cached", completed: false }];
    redisMock.get.mockResolvedValueOnce(JSON.stringify(cached));

    const response = await request(app).get("/api/v1/todos");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: cached, source: "cache" });
    expect(prismaMock.todo.findMany).not.toHaveBeenCalled();
  });

  it("GET /api/v1/todos returns db result and caches it", async () => {
    const todos = [{ id: 2, title: "db", completed: true }];
    redisMock.get.mockResolvedValueOnce(null);
    prismaMock.todo.findMany.mockResolvedValueOnce(todos);

    const response = await request(app).get("/api/v1/todos");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: todos, source: "db" });
    expect(redisMock.set).toHaveBeenCalled();
  });

  it("GET /api/v1/todos/:id returns 400 for invalid id", async () => {
    const response = await request(app).get("/api/v1/todos/not-a-number");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid id");
  });

  it("GET /api/v1/todos/:id returns 404 when missing", async () => {
    redisMock.get.mockResolvedValueOnce(null);
    prismaMock.todo.findUnique.mockResolvedValueOnce(null);

    const response = await request(app).get("/api/v1/todos/99");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Todo not found");
  });

  it("POST /api/v1/todos creates todo and clears list cache", async () => {
    const created = { id: 3, title: "new", completed: false };
    prismaMock.todo.create.mockResolvedValueOnce(created);

    const response = await request(app).post("/api/v1/todos").send({ title: "new" });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: created });
    expect(redisMock.del).toHaveBeenCalledWith("todo:list:all");
  });

  it("POST /api/v1/todos returns 400 for empty title", async () => {
    const response = await request(app).post("/api/v1/todos").send({ title: "" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
  });

  it("PUT /api/v1/todos/:id updates todo and clears related cache", async () => {
    const updated = { id: 4, title: "updated", completed: true };
    prismaMock.todo.update.mockResolvedValueOnce(updated);

    const response = await request(app)
      .put("/api/v1/todos/4")
      .send({ title: "updated", completed: true });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: updated });
    expect(redisMock.del).toHaveBeenCalledWith("todo:list:all", "todo:detail:4");
  });

  it("DELETE /api/v1/todos/:id returns 204 and clears cache", async () => {
    prismaMock.todo.delete.mockResolvedValueOnce({ id: 5 });

    const response = await request(app).delete("/api/v1/todos/5");

    expect(response.status).toBe(204);
    expect(redisMock.del).toHaveBeenCalledWith("todo:list:all", "todo:detail:5");
  });
});
