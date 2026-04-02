# Express + Vue 全栈入门项目

基于 Node.js 的全栈脚手架，包含：

- **API**：Express + TypeScript + Prisma  
- **数据库**：MySQL  
- **缓存**：Redis（cache-aside）  
- **前端**：Vite + Vue 3 + TypeScript + Tailwind CSS v4  
- **认证**：Session + Cookie，用户与 Todo 数据按用户隔离  

## 目录结构

- `apps/api`：后端 API  
- `apps/web`：前端应用  
- `infra/docker-compose.yml`：本地开发用 MySQL / Redis（及可选全栈服务）  
- `infra/docker-compose.prod.yml`：生产环境编排（Nginx 唯一入口、不对外暴露 DB/Redis/API）  
- `infra/nginx/`：生产 Nginx 配置（HTTP 阶段与 HTTPS 模板）  
- `scripts/`：生产环境初始化与部署脚本  

## 本地快速开始

1. 安装依赖：

```bash
npm install
npm install --workspace apps/api
npm install --workspace apps/web
```

2. 启动 MySQL 与 Redis：

```bash
npm run infra:up
```

3. 配置环境变量：

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

4. 执行 Prisma 迁移并生成客户端：

```bash
cd apps/api
npx prisma migrate dev --name init
npx prisma generate
```

5. 同时启动 API 与前端开发服务：

```bash
cd ..
npm run dev
```

- API：`http://localhost:3001`  
- 前端：`http://localhost:5173`  

## API 说明

- `GET /health`：检查 MySQL 与 Redis  
- `POST /api/v1/auth/register`、`/login`、`/logout`  
- `GET /api/v1/auth/me`：当前登录用户  
- `GET /api/v1/todos`：待办列表（需登录，带 Redis 缓存）  
- `GET /api/v1/todos/:id`：单条待办  
- `POST /api/v1/todos`：创建  
- `PUT /api/v1/todos/:id`：更新  
- `DELETE /api/v1/todos/:id`：删除  

## 常用命令

- `npm run dev:api`：仅 API  
- `npm run dev:web`：仅前端  
- `npm run build`：构建 API 与前端  
- `npm run infra:up` / `npm run infra:down`：启停本地基础设施  

---

## 服务器部署（Docker + Nginx）

生产环境通过 **Nginx** 对外暴露 **80 / 443**，MySQL、Redis、API **不映射到公网端口**；API 仅在内网被 Nginx 访问。

### 阶段一：HTTP 首发（域名 DNS 未就绪时也可用 IP 访问）

1. 在服务器克隆代码，安装 Docker 与 Docker Compose 插件。  
2. 初始化环境与配置：

```bash
bash scripts/init.sh
```

编辑项目根目录下的 `.env.prod`（由 `.env.prod.example` 复制），填写强密码、`DATABASE_URL`（主机名须为 `mysql`）、`SESSION_SECRET` 等。  

3. 校验 Compose 配置（可选）：

```bash
docker compose -f infra/docker-compose.prod.yml --env-file .env.prod config
```

4. 首次部署（构建镜像、启动容器、执行 `prisma migrate deploy`）：

```bash
bash scripts/deploy.sh
```

5. 健康检查（将 `服务器IP` 换成实际地址）：

```bash
curl -sS http://服务器IP/health
```

此时站点与 API 经 **HTTP（80）** 提供服务。

### 阶段二：启用 HTTPS（Let's Encrypt）

在 **域名 A 记录已指向当前服务器公网 IP** 后：

1. 在 `.env.prod` 中设置 `DOMAIN`（例如 `app.example.com`）与 `LETSENCRYPT_EMAIL`。  
2. 执行：

```bash
bash scripts/enable-https.sh
```

脚本会校验 DNS（可用 `SKIP_DNS=1` 跳过校验，不推荐）、使用 **webroot** 申请证书、用模板生成 `infra/nginx/conf.d/https.conf`、将原 `http.conf` 备份为 `http.conf.stage-a.bak` 并重载 Nginx。  

3. 验证：

```bash
curl -fsS https://你的域名/health
```

证书续期可在 crontab 中定期执行 `certbot renew` 并重载 Nginx（脚本结束时会打印示例 cron 行；需使用 `docker compose ... --profile cert run` 调用 `certbot` 服务）。

### 阶段三：日常更新

```bash
bash scripts/update.sh --pull
```

`--pull` 会在当前目录为 git 仓库时执行 `git pull`；也可省略，仅重建并迁移。  

默认对 `http://127.0.0.1/health` 做健康检查；若 Nginx 只监听其他地址，可设置环境变量，例如：

```bash
HEALTH_URL=https://你的域名/health bash scripts/update.sh
```

### 生产环境变量说明

详见项目根目录 **`.env.prod.example`**，主要包括：MySQL 账号与 root 密码、`DATABASE_URL`、`REDIS_URL`、`SESSION_SECRET`、以及 HTTPS 用的 `DOMAIN`、`LETSENCRYPT_EMAIL`。  

**请勿将 `.env.prod` 提交到版本库**（已加入 `.gitignore`）。
