import { bindings, defineConfig } from "cf/config";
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
  env: {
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
