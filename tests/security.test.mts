import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, SignJWT, exportJWK } from "jose";
import { createApp } from "../worker/index";
import { verify, type Env } from "../worker/security";

const env = {
  CF_ACCESS_AUD: "leads",
  CF_ACCESS_TEAM_DOMAIN: "test.cloudflareaccess.com",
  SITE_ORIGIN: "https://learnify.huabei.pro",
  TURNSTILE_SECRET_KEY: "test-only",
} as Env;
test("Access 只接受签名、有效期、签发方及应用均正确的身份", async (t) => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const key = await exportJWK(publicKey);
  const issuer = "https://" + env.CF_ACCESS_TEAM_DOMAIN;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.equal(String(url), issuer + "/cdn-cgi/access/certs");
    return Response.json({ keys: [{ ...key, kid: "unit" }] });
  });
  const app = createApp();
  const user = "operator@example.com";
  const me = async (jwt: string) =>
    app.request(
      env.SITE_ORIGIN + "/api/admin/me",
      {
        headers: {
          "Cf-Access-Jwt-Assertion": jwt,
          "Cf-Access-Authenticated-User-Email": user,
        },
      },
      env,
    );
  const sign = (aud = "leads", iss = issuer, exp = "1h") =>
    new SignJWT({ email: user })
      .setProtectedHeader({ alg: "RS256", kid: "unit" })
      .setSubject("user")
      .setAudience(aud)
      .setIssuer(iss)
      .setExpirationTime(exp)
      .sign(privateKey);
  for (const jwt of [
    "bad",
    await sign("other"),
    await sign("leads", "other"),
    await sign("leads", issuer, "-1h"),
  ]) {
    assert.equal((await me(jwt)).status, 401);
  }
  const r = await me(await sign());
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await r.json(), {
    code: 0,
    message: "",
    data: { email: user },
  });
});
test("Turnstile 核对来源和操作，拒绝无效结果", async (t) => {
  const valid = {
    success: true,
    hostname: "learnify.huabei.pro",
    action: "trial_apply",
  };
  let result = valid;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(
      url,
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    );
    assert.equal((init.body as URLSearchParams).get("response"), "challenge");
    return Response.json(result);
  });
  assert.equal(await verify("challenge", env), true);
  for (const wrong of [
    { success: false },
    { hostname: "other.example.com" },
    { action: "login" },
  ]) {
    result = { ...valid, ...wrong };
    assert.equal(await verify("challenge", env), false);
  }
});
