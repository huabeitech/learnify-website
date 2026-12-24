import type { Config } from "@docusaurus/types";

const app = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const github = "https://github.com/huabeitech/learnify";
const guides = [
  { label: "本机体验", to: "/docs/start" },
  { label: "学员指南", to: "/docs/learner" },
  { label: "培训管理", to: "/docs/training" },
  { label: "开发与部署", to: "/docs/deployment" },
];
const advanced = [
  { label: "AI 生成课件", to: "/docs/courseware" },
  { label: "考试防作弊", to: "/docs/integrity" },
  { label: "考试自动批卷", to: "/docs/grading" },
];
const portals = [
  { label: "进入学员端", href: app + "/learn" },
  { label: "管理后台", href: app + "/dashboard" },
];
export default {
  title: "青禾学院",
  tagline: "Learnify · 企业培训与在线考试系统",
  favicon: "img/logo.svg",
  url: process.env.SITE_URL || "http://localhost:3300",
  baseUrl: "/",
  trailingSlash: true,
  i18n: { defaultLocale: "zh-Hans", locales: ["zh-Hans"] },
  onBrokenLinks: "throw",
  onBrokenAnchors: "throw",
  markdown: { format: "detect", hooks: { onBrokenMarkdownLinks: "throw" } },
  customFields: { app, github },
  presets: [
    [
      "classic",
      {
        blog: false,
        docs: { sidebarPath: "./sidebars.ts", showLastUpdateTime: false },
        theme: { customCss: "./src/css/custom.css" },
      },
    ],
  ],
  themeConfig: {
    colorMode: { disableSwitch: true },
    navbar: {
      title: "青禾学院",
      logo: { src: "img/logo.svg", alt: "" },
      items: [
        { label: "产品功能", activeBaseRegex: "^$", to: "/#products" },
        { label: "培训场景", activeBaseRegex: "^$", to: "/#scenarios" },
        { label: "进阶功能", type: "dropdown", items: advanced },
        { label: "部署方案", activeBaseRegex: "^$", to: "/#deployment" },
        { label: "商业服务", to: "/docs/services" },
        {
          label: "指南与帮助",
          type: "dropdown",
          items: [
            ...guides,
            { label: "常见问题", activeBaseRegex: "^$", to: "/#faq" },
          ],
        },
        { label: "GitHub", href: github, position: "right", className: "repo" },
        ...portals.map((item, i) => ({
          ...item,
          position: "right",
          className: i ? "manage" : "study",
        })),
      ],
    },
    footer: {
      style: "dark",
      links: [
        { title: "青禾学院 · Learnify", items: portals },
        { title: "使用指南", items: guides },
        {
          title: "进阶功能",
          items: advanced,
        },
        {
          title: "社区与服务",
          items: [
            { label: "GitHub", href: github },
            { label: "问题反馈", href: github + "/issues" },
            { label: "商业服务", to: "/docs/services" },
          ],
        },
      ],
    },
  },
} satisfies Config;
