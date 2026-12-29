import { renderEmail } from "./email";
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

function compose(n: Notification, site: string) {
  const subject = n.source === "官网申请" ? "试用申请" : n.source;
  const title = (n.repeated ? "客户再次提交" : "收到新的") + subject;
  const time = new Date(n.createdAt + 8 * 3600000)
    .toISOString()
    .slice(0, 16)
    .replace("T", " ");
  return {
    from: { name: "青禾学院", email: "support@huabei.pro" },
    to: n.recipient,
    subject:
      "【青禾学院】" +
      title +
      " · " +
      n.name.replace(/[\u0000-\u001f\u007f]+/g, " ").slice(0, 64),
    ...renderEmail({
      title: n.name + (n.repeated ? "再次提交" : "提交") + subject,
      intro: n.source + "　·　" + time + "（北京时间）",
      highlight: {
        label: "客户需求",
        value: n.description.trim().slice(0, 300) || "未填写",
      },
      fields: [
        ["联系人", n.contact],
        ["预计人数", n.size || "未填写"],
        [
          "手机号",
          n.phone.slice(0, n.phone.length < 9 ? 1 : 3) +
            "****" +
            n.phone.slice(-4),
        ],
        ["工作邮箱", n.email[0] + "***@" + n.email.split("@").pop()],
      ],
      action: {
        label: "查看客户详情",
        url: site + "/admin/?lead=" + encodeURIComponent(n.leadId),
      },
      note: "查看完整联系方式需登录运营后台。",
    }),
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
