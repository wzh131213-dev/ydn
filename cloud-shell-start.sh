#!/usr/bin/env bash
# Start the Cloud Desktop in Google Cloud Shell; never exposes ports publicly.
set -Eeuo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
if ! command -v docker >/dev/null 2>&1; then echo '错误：没有找到 Docker。请在 Google Cloud Shell 中运行。' >&2; exit 1; fi
if ! docker info >/dev/null 2>&1; then echo '错误：Docker 服务不可用，请在 Cloud Shell 中确认 Docker 已启动。' >&2; exit 1; fi
if ! docker compose version >/dev/null 2>&1; then echo '错误：未找到 Docker Compose 插件。' >&2; exit 1; fi
if [ ! -f .env ]; then
  umask 077
  password=$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')
  {
    printf 'WEBTOP_USER=cloud\nWEBTOP_PASSWORD=%s\n' "$password"
    printf 'DASHBOARD_PORT=8080\nTZ=Asia/Shanghai\n'
    printf 'PUID=%s\nPGID=%s\n' "$(id -u)" "$(id -g)"
  } > .env
  unset password
  echo '已创建 .env，生成的密码保存在该文件。请勿分享或提交此文件。'
else
  echo '使用已有的 .env；未修改已有设置和数据。'
fi
mkdir -p webtop-data
printf '\n正在构建和启动服务；首次下载镜像可能需要几分钟。\n'
docker compose up -d --build
printf '\n服务已启动。请使用 Cloud Shell 右上角「网页预览」打开端口 8080。\n'
printf '用户名和密码保存在项目目录的 .env 文件。查看：sed -n "1,2p" .env\n'
if [ -n "${WEB_HOST:-}" ]; then printf 'Cloud Shell 预览地址：https://8080-%s\n' "$WEB_HOST"; fi
printf '停止：docker compose down（保留 webtop-data）\n'
printf '提示：仅 /home 下的数据可能跨会话保留；Cloud Shell 不适合永久在线。\n'
