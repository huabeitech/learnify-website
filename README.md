# 青禾学院 · Learnify 官网

独立的 Docusaurus 静态站。源码和图片都在本仓库，构建不需要启动 Learnify 或检出业务仓库。

## 本地开发

使用 Node.js 22 或 24 和 pnpm。运行以下命令后打开 http://localhost:3300 。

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
- 直接编辑 `docs/` 下的 Markdown 文件。新增 `docs/example.md` 后，侧栏自动收录，页面地址为 `/docs/example/`。普通 Markdown 用 .md，需要 React 组件时用 .mdx。
- 截图放在 `static/img/screens/`，文档内用 `![说明](/img/screens/example.png)` 引用。同目录文档间用 `[本机体验](start.md)` 链接。
- 现有部署、课件、考试和服务文档由 Learnify 主仓库整理而来，之后独立维护，不会自动同步。部署示例中的版本号和命令应随服务发布核对。

新文档示例：

```md
---
sidebar_position: 9
---

# 课程指派

在课程列表选择需要指派的课程。
```

## 构建和发布

```sh
pnpm typecheck
SITE_URL=https://www.example.com APP_URL=https://app.example.com pnpm build
pnpm serve
```

将两个示例地址替换为官网和业务应用的实际根地址。环境变量在构建时生效。构建会检查站内链接和锚点。将 `build/` 目录内容发布到静态站点根目录，支持目录下的 index.html 和自定义 404.html。官网与业务应用共用域名时，需由网关将业务路由、接口和 Next.js 资源转发到原应用。
