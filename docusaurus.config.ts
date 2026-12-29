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
  { label: "进入管理端", href: app + "/dashboard" },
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
  customFields: {
    app,
    github,
    privacyEmail: process.env.PRIVACY_EMAIL || "",
    turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || "",
  },
  presets: [
    [
      "classic",
      {
        blog: false,
        sitemap: { ignorePatterns: ["**/admin", "**/admin/"] },
        docs: { sidebarPath: "./sidebars.ts", showLastUpdateTime: false },
        theme: { customCss: "./src/css/custom.css" },
      },
    ],
  ],
  themeConfig: {
    colorMode: { disableSwitch: false, defaultMode: "light" },
    navbar: {
      logo: {
        src: "img/wordmark.svg",
        srcDark: "img/wordmark-dark.svg",
        alt: "青禾学院",
        width: 128,
        height: 32,
      },
      items: [
        { label: "快速上手", activeBaseRegex: "^$", to: "/#quick-start" },
        { label: "功能", activeBaseRegex: "^$", to: "/#features" },
        { label: "部署", activeBaseRegex: "^$", to: "/#routing" },
        { label: "版本对比", to: "/pricing" },
        { label: "使用帮助", to: "/docs/start", activeBasePath: "/docs" },
        { label: "GitHub", href: github, position: "right", className: "repo" },
        {
          label: "登录",
          href: app + "/login",
          position: "right",
          className: "login",
        },
        {
          label: "免费使用",
          href: app + "/register",
          target: "_blank",
          rel: "noopener noreferrer",
          position: "right",
          className: "access",
        },
        {
          label: "管理后台",
          href: app + "/dashboard",
          position: "right",
          className: "mobile-only",
        },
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
            { label: "版本对比", to: "/pricing" },
            { label: "商业服务", to: "/docs/services" },
          ],
        },
      ],
    },
  },
} satisfies Config;
