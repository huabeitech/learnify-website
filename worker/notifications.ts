import type { Env } from "./security";

type Notification = {
  leadId: string;
  recipient: string;
  repeated: number;
  createdAt: number;
  name: string;
  contact: string;
  phone: string;
  email: string;
  size: string;
  description: string;
  source: string;
};
const minute = 60_000;
const retryMinutes = [5, 30, 120];
const due = "status IN ('pending','sending') AND nextAttempt<=?";

function escape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
function compose(n: Notification, site: string) {
  const title = n.repeated ? "客户再次申请试用" : "收到新的试用申请";
  const link = site + "/admin/?lead=" + encodeURIComponent(n.leadId);
  const fields = [
    ["组织名称", n.name],
    ["联系人", n.contact],
    [
      "手机号码",
      n.phone.slice(0, n.phone.length < 9 ? 1 : 3) + "****" + n.phone.slice(-4),
    ],
    ["工作邮箱", n.email[0] + "***@" + n.email.split("@").pop()],
    ["预计人数", n.size || "未填写"],
    ["来源", n.source],
    [
      "提交时间",
      new Date(n.createdAt + 8 * 3600000)
        .toISOString()
        .slice(0, 16)
        .replace("T", " ") + "（北京时间）",
    ],
    ["需求摘要", n.description.trim().slice(0, 300) || "未填写"],
  ];
  const text = [
    title,
    ...fields.map(([label, value]) => label + "：" + value),
    "查看客户详情 " + link,
  ].join("\n");
  const html = `<div style="max-width:580px;margin:auto;font:16px/1.7 sans-serif;color:#102d2b">
 <p style="color:#137650">青禾学院 · 客户线索</p><h2>${title}</h2>
 <table style="width:100%;text-align:left">${fields.map(([label, value]) => `<tr><th style="width:92px;vertical-align:top">${label}</th><td style="overflow-wrap:anywhere">${escape(value)}</td></tr>`).join("")}</table>
 <p><a style="display:inline-block;background:#137650;color:white;padding:10px 20px;border-radius:8px;text-decoration:none" href="${escape(link)}">查看客户详情</a></p>
 <small>客户填写的内容未经核实，请在后台跟进。此邮件由青禾学院自动发送。</small></div>`;
  return {
    from: { name: "青禾学院", email: "notify@learnify.huabei.pro" },
    to: n.recipient,
    subject:
      "【青禾学院】" +
      title +
      " · " +
      n.name.replace(/[\r\n\u0000-\u001f\u007f]+/g, " ").slice(0, 64),
    text,
    html,
  };
}

// A conditional claim fences concurrent submit/cron deliveries. Recover an abandoned
// claim after ten minutes. The attempt number also fences stale completions.
export async function deliver(env: Env, id: string) {
  const db = env.DB,
    now = Date.now();
  const claim = await db
    .prepare(
      `UPDATE lead_notifications SET status='sending',attempts=attempts+1,nextAttempt=?
 WHERE requestId=? AND ${due} AND attempts<=? RETURNING attempts`,
    )
    .bind(now + 10 * minute, id, now, retryMinutes.length)
    .first<{ attempts: number }>();
  if (!claim) return;
  const n = await db
    .prepare(
      `SELECT n.leadId,n.recipient,n.repeated,n.createdAt,l.name,l.contact,l.phone,l.email,l.size,s.description,s.source
 FROM lead_notifications n JOIN leads l ON l.id=n.leadId JOIN lead_submissions s ON s.requestId=n.requestId WHERE n.requestId=?`,
    )
    .bind(id)
    .first<Notification>();
  if (!n) return;
  let messageId: string;
  try {
    if (n.recipient !== env.LEAD_NOTIFY_TO) throw Error("Recipient changed");
    const result = await env.MAIL.send(compose(n, env.SITE_ORIGIN));
    messageId = result.messageId;
  } catch (error) {
    const delay = retryMinutes[claim.attempts - 1];
    const code =
      error instanceof Error ? error.message.match(/\bE_[A-Z_]+\b/)?.[0] : null;
    await db
      .prepare(
        `UPDATE lead_notifications SET status=?,nextAttempt=?,lastError=?
 WHERE requestId=? AND status='sending' AND attempts=?`,
      )
      .bind(
        delay ? "pending" : "failed",
        Date.now() + (delay || 0) * minute,
        code || "SEND_FAILED",
        id,
        claim.attempts,
      )
      .run();
    console.warn(
      "Lead mail delivery failed",
      id,
      claim.attempts,
      code || "SEND_FAILED",
    );
    return;
  }
  await db
    .prepare(
      `UPDATE lead_notifications SET status='sent',sentAt=?,messageId=?,lastError=NULL
 WHERE requestId=? AND status='sending' AND attempts=?`,
    )
    .bind(Date.now(), messageId, id, claim.attempts)
    .run();
}
export async function retryDue(env: Env) {
  const now = Date.now();
  await env.DB.prepare(
    "UPDATE lead_notifications SET status='failed',lastError='DELIVERY_UNKNOWN' WHERE status='sending' AND nextAttempt<=? AND attempts>?",
  )
    .bind(now, retryMinutes.length)
    .run();
  const pending = await env.DB.prepare(
    `SELECT requestId FROM lead_notifications WHERE ${due} ORDER BY nextAttempt LIMIT 10`,
  )
    .bind(now)
    .all<{ requestId: string }>();
  for (const row of pending.results) await deliver(env, row.requestId);
}
