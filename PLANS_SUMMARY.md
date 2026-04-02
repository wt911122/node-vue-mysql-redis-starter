# 计划文档汇总（中文）

本文档汇总当前项目相关计划文档的目标、范围与执行状态，便于统一追踪。

## 1）Node 全栈项目启动
- **计划文件**：`/Users/wangtao/.cursor/plans/node全栈项目启动_b6b68578.plan.md`
- **核心目标**：初始化并跑通 Express + Vue + MySQL + Redis 全栈骨架。
- **主要范围**：
  - monorepo 结构搭建（`apps/api`、`apps/web`、`infra`）
  - Docker Compose 启动 MySQL/Redis
  - Express + TypeScript 基础后端
  - Prisma + MySQL CRUD
  - Redis cache-aside 接入
  - Vite + Vue 前端联调
  - 文档与基础测试完善
- **状态**：已完成（todos 全部 completed）

## 2）API TodoList 单测 + CI/CD
- **计划文件**：`/Users/wangtao/.cursor/plans/api_todo_tests_3742caac.plan.md`
- **核心目标**：完善 Todo 路由单测，并在 CI 中自动执行 API 测试。
- **主要范围**：
  - 新增 `apps/api/test/todos.test.ts`（mock Prisma/Redis）
  - 覆盖 `GET/POST/PUT/DELETE` 成功与异常路径
  - 增加 `.github/workflows/api-tests.yml`
  - 本地与 CI 验证测试稳定通过
- **状态**：计划文件内为 pending（执行历史已在后续计划中落地）

## 3）提升 doPublish/doPush 稳定性（外部工程计划）
- **计划文件**：`/Users/wangtao/.cursor/plans/stabilize_publish_push_2b5a95c7.plan.md`
- **核心目标**：增强 IDE 自动发布与推送流程的抗卡死能力。
- **主要范围**：
  - 增加统一超时/轮询/退避重试工具
  - 提升点击链路稳定性（可见性/遮挡/滚动/兜底点击）
  - 重构发布状态等待与结果确认流程
  - 统一监听器与浏览器清理，避免泄漏导致后续卡住
- **状态**：计划文件内为 pending（当前仓库不涉及该外部代码改造）

## 4）增加登录功能（Session + DB）
- **计划文件**：`/Users/wangtao/.cursor/plans/session_login_feature_c8ff9c58.plan.md`
- **核心目标**：基于 Session/Cookie + MySQL 用户表完成登录体系，并保护 Todo API。
- **主要范围**：
  - Prisma 新增 `User` 模型（`account` 唯一、`passwordHash` 等）
  - 后端接入 `express-session` + Redis 会话存储
  - 增加认证路由：`register` / `login` / `logout` / `me`
  - 为 Todo 路由增加鉴权中间件
  - 前端接入 `withCredentials` 与会话恢复流程
  - 补充 API 测试并纳入 CI
- **状态**：已完成（todos 全部 completed）

## 5）登录页拆分 + Tailwind v4
- **计划文件**：`/Users/wangtao/.cursor/plans/login_view_tailwind_9e7b5b46.plan.md`
- **核心目标**：将登录 UI 拆分到 `web/src/views`，并让前端校验与后端 auth zod 对齐，界面迁移到 Tailwind v4。
- **主要范围**：
  - 引入 Vue Router，拆分 `LoginView` 与 `TodoView`
  - `App.vue` 简化为路由容器
  - 新增前端 zod 校验器并对齐后端规则
  - 接入 Tailwind CSS v4（Vite 插件 + 样式入口）
  - 验证登录跳转与构建
- **状态**：已完成（todos 全部 completed）

## 6）路由守卫 + Todo 数据隔离
- **计划文件**：`/Users/wangtao/.cursor/plans/auth_guard_isolation_df013dea.plan.md`
- **核心目标**：
  - 前端统一全局鉴权守卫（`beforeEach`）
  - 后端 Todo 按用户隔离（每个用户仅可访问自己的数据）
- **主要范围**：
  - `Todo` 增加 `userId` 外键关系与索引
  - Todo CRUD 全部绑定 `session.userId`
  - 缓存 key 增加用户维度，避免跨用户命中
  - 路由守卫统一处理未登录与 guest-only 跳转
  - 更新 API 测试验证用户隔离与缓存 key
- **迁移说明**：历史 Todo 数据需手动 SQL 绑定用户后再完成严格迁移
- **状态**：已完成（todos 全部 completed）

## 7）未定义路径统一跳转登录页
- **计划文件**：`/Users/wangtao/.cursor/plans/router_fallback_login_8eb1b008.plan.md`
- **核心目标**：除已定义路由外，其它路径统一重定向到 `/login`。
- **主要范围**：
  - 增加兜底路由 `/:pathMatch(.*)* -> /login`
  - 与现有鉴权守卫协同验证（未登录跳 `/login`，已登录访问 `/login` 回 `/`）
- **状态**：已完成（todos 全部 completed）

