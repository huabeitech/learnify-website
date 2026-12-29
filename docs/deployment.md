---
sidebar_label: 部署与组织初始化
---

# 部署青禾学院并创建组织

本页使用 Docker Compose 启动 Server 和 Web，连接已有的 PostgreSQL。部署完成后，平台管理员创建组织，组织管理员再添加学员。只想看示例课程，请选[本机体验](start.md)。需要修改源码，请看[本地开发](development.md)。

## 准备部署环境

- 一台能运行 Docker Compose v2 的 Linux 主机，支持 AMD64 或 ARM64。
- 一个空的 PostgreSQL 数据库，账号需能在目标 schema 建表和索引。容器必须能连接到这个地址。
- 一个用于访问 Web 的域名、HTTPS 证书和持久化的附件存储。只在本机验证时可先用回环地址。

获取[部署文件](https://github.com/huabeitech/learnify/tree/main/deploy/docker)。以下命令都在项目根目录执行。

```sh
git clone https://github.com/huabeitech/learnify.git
cd learnify
openssl rand -hex 32
```

在仓库外创建部署环境文件，例如 `/etc/learnify/deploy.env`。用上一步生成的随机值填写 `AGENT_TOKEN`。即使暂时不用 Agent，Compose 示例也会检查这个变量。

```dotenv
DB_DSN="host=db.example.net port=5432 user=learnify password=REPLACE_ME dbname=learnify sslmode=require"
AUTH_INITIAL_ADMIN_USERNAME=platform
AUTH_INITIAL_ADMIN_EMAIL=platform@example.com
AUTH_INITIAL_ADMIN_PASSWORD=
AGENT_TOKEN=
STORAGE_PROVIDER=local
```

把示例地址、账号和密码换成自己的配置，按数据库实际情况选择 TLS 参数。初始管理员密码至少 8 位，含字母和数字。限制环境文件的读取权限，避免提交到版本库。

## 使用预构建镜像

[Compose 文件](https://github.com/huabeitech/learnify/blob/main/deploy/docker/compose.yaml)默认指定 Server 和 Web 的镜像版本。需要手动选版时，设置共同的 `LEARNIFY_VERSION`，或分别设置 `SERVER_IMAGE`、`WEB_IMAGE`。升级前备份数据库、附件和部署配置。

```sh
docker compose --env-file /etc/learnify/deploy.env -f deploy/docker/compose.yaml up -d server web
docker compose --env-file /etc/learnify/deploy.env -f deploy/docker/compose.yaml ps
curl -fsS http://127.0.0.1:8080/api/v1/system/health
```

健康检查中 `data.database` 应为 `healthy`。默认 Web 监听宿主机回环地址 3000 端口，Server 使用 8080。若修改了端口，检查命令和代理配置也要同步修改。

如果健康检查失败，先执行以下命令。数据库连接错误时，从容器的网络环境核对主机名、端口和数据库授权。容器里的 `127.0.0.1` 指向容器自身。

```sh
docker compose --env-file /etc/learnify/deploy.env -f deploy/docker/compose.yaml logs --tail=80 server web
```

对外提供服务前，参照 [Caddy 示例](https://github.com/huabeitech/learnify/blob/main/deploy/docker/Caddyfile.example) 配置 HTTPS。示例假设代理和应用在同一 Compose 网络。保留原始 Host，将 `/admin` 及 `/admin/*` 交给 Web，包括 `/admin/api/*`。禁止从公网直接访问 `/api/v1/admin/*` 和 `/internal/*`。

## 创建第一个组织

1. 打开主站的 `/admin/login`，使用初始化的**平台管理员邮箱**和密码登录。本机可打开[平台登录页](http://127.0.0.1:3000/admin/login)。
2. 点击「组织管理 → 创建组织」，填写组织名称并选择套餐，组织编码由系统生成。自行部署可选择私有化部署版。
3. 设置首位组织管理员的用户名，选择邮件激活或初始密码。确认创建后，提醒管理员查收激活邮件，或通过可信渠道交付初始密码。

![创建组织表单分为组织信息和首位组织管理员两部分](/img/screens/platform-organizations.png)

组织管理员从 `/login` 登录，使用初始密码时按提示修改密码，然后进入 `/dashboard`。在「人员管理 → 组织架构」添加学员，需要委派培训管理时，再到「权限管理」配置角色。

| 要做的事 | 入口 | 使用的身份 |
| --- | --- | --- |
| 创建和管理组织 | `/admin` | 平台管理员 |
| 维护人员、发布课程和考试 | `/dashboard` | 有对应权限的组织账号 |
| 学习、练习和参加考试 | `/learn` | 组织账号 |

组织账号可用用户名或绑定邮箱登录。忘记密码时联系管理员重置。初始化配置仅在还没有平台管理员时创建首个账号。之后可在「平台管理员」中修改用户名和登录邮箱，重启不会重建旧账号或重置密码。需要通过 API 批量开通时，可先对照[创建组织的脚本示例](development.md#通过-api-创建组织)。

## 验证首门课程

用组织管理员账号[发布一门图文课程](training.md)，再用普通学员账号打开课程、完成第一章。回到管理后台检查「学习记录」。最后上传一份 PDF，确认学员能阅读，重启服务后附件仍可打开。

## Agent 配置

图文课程、PDF、Excel 题库、练习和规则判分可以独立运行。只有需要文档转换或 AI 功能时，才需要额外启动 [Agent](agent.md)。

### 课程文档预览

PDF 可以直接阅读。DOCX 由 Agent 调用 LibreOffice 转为 PDF，无需配置模型。每份原件上限 10 MiB，转换输出上限 32 MiB。转换期间可保存草稿，预览就绪后才能发布。若超时，检查 Agent 的文档能力并重试，发布前核对字体和分页。

### 试卷 AI 导入

先[配置支持图片输入和工具调用的模型](agent.md#试卷识别)，再用一份脱敏样卷验证[识别与校对](assessment.md#从-word-或-pdf-导入试卷)。需要自动评阅问答题时，另行检查[阅卷能力与调用上限](grading.md#模型数据和用量)。

### AI 生成课件

制作互动课件需要同时启用 [SCORM 播放器](agent.md#scorm-课件可选) 和[带浏览器能力的 Agent](agent.md#ai-生成课件)。仅上传已有的 SCORM 包时，只需要配置播放器。

## 第三方登录

服务端包含企业微信、钉钉、飞书对接逻辑。当前 Web 登录页面支持用户名或邮箱加密码登录，第三方账号登录需完成前端接入和具体应用的联调后再启用。

服务端预留 `AUTH_EXTERNAL_LOGIN_ORIGIN`（部署的 HTTPS 源地址）、`AUTH_EXTERNAL_LOGIN_KEY`（32 字节随机密钥的 Base64 表示，可用 `openssl rand -base64 32` 生成）。所有 API 实例需共用同一密钥。备份数据库时也应妥善备份密钥。回调路径为 `/api/v1/org/auth/external/callback`。

## 文件存储

`storage.provider` 默认为 `local`，文件写入 `storage.local.dir`（默认 `data/attachments`）。部署时将本地目录挂载到持久存储并与数据库一起备份。多个 API 实例需要能访问同一个本地附件目录。

使用阿里云 OSS 时，在服务端配置中选择 `oss`，并填写私有 Bucket 的信息。

```yaml
storage:
  provider: oss
  oss:
    accessId: ""
    accessSecret: ""
    region: cn-hangzhou
    bucket: learnify-example
    endpoint: ""
    cname: false
  local:
    dir: data/attachments
```

- 在部署环境通过 `STORAGE_OSS_ACCESS_ID` 和 `STORAGE_OSS_ACCESS_SECRET` 注入凭证。凭证需要对目标 Bucket 有 `oss:PutObject`、`oss:GetObject` 和 `oss:DeleteObject` 权限。
- `endpoint` 留空时使用 SDK 按地域选择的默认地址。可填同地域内网 Endpoint。使用绑定到 Bucket 的自定义域名时，填写该域名并设置 `cname: true`。
- 支持通过 `STORAGE_PROVIDER`、`STORAGE_LOCAL_DIR`、`STORAGE_OSS_REGION`、`STORAGE_OSS_BUCKET`、`STORAGE_OSS_ENDPOINT` 和 `STORAGE_OSS_CNAME` 覆盖 YAML。旧的 `ATTACHMENT_DIR` 仍可用。
- 切换 provider 只影响新上传。旧文件按原存储位置读取，切换后需保留原目录或 Bucket 的访问配置。

## 升级前后检查

服务启动时会同步数据库表结构、补齐内置权限并执行已注册的迁移。多个实例使用 PostgreSQL 事务锁串行初始化。升级时请同步更新 Server 和 Web，按需核对 Agent 能力。升级后复查登录、权限、附件读取和学习记录。正式切换前在隔离环境验证备份可恢复。

## 云端注册与开通

私有部署默认关闭自助注册。由平台管理员在「组织管理」创建组织、选择套餐并交付首位管理员账号。使用邮件激活时，激活链接有效期为 72 小时，重新发送后旧链接失效。

官方云端设置 `CLOUD_REGISTRATION=true` 后，负责人通过邮箱验证码自助创建免费组织。组织管理员在工作台申请专业版试用，平台管理员在「组织管理 → 待处理申请 → 服务与权益」审核。通过后在原组织试用 14 天，到期恢复免费版。购买或续费线下确认，调整原组织权益。官网咨询记录不改变组织权益。

### 注册和激活邮件

在 Server 环境中配置以下参数并重启。多实例使用相同的邮件密钥。

| 变量 | 说明 |
| --- | --- |
| `PUBLIC_WEB_URL` | 用户可访问的 Web 根地址，例如 `https://learnify.example.com` |
| `SMTP_HOST`、`SMTP_PORT` | 发信服务器主机名和隐式 TLS 端口，默认 465 |
| `SMTP_USERNAME`、`SMTP_PASSWORD` | SMTP 登录账号和密码或授权码 |
| `SMTP_FROM`、`SMTP_FROM_NAME` | 发件邮箱和显示名称 |
| `MAIL_ENCRYPTION_KEY` | 使用 `openssl rand -base64 32` 生成并妥善保存 |
