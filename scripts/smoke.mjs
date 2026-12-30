import { Miniflare } from "miniflare";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir = ".cloudflare/output/v1/workers/default";
const config = JSON.parse(readFileSync(dir + "/worker.config.json", "utf8"));
const origin = config.env.SITE_ORIGIN.value;
assert.equal(config.workersDev, false);
assert.equal(config.previewUrls, false);
const mf = new Miniflare({
  modules: true,
  scriptPath: dir + "/bundle/" + config.manifest.mainModule,
  compatibilityDate: "2026-07-30",
  bindings: { SITE_ORIGIN: origin },
  assets: {
    directory: dir + "/assets",
    binding: "ASSETS",
    routerConfig: {
      has_user_worker: true,
      static_routing: { user_worker: config.assets.runWorkerFirst },
    },
  },
});
try {
  const legacy = await mf.dispatchFetch(
    "https://learnify.huabei.pro/docs/start/?from=old",
    { redirect: "manual" },
  );
  assert.equal(legacy.status, 302);
  assert.equal(
    legacy.headers.get("location"),
    origin + "/docs/start/?from=old",
  );
  for (const path of ["/docs", "/docs/"]) {
    for (const method of ["GET", "HEAD"]) {
      const docs = await mf.dispatchFetch(origin + path + "?from=help", {
        method,
        redirect: "manual",
      });
      assert.equal(docs.status, 302);
      assert.equal(docs.headers.get("location"), "/docs/start/?from=help");
    }
  }
  for (const p of [
    "/",
    "/apply/",
    "/privacy/",
    "/docs/start/",
    "/admin",
    "/admin/",
    "/admin/index.html",
    "/api/admin/me",
    "/api/admin/leads",
  ]) {
    const res = await mf.dispatchFetch(origin + p, { redirect: "manual" });
    console.log(p, res.status);
    assert.equal(res.status, p.includes("admin") ? 401 : 200);
  }
  assert.equal(
    (await mf.dispatchFetch("https://example.workers.dev/api/admin/me")).status,
    404,
  );
  assert.ok(
    !readFileSync(dir + "/assets/sitemap.xml", "utf8").includes(
      origin + "/admin",
    ),
  );
} finally {
  await mf.dispose();
}
