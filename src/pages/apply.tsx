import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import "./apply.css";

export default function Apply() {
  const { app } = useDocusaurusContext().siteConfig.customFields as {
    app: string;
  };
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data: Record<string, string> = {};
    new FormData(e.currentTarget).forEach((v, k) => {
      data[k] = String(v);
    });
    setBusy(true);
    setError("");
    try {
      const response = await fetch(app + "/api/v1/public/trial-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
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
      setBusy(false);
    }
  }
  return (
    <Layout title="申请免费试用">
      <main className="trial-page">
        {done ? (
          <section role="status">
            <CheckCircle2 size={44} />
            <h1>试用申请已提交</h1>
            <p>
              我们会尽快审核并与您联系。通过后，请留意激活邮件或平台提供的激活链接。
            </p>
            <Link to="/docs/training">查看培训管理指南</Link>　
            <Link to="/">返回首页</Link>
          </section>
        ) : (
          <>
            <h1>申请免费试用</h1>
            <p>
              审核通过后即可获得独立的组织空间，免费体验 14 天。已有账号？
              <a href={app + "/login"}>登录</a>
            </p>
            <form onSubmit={send}>
              <label>
                组织名称
                <input
                  name="name"
                  required
                  maxLength={128}
                  placeholder="企业、学校或机构全称"
                />
              </label>
              <div>
                <label>
                  联系人姓名
                  <input
                    autoComplete="name"
                    name="contact"
                    required
                    maxLength={64}
                  />
                </label>
                <label>
                  手机号码
                  <input
                    type="tel"
                    autoComplete="tel"
                    name="phone"
                    pattern="[+]?[0-9]{7,15}"
                    required
                    maxLength={16}
                  />
                </label>
              </div>
              <div>
                <label>
                  工作邮箱
                  <input
                    type="email"
                    autoComplete="email"
                    name="email"
                    required
                    maxLength={128}
                    placeholder="用于接收激活邮件和登录"
                  />
                </label>
                <label>
                  预计使用人数（选填）
                  <select name="size">
                    <option value="">请选择</option>
                    {[
                      "10 人以内",
                      "11–50 人",
                      "51–100 人",
                      "101–500 人",
                      "501–1000 人",
                      "1000 人以上",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                需求描述（选填）
                <textarea
                  name="description"
                  maxLength={1000}
                  rows={3}
                  placeholder="您希望解决什么培训或考试问题？"
                />
              </label>
              <small>
                您提交的信息将用于审核试用申请、联系您及开通账号。请勿提交密码或敏感业务资料。
              </small>
              {error && <span role="alert">{error}</span>}
              <button disabled={busy}>
                {busy ? "正在提交…" : "提交试用申请"}
              </button>
            </form>
          </>
        )}
      </main>
    </Layout>
  );
}
