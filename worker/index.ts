import { deliver, retryDue } from "./notifications";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { identity, verify, type Env } from "./security";
import { create, detail, list, publicForm, manualForm, update } from "./leads";
const ok = (data: unknown = null) => ({ code: 0, message: "", data });
const fail = (code: number, message: string) => ({ code, message, data: null });
export function createApp(
  auth = identity,
  validate = verify,
  deliverNotification = deliver,
) {
  const app = new Hono<{ Bindings: Env; Variables: { actor: string } }>();
  app.onError((e, c) => {
    if (e instanceof HTTPException)
      return c.json(fail(e.status, e.message), e.status);
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return c.json(fail(400, "请检查填写内容及日期格式"), 400);
    if (/UNIQUE constraint failed/.test(e.message))
      return c.json(fail(409, "客户或平台组织已关联，请核实"), 409);
    console.error("Lead service error", e.name);
    return c.json(fail(503, "服务暂时不可用，请稍后重试"), 503);
  });
  app.use("*", async (c, next) => {
    const url = new URL(c.req.url);
    if (
      url.origin === "https://learnify.huabei.pro" &&
      ["GET", "HEAD"].includes(c.req.method)
    ) {
      return c.redirect(c.env.SITE_ORIGIN + url.pathname + url.search, 302);
    }
    if (url.origin !== c.env.SITE_ORIGIN) return c.notFound();
    if (
      (url.pathname === "/docs" || url.pathname === "/docs/") &&
      (c.req.method === "GET" || c.req.method === "HEAD")
    ) {
      return c.redirect("/docs/start/" + url.search, 302);
    }
    if (!/^\/(api|admin)(\/|$)/.test(url.pathname))
      return c.env.ASSETS.fetch(c.req.raw);
    c.header("Cache-Control", "private, no-store");
    if (
      c.req.method !== "GET" &&
      (c.req.header("origin") !== c.env.SITE_ORIGIN ||
        c.req.header("content-type")?.split(";")[0] !== "application/json")
    )
      return c.json(fail(403, "请求来源或格式不正确"), 403);
    await next();
  });
  app.use(
    "/api/*",
    bodyLimit({
      maxSize: 16384,
      onError: (c) => c.json(fail(413, "提交内容过大"), 413),
    }),
  );
  app.post("/api/leads", async (c) => {
    const limit = await c.env.LIMITER.limit({
      key: c.req.header("cf-connecting-ip") || "unknown",
    });
    if (!limit.success) return c.json(fail(429, "提交频繁，请稍后重试"), 429);
    const data = publicForm.parse(await c.req.json());
    if (!(await validate(data.turnstileToken, c.env)))
      return c.json(fail(400, "请重新完成人机验证"), 400);
    await create(c.env.DB, data, "系统", c.env.LEAD_NOTIFY_TO);
    if (c.env.LEAD_SMTP_PASSWORD)
      c.executionCtx.waitUntil(deliverNotification(c.env, data.requestId));
    return c.json(ok(), 201);
  });
  const protect = async (request: Request, env: Env) => {
    const actor = await auth(request, env).catch(() => null);
    if (!actor)
      throw new HTTPException(401, { message: "登录已失效，请刷新页面" });
    return actor;
  };
  app.get("/admin/*", async (c) => {
    await protect(c.req.raw, c.env);
    const asset = await c.env.ASSETS.fetch(c.req.raw);
    const response = new Response(asset.body, asset);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  });
  app.use("/api/admin/*", async (c, next) => {
    c.set("actor", await protect(c.req.raw, c.env));
    await next();
  });
  app.get("/api/admin/me", (c) => c.json(ok({ email: c.get("actor") })));
  const leads = "/api/admin/leads";
  app.get(leads, async (c) =>
    c.json(ok(await list(c.env.DB, c.req.query(), c.get("actor")))),
  );
  // Keep personal search terms out of access logs.
  app.post("/api/admin/search", async (c) =>
    c.json(ok(await list(c.env.DB, await c.req.json(), c.get("actor")))),
  );
  app.post(leads, async (c) =>
    c.json(
      ok(
        await create(
          c.env.DB,
          manualForm.parse(await c.req.json()),
          c.get("actor"),
        ),
      ),
      201,
    ),
  );
  app.get("/api/admin/leads/:id", async (c) => {
    const data = await detail(c.env.DB, c.req.param("id"));
    await c.env.DB.prepare(
      "INSERT INTO lead_views(leadId,operator,createdAt) VALUES(?,?,?)",
    )
      .bind(data.id, c.get("actor"), Date.now())
      .run();
    return c.json(ok(data));
  });
  app.patch("/api/admin/leads/:id", async (c) => {
    await update(
      c.env.DB,
      c.req.param("id"),
      "edit",
      await c.req.json(),
      c.get("actor"),
    );
    return c.json(ok());
  });
  app.post("/api/admin/leads/:id/:operation", async (c) => {
    await update(
      c.env.DB,
      c.req.param("id"),
      c.req.param("operation"),
      await c.req.json(),
      c.get("actor"),
    );
    return c.json(ok());
  });
  return app;
}
const app = createApp();
export default {
  fetch: app.fetch,
  async scheduled(_event: unknown, env: Env) {
    await retryDue(env);
  },
};
