import { attribution } from "./attribution";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { useRef, useState, useEffect } from "react";
import { CheckCircle2 } from "lucide-react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  contactSchema,
  consultation,
  privacyVersion,
  type Contact,
} from "../../../shared/leads";
import { ContactFields } from "./contact";
import "../../pages/apply.css";

export default function TrialForm({
  modal = false,
  search = "",
}: {
  modal?: boolean;
  search?: string;
}) {
  const { intent, tier, title, description } = consultation(search);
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
          intent,
          tier,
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
      if (!modal) window.scrollTo(0, 0);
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
    <div className="trial-page">
      {done ? (
        <section role="status">
          <CheckCircle2 size={44} />
          <h2>{intent === "trial" ? "试用申请" : "咨询"}已提交</h2>
          <p>
            {tier && "意向购买 " + tier + " 人档。"}
            工作人员将通过电话或邮件与您确认需求和后续安排。
          </p>
          <Link to="/docs/training">查看培训管理指南</Link>　
          {!modal && <Link to="/">返回首页</Link>}
        </section>
      ) : (
        <>
          <h2>{modal ? title : "联系信息"}</h2>
          <p>
            {modal && description}
            {intent === "trial" && (
              <a
                href={app + "/login?redirect=%2Fdashboard%3Ftrial%3D100"}
                target="_blank"
                rel="noopener noreferrer"
              >
                登录申请
              </a>
            )}
          </p>
          <form method="post" onSubmit={form.handleSubmit(send)}>
            <ContactFields
              form={form}
              tier={tier}
              descriptionLimit={intent === "trial" ? 1000 : 960}
            />
            <small>
              提交的信息将用于联系您及处理本次需求。请勿提交密码或敏感业务资料。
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
              {busy
                ? "正在提交…"
                : intent === "trial"
                  ? "提交试用申请"
                  : "提交咨询"}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
