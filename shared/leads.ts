import { z } from "zod";
export const states = {
  pending: "待处理",
  following: "跟进中",
  trial: "已开通试用",
  converted: "已转正式",
  closed: "已关闭",
};
export type Status = keyof typeof states;
export const transitions: Record<Status, Status[]> = {
  pending: ["following", "trial", "converted", "closed"],
  following: ["trial", "converted", "closed"],
  trial: ["converted", "closed"],
  converted: [],
  closed: ["following"],
};
export const sizes = [
  "10 人以内",
  "11–50 人",
  "51–100 人",
  "101–500 人",
  "501–1000 人",
  "1000 人以上",
] as const;
export const channels = ["电话", "微信", "邮件", "产品演示", "其他"] as const;
export const reasons = [
  "重复申请",
  "无效联系方式",
  "暂无需求",
  "功能不满足",
  "价格原因",
  "已选择其他产品",
  "其他",
] as const;
export const sources = ["微信咨询", "客户介绍", "线下沟通", "其他"] as const;
export const privacyVersion = "1.1";
export const webSources = ["官网申请", "购买咨询", "实施咨询"] as const;
export const intents = ["trial", "purchase", "private"] as const;
export const tiers = ["100", "300", "500", "1000"] as const;
export function consultation(search: string) {
  const params = new URLSearchParams(search);
  const intent = z.enum(intents).catch("trial").parse(params.get("intent"));
  const tier =
    intent === "purchase"
      ? z.enum(tiers).catch("100").parse(params.get("tier"))
      : undefined;
  const title =
    intent === "purchase"
      ? "咨询购买专业版"
      : intent === "private"
        ? "咨询私有化实施"
        : "申请专业版试用";
  const description =
    intent === "purchase"
      ? "意向购买 " +
        tier +
        " 人档。无需注册或试用，工作人员将联系您确认报价和线下付款方式。"
      : intent === "private"
        ? "无需注册云端账号。工作人员将联系您确认部署环境、实施范围和报价。"
        : "已有组织请登录后在「我的服务」申请。试用自审核通过起 14 天，最多支持 10 人。";
  return { intent, tier, title, description };
}
export const contactSchema = z.object({
  name: z.string().trim().min(1, "请填写组织名称").max(128),
  contact: z.string().trim().min(1, "请填写联系人").max(64),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{7,15}$/, "请填写有效手机号"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(128)
    .pipe(z.email("请填写有效工作邮箱")),
  size: z.enum(["", ...sizes]),
  description: z.string().trim().max(1000),
});
export type Contact = z.infer<typeof contactSchema>;
export interface Lead extends Contact {
  id: string;
  status: Status;
  source: string;
  owner: string;
  version: number;
  createdAt: number;
  lastSubmittedAt: number;
  submissionCount: number;
  lastFollowedAt: number | null;
  nextFollow: string;
  orgId: number | null;
  orgCode: string;
  start: string;
  end: string;
  closeReason: string;
}
export interface Detail extends Lead {
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  activities: {
    id: number;
    operator: string;
    content: string;
    createdAt: number;
  }[];
  related: { id: string; name: string; status: Status }[];
}
export type Listing = {
  items: Omit<
    Lead,
    | "email"
    | "description"
    | "version"
    | "orgId"
    | "orgCode"
    | "start"
    | "closeReason"
  >[];
  total: number;
  counts: Partial<Record<Status, number>>;
  owners: string[];
};
export function day(time = Date.now()) {
  return new Date(time + 8 * 3600000).toISOString().slice(0, 10);
}
