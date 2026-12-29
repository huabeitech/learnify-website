# 青禾学院 · Learnify 官网

独立的 Docusaurus 静态站。源码和图片都在本仓库，构建不需要启动 Learnify 或检出业务仓库。

## 本地开发

使用 Node.js 22.18+ 或 24 和 pnpm。运行以下命令后打开 http://localhost:3300 。

```sh
pnpm install --frozen-lockfile
pnpm start
```

学员端和管理后台默认指向 http://localhost:3000 的 /learn 和 /dashboard。如果使用 Learnify 的本机演示环境，改用以下命令。

```sh
APP_URL=http://127.0.0.1:3100 pnpm start
```

## 内容维护

- 首页文案和示例数据在 `src/content.ts`，页面与样式在 `src/pages/`。导航、页脚和站点信息在 `docusaurus.config.ts`。
- 直接编辑 `docs/` 下的 Markdown 文件。新增 `docs/example.md` 后，将 `example` 加入 `sidebars.ts` 的对应分组，页面地址为 `/docs/example/`。普通 Markdown 用 .md，需要 React 组件时用 .mdx。
- 截图放在 `static/img/screens/`，文档内用 `![说明](/img/screens/example.png)` 引用。同目录文档间用 `[本机体验](start.md)` 链接。
- 现有部署、课件、考试和服务文档由 Learnify 主仓库整理而来，之后独立维护，不会自动同步。部署示例中的版本号和命令应随服务发布核对。

新文档示例：

```md
---
sidebar_label: 课程指派
---

# 课程指派

打开「课程指派 → 指派学习」，选择已上架的课程。
```

## 构建和发布

```sh
pnpm typecheck
SITE_URL=https://www.example.com APP_URL=https://app.example.com pnpm build
pnpm serve
```

将两个示例地址替换为官网和业务应用的实际根地址。环境变量在构建时生效。构建会检查站内链接和锚点。仅托管文档时，将 `build/` 目录内容发布到静态站点根目录，支持目录下的 index.html 和自定义 404.html。官网与业务应用共用域名时，需由网关将业务路由、接口和 Next.js 资源转发到原应用。

### Cloudflare 生产环境

官网咨询和客户管理需要同时发布 Worker 与静态资源。首次合并前按下方清单配置生产环境。

