# 新项目创建提示词（全栈模板）

你是一名资深全栈工程师，请按以下要求从零创建一个可运行、可测试、可持续迭代的 Node 全栈项目。

## 目标
构建一个基于 **Express + Vue + MySQL + Redis** 的 monorepo 项目，具备：
- 基础 CRUD
- 用户登录（Session + DB）
- 用户级数据隔离
- 前端路由鉴权与兜底跳转
- 单元测试与 CI 自动化

## 技术栈约束
- 后端：Node.js + Express + TypeScript + Prisma
- 数据库：MySQL
- 缓存：Redis（cache-aside）
- 会话：express-session + Redis Store
- 前端：Vue 3 + Vite + Vue Router + Tailwind CSS v4 + zod
- 测试：Vitest + Supertest
- CI：GitHub Actions

## 项目结构（必须）
- `apps/api`：后端服务
- `apps/web`：前端应用
- `infra/docker-compose.yml`：MySQL + Redis
- `.github/workflows`：CI 工作流
- `.env.example`：环境变量模板

## 必做能力清单

### 1) 基础工程与基础设施
- 初始化 monorepo 与 workspace 脚本（dev/build/test/infra）
- 提供 Docker Compose 一键启动 MySQL/Redis
- 保证本地冷启动可跑通

### 2) 后端 API
- Express + TS 基础中间件（cors/json/morgan/errorHandler）
- 健康检查路由 `/health`
- Todo CRUD 路由 `/api/v1/todos`
- 使用 Prisma 接入 MySQL（含迁移）
- 使用 Redis 做读取缓存与失效策略

### 3) 认证与会话
- 用户表 `User`（`account` 唯一、`passwordHash`、时间戳）
- auth 路由：
  - `POST /api/v1/auth/register`
  - `POST /api/v1/auth/login`
  - `POST /api/v1/auth/logout`
  - `GET /api/v1/auth/me`
- Session/Cookie 配置：
  - `httpOnly`
  - 合理 `maxAge`
  - CORS 开启 `credentials`
- 对 todo 路由启用鉴权中间件

### 4) 用户级数据隔离（强制）
- `Todo` 必须有 `userId` 外键关联 `User`
- 所有 Todo 查询/写入按当前 `session.userId` 过滤
- 禁止跨用户读取、更新、删除
- Redis key 必须包含用户维度，避免跨用户缓存污染

### 5) 前端能力
- 采用 Vue Router
- 页面拆分到 `src/views`：
  - `LoginView`
  - `TodoView`
- `App.vue` 仅做路由容器
- 全局 `beforeEach` 路由守卫统一鉴权：
  - 未登录访问受保护页跳 `/login`
  - 已登录访问登录页跳 `/`
- 增加兜底路由：
  - 未定义 path 统一重定向到 `/login`
- 表单校验使用 zod，且与后端 auth 规则一致：
  - `account: min(3), max(50)`
  - `password: min(6), max(100)`
- UI 使用 Tailwind CSS v4

### 6) 测试与 CI
- API 测试覆盖：
  - health
  - auth 成功/失败场景
  - todo CRUD 成功/失败场景
  - 用户隔离与缓存 key 用户维度
- 使用 mock（Prisma/Redis）避免测试依赖真实数据库
- CI（GitHub Actions）在 push/pr 自动执行 `apps/api` 测试

## 迁移与数据注意事项
- 若从无 `userId` 的旧 Todo 升级到用户隔离：
  - 给出手动 SQL 迁移方案（先填充历史数据，再改非空约束）
  - 明确风险与回滚建议

## 交付要求
- 给出完整代码改动
- 给出运行与验证命令
- 输出“已完成项清单”和“后续建议”
- 所有说明使用中文

---

请按以上约束直接实施，并在每个阶段完成后执行最小可验证命令（构建/测试），确保最终结果可运行、可验证、可维护。
