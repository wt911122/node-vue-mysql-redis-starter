#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f "${ROOT}/.env.prod" ]]; then
  echo "错误: 缺少 ${ROOT}/.env.prod。请先运行: bash scripts/init.sh" >&2
  exit 1
fi

COMPOSE=(docker compose -f infra/docker-compose.prod.yml --env-file "${ROOT}/.env.prod")

echo "构建并启动服务..."
"${COMPOSE[@]}" up -d --build

echo "执行数据库迁移 (prisma migrate deploy)..."
"${COMPOSE[@]}" exec -T api sh -c "cd /app/apps/api && npx prisma migrate deploy"

echo "--- 容器状态 ---"
"${COMPOSE[@]}" ps

echo ""
echo "经 Nginx 访问健康检查（请将 HOST 换为服务器 IP 或域名）："
echo "  curl -sS http://HOST/health"
echo "查看 API 日志: docker compose -f infra/docker-compose.prod.yml --env-file .env.prod logs -f api"
