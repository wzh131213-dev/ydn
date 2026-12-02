# ydn

# 云间 Cloud · 网页云电脑

在 **Google Cloud Shell** 中直接运行的网页云电脑。使用 [LinuxServer.io Webtop](https://github.com/linuxserver/docker-webtop) 提供 Ubuntu XFCE 桌面，并使用自制网页面板与同源 HTTP / WebSocket 代理。

**无需额外服务器或托管**——打开 Cloud Shell 运行一条命令，即可在浏览器中使用云桌面。Webtop 是容器桌面，不是独立虚拟机；Webtop 的仓库许可证为 GPL-3.0，请参照上游仓库了解镜像及组件许可。

## 在 Google Cloud Shell 中运行

1. 打开 [Google Cloud Shell](https://shell.cloud.google.com/)，登录 Google 账号。

2. 在终端执行以下命令，首次下载镜像会花几分钟：

```
git clone https://github.com/wzh131213-dev/ydn.git
cd ydn
./cloud-shell-start.sh
```

如果已经克隆过，请改为 `cd ~/ydn && git pull && ./cloud-shell-start.sh`。脚本会在首次运行时生成**强随机用户名和密码**；若检测到已有 `.env` 中的密码过于简单（如 `abc123`），会自动重新生成强随机凭据（原文件备份为 `.env.bak`），不会删除桌面数据。可在终端用 `sed -n '1,2p' .env` 查看登录信息，请勿把密码发给他人。

3. 点击 Cloud Shell 右上角的「网页预览」→ 预览端口 8080，在新标签页打开。点击「进入桌面」，在网页登录表单中输入 `.env` 里的用户名和密码。

4. 后续重新进入 Cloud Shell 后，运行 `cd ~/ydn && ./cloud-shell-start.sh`。停止：`docker compose down`（不会删除桌面数据）。

## 说明

- 面板验证 Webtop 账号后创建有效期 12 小时的内存会话；重启面板后需要重新登录。
- 桌面地址包含秘密会话令牌，任何拿到地址的人在有效期内均可访问桌面：**不要分享或公开该地址**。
- 桌面数据持久化在 `webtop-data/`。Cloud Shell 是临时交互式环境，不保证 24 小时运行；默认每周 50 小时、单次会话最长 12 小时，非交互会话可能在 40 分钟后结束。用户主目录只有 5 GB 持久空间，软件和文件可能很快占满，请另行备份。请遵守 Google 服务条款，不要用来规避配额。[Google Cloud Shell 官方限制](https://docs.cloud.google.com/shell/docs/quotas-limits)
- WebSocket 流媒体是否在你的网络和预览代理下正常，需要实际登录 Cloud Shell 测试。

## 开发预览

`node server.js` 仅运行面板，默认尝试连接 `127.0.0.1:3000` 上配置 `SUBFOLDER=/desktop/` 的 Webtop。没有 Webtop 时会如实显示离线；预览不是云电脑本身。

参考：[Webtop 官方文档](https://docs.linuxserver.io/images/docker-webtop/)、[Selkies 反向代理文档](https://docs.linuxserver.io/selkies/user-guide/reverse-proxy/)。

## About

基于 Webtop 的自托管网页云电脑，直接在 Google Cloud Shell 中运行，无需其它托管。
