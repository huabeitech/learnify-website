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
  const html = `<!doctype html><html lang="zh-CN"><body style="margin:0;background:#f2f6f3;color:#16322c;font:15px/1.6 Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #dce9e1;border-radius:12px">
<tr><td style="padding:24px;background:#115740;color:#fff;border-radius:11px 11px 0 0">
<div style="font-size:13px">青禾学院 · 客户线索</div><h1 style="font-size:23px;margin:8px 0 0">${title}</h1>
</td></tr><tr><td style="padding:24px">
<h2 style="margin:0 0 12px;font-size:20px;overflow-wrap:anywhere">${escape(n.name)}</h2>
<table width="100%" cellspacing="0" cellpadding="0" style="font-size:14px">
${fields
  .slice(1, -1)
  .map(
    ([label, value]) =>
      `<tr><th scope="row" align="left" valign="top" style="width:80px;padding:8px 12px 8px 0;border-bottom:1px solid #e5eee8;color:#425e50;font-weight:normal">${label}</th><td style="padding:8px 0;border-bottom:1px solid #e5eee8;overflow-wrap:anywhere">${escape(value)}</td></tr>`,
  )
  .join("")}
</table>
<div style="margin:20px 0;padding:14px 16px;background:#f2f6f3;border-radius:8px"><strong>需求摘要</strong><div style="white-space:pre-wrap;overflow-wrap:anywhere">${escape(fields.at(-1)![1])}</div></div>
<a href="${escape(link)}" style="display:inline-block;background:#115740;color:#fff;padding:11px 20px;border-radius:6px;text-decoration:none;font-weight:bold">查看客户详情</a>
</td></tr><tr><td style="padding:16px 24px;border-top:1px solid #e5eee8;font-size:12px;color:#425e50">此邮件由青禾学院自动发送。客户资料未经核实，查看详情需登录运营后台。</td></tr>
</table></td></tr></table></body></html>`;
  return {
    from: { name: "青禾学院", email: "support@huabei.pro" },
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

type SendNotification = (
  message: ReturnType<typeof compose>,
  env: Env,
) => Promise<string>;

async function sendSMTP(message: ReturnType<typeof compose>, env: Env) {
  if (!env.LEAD_SMTP_PASSWORD) throw Error("E_SMTP_CONFIG");
  const { WorkerMailer, LogLevel } = await import("@workermailer/smtp");
  const messageId = `<${crypto.randomUUID()}@huabei.pro>`;
  const mailer = await WorkerMailer.connect({
    host: "smtp.purelymail.com",
    port: 465,
    secure: true,
    authType: "plain",
    credentials: {
      username: message.from.email,
      password: env.LEAD_SMTP_PASSWORD,
    },
    logLevel: LogLevel.NONE,
    socketTimeoutMs: 10_000,
    responseTimeoutMs: 15_000,
  });
  try {
    await mailer.send({ ...message, headers: { "Message-ID": messageId } });
  } finally {
    await mailer.close().catch(() => {});
  }
  return messageId;
}

// A conditional claim fences concurrent submit/cron deliveries. Recover an abandoned
// claim after ten minutes. The attempt number also fences stale completions.
export async function deliver(
  env: Env,
  id: string,
  send: SendNotification = sendSMTP,
) {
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
    messageId = await send(compose(n, env.SITE_ORIGIN), env);
  } catch (error) {
    const delay = retryMinutes[claim.attempts - 1];
    const code =
      error instanceof Error
        ? (error.message.match(/\bE_[A-Z_]+\b/)?.[0] ??
          (/proxy request failed|disallowed address/i.test(error.message)
            ? "E_SMTP_CONNECT"
            : /timeout/i.test(error.message)
              ? "E_SMTP_TIMEOUT"
              : /requires authentication|supported auth method/i.test(
                    error.message,
                  )
                ? "E_SMTP_AUTH"
                : error.message
                    .match(/\b[45]\d\d [45]\.\d+\.\d+\b/)?.[0]
                    ?.replace(/[ .]/g, "_")))
        : null;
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
export async function retryDue(env: Env, send: SendNotification = sendSMTP) {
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
  for (const row of pending.results) await deliver(env, row.requestId, send);
}
