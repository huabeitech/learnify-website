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
  pending: ["following", "trial", "closed"],
  following: ["trial", "closed"],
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
export const privacyVersion = "1.0";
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
