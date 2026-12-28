import { readFileSync } from "node:fs";
if (
  !process.argv.includes("--dry-run") &&
  readFileSync(".cloudflare/output/lead-config", "utf8") !== "ready"
) {
  throw Error(
    "请先配置 TURNSTILE_SITE_KEY、PRIVACY_EMAIL 和 LEAD_NOTIFY_TO 并重新构建官网",
  );
}
const { execFileSync } = await import("node:child_process");
execFileSync("cf", ["deploy", "--prebuilt", ...process.argv.slice(2)], {
  stdio: "inherit",
});
