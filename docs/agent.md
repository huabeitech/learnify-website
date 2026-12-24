---
sidebar_label: Agent 与课件播放器
---

# 配置文档转换、AI 服务和课件播放器

先按[部署指南](deployment.md)启动 Server 和 Web。根据要使用的功能，选择需要的组件。

| 目标 | 要配置的组件 | 如何验证 |
| --- | --- | --- |
| DOCX 预览 | Agent，不需要模型 | 上传一份带表格的 DOCX 并查看分页 |
| 识别试卷 | Agent 和多模态模型 | 用脱敏样卷核对题图、选项和答案 |
| AI 阅卷 | 支持批卷任务的 Agent 和模型 | 用带评分标准的问答题验证结果 |
| 播放已有 SCORM 包 | 独立播放域名和密钥 | 用学员账号完成任务并重新打开 |
| AI 生成课件 | 播放器、Agent、模型和浏览器能力 | 生成一项任务，检查手机和桌面试学 |

## Agent 配置

官方 Agent 是可选的闭源服务，镜像为 `ghcr.io/huabeitech/learnify-agent`。使用许可见镜像中的 `/app/LICENSE.txt`。按[部署示例](https://github.com/huabeitech/learnify/blob/main/deploy/docker/compose.yaml)选用与目标功能匹配的版本，需要指定版本时设置 `AGENT_IMAGE`。

Server 和 Agent 共用同一份随机 `AGENT_TOKEN`。模型密钥只提供给 Agent。只做 DOCX 转换时，下列三个模型参数可以同时留空。

```dotenv
AI_ENDPOINT=
AI_MODEL=
AI_API_KEY=
```

| 环境变量 | 用途 |
| --- | --- |
| `LEARNIFY_SERVER_URL` | Agent 访问 Server 的地址。Compose 已配置为 `http://server:8080`，跨主机时使用可信的 HTTPS 地址 |
| `AI_ENDPOINT` | OpenAI 兼容服务的 Base URL，例如 `https://example.com/compatible-mode/v1` |
| `AI_MODEL` | 请求使用的模型名称 |
| `AI_API_KEY` | 服务密钥，免鉴权的接口可留空 |
| `AI_TIMEOUT_SECONDS` | 单次请求超时秒数，默认 90 |

离线部署时，在与目标机器架构一致的联网机器上拉取镜像并用 `docker image save` 导出，传输到目标机器后执行 `docker image load`。在部署环境文件中将 `AGENT_IMAGE` 设为已加载的镜像名，跳过下方 pull 步骤。Server、Web、数据库镜像及模型服务也需要预先准备。

## 启动与自检

Agent 主动请求 Server 领取任务。它只需要访问 Server 和模型服务，无需数据库凭据、附件卷或入站端口。仅在可信网络开放 `/internal/v1/`，跨主机传输使用 HTTPS。

在项目根目录执行下列命令。先确认 Server 健康检查通过。Agent 自检会检查配置和转换工具，不调用模型。通过后再启动服务，用一份允许发送的样卷验证实际效果。

如果 Docker 宿主机启用了 AppArmor（例如 Ubuntu 24.04），请先在宿主机执行 `sudo apparmor_parser -r deploy/docker/learnify-agent.apparmor`，为文档转换加载[专用规则](https://github.com/huabeitech/learnify/blob/main/deploy/docker/learnify-agent.apparmor)。随后在下方涉及 Agent 的每条命令中，紧跟 `-f deploy/docker/compose.yaml` 加上 `-f deploy/docker/compose.apparmor.yaml`。宿主机重启后需重新加载该规则，或将其安装到系统的 AppArmor 配置目录以便随系统加载。

```sh
docker compose --env-file /etc/learnify/deploy.env -f deploy/docker/compose.yaml up -d server web
# 仅在需要 Agent 时继续。先确认 /api/v1/system/health 正常。
docker compose --env-file /etc/learnify/deploy.env -f deploy/docker/compose.yaml pull agent
docker compose --env-file /etc/learnify/deploy.env -f deploy/docker/compose.yaml run --rm --no-deps agent -check
docker compose --env-file /etc/learnify/deploy.env -f deploy/docker/compose.yaml up -d agent
```

Agent 镜像随附转换工具、中文和数学字体。示例使用非 root 用户、只读根文件系统、独立 tmpfs 和专用 [seccomp 规则](https://github.com/huabeitech/learnify/blob/main/deploy/docker/agent-seccomp.json)，允许 Bubblewrap 在非特权用户命名空间内创建隔离挂载。宿主机仍须支持非特权用户命名空间。更换宿主架构、内核或基础镜像后复跑自检和实际样卷。不要用特权容器或取消隔离解决自检失败。

## 试卷识别

在组织后台「考试管理 → 试卷导入」一次提交同一份试卷的题面、答案和解析。上传时不用指定文件角色。支持最多 10 个 DOCX 或 PDF，每个不超过 10 MiB，合计不超过 50 MiB，可另贴一段文本。后台处理结束后由创建人校对、保存、预览和发布。发布会同时写入题库和试卷，考试须另行创建。

### 运行多模态 Agent

所有试卷导入都由 Agent 执行。业务记录与 AI 任务一一关联，原件按上传顺序登记。扫描版和文字版 PDF 使用相同的页面读取工具。Excel 题库导入独立运行。

1. 在 Server 配置 PostgreSQL 和 Storage。单机可用持久化的 Local 目录，多个 Server 实例须访问同一份文件，可使用 OSS。服务启动时按现有模型初始化任务、工作空间和题图记录。**切换默认存储后要保留原来的配置、目录或 Bucket**，已登记对象仍按原驱动及对象键读取和删除。已发布素材可继续使用原物理位置，不能按工作空间路径批量过期。
2. 在 Agent 配置 `AI_ENDPOINT`、`AI_MODEL`、`AI_API_KEY`。模型需支持 OpenAI 兼容的多轮工具调用、图片输入和 JSON 对象响应。Agent 会将原文、页图和裁图发送给所选服务，请提前确认资料允许交给该服务处理。请先用允许发送的样卷验证所选服务，实际导入会产生模型用量。
3. 官方镜像内置 Poppler、LibreOffice Writer、bubblewrap、prlimit 和字体。宿主机需要支持非特权用户命名空间。额外的中文和数学字体需按使用许可安装。
4. 按上方命令先启动 Server，再执行 Agent 自检，验证内部 API、鉴权、模型配置、临时目录和 PDF、Word 渲染。自检不调用模型、不注册实例、不领取任务。通过后再启动 Agent。为每个执行槽位预留可写的私有临时目录，当前按 256 MiB 巡检临时文件总量。Linux 转换子进程的地址空间上限为 2 GiB，单文件 64 MiB，单次转换超时 35 秒。上线前用实际样卷测量服务内存、磁盘和模型开销。
5. 从「导入记录」检查已读页数、已保存题数、原件和待核对项。失败后重试会复用已提交的批次。遇到部分材料无法读取时，负责人可选择重试或明确忽略失败材料后继续。

`AGENT_NAME` 和 `AGENT_CONCURRENCY` 配在 Agent，所有 `AI_AGENT_*` 限额配在 Server。

| 环境变量 | 默认值 | 含义 |
| --- | ---: | --- |
| `AGENT_NAME` | 主机名 | 实例展示名。每次进程启动分配独立 UUID |
| `AGENT_CONCURRENCY` | 1 | 单个 Agent 进程的执行槽位，增加时同步调整内存和临时盘 |
| `AI_AGENT_MAX_CONCURRENT` | 1 | 同一组织跨实例可同时运行的任务数 |
| `AI_AGENT_MAX_MINUTES` | 45 | 单次执行时限，单位为分钟 |
| `AI_AGENT_MAX_MODEL_CALLS` | 240 | 每项任务累计模型请求次数，包含重试 |
| `AI_AGENT_MAX_TOOL_CALLS` | 360 | 每项任务累计工具调用次数 |
| `AI_AGENT_MAX_TOKENS` | 1500000 | 按模型返回的输入和输出用量累计，达到阈值停止后续调用 |
| `AI_AGENT_MAX_PAGES` | 200 | 全部资料页或文本片段总数，单份视觉文档最多 200 页 |
| `AI_AGENT_WORKSPACE_MIB` | 128 | 单个工作空间自有文件的总配额，单位为 MiB |

### 调度与排障

- `ai_worker` 每 15 秒上报，60 秒无心跳不再参与可用性判断。检查 `status`、`agents`、`capabilities`、`running_count`、`capacity` 和最近心跳。离线记录保留 7 天。正在执行的任务每 30 秒续租，有效期 180 秒。
- `text` 支持粘贴和简单 Word，`pdf` 需要 Poppler，`docx` 还需要 Writer。所有资料必须由同一个匹配类型和版本的实例处理。能力不全的实例以 `degraded` 状态运行，每分钟复检。若工具运行时失效，任务交还并重新自检。忙碌时正常排队，没有合适实例时拒绝新提交和重试。原任务保留，服务恢复后在有效期内自动继续。
- 用 `ai_task_run.worker_id` 关联执行实例。模型自检仅校验配置，凭据、限流及多模态能力需用专用样卷验证。

原件由导入记录持有。校对稿和原件保留 30 天，保存草稿会续期。发布时仅接管实际引用的图像，提交成功后通知清理器回收其余临时对象。清理器启动时及每 5 分钟扫描到期记录，失败时保留对象位置并退避重试。未完成登记的输入会在一小时后进入兜底清理。排障时可按 `paper_import.ai_task_id` 查看 `ai_task_run` 的耗时、调用次数和用量，按 `ai_workspace.status`、`cleanup_at` 和 `failures` 检查积压。

若要复验并发上传及多实例互斥，可对专用 PostgreSQL 测试库设置 `LEARNIFY_AGENT_TEST_DSN`，运行 `go test -race -count=1 ./server/internal/services/aitask ./server/internal/http/handler/agent`。并发测试会创建独立的随机 schema，结束时删除该 schema。未指定测试库时跳过这项测试。

## SCORM 课件（可选）

默认关闭。启用前为播放器准备独立的 HTTPS 主机名和证书，在部署环境中设置 `SCORM_PLAYER_ORIGIN=https://player.example.net`，并用 `openssl rand -base64 32` 生成一次独立密钥，作为 `SCORM_TOKEN_KEY` 注入所有 Server 实例，再重建 Server 容器。启用播放域名时缺少密钥或格式不正确会导致启动失败。地址只包含协议和主机（可含端口）。与主站只区分路径或端口无法隔离 Cookie。建议使用独立注册域，确保业务 Cookie 不会发送到播放器。关闭后已有课件无法播放，请先处理在学课程。

| 环境变量 | 默认值 | 用途 |
| --- | --- | --- |
| `SCORM_PLAYER_ORIGIN` | 空 | 播放器源，留空隐藏新增入口并关闭课件接口 |
| `SCORM_TOKEN_KEY` | 空 | 32 字节随机密钥的标准 Base64 编码。关闭功能时无需设置，不要提交到版本库 |
| `SCORM_MAX_UPLOAD_MB` | 500 | 单个 ZIP 的 MiB 上限 |
| `SCORM_MAX_EXTRACT_MB` | 2048 | 单包解压后的 MiB 上限 |
| `SCORM_MAX_FILES` | 10000 | 单包文件数量上限 |
| `SCORM_WORKERS` | 2 | 每个 Server 的解析并发数 |

播放器域名的 Nginx 示例（按实际证书和 Server 端口修改）如下。不要在这个域名代理 Web 或业务 API。播放地址含临时凭据，在网关和监控中关闭路径记录和缓存。存储桶及解压目录保持私有。

```nginx
server {
    listen 443 ssl;
    server_name player.example.net;
    ssl_certificate /etc/nginx/player/fullchain.pem;
    ssl_certificate_key /etc/nginx/player/privkey.pem;
    location /play/ {
        access_log off;
        # CSP 响应头会多次引用包含加密凭证的资源路径。
        proxy_buffer_size 32k;
        proxy_buffers 8 16k;
        proxy_set_header Host $http_host;
        proxy_set_header Cookie "";
        proxy_set_header Authorization "";
        proxy_pass http://127.0.0.1:8080;
    }
    location / { return 404; }
}
```

在主站为上传路径 `/api/v1/org/training/course-scorm-packages` 放宽请求体限制，默认配置下可设 `client_max_body_size 501m`，给 multipart 边界留出空间。主站代理应保留 Origin，若设置 CSP，需允许 iframe 加载播放器域名。为并发解包预留临时磁盘空间。

多实例部署需使用一致的 `APP_ENV`、播放器域名和密钥，共享数据库及课件存储（同一对象存储或共享挂载目录）。启动、资源读取和进度保存可落到不同实例，无需会话粘性。播放凭证使用 AES-256-GCM 加密，有效期 4 小时。密钥与域名保持不变时，实例重启不影响凭证。过期后重新打开章节即可从最后成功保存的位置继续。

已签发的资源链接无法单独撤销，保存进度时仍校验登录身份和学习权限。更换密钥会使旧凭证失效，请同步更新所有实例并通知学员重新打开章节。

在组织后台课程编辑中添加 SCORM 章节，上传根目录包含 `imsmanifest.xml` 的 ZIP。支持 SCORM 1.2 和 2004 基础运行时，多个学习单元按清单顺序展示。复杂编排和依赖外部网络的资源不在支持范围内。各课件共享播放器源，只导入可信来源的包。预览不会写入学习记录。发布前确认每个单元均能上报所选的完成或通过状态，单纯达到学习时长不会完成章节。需要考试合格时选择「课件考核通过」。续学位置取决于课件主动保存的信息。成绩由课件脚本上报，不宜作为高风险考试的唯一凭据。

## AI 生成课件

启用 SCORM 后，核对 Server、Web 和 Agent 版本。当前源码需要 Agent 支持 `courseware.generate` **v5** 和 `browser` 能力。反向代理要保留播放器的 Content-Security-Policy 响应头。

1. **升级前**，等待在途任务完成，备份数据库和附件。制作台使用第 4 版结构化源稿，不能转换旧版源稿。需要保留的旧作品请先导出 ZIP。已经使用的课件包和学习记录可以继续使用。
2. **启动时**，用 `agent -check` 确认能力列表中包含 `browser`。官方 Linux 镜像内置 Chromium 和 Playwright。启动时会用内置示例分别试学桌面和手机布局，环境不满足时不领取课件任务。
3. **配置模型**，使用支持 JSON 输出和 Chat Completions 流式回复的模型。上传图片或有插图的文档时需要视觉输入能力。PDF 提取依赖 Poppler，DOCX 还需要 LibreOffice。
4. **可选配图**，设置 `AI_IMAGE_ENDPOINT`、`AI_IMAGE_MODEL` 和 `AI_IMAGE_API_KEY`。图像服务需支持 `POST /images/generations`，在 `data[].b64_json` 返回 PNG 或 JPEG。没有配图服务时，课件使用无图布局。

对话和版本按组织和创建人保存。模型可能收到当前课件、参考资料、文档插图页、引用、最近十轮对话和不同宽度下的页面截图。使用的图片会嵌入课件包。先用公开或脱敏资料[制作一节示例课](courseware.md)，验证生成、试学和发布。
