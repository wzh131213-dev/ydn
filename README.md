# ydn

# 云间 Cloud · 网页云电脑

使用 [LinuxServer.io Webtop](https://github.com/linuxserver/docker-webtop) 开源项目提供 Ubuntu XFCE 桌面，并使用自制网页面板与同源 HTTP / WebSocket 代理。Webtop 是容器桌面，不是独立虚拟机。Webtop 的仓库许可证为 GPL-3.0；请参照上游仓库了解镜像及组件许可。

## 在有 Docker 的电脑或服务器上运行

1. 安装 Docker 和 Docker Compose 插件。
2. 复制配置：`cp .env.example .env`。在 `.env` 中修改 `WEBTOP_PASSWORD` 为随机强密码（只使用字母和数字以避免上游替换配置时遇到特殊字符问题），可修改 `WEBTOP_USER`。切勿使用示例密码。
3. 在这个目录运行：`docker compose up -d --build`。首次需要下载镜像，启动可能需要几分钟。
4. 在运行 Docker 的电脑访问 `http://127.0.0.1:8080`，点击「进入桌面」，在网页登录表单中输入 `.env` 里的用户名和密码。面板验证 Webtop 账号后创建有效期 12 小时的内存会话；重启面板后需要重新登录。为支持限制 Cookie 的嵌入式浏览器，桌面地址包含秘密会话令牌，任何拿到地址的人在有效期内均可访问桌面：不要分享或公开该地址。桌面数据持久化在 `webtop-data/`。停止：`docker compose down`；更新：`docker compose pull && docker compose up -d --build`。

默认只监听宿主机回环地址。远程使用推荐先通过 VPN 或 SSH 端口转发访问，例如在自己的电脑执行 `ssh -L 8080:127.0.0.1:8080 用户名@服务器地址`，再打开本地 `http://127.0.0.1:8080`。要提供公网访问，必须额外配置 HTTPS、身份验证与访问控制，切勿直接把 HTTP 端口暴露到公网。上游建议使用额外的反向代理认证层。Webtop 桌面拥有容器内的广泛权限，应只允许可信用户访问。浏览器音频、剪贴板等能力在非安全上下文中可能受限。

## Google Cloud Shell 免费试用（临时桌面）

1. 打开 [Google Cloud Shell](https://shell.cloud.google.com/)，自行登录 Google 账号。
2. 在终端输入以下命令，首次下载镜像会花几分钟：

   ```bash
   git clone https://github.com/wzh131213-dev/ydn.git
   cd ydn
   ./cloud-shell-start.sh
   ```

   如果已经克隆过，请改为 `cd ~/ydn && git pull && ./cloud-shell-start.sh`。脚本只在 `.env` 不存在时生成随机密码；不会覆盖已有配置或桌面数据。可在终端用 `sed -n '1,2p' .env` 查看登录信息，请勿把密码发给他人。
3. 点击 Cloud Shell 右上角的「网页预览」→ 预览端口 8080，在新标签页进入云电脑。Google 的预览地址只允许已认证用户访问，不应把它当作公开共享地址。GitHub Pages 的入口也可配置此预览地址，但仍需要登录同一个 Google 账号，并且 Cloud Shell 会话须运行中。
4. 后续重新进入 Cloud Shell 后，运行 `cd ~/ydn && ./cloud-shell-start.sh`。停止：`docker compose down`，不会删除桌面数据。

Cloud Shell 是临时交互式环境，不保证 24 小时运行；默认每周 50 小时，单次会话最长 12 小时，非交互会话可能在 40 分钟后结束。用户主目录只有 5 GB 持久空间，软件和文件可能很快占满；请另行备份，VM、容器镜像和主目录以外的数据可能随会话终止消失。WebSocket 流媒体是否在你的网络和预览代理下正常，需要实际登录 Cloud Shell 测试。请遵守服务条款，不要用来规避配额。[Google Cloud Shell 官方限制](https://docs.cloud.google.com/shell/docs/quotas-limits)。

## 开发预览

`node server.js` 仅运行面板，默认尝试连接 `127.0.0.1:3000` 上配置 `SUBFOLDER=/desktop/` 的 Webtop。没有 Webtop 时会如实显示离线；预览不是云电脑本身。

参考：[Webtop 官方文档](https://docs.linuxserver.io/images/docker-webtop/)、[Selkies 反向代理文档](https://docs.linuxserver.io/selkies/user-guide/reverse-proxy/)。

## GitHub Pages 网页入口

仓库包含 `.github/workflows/pages.yml`，用于把根目录的 `index.html` 和 `pages/` 静态资源部署到 GitHub Pages。在仓库 Settings → Pages 中将 Build and deployment 的 Source 设置为 **GitHub Actions**，推送到 main 后自动部署。入口地址通常为 `https://wzh131213-dev.github.io/ydn/`。

**GitHub Pages 只托管静态网页，不能启动 Docker、Node 服务或 Linux 桌面。**你仍需按照上面的步骤在自己的服务器启动 Webtop，并通过 VPN 或受保护的 HTTPS 反向代理提供安全访问。在 Pages 网页里配置该服务器的 HTTPS 地址后，连接按钮会打开服务器的登录页面；页面不会自动创建或检测云电脑。服务器地址只存储于当前浏览器，不要在地址中放入账号、密码或令牌。请勿将没有额外访问保护的云桌面公开到互联网。
