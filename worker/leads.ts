import { z } from "zod";
import { HTTPException } from "hono/http-exception";
import {
  contactSchema,
  privacyVersion,
  states,
  sources,
  webSources,
  intents,
  tiers,
  reasons,
  channels,
  transitions,
  type Detail,
  type Status,
} from "../shared/leads";
import type { Env } from "./security";
type DB = Env["DB"];
export const publicForm = contactSchema.extend({
  intent: z.enum(intents).default("trial"),
  tier: z.enum(tiers).optional(),
  requestId: z.uuid(),
  privacyAccepted: z.literal(true),
  privacyVersion: z.literal(privacyVersion),
  turnstileToken: z.string().min(1).max(2048),
  referrer: z
    .string()
    .max(256)
    .regex(/^([/][^?#]*)?$/)
    .default(""),
  utmSource: z.string().max(100).default(""),
  utmMedium: z.string().max(100).default(""),
  utmCampaign: z.string().max(100).default(""),
});
export const manualForm = contactSchema.extend({ source: z.enum(sources) });
const key = (name: string) =>
  name.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
export function conflict(message = "客户资料已变化，请刷新后重试") {
  throw new HTTPException(409, { message });
}

export async function create(
  db: DB,
  data: z.infer<typeof publicForm> | z.infer<typeof manualForm>,
  operator: string,
  recipient?: string,
) {
  const now = Date.now(),
    id = crypto.randomUUID(),
    org = key(data.name);
  const manual = "source" in data,
    source = manual
      ? data.source
      : data.intent === "purchase"
        ? "购买咨询"
        : data.intent === "private"
          ? "实施咨询"
          : "官网申请";
  const description =
    manual || data.intent === "trial"
      ? data.description
      : [
          data.intent === "purchase"
            ? "专业版购买咨询" + (data.tier ? " · " + data.tier + " 人档" : "")
            : "私有化实施咨询",
          data.description,
        ]
          .filter(Boolean)
          .join("\n");
  if (description.length > 1000)
    throw new HTTPException(400, { message: "需求描述过长，请缩短后重试" });
  const requestId = manual ? crypto.randomUUID() : data.requestId;
  const privacy = manual ? null : data.privacyVersion;
  // Only the first request creates a lead. A second submission never replaces verified contact details.
  const insert = db
    .prepare(
      `INSERT INTO leads
 (id,name,organizationKey,contact,phone,email,size,description,source,referrer,utmSource,utmMedium,utmCampaign,privacyVersion,consentedAt,createdAt,updatedAt,lastSubmittedAt)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM lead_submissions WHERE requestId=?)
 ON CONFLICT(organizationKey,email) WHERE status <> 'closed' DO NOTHING`,
    )
    .bind(
      id,
      data.name,
      org,
      data.contact,
      data.phone,
      data.email,
      data.size,
      description,
      source,
      manual ? "" : data.referrer,
      manual ? "" : data.utmSource,
      manual ? "" : data.utmMedium,
      manual ? "" : data.utmCampaign,
      privacy,
      manual ? null : now,
      now,
      now,
      now,
      requestId,
    );
  const statements = [
    insert,
    db
      .prepare(
        `INSERT INTO lead_submissions(requestId,leadId,source,description,createdAt,privacyVersion)
 SELECT ?,id,?,?,?,? FROM leads WHERE organizationKey=? AND email=? AND status<>'closed' AND (?=0 OR id=?)
 ON CONFLICT(requestId) DO NOTHING`,
      )
      .bind(
        requestId,
        source,
        description,
        now,
        privacy,
        org,
        data.email,
        Number(manual),
        id,
      ),
    db
      .prepare(
        `UPDATE leads SET submissionCount=submissionCount+1,lastSubmittedAt=?,updatedAt=?,version=version+1
 WHERE changes()=1 AND id=(SELECT leadId FROM lead_submissions WHERE requestId=?)`,
      )
      .bind(now, now, requestId),
    db
      .prepare(
        `INSERT INTO lead_activities(leadId,operator,content,createdAt)
 SELECT leadId,?,CASE WHEN leadId=? THEN ? ELSE '再次提交申请 '||description END,?
 FROM lead_submissions WHERE requestId=? AND changes()=1`,
      )
      .bind(
        operator,
        id,
        manual
          ? "手动新增客户"
          : "官网提交" + (source === "官网申请" ? "试用申请" : source),
        now,
        requestId,
      ),
  ];
  // The preceding activity insert changes one row only for a fresh submission.
  if (!manual && recipient) {
    statements.push(
      db
        .prepare(
          `INSERT INTO lead_notifications(requestId,leadId,recipient,repeated,createdAt,nextAttempt)
     SELECT requestId,leadId,?,leadId<>?,createdAt,createdAt FROM lead_submissions
     WHERE requestId=? AND changes()=1`,
        )
        .bind(recipient, id, requestId),
    );
  }
  const [created] = await db.batch(statements);
  if (manual && !created.meta.changes)
    conflict("同一组织和邮箱已有客户，请搜索后跟进");
  return manual ? id : null;
}
const date = z.iso.date();
const filters = z.object({
  status: z.enum(Object.keys(states) as Status[]).optional(),
  source: z.enum([...webSources, ...sources]).optional(),
  owner: z.string().max(128).optional(),
  keyword: z.string().trim().max(128).optional(),
  from: date.optional(),
  to: date.optional(),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export async function list(
  db: DB,
  params: Record<string, string | undefined>,
  actor: string,
) {
  const q = filters.parse(params);
  if (q.from && q.to && q.from > q.to)
    throw new HTTPException(400, { message: "结束日期不能早于开始日期" });
  const where = ["1=1"],
    args: (string | number)[] = [];
  if (q.source) {
    where.push("source=?");
    args.push(q.source);
  }
  if (q.owner) {
    where.push("owner=?");
    args.push(q.owner === "me" ? actor : q.owner);
  }
  if (q.from) {
    where.push("createdAt>=?");
    args.push(Date.parse(q.from + "T00:00:00+08:00"));
  }
  if (q.to) {
    where.push("createdAt<?");
    args.push(Date.parse(q.to + "T00:00:00+08:00") + 86400000);
  }
  if (q.keyword) {
    where.push(
      "(instr(organizationKey,?) OR instr(contact,?) OR phone=? OR email=?)",
    );
    args.push(key(q.keyword), q.keyword, q.keyword, q.keyword.toLowerCase());
  }
  const condition = where.join(" AND ");
  const [counts, rows, owners] = await db.batch<Record<string, unknown>>([
    db
      .prepare(
        "SELECT status,count(*) n FROM leads WHERE " +
          condition +
          " GROUP BY status",
      )
      .bind(...args),
    db
      .prepare(
        `SELECT id,name,contact,substr(phone,1,CASE WHEN length(phone)<9 THEN 1 ELSE 3 END)||'****'||substr(phone,-4) phone,
 size,source,owner,status,createdAt,lastSubmittedAt,lastFollowedAt,nextFollow,end,submissionCount
 FROM leads WHERE ${condition} ${q.status ? "AND status=?" : ""} ORDER BY lastSubmittedAt DESC,id LIMIT ? OFFSET ?`,
      )
      .bind(
        ...args,
        ...(q.status ? [q.status] : []),
        q.pageSize,
        (q.page - 1) * q.pageSize,
      ),
    db.prepare(
      "SELECT DISTINCT owner FROM leads WHERE owner<>'' ORDER BY owner",
    ),
  ]);
  const totals = Object.fromEntries(
    counts.results.map((r) => [String(r.status), Number(r.n)]),
  );
  return {
    items: rows.results,
    owners: owners.results.map((r) => r.owner),
    counts: totals,
    total: q.status
      ? totals[q.status] || 0
      : Object.values(totals).reduce((a, b) => a + b, 0),
  };
}
async function get(db: DB, id: string) {
  const lead = await db
    .prepare("SELECT * FROM leads WHERE id=?")
    .bind(id)
    .first<Detail & { organizationKey: string }>();
  if (!lead) throw new HTTPException(404, { message: "客户不存在" });
  return lead;
}
export async function detail(db: DB, id: string) {
  const { organizationKey, ...lead } = await get(db, id);
  const [activities, related] = await db.batch([
    db
      .prepare(
        "SELECT id,operator,content,createdAt FROM lead_activities WHERE leadId=? ORDER BY id DESC",
      )
      .bind(id),
    db
      .prepare(
        "SELECT id,name,status FROM leads WHERE id<>? AND (organizationKey=? OR phone=? OR email=?) ORDER BY lastSubmittedAt DESC LIMIT 10",
      )
      .bind(id, organizationKey, lead.phone, lead.email),
  ]);
  return { ...lead, activities: activities.results, related: related.results };
}
const trial = z
  .object({
    orgId: z.coerce.number().int().positive(),
    orgCode: z.string().regex(/^[a-z0-9_-]{1,64}$/),
    start: date,
    end: date,
    note: z.string().trim().max(500).default(""),
  })
  .refine((v) => v.start <= v.end);
const follow = z.object({
  channel: z.enum(channels),
  content: z.string().trim().min(1).max(2000),
  nextFollow: z.union([date, z.literal("")]),
});
const assignment = z.object({
  owner: z.union([z.email().max(128), z.literal("")]),
});
export async function update(
  db: DB,
  id: string,
  kind: string,
  body: unknown,
  actor: string,
) {
  const { version } = z
    .object({ version: z.number().int().positive() })
    .parse(body);
  const lead = await get(db, id);
  if (lead.version !== version) conflict();
  const now = Date.now();
  let patch: Record<string, string | number> = {},
    message = "";
  switch (kind) {
    case "edit": {
      const v = contactSchema.parse(body);
      patch = { ...v, organizationKey: key(v.name) };
      message = "修改客户资料";
      break;
    }
    case "assign": {
      const { owner } = assignment.parse(body);
      patch = { owner: owner.toLowerCase() };
      message = owner ? "负责人变更为 " + owner : "取消分配";
      break;
    }
    case "activities": {
      const v = follow.parse(body);
      patch = { lastFollowedAt: now, nextFollow: v.nextFollow };
      message =
        v.channel +
        " · " +
        v.content +
        (v.nextFollow ? "（下次跟进 " + v.nextFollow + "）" : "");
      break;
    }
    case "trial":
    case "status": {
      const next: Status =
        kind === "trial"
          ? "trial"
          : z
              .enum(["following", "converted", "closed"])
              .parse(z.object({ status: z.string() }).parse(body).status);
      if (!transitions[lead.status].includes(next))
        conflict("当前状态无法执行此操作");
      patch = { status: next, closeReason: "" };
      message = states[lead.status] + " → " + states[next];
      if (next === "trial") {
        const { note, ...v } = trial.parse(body);
        patch = { ...patch, ...v };
        message +=
          " · " + v.orgCode + " " + v.start + " 至 " + v.end + " " + note;
      } else if (next === "closed") {
        const { reason } = z.object({ reason: z.enum(reasons) }).parse(body);
        patch.closeReason = reason;
        message += " · " + reason;
        patch.nextFollow = "";
      } else if (next === "converted") {
        patch.convertedAt = now;
        patch.nextFollow = "";
      }
      break;
    }
    default:
      throw new HTTPException(404, { message: "操作不存在" });
  }
  // Keys are exclusively from the schemas above. Both statements check the same revision inside one transaction.
  const [, result] = await db.batch([
    db
      .prepare(
        "INSERT INTO lead_activities(leadId,operator,content,createdAt) SELECT id,?,?,? FROM leads WHERE id=? AND version=?",
      )
      .bind(actor, message, now, id, version),
    db
      .prepare(
        "UPDATE leads SET " +
          Object.keys(patch)
            .map((k) => k + "=?")
            .join(",") +
          ",updatedAt=?,version=version+1 WHERE id=? AND version=?",
      )
      .bind(...Object.values(patch), now, id, version),
  ]);
  if (!result.meta.changes) conflict();
}
