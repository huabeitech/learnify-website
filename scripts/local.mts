import { Miniflare } from "miniflare";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
const local = await build({
  stdin: {
    contents: `import {createApp} from './worker/index';export default createApp(async()=> 'demo@example.com',async token=>token==='local-test')`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "browser",
  external: ["cloudflare:sockets"],
});
const mf = new Miniflare({
  host: "127.0.0.1",
  port: 8790,
  d1Persist: ".cloudflare/local-leads-v1",
  workers: [
    {
      name: "local",
      modules: true,
      script: local.outputFiles[0].text,
      compatibilityDate: "2026-07-30",
      bindings: { SITE_ORIGIN: "http://127.0.0.1:8790" },
      d1Databases: ["DB"],
      ratelimits: {
        LIMITER: { namespace_id: "1024", simple: { limit: 5, period: 60 } },
      },
      assets: {
        routerConfig: {
          has_user_worker: true,
          static_routing: { user_worker: ["/api/*", "/admin", "/admin/*"] },
        },
        directory: "build",
        binding: "ASSETS",
      },
    },
  ],
});
const db = await mf.getD1Database("DB");
for (const [table, file] of [
  ["leads", "0001_leads.sql"],
  ["lead_notifications", "0002_notifications.sql"],
]) {
  const exists = await db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
    .bind(table)
    .first();
  if (exists) continue;
  const sql = await readFile("migrations/" + file, "utf8");
  await db.batch(
    sql
      .split(";")
      .filter((statement) => statement.trim())
      .map((statement) => db.prepare(statement)),
  );
}
console.log("Local test identities only:", String(await mf.ready));
