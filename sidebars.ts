import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

export default {
  guide: [
    "start",
    "learner",
    {
      type: "category",
      label: "培训管理",
      collapsed: false,
      items: ["training", "courseware", "assessment", "integrity", "grading"],
    },
    {
      type: "category",
      label: "安装与维护",
      collapsed: false,
      items: ["deployment", "agent", "development"],
    },
    "services",
  ],
} satisfies SidebarsConfig;
