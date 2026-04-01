import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, redisMock, compareMock, hashMock } = vi.hoisted(() => ({
  prismaMock: {
    user: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },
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
    ping: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
  },
  hashMock: vi.fn(),
  compareMock: vi.fn(),
}));

vi.mock("../src/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("../src/lib/redis", () => ({ redis: redisMock }));
vi.mock("bcryptjs", () => ({
  default: {
    hash: hashMock,
    compare: compareMock,
  },
}));

import { app } from "../src/app";

describe("Auth routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("POST /api/v1/auth/register creates user and starts session", async () => {
    const agent = request.agent(app);
    const createdUser = { id: 1, account: "demo", createdAt: new Date() };
    hashMock.mockResolvedValueOnce("hashed-password");
    prismaMock.user.create.mockResolvedValueOnce(createdUser);
    prismaMock.user.findUnique.mockResolvedValueOnce(createdUser);

    const registerRes = await agent
      .post("/api/v1/auth/register")
      .send({ account: "demo", password: "secret12" });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.data.account).toBe("demo");

    const meRes = await agent.get("/api/v1/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.account).toBe("demo");
  });

  it("POST /api/v1/auth/login rejects invalid credentials", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null);

    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ account: "wrong", password: "secret12" });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid credentials");
  });

  it("POST /api/v1/auth/login sets session and GET /me returns user", async () => {
    const agent = request.agent(app);
    const dbUser = { id: 3, account: "john", passwordHash: "hash" };
    prismaMock.user.findUnique.mockResolvedValueOnce(dbUser);
    compareMock.mockResolvedValueOnce(true);
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 3,
      account: "john",
      createdAt: new Date(),
    });

    const loginRes = await agent
      .post("/api/v1/auth/login")
      .send({ account: "john", password: "secret12" });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.account).toBe("john");

    const meRes = await agent.get("/api/v1/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.account).toBe("john");
  });

  it("GET /api/v1/todos returns 401 when not logged in", async () => {
    const response = await request(app).get("/api/v1/todos");
    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Unauthorized");
  });
});