[官网](https://learnify.huabei.pro/) 由 Cloudflare Workers 托管。[学员端](https://learnify-app.huabei.pro/learn)和[管理后台](https://learnify-app.huabei.pro/dashboard)使用独立的业务域名。

在 Workers Builds 中连接 `huabeitech/learnify-website`，生产分支为 `main`，根目录为 `/`。构建命令为 `pnpm run build:cloudflare`，部署命令为 `pnpm run deploy:cloudflare`，关闭其他分支的预览构建。完成连接后，推送到 `main` 会触发发布。可在 Cloudflare 的 `learnify-website` 构建记录中按提交号核对结果。

本地可用 Node.js 24 和 package.json 指定的 pnpm 版本预检生产构建。以下命令不会发布。

```sh
pnpm install --frozen-lockfile
pnpm run build:cloudflare
pnpm run deploy:cloudflare --dry-run
```

## 注册、咨询与客户管理

官网「免费使用」和「申请专业版试用」在新标签页打开 `APP_URL` 对应的业务平台。上线前先在该平台配置邮件并设置 `CLOUD_REGISTRATION=true`，确认能自助创建免费组织。已登录组织的试用审核、购买咨询在平台「组织管理 → 待处理申请」处理。

官网的购买咨询、私有化实施咨询及旧 `/apply/` 试用意向使用同域 Hono 接口和独立 D1。客户管理中可以直接登记正式成交，登记不改变平台权益。

### 本地开发与验证

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm run build:cloudflare
node scripts/smoke.mjs
pnpm run deploy:cloudflare --dry-run
pnpm run dev:leads
```

在同一浏览器中打开 [申请页](http://127.0.0.1:8790/apply/) 和 [客户管理](http://127.0.0.1:8790/admin/)。只使用虚构资料。本地脚本使用 Miniflare、测试身份和模拟的人机验证结果，仅监听上述回环地址，不可作为公网服务。数据库位于 `.cloudflare/local-leads-v1`，首次运行自动建表。修改源码后重新构建并重启。单独执行 `pnpm start` 只运行 Docusaurus。

生产入口为 `worker/index.ts`，使用真实 Access JWT 和 Turnstile Siteverify。构建脚本将 Worker 和 Docusaurus 资源一起写入 Cloudflare Build Output，部署命令读取预构建产物。缺少站点公钥、隐私联系邮箱或线索收件邮箱时只能做 dry-run。生产预检使用编译后的 Worker 及其路由配置验证公开页面、未授权访问和站点地图。

### 首次发布清单

1. 在 Cloudflare 账号中确认客户信息处理地域、隐私告知、联系邮箱和保留策略。D1 的位置偏好不保证数据驻留中国大陆。确认 Workers Builds 的发布凭证能部署现有 Worker、使用 D1 和域名。预览和测试不要连接生产数据库。
2. 在 D1 创建 `learnify-leads`，使用 D1 控制台在空库按顺序执行 [0001_leads.sql](migrations/0001_leads.sql) 和 [0002_notifications.sql](migrations/0002_notifications.sql)，各执行一次。检查 leads、lead_submissions、lead_activities、lead_views、lead_notifications 及其索引。代码按名称绑定为 `DB`。已有同名库先核实归属与结构。
3. 在 Turnstile 新建 Managed 组件，允许 `learnify.huabei.pro`。将公钥设为 Workers Builds 的构建变量 `TURNSTILE_SITE_KEY`，私钥存入现有 Worker 运行时 Secret `TURNSTILE_SECRET_KEY`。验证动作固定为 `trial_apply`。另设构建变量 `PRIVACY_EMAIL` 为接受隐私请求的工作邮箱，会公开展示在隐私说明中。
4. 在 Zero Trust 启用 Access，创建一个 Self-hosted 应用，覆盖官网主机的 `/admin`、`/admin/*`、`/api/admin` 和 `/api/admin/*`，确认带与不带尾斜线均受保护。只允许指定运营邮箱，可用 One-time PIN，建议会话 8 小时。不要给公开申请接口 `/api/leads` 设置登录要求。所有获准人员共享客户管理权限，分配负责人不会授予登录权限。
5. 在现有 Worker 的运行时 Secrets 设置 `CF_ACCESS_TEAM_DOMAIN`（形如 team.cloudflareaccess.com，不含协议、路径）和 `CF_ACCESS_AUD`（上述同一个应用的 Audience）。三项 Secret 均须在发布前确认已保存，不能写入 Git、前端变量或构建日志。
6. 按下文完成SMTP 密钥及 LEAD_NOTIFY_TO 配置。保持原 Workers Builds 命令，使用 Node 24。配置文件绑定静态资源、D1 和限流器，限定官网来源，关闭 workers.dev 和版本预览。公开提交按来源 IP 在同一 Cloudflare 节点每 60 秒最多 5 次，业务去重另由 D1 唯一约束保证。确认限流命名空间 1024 未用于其他规则。管理页面和接口禁止公共缓存，检查自定义 Cache Rules 无覆盖。
7. 正式发布后分别用无痕窗口、未授权邮箱、授权邮箱检查登录及退出。用虚构资料验证人机校验、提交、搜索、跟进、登记，再核对旧申请和官网文档。检查 D1 读写、Worker CPU 时间和异常率。异常时回滚上一 Worker 版本及对应静态资源，保留 D1 数据，核对切换期间两端收到的申请。

### 运营说明

- 在官网 `/admin/` 处理申请。相同组织和邮箱在未关闭时再次申请会追加记录，保留核实过的原资料。联系方式或组织相近的其他记录在详情中提示。按负责人和状态筛选，查看详情会记入访问审计。跟进内容、客户状态和开通结果独立记录。
- 核实身份后先在业务平台查找组织。已有组织直接调整原组织权益。新客户按实际成交套餐创建组织，通过激活邮件或可信渠道交付账号。旧试用意向可引导客户创建免费组织后申请试用。
- 只有实际开通过试用才登记试用组织 ID、编码和有效期。直接购买和私有化实施可在成交后直接标记已转正式。官网登记不调用业务平台，禁止在备注中粘贴密码、密钥或激活链接。
- 定期人工复核无效申请关闭满 90 天和最后沟通满 12 个月的未转化线索。根据实际合同、客户请求及适用规则处理保留、更正和删除，含关联的提交、活动及访问记录。关闭线索不会删除资料。停用运营账号时同步撤销 Access 授权和会话。

### 新线索邮件与重试

- 升级已有站点时，仅需在现有 D1 执行一次 [0002_notifications.sql](migrations/0002_notifications.sql)。不会为存量申请补发。
- 通知使用 Purelymail 的 `smtp.purelymail.com:465`（TLS），发件人为 `support@huabei.pro`。在生产 Worker 保存运行时 Secret `LEAD_SMTP_PASSWORD`，使用该邮箱的应用专用密码。密钥不进入构建变量或代码。
- 在 Workers Builds 的生产构建变量中设置 `LEAD_NOTIFY_TO`（现为 `mlog1@qq.com`）。修改收件人前先确认待发队列已处理，重新构建后才能生效。
- 线上提交成功后，Worker 异步发送文字与 HTML 通知。新的申请编号产生一封通知，同编号重试不新增通知。已有客户再次提交会标注再次申请。手动新增和编辑不会触发邮件。本地 `dev:leads` 不连接真实发信服务。
- 邮件按钮指向 `/admin/?lead=<UUID>`。通过 Access 后打开详情，地址栏随即移除参数。链接本身不授予访问权限。
- 首次失败后，按 5、30、120 分钟递增等待，最多额外尝试三次。Cron 每五分钟处理至多十条到期任务，实际时间受扫描间隔、积压和平台调度影响。发送中的任务十分钟无结果会被回收。若邮件已被接受但写回前进程中断，补发仍可能导致重复邮件。
- 在 D1 用以下查询检查异常。sent 表示发信服务已接受，最终入箱仍受收件服务器影响。failed 记录需先排查SMTP 凭据、发信 DNS 和限流，尤其是 DELIVERY_UNKNOWN 应先核对邮件活动记录，避免重复发送。删除客户时通知记录级联删除。

```sql
SELECT requestId, status, attempts, lastError, datetime(nextAttempt/1000,'unixepoch') AS dueUtc
FROM lead_notifications WHERE status <> 'sent' ORDER BY nextAttempt LIMIT 50;
```
