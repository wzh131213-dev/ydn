#!/usr/bin/env bash
# Start the Cloud Desktop in Google Cloud Shell; never exposes ports publicly.
#
# 修改说明（为满足"强制用户名和密码为 qwert*y8"的需求，相对仓库原版做了以下改动）：
#   1. 删除了弱密码检测函数 is_weak_password() 及其调用：
#      原版会在检测到弱密码时备份 .env 为 .env.bak 并重新生成强随机凭据，
#      本版本不再执行该逻辑，已存在的 .env 会被原样使用。
#   2. 首次运行生成 .env 时，用户名与密码均固定写入 qwert*y8
#      （原版用户名和密码均为随机生成）。
#   3. 用户名和密码不再使用随机串，rand_hex() 已移除。
#   4. 如需恢复原版安全行为，请从仓库重新拉取原脚本。
set -Eeuo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

if ! command -v docker >/dev/null 2>&1; then echo '错误：没有找到 Docker。请在 Google Cloud Shell 中运行。' >&2; exit 1; fi
if ! docker info >/dev/null 2>&1; then echo '错误：Docker 服务不可用，请在 Cloud Shell 中确认 Docker 已启动。' >&2; exit 1; fi
if ! docker compose version >/dev/null 2>&1; then echo '错误：未找到 Docker Compose 插件。' >&2; exit 1; fi

# 从 .env 读取一个键的值；不存在或为空则用默认值。
env_val() {
  local key="$1" default="$2" v=""
  if [ -f .env ]; then v=$(sed -n "s/^${key}=//p" .env | head -1); fi
  if [ -z "$v" ]; then printf '%s' "$default"; else printf '%s' "$v"; fi
}

# 生成用户名和密码并写入 .env（保留端口/时区/权限等非凭据设置）。
# 修改：用户名与密码均强制为 qwert*y8（原版均为随机生成）。
gen_env() {
  umask 077
  local user pass dashport tz puid pgid
  user="qwert*y8"          # 修改：强制固定用户名
  pass="qwert*y8"          # 修改：强制固定密码
  dashport=$(env_val DASHBOARD_PORT 8080)
  tz=$(env_val TZ Asia/Shanghai)
  puid=$(env_val PUID "$(id -u)")
  pgid=$(env_val PGID "$(id -g)")
  {
    printf 'WEBTOP_USER=%s\nWEBTOP_PASSWORD=%s\n' "$user" "$pass"
    printf 'DASHBOARD_PORT=%s\nTZ=%s\n' "$dashport" "$tz"
    printf 'PUID=%s\nPGID=%s\n' "$puid" "$pgid"
  } > .env
  unset user pass
  echo '已生成用户名和密码，保存在 .env。用户名和密码均固定为 qwert*y8，请勿分享或提交此文件。'
}

if [ ! -f .env ]; then
  gen_env
else
  # 修改：不再检测弱密码、不再重新生成凭据，直接使用已有的 .env。
  echo '使用已有的 .env；未修改已有设置和数据（凭据不会被重新生成）。'
fi

mkdir -p webtop-data
printf '\n正在构建和启动服务；首次下载镜像可能需要几分钟。\n'
docker compose up -d --build
printf '\n服务已启动。请使用 Cloud Shell 右上角「网页预览」打开端口 8080。\n'
printf '用户名和密码保存在项目目录的 .env 文件。查看：sed -n "1,2p" .env\n'
if [ -n "${WEB_HOST:-}" ]; then printf 'Cloud Shell 预览地址：https://8080-%s\n' "$WEB_HOST"; fi
printf '停止：docker compose down（保留 webtop-data）\n'
printf '提示：仅 /home 下的数据可能跨会话保留；Cloud Shell 不适合永久在线。\n'
