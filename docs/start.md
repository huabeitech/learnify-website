---
sidebar_position: 1
---
# 本机体验

准备好 Git、Docker Compose v2 或更高版本、OpenSSL 和 POSIX Shell。Windows 可在 WSL 中运行。首次启动从 GHCR 拉取 Server 和 Web，从 Docker Hub 拉取 PostgreSQL。无需登录 GitHub 或安装编译工具。

```sh
git clone https://github.com/huabeitech/learnify.git
cd learnify
sh deploy/demo/start.sh
```

使用源码压缩包时，解压并进入根目录，直接运行最后一行。要体验本地源码的修改，改用 `sh deploy/demo/start.sh --build`。启动完成后，终端会显示两个账号的随机密码。

1. 用 `learner@example.com` 打开[学员端](http://127.0.0.1:3100/learn)，加入「新员工入职指南」，读完第一章后做「项目会议三问」。
2. 用另一个浏览器或无痕窗口，以 `admin@example.com` 登录[管理后台](http://127.0.0.1:3100/dashboard)，查看练习参与情况，再去「考试管理 → 题库管理」看看这三道题。
3. 试着换成自己的内容。新建一门图文课程，发布后回到学员端查看。

演示仅监听本机，使用独立的 PostgreSQL 和附件卷，无需 AI 密钥。再次运行保留已有数据。[查看日志与重置方法](https://github.com/huabeitech/learnify/blob/main/deploy/demo/README.md)。端口被占用时用 `DEMO_PORT=3101 sh deploy/demo/start.sh`。停止服务可运行 `docker compose -f deploy/demo/compose.yaml down`。请保管好 `deploy/demo/.env`，不要把演示环境对外开放。

## 查看工作台

![管理工作台](/img/screens/admin.png)

接下来可以查看[学员指南](learner.md)或[培训管理](training.md)。
