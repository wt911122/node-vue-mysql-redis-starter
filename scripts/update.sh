#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f "${ROOT}/.env.prod" ]]; then
  echo "错误: 缺少 ${ROOT}/.env.prod。" >&2
  exit 1
fi

COMPOSE=(docker compose -f infra/docker-compose.prod.yml --env-file "${ROOT}/.env.prod")

if [[ "${1:-}" == "--pull" ]] && [[ -d "${ROOT}/.git" ]]; then
  echo "执行 git pull..."
  git -C "${ROOT}" pull
fi

echo "重建并启动..."
"${COMPOSE[@]}" up -d --build

echo "执行数据库迁移..."
"${COMPOSE[@]}" exec -T api sh -c "cd /app/apps/api && npx prisma migrate deploy"

HEALTH_URL="${HEALTH_URL:-http://127.0.0.1/health}"
echo "健康检查: ${HEALTH_URL}"
if ! curl -fsS "${HEALTH_URL}" >/dev/null; then
  echo "错误: 健康检查失败，请查看容器日志。" >&2
  exit 1
fi

echo "更新完成。"
