# Antares Social / Postiz 生产部署交接

入口 https://antaressocial.com/ ，登录页 /auth/login，API 前缀 /api。Caddy 转发到 127.0.0.1:4007。
VPS 为 netcup，主机 v2202612480280578824，SSH 用 ssh root@62.83.180.127。
首次连接先通过 netcup 控制台核对主机指纹。凭据放在密码管理器中。本地 host 是开户邮件，初始密码变更后以最新记录为准。

## 仓库与目录

- 项目 https://github.com/xiaoyuanus/as，分支 develop。本机 /Users/xiao/Downloads/postiz-app 的远端名是 fork，origin 指向上游 gitroomhq/postiz-app。
- VPS /opt/postiz-app 的 origin 指向 xiaoyuanus/as。拉取用服务器已有 Git 凭据。
- /opt/postiz-state/deploy.env 是生产配置，权限应为 600。邮件使用 EMAIL_PROVIDER=resend、EMAIL_FROM_ADDRESS=auth@antaressocial.com、EMAIL_FROM_NAME="Antares Social" 和 RESEND_API_KEY。密钥只在服务器配置。host、.stripe.key 和 deploy/credentials.md 均需排除在提交之外。
- /opt/postiz-state/releases 存放 Git worktree 和对应的 .built 标记。active-revision 记录脚本最后成功发布的提交，实际运行目录以容器挂载为准。
- Compose 项目 postiz 使用 docker-compose.yaml 和 deploy/compose.vps.yaml。数据库、上传、配置等持久卷独立于版本目录。法律文件由脚本复制到 /var/www/antares-legal。同机另有独立的电子签服务。

## 发布

本地核对分支、差异和暂存文件，按路径 git add 后提交。仅向自己的 fork 推送。

    git status -sb
    git diff --cached --check
    git diff --cached --stat
    git push fork develop
    git rev-parse HEAD

在 VPS 上执行以下命令。部署前确认 origin 指向上述仓库、工作区干净、远端 develop 与待发布提交一致。有数据库变更时先确认可恢复的备份。

    cd /opt/postiz-app
    git status -sb
    git ls-remote origin refs/heads/develop
    bash deploy/vps.sh update

脚本持有部署锁，自动 git pull --ff-only origin develop，按提交和 URL 配置创建版本，构建、同步 Prisma、等待容器健康并写入 active-revision。已有服务器使用 update。若只改了 deploy.env，先检查环境变量是否在 Compose 中传入。不要打印完整环境或渲染后的 Compose 配置。

## 验证与回滚

    git rev-parse HEAD
    cat /opt/postiz-state/active-revision
    docker inspect postiz --format '{{.State.Health.Status}} {{range .Mounts}}{{println .Source}}{{end}}'
    curl -fsSL -o /dev/null -w '%{http_code}\n' https://antaressocial.com/auth/login

核对本地、远端、VPS 和挂载目录的提交号，确认 healthy 和 HTTP 200，再验证改动涉及的功能。邮件送达需要单独验证。
若发布失败，先检查当前挂载和健康状态。普通代码回滚在本地 develop 对目标提交执行 git revert，复核后重新推送并运行 update。涉及数据库变更时先核对旧代码与当前 schema 的兼容性。配置回滚需另行恢复对应的 deploy.env 设置。

## 清理

    git -C /opt/postiz-app worktree list
    docker inspect $(docker ps -aq) --format '{{range .Mounts}}{{println .Source}}{{end}}'
    df -h /

保留当前和上一健康版本，避开构建期间。逐个确认旧 worktree 无容器引用、无需要保留的改动后，用 git worktree remove 移除指定目录，并删除同名 .built 标记。保留数据卷、备份、deploy.env 及其他项目。

## 历史线索

原 Codex 线程《说明项目启动方法》，ID 01a26e29-a93d-72c2-bc5f-fa1b556de8ee。
2026-12-27 新手引导 Coming soon 占位卡和 Resend 配置曾临时发布在 c2cc43f48101108da6dc8ea2217e6fb13c9288e1-resend-intro。后续使用 Git 版本，以实际挂载和 Git 历史为准。
