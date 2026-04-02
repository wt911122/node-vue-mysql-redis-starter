#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! command -v docker >/dev/null 2>&1; then
  echo "错误: 未找到 docker，请先安装 Docker。" >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "错误: 未找到 docker compose（插件）。" >&2
  exit 1
fi

if [[ ! -f "${ROOT}/.env.prod.example" ]]; then
  echo "错误: 缺少 ${ROOT}/.env.prod.example" >&2
  exit 1
fi

if [[ ! -f "${ROOT}/.env.prod" ]]; then
  cp "${ROOT}/.env.prod.example" "${ROOT}/.env.prod"
  echo "已从 .env.prod.example 创建 .env.prod，请编辑其中的密码与域名后再执行 deploy.sh。"
else
  echo "已存在 .env.prod，跳过复制。"
fi

mkdir -p "${ROOT}/infra/nginx/conf.d"

echo "初始化完成。"
