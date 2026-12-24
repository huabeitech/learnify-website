---
sidebar_label: 本地开发
---

# 从源码启动开发环境

本页适合需要修改 Learnify 源码的开发者。只想使用现成镜像，请看[部署与组织初始化](deployment.md)。

## 本地启动

准备 Go（见 `go.work`）、Node.js 22.13 或更高版本、pnpm 10.30.2、Task（本地验证版本 3.53.1）和一个空的 PostgreSQL 数据库。数据库账号需要能在目标 schema 建表和建索引。

1. 在仓库根目录运行 `task setup`。
2. 创建 `server/config/.env`，按下例填写自己的数据库连接及平台管理员的用户名、邮箱和密码。

   ```dotenv
   DB_DSN="host=127.0.0.1 port=5432 user=YOUR_DB_USER password=YOUR_DB_PASSWORD dbname=learnify sslmode=disable"
   AUTH_INITIAL_ADMIN_USERNAME=platform
   AUTH_INITIAL_ADMIN_EMAIL=platform@example.com
   AUTH_INITIAL_ADMIN_PASSWORD=
   ```

   只有尚无平台管理员时，启动配置才会创建首个账号。平台管理员使用邮箱登录。密码至少 8 位，并包含字母和数字。

3. 如已检出 Agent，在 `server/config/.env` 和 `agent/config/.env` 中设置相同的随机 `AGENT_TOKEN`。只在 Agent 端填写模型配置，具体见[Agent 配置](agent.md)。没有 Agent 源码可跳过此步。
4. 运行 `task doctor` 检查工具、Web 依赖、环境变量与本地 `.env`，按提示补齐缺项。此命令不解析 YAML，不连接数据库、Server 或模型服务。Go 格式化工具的安装命令见[下文](#go-代码格式化)。
5. 运行 `task dev`。Server 健康检查通过后，脚本会启动 Web，并在存在 `agent/go.mod` 时从源码运行 Agent。此过程无需 Docker，也不会下载 Agent 镜像。Agent 退出后 Server 与 Web 继续运行。按 Ctrl+C 停止本次启动的服务。
6. 服务启动后，通过[平台页面创建第一个组织](deployment.md#创建第一个组织)，或使用下方脚本。

### 常用任务

在仓库根目录运行 `task` 查看全部命令。以下聚合任务自动跳过未检出的 Agent。

| 任务 | 用途 |
| --- | --- |
| `task setup` | 下载 Go 依赖，按锁文件安装 Web 工作区依赖 |
| `task gen` | 生成 ORM 查询代码、枚举和权限目录 |
| `task fmt` | 格式化 Go 与 Web 源码，会修改文件 |
| `task check` | 运行 Go 格式检查、go vet、TypeScript、ESLint 和 Prettier 检查，不修复源码 |
| `task test` | 测试 Server、shared 和本地 Agent |
| `task build` | 将 Go 二进制写入 `dist/`，将 Web 生产构建写入 `web/.next/` |
| `task clean` | 删除上述构建产物、Web 依赖及生成的 PDF.js 资源，保留配置、业务数据和共享依赖缓存 |

需要断点调试时，使用 IDE 启动目标进程，在其他终端按需运行 `task dev:server`、`task dev:web` 或 `task dev:agent`，避免重复启动同一进程。Go 进程的工作目录分别为 `server/` 和 `agent/`，入口分别为 `./cmd/server` 和 `./cmd/agent`。修改 Go 源码后需重启相应进程。

联合启动时，脚本根据 Server 的 `SERVER_PORT`（默认 8080）设置本地服务地址。单独启动时如修改了端口，请相应设置 Web 的 `LEARNIFY_API_ORIGIN` 和 Agent 的 `LEARNIFY_SERVER_URL`。Server 就绪后，可单独运行 `task check:agent` 检查鉴权和文档工具，无需启动常驻 Agent。该命令不包含在 `task check` 中。

## 通过 API 创建组织

也可以在受信网络内通过 Server API 创建组织。下面的脚本在本机调用默认端口，创建一个组织及其首位管理员。先确保是目标实例，账号邮箱互不重复，密码至少 8 位并包含字母和数字。脚本需要 Python 3，密码在终端交互输入。

```sh
python3 - <<'PYTHON'
import getpass, json, urllib.request

def post(path, data, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request("http://127.0.0.1:8080/api/v1/admin/" + path,
                                 json.dumps(data).encode(), headers)
    with urllib.request.urlopen(req, timeout=15) as response:
        return json.load(response)["data"]

token = post("auth/login", {
    "email": "platform@example.com", "password": getpass.getpass("平台密码 "),
})["accessToken"]
try:
    org = post("organizations", {
        "code": "training", "name": "培训中心",
        "admin": {"username": "manager", "displayName": "培训管理员",
                  "email": "manager@example.com",
                  "password": getpass.getpass("新组织管理员密码 ")},
    }, token)
    print("已创建", org["name"])
finally:
    post("auth/logout", {}, token)
PYTHON
```

请替换示例邮箱、组织名称和编码。编码只用小写字母、数字、下划线和短横线。创建成功后用组织管理员邮箱进入 [管理后台](http://localhost:3000/dashboard)，在人员管理中添加学员。普通学员从 [学员端](http://localhost:3000/learn) 进入。平台管理 API 应限制在可信管理网络。

## 数据库初始化与验证

服务启动时通过 GORM `AutoMigrate` 同步表结构，补齐内置权限，执行已注册的版本化迁移，再按配置初始化平台管理员。多个实例通过 PostgreSQL 事务锁串行执行初始化。迁移框架保留执行历史，跳过成功版本，失败步骤回滚并在下次启动时重试。已有管理员的密码不会被启动配置覆盖。

- 变更模型后运行 `task gen:orm`。变更枚举或权限目录后运行 `task gen:enums`。
- 后端检查运行 `task check:go` 和 `task test`。
- Web 使用 Next.js。运行时将 `LEARNIFY_API_ORIGIN` 设为 Web 进程可访问的 Go 服务源地址，默认 `http://127.0.0.1:8080`。执行 `task build:web` 构建，再用 `pnpm --dir web start` 启动。在构建时需要访问 Google Fonts。修改代理目标后重启 Web 容器或进程即可。
- 独立部署示例包含 Server、Web 与可选的 Agent。请另行部署数据库、TLS 入口与备份。Next.js 会代理 `/api/v1/`，对外入口应限制 `/api/v1/admin/`，不要把内部 Agent 接口暴露给浏览器。上线前用独立环境验证权限、附件读写、备份恢复和升级流程。

开发约定见[技术规范](https://github.com/huabeitech/learnify/blob/main/docs/技术规范.md)。

## Go 代码格式化

首次使用时安装格式化工具，并确保 Go 的二进制安装目录已加入 `PATH`。

```bash
go install github.com/segmentio/golines@v0.13.0
go install github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.13.2
```

在仓库根目录运行 `task fmt:go` 应用格式，提交前运行 `task check:go` 检查差异。行宽目标为 100 列，导入由 `goimports` 整理，生成文件跳过格式化。安装 VS Code Go 扩展后，手动保存 Go 文件会自动格式化并整理导入。
