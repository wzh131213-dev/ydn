#!/usr/bin/env bash
# Start the Cloud Desktop in Google Cloud Shell; never exposes ports publicly.
set -Eeuo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

if ! command -v docker >/dev/null 2>&1; then echo '错误：没有找到 Docker。请在 Google Cloud Shell 中运行。' >&2; exit 1; fi
if ! docker info >/dev/null 2>&1; then echo '错误：Docker 服务不可用，请在 Cloud Shell 中确认 Docker 已启动。' >&2; exit 1; fi
if ! docker compose version >/dev/null 2>&1; then echo '错误：未找到 Docker Compose 插件。' >&2; exit 1; fi

# 生成指定字节数的十六进制随机串（仅 0-9a-f，均为字母数字，
# 避免 Webtop 配置替换时遇到特殊字符出问题）。
rand_hex() {
  local bytes="$1"
  od -An -N"$bytes" -tx1 /dev/urandom | tr -d ' \n'
}

# 判断密码是否过弱：常见默认值，或长度不足 12。
is_weak_password() {
  local p="${1:-}"
  case "$p" in
    abc123|123456|12345678|123456789|1234567890|password|admin|ChangeThisToALongRandomPassword123) return 0 ;;
  esac
  [ ${#p} -lt 12 ] && return 0
  return 1
}

# 从 .env 读取一个键的值；不存在或为空则用默认值。
env_val() {
  local key="$1" default="$2" v=""
  if [ -f .env ]; then v=$(sed -n "s/^${key}=//p" .env | head -1); fi
  if [ -z "$v" ]; then printf '%s' "$default"; else printf '%s' "$v"; fi
}

# 生成强随机用户名和密码并写入 .env（保留端口/时区/权限等非凭据设置）。
gen_env() {
  umask 077
  local user pass dashport tz puid pgid
  user=$(rand_hex 5)          # 10 位十六进制用户名
  pass=$(rand_hex 24)         # 48 位十六进制密码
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
  echo '已生成强随机用户名和密码，保存在 .env。请勿分享或提交此文件。'
}

if [ ! -f .env ]; then
  gen_env
elif is_weak_password "$(sed -n 's/^WEBTOP_PASSWORD=//p' .env | head -1)"; then
  echo '检测到 .env 中的密码过于简单（如 abc123），存在安全风险。'
  echo '将重新生成强随机用户名和密码，原 .env 已备份为 .env.bak。'
  cp -p .env .env.bak
  gen_env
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
