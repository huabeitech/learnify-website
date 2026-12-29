import { deliver, retryDue } from "../worker/notifications";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { readFile } from "node:fs/promises";
import { createApp } from "../worker/index";
import type { Env } from "../worker/security";
const origin = "https://learnify.huabei.pro";
const form = {
  name: "示例学校",
  contact: "测试",
  email: "teacher@example.com",
  phone: "13800000000",
  size: "",
  description: "测试申请",
  privacyAccepted: true,
  privacyVersion: "1.1",
  turnstileToken: "ok",
  requestId: crypto.randomUUID(),
};
test("申请、重试、人工开通与状态流转", async (t) => {
  const mf = new Miniflare({
    workers: [
      {
        name: "test",
        modules: true,
        script: "export default {}",
        d1Databases: ["DB"],
      },
    ],
  });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  const sql =
    (await readFile("migrations/0001_leads.sql", "utf8")) +
    (await readFile("migrations/0002_notifications.sql", "utf8"));
  await db.batch(
    sql
      .split(";")
      .filter((s) => s.trim())
      .map((s) => db.prepare(s)),
  );
  const env = {
    SITE_ORIGIN: origin,
    LEAD_NOTIFY_TO: "operator@example.com",
    DB: db,
    LIMITER: { limit: async () => ({ success: true }) },
  } as unknown as Env;
  const app = createApp(
    async () => "operator@example.com",
    async (token) => token === "ok",
  );
  const url = "/api/admin/leads";
  const submit = "/api/leads";
  const call = async (
    path: string,
    data?: object,
    status = 200,
    method = data ? "POST" : "GET",
  ) => {
    const r = await app.request(
      origin + path,
      {
        method,
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify(data),
      },
      env,
    );
    const body = (await r.json()) as { code: number; data: any };
    assert.equal(r.status, status, JSON.stringify(body));
    assert.equal(body.code, status >= 400 ? status : 0);
    return body.data;
  };
  assert.equal((await createApp().request(origin + url, {}, env)).status, 401);
  assert.equal(
    (await createApp().request(origin + "/admin/", {}, env)).status,
    401,
  );
  assert.equal(
    (await app.request("https://other.example.com" + url, {}, env)).status,
    404,
  );
  assert.equal(
    (await app.request(origin + submit, { method: "POST" }, env)).status,
    403,
  );
  await call(submit, { ...form, privacyAccepted: false }, 400);
  await call(submit, { ...form, turnstileToken: "bad" }, 400);
  await call(submit, { ...form, phone: "x" }, 400);
  await Promise.all([call(submit, form, 201), call(submit, form, 201)]);
  await call(
    submit,
    { ...form, contact: "新联系人", requestId: crypto.randomUUID() },
    201,
  );
  const list = await call(url);
  assert.equal(list.total, 1);
  const row = list.items[0];
  assert.equal(row.contact, form.contact);
  assert.equal(row.submissionCount, 2);
  assert.equal(row.phone, "138****0000");
  assert.equal((await call(url + "?keyword=absent")).total, 0);
  const path = url + "/" + row.id;
  const lead = await call(path);
  assert.equal(lead.activities.length, 2);
  await call(path + "/assign", { owner: "operator@example.com", version: 2 });
  await call(path + "/status", { status: "following", version: 2 }, 409);
  await call(path + "/status", { status: "following", version: 3 });
  await call(path + "/activities", {
    version: 4,
    channel: "电话",
    content: "有意向",
    nextFollow: "2026-12-30",
  });
  const trial = {
    orgId: 123,
    orgCode: "sample",
    start: "2026-12-28",
    end: "2027-01-10",
  };
  await call(path + "/trial", { ...trial, version: 5 });
  await call(path + "/status", { status: "converted", version: 6 });
  assert.equal((await call(url + "?owner=me&status=converted")).total, 1);
  const other = await call(
    url,
    { ...form, name: "另一组织", source: "其他" },
    201,
  );
  const second = url + "/" + other;
  await call(second + "/trial", { ...trial, version: 1 }, 409);
  assert.equal((await call(second)).version, 1);
  await call(second + "/status", {
    status: "closed",
    reason: "重复申请",
    version: 1,
  });
  await call(second + "/status", { status: "following", version: 2 });
  await call(second, { ...form, name: "更新名称", version: 3 }, 200, "PATCH");
  assert.equal((await call(second)).name, "更新名称");
  const page = await call("/api/admin/search", { pageSize: 1, page: 2 });
  assert.equal(page.total, 2);
  assert.equal(page.items.length, 1);
  const filtered = await call("/api/admin/search", {
    keyword: form.email,
    status: "following",
  });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0].id, other);
  await call(url + "?pageSize=101", undefined, 400);
  await call(submit, { ...form, description: "x".repeat(18000) }, 413);
  env.LIMITER.limit = async () => ({ success: false });
  await call(submit, form, 429);

  // Only the two distinct public requests may create notifications.
  const { results: jobs } = await db
    .prepare("SELECT * FROM lead_notifications ORDER BY repeated")
    .all();
  assert.equal(jobs.length, 2);
  assert.deepEqual(
    jobs.map((j) => j.repeated),
    [0, 1],
  );
  const first = form.requestId;
  const secondId = String(jobs[1].requestId);
  const load = (id: string) =>
    db
      .prepare("SELECT * FROM lead_notifications WHERE requestId=?")
      .bind(id)
      .first();
  const due = async (id: string) =>
    db
      .prepare("UPDATE lead_notifications SET nextAttempt=0 WHERE requestId=?")
      .bind(id)
      .run();
  const sent: { subject: string; text: string; html: string; to: string }[] =
    [];
  let broken = true;
  const send = async (message: (typeof sent)[number]) => {
    if (broken) throw Error("E_RATE_LIMIT_EXCEEDED internal");
    sent.push(message);
    return "mail-id";
  };
  await Promise.all([deliver(env, first, send), deliver(env, first, send)]);
  assert.equal((await load(first))?.attempts, 1);
  await deliver(env, first, send);
  assert.equal((await load(first))?.attempts, 1);
  assert.equal((await load(first))?.lastError, "E_RATE_LIMIT_EXCEEDED");
  for (const minutes of [5, 30, 120]) {
    const pending = await load(secondId);
    const started = Date.now();
    if (pending?.attempts) await due(secondId);
    await deliver(env, secondId, send);
    const next = Number((await load(secondId))?.nextAttempt);
    assert.ok(
      next >= started + minutes * 60000 && next <= Date.now() + minutes * 60000,
    );
  }
  await due(secondId);
  await deliver(env, secondId, send);
  assert.equal((await load(secondId))?.status, "failed");
  assert.equal((await load(secondId))?.attempts, 4);
  broken = false;
  await due(first);
  await Promise.all([retryDue(env, send), retryDue(env, send)]);
  await retryDue(env, send);
  assert.equal(sent.length, 1);
  assert.match(sent[0].html, /查看客户详情/);
  assert.equal(sent[0].to, "operator@example.com");
  assert.ok(sent[0].text.includes("/admin/?lead=" + row.id));
  assert.ok(
    !sent[0].html.includes(form.phone) && !sent[0].text.includes(form.email),
  );
  assert.equal((await load(first))?.messageId, "mail-id");
  assert.equal((await load(first))?.attempts, 2);
  assert.equal((await load(first))?.status, "sent");
  env.LIMITER.limit = async () => ({ success: true });
  const followId = crypto.randomUUID();
  const tasks: Promise<unknown>[] = [];
  const notifyApp = createApp(
    undefined,
    async () => true,
    (env, id) => deliver(env, id, send),
  );
  env.LEAD_SMTP_PASSWORD = "test";
  const response = await notifyApp.request(
    origin + submit,
    {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({
        ...form,
        requestId: followId,
        description: "<img src=x>",
      }),
    },
    env,
    {
      waitUntil: (p: Promise<unknown>) => tasks.push(p),
      passThroughOnException() {},
      props: {},
    },
  );
  assert.equal(response.status, 201);
  await Promise.all(tasks);
  assert.equal(sent.length, 2);
  assert.match(sent[1].subject, /再次提交试用申请/);
  assert.match(sent[1].html, /&lt;img src=x&gt;/);
  assert.equal((await load(followId))?.status, "sent");
  delete env.LEAD_SMTP_PASSWORD;
  await call(
    submit,
    {
      ...form,
      name: "直接购买",
      intent: "purchase",
      tier: "500",
      requestId: crypto.randomUUID(),
    },
    201,
  );
  const paid = (await call(url + "?source=" + encodeURIComponent("购买咨询")))
    .items[0];
  const direct = url + "/" + paid.id;
  assert.match((await call(direct)).description, /500 人档/);
  await call(direct + "/status", { status: "converted", version: 1 });
  assert.equal((await call(direct)).status, "converted");
  await call(
    submit,
    {
      ...form,
      name: "本地实施",
      intent: "private",
      requestId: crypto.randomUUID(),
    },
    201,
  );
  assert.equal(
    (await call(url + "?source=" + encodeURIComponent("实施咨询"))).total,
    1,
  );
});
