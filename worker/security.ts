import { createRemoteJWKSet, jwtVerify } from "jose";
import type {
  D1Database,
  RateLimit,
  SendEmail,
} from "@cloudflare/workers-types";
export interface Env {
  DB: D1Database;
  LEAD_SMTP_PASSWORD?: string;
  LEAD_NOTIFY_TO: string;
  LIMITER: RateLimit;
  ASSETS: { fetch(request: Request): Promise<Response> };
  SITE_ORIGIN: string;
  TURNSTILE_SECRET_KEY: string;
  CF_ACCESS_TEAM_DOMAIN: string;
  CF_ACCESS_AUD: string;
}
let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;
export async function identity(request: Request, env: Env) {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (
    !token ||
    !env.CF_ACCESS_AUD ||
    !/^[-a-z0-9]+\.cloudflareaccess\.com$/.test(env.CF_ACCESS_TEAM_DOMAIN)
  )
    return null;
  const issuer = "https://" + env.CF_ACCESS_TEAM_DOMAIN;
  jwks ??= createRemoteJWKSet(new URL(issuer + "/cdn-cgi/access/certs"));
  const { payload } = await jwtVerify(token, jwks, {
    issuer,
    audience: env.CF_ACCESS_AUD,
    algorithms: ["RS256"],
    requiredClaims: ["exp", "sub", "email"],
  });
  return typeof payload.email === "string" ? payload.email.toLowerCase() : null;
}
export async function verify(token: string, env: Env) {
  if (!env.TURNSTILE_SECRET_KEY) return false;
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
      }),
      signal: AbortSignal.timeout(6000),
    },
  );
  if (!response.ok) throw new Error("verification unavailable");
  const result = (await response.json()) as {
    success: boolean;
    hostname: string;
    action: string;
  };
  return (
    result.success &&
    result.hostname === new URL(env.SITE_ORIGIN).hostname &&
    result.action === "trial_apply"
  );
}
