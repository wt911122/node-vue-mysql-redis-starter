#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f "${ROOT}/.env.prod" ]]; then
  echo "错误: 缺少 ${ROOT}/.env.prod。" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source "${ROOT}/.env.prod"
set +a

: "${DOMAIN:?请在 .env.prod 中设置 DOMAIN}"
: "${LETSENCRYPT_EMAIL:?请在 .env.prod 中设置 LETSENCRYPT_EMAIL}"

COMPOSE=(docker compose -f infra/docker-compose.prod.yml --env-file "${ROOT}/.env.prod")

SKIP_DNS="${SKIP_DNS:-0}"
if [[ "${SKIP_DNS}" != "1" ]]; then
  if ! command -v curl >/dev/null 2>&1; then
    echo "错误: 需要 curl 以进行公网 IP 检测。" >&2
    exit 1
  fi
  PUBLIC_IP="$(curl -fsS --max-time 15 https://ifconfig.me/ip || curl -fsS --max-time 15 https://api.ipify.org)"
  if ! command -v dig >/dev/null 2>&1; then
    echo "警告: 未找到 dig，跳过 DNS 与公网 IP 一致性校验（可设置 SKIP_DNS=1）。" >&2
  else
    DOMAIN_IP="$(dig +short "${DOMAIN}" A | tail -n 1 || true)"
    if [[ -z "${DOMAIN_IP}" ]]; then
      echo "错误: 无法解析 ${DOMAIN} 的 A 记录，请确认 DNS 已指向本机公网 IP。" >&2
      exit 1
    fi
    echo "公网 IP: ${PUBLIC_IP}"
    echo "域名 ${DOMAIN} 解析: ${DOMAIN_IP}"
    if [[ "${PUBLIC_IP}" != "${DOMAIN_IP}" ]]; then
      echo "错误: 公网 IP 与域名 A 记录不一致，Let's Encrypt 可能无法验证。" >&2
      echo "修正 DNS 后重试，或确认本机出口 IP 后设置 SKIP_DNS=1 跳过此检查（不推荐）。" >&2
      exit 1
    fi
  fi
fi

HTTP_CONF="${ROOT}/infra/nginx/conf.d/http.conf"
HTTPS_CONF="${ROOT}/infra/nginx/conf.d/https.conf"
TEMPLATE="${ROOT}/infra/nginx/templates/https.conf.template"

if [[ -f "${HTTPS_CONF}" ]]; then
  echo "已存在 ${HTTPS_CONF}，若需重新申请证书请先手动删除该文件并恢复 http.conf。" >&2
  exit 1
fi

echo "申请 Let's Encrypt 证书（webroot）..."
"${COMPOSE[@]}" --profile cert run --rm certbot certonly \
  --webroot \
  -w /var/www/certbot \
  -d "${DOMAIN}" \
  --email "${LETSENCRYPT_EMAIL}" \
  --agree-tos \
  --non-interactive

if ! command -v envsubst >/dev/null 2>&1; then
  echo "错误: 需要 envsubst（gettext 包）以渲染 Nginx HTTPS 配置。" >&2
  exit 1
fi

export DOMAIN
envsubst '${DOMAIN}' < "${TEMPLATE}" > "${HTTPS_CONF}"

if [[ -f "${HTTP_CONF}" ]]; then
  mv "${HTTP_CONF}" "${ROOT}/infra/nginx/conf.d/http.conf.stage-a.bak"
  echo "已将阶段 A 的 http.conf 备份为 http.conf.stage-a.bak"
fi

echo "校验并重载 Nginx..."
"${COMPOSE[@]}" exec nginx nginx -t
"${COMPOSE[@]}" exec nginx nginx -s reload

echo "验证 HTTPS 健康检查..."
curl -fsS "https://${DOMAIN}/health"

echo ""
echo "HTTPS 已启用。证书续期可加入 cron，例如:"
echo "  0 3 * * * cd ${ROOT} && docker compose -f infra/docker-compose.prod.yml --env-file .env.prod --profile cert run --rm certbot renew --webroot -w /var/www/certbot && docker compose -f infra/docker-compose.prod.yml --env-file .env.prod exec nginx nginx -s reload"
