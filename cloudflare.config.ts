import { bindings, defineConfig, triggers } from "cf/config";
const recipient = process.env.LEAD_NOTIFY_TO?.trim();
export const worker = {
  name: "learnify-website",
  compatibilityDate: "2026-12-17",
  entrypoint: "worker/index.ts",
  domains: ["learnify.huabei.pro"],
  workersDev: false,
  previewUrls: false,
  assets: {
    runWorkerFirst: ["/api/*", "/admin", "/admin/*"],
    notFoundHandling: "404-page" as const,
  },
  triggers: [triggers.scheduled({ schedule: "*/5 * * * *" })],
  env: {
    ...(recipient
      ? {
          MAIL: bindings.sendEmail({ destinationAddress: recipient }),
          LEAD_NOTIFY_TO: bindings.text(recipient),
        }
      : {}),
    DB: bindings.d1({ name: "learnify-leads" }),
    ASSETS: bindings.assets(),
    SITE_ORIGIN: bindings.text("https://learnify.huabei.pro"),
    LIMITER: bindings.rateLimit({
      namespace: "1024",
      simple: { limit: 5, period: 60 },
    }),
    CF_ACCESS_TEAM_DOMAIN: bindings.secret(),
    CF_ACCESS_AUD: bindings.secret(),
    TURNSTILE_SECRET_KEY: bindings.secret(),
  },
};
export default defineConfig({ worker });
