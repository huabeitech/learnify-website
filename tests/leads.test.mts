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
  privacyVersion: "1.0",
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
  const sql = await readFile("migrations/0001_leads.sql", "utf8");
  await db.batch(
    sql
      .split(";")
      .filter((s) => s.trim())
      .map((s) => db.prepare(s)),
  );
  const env = {
    SITE_ORIGIN: origin,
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
});
