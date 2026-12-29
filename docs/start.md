---
sidebar_label: 快速上手
---

# 第一次使用青禾学院

**负责培训**　从官网点击「免费使用」，在新标签页验证邮箱、设置组织名称和密码。免费版长期有效，10 个启用账号包含首位管理员。在工作台添加学员，再[发布课程并指派学习](training.md)。需要体验 SCORM 时，可单独申请专业版试用。

**参加培训**　如果组织已经给你发了账号，直接打开组织提供的网址，按[学员指南](learner.md)学习，或到[管理后台发布课程](training.md)。在自己的电脑上试用，可以用下面的演示环境走一遍从学习到查看进度的流程。

## 启动演示环境

准备 Git、Docker Compose v2、OpenSSL 和 POSIX Shell。Windows 用户可以在 WSL 中操作。首次启动需要从 GHCR 和 Docker Hub 下载镜像，无需配置 AI 服务。

```sh
git clone https://github.com/huabeitech/learnify.git
cd learnify
sh deploy/demo/start.sh
```

如果已下载源码，进入项目根目录执行最后一行。等终端显示两个演示账号和随机密码，再打开下面的链接。建议把学员端和管理后台分别放在普通窗口和无痕窗口，避免登录时切换了另一个角色的账号。

## 用学员账号完成第一章

1. 用 `learner@example.com` 登录[本机学员端](http://127.0.0.1:3100/learn)。
2. 在「开放课程」打开《新员工入职指南 · 开好第一次项目会》，点击「开始学习」。
3. 读完会议邀请的示例，点「完成本章并继续」。左侧进度变为 **1/3 章 · 33%**，正文切换到第二章。

![林晓的学习首页，左侧是入职自测，右侧是开放课程](/img/screens/learner.png)

回到首页，点「入职自测 · 项目会议三问」旁的「开始练习」，选择答题模式。试着找出哪一条会议邀请写清了目标和准备材料。[查看答题和续学方法](learner.md)

## 用管理员账号核对进度

用 `admin@example.com` 登录[本机管理后台](http://127.0.0.1:3100/dashboard)。首页的「近期安排」可以查看练习参与情况，「最近课程」列出课程和报名人数。

![陈老师的工作台，左侧为近期练习和课程，右侧为快捷操作和待办事项](/img/screens/admin.png)

打开「课程管理 → 学习记录」，找到林晓。若刚才只完成了第一章，这里也应显示 **33%**。接下来可以[换成自己的培训内容](training.md)。

## 停止或重新启动

在项目根目录停止服务，已保存的学习进度和课程会保留。

```sh
docker compose -f deploy/demo/compose.yaml down
```

再次运行 `sh deploy/demo/start.sh` 即可继续使用。请保管好 `deploy/demo/.env`，其中保存了演示密码。

- **3100 端口被占用**时，运行 `DEMO_PORT=3101 sh deploy/demo/start.sh`，把上方链接中的端口换成 `3101`。
- **页面打不开**时，运行 `docker compose -f deploy/demo/compose.yaml ps` 查看状态，再按[演示说明](https://github.com/huabeitech/learnify/blob/main/deploy/demo/README.md)查看日志。
- **要体验本地源码**时，加上 `--build`。演示环境只供本机使用，团队部署请看[部署指南](deployment.md)。
