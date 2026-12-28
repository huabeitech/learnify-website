import { attribution } from "../components/leads/attribution";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { useRef, useState, useEffect } from "react";
import { CheckCircle2 } from "lucide-react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  contactSchema,
  privacyVersion,
  type Contact,
} from "../../shared/leads";
import { ContactFields } from "../components/leads/contact";
import "./apply.css";

export default function Apply() {
  const { app, turnstileSiteKey } = useDocusaurusContext().siteConfig
    .customFields as { app: string; turnstileSiteKey: string };
  const form = useForm<Contact>({ resolver: zodResolver(contactSchema) });
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const widget = useRef<TurnstileInstance>(null);
  const requestId = useRef("");
  const busy = form.formState.isSubmitting;
  useEffect(() => {
    if (location.origin === "http://127.0.0.1:8790") setToken("local-test");
  }, []);
  async function send(values: Contact, event?: React.BaseSyntheticEvent) {
    setError("");
    try {
      requestId.current ||= crypto.randomUUID();
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          ...values,
          requestId: requestId.current,
          privacyAccepted: new FormData(event?.target).get("privacy") === "on",
          privacyVersion,
          turnstileToken: token,
          ...attribution(),
        }),
      });
      const result = await response.json();
      if (!response.ok || result.code !== 0) {
        setError(result.message || "提交失败，请稍后重试");
        return;
      }
      setDone(true);
      window.scrollTo(0, 0);
    } catch {
      setError("暂时无法提交，请检查网络后重试。");
    } finally {
      if (widget.current) {
        setToken("");
        widget.current.reset();
      }
    }
  }
  return (
    <Layout title="申请免费试用">
      <main className="trial-page">
        {done ? (
          <section role="status">
            <CheckCircle2 size={44} />
            <h1>试用申请已提交</h1>
            <p>工作人员将尽快与您联系，确认使用需求并协助开通试用组织。</p>
            <Link to="/docs/training">查看培训管理指南</Link>　
            <Link to="/">返回首页</Link>
          </section>
        ) : (
          <>
            <h1>申请免费试用</h1>
            <p>
              开通后免费体验 14 天，最多支持 10 人使用。已有账号？
              <a href={app + "/login"}>登录</a>
            </p>
            <form method="post" onSubmit={form.handleSubmit(send)}>
              <ContactFields form={form} />
              <small>
                提交的信息将用于联系您及开通试用。请勿提交密码或敏感业务资料。
              </small>
              <label className="consent">
                <input type="checkbox" name="privacy" required />
                <span>
                  我已阅读并同意
                  <a href="/privacy/" target="_blank" rel="noopener">
                    《隐私说明》
                  </a>
                </span>
              </label>
              {turnstileSiteKey && token !== "local-test" ? (
                <Turnstile
                  ref={widget}
                  siteKey={turnstileSiteKey}
                  options={{ action: "trial_apply", size: "flexible" }}
                  onSuccess={(v) => {
                    setToken(v);
                    setError("");
                  }}
                  onExpire={() => setToken("")}
                  onError={() => {
                    setToken("");
                    setError("人机验证失败，请刷新重试");
                  }}
                />
              ) : (
                !token && <small>申请服务暂未配置，请稍后再试。</small>
              )}
              {error && <span role="alert">{error}</span>}
              <button disabled={busy || !token}>
                {busy ? "正在提交…" : "提交试用申请"}
              </button>
            </form>
          </>
        )}
      </main>
    </Layout>
  );
}
