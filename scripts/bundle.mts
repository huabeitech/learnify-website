import { build } from "esbuild";
import { join } from "node:path";
import {
  cleanBuildOutputDir,
  writeAssets,
  writeRootConfig,
  writeWorkerConfig,
  getWorkerBundleDir,
} from "@cloudflare/build-output-utils";
import { worker } from "../cloudflare.config.ts";
const root = process.cwd();
await cleanBuildOutputDir(root);
await writeRootConfig({
  root,
  producer: { name: "learnify-website", version: "1.0.0" },
  buildContext: { isPreview: false, mode: "production" },
});
await writeAssets({ root, sourceDirectory: join(root, "build") });
const mainModule = "index.mjs";
await build({
  entryPoints: [worker.entrypoint],
  bundle: true,
  format: "esm",
  platform: "browser",
  external: ["cloudflare:sockets"],
  target: "es2022",
  outfile: join(getWorkerBundleDir(root), mainModule),
  minify: true,
});
await writeWorkerConfig({
  root,
  config: worker,
  manifest: {
    type: "complete",
    mainModule,
    modules: { [mainModule]: { type: "esm" } },
  },
});
const { writeFile } = await import("node:fs/promises");
const ready =
  process.env.LEAD_NOTIFY_TO?.trim() &&
  process.env.TURNSTILE_SITE_KEY?.trim() &&
  /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(process.env.PRIVACY_EMAIL || "");
await writeFile(".cloudflare/output/lead-config", ready ? "ready" : "missing");
