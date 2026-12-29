import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import Layout from "@theme/Layout";
import { privacyVersion } from "../../shared/leads";
import "./apply.css";
export default function Privacy() {
  const { privacyEmail } = useDocusaurusContext().siteConfig.customFields as {
    privacyEmail: string;
  };
  return (
    <Layout title="申请与咨询隐私说明">
      <main className="trial-page">
        <h1>申请与咨询隐私说明</h1>
        <p>版本 {privacyVersion}</p>
        <h2>收集哪些信息</h2>
        <p>
          提交试用申请、购买或实施咨询需要提供组织名称、联系人、手机号和工作邮箱，便于我们核实申请、与您联系并跟进服务需求。购买咨询还会记录所选人数档位。预计人数和需求描述由您选择填写。请勿填写密码、学员资料或敏感业务信息。
        </p>
        <p>
          我们记录提交时间、本站来源路径、推广渠道、同意的说明版本及后续沟通情况，用于识别重复申请、分析渠道效果和跟进服务需求。我们不会公开您的联系方式。
        </p>
        <h2>数据处理与存储</h2>
        <p>
          我们使用 Cloudflare Workers 和 D1
          处理、存储申请信息，数据可能在中国大陆以外处理。为防止恶意申请，Cloudflare
          Turnstile 会处理网络和设备信号，详见
          <a href="https://www.cloudflare.com/privacypolicy/">
            Cloudflare 隐私政策
          </a>
          。仅授权人员可以访问申请资料。
        </p>
        <h2>保留期限与您的选择</h2>
        <p>
          我们会在无效申请关闭 90 天后、未转化申请最后一次有效沟通 12
          个月后复核保留必要性，清理不再需要的资料。已签约客户资料按合同及适用要求处理。
        </p>
        <p>
          您可以通过
          {privacyEmail ? (
            <a href={"mailto:" + privacyEmail}>{privacyEmail}</a>
          ) : (
            "您的服务对接人员"
          )}
          请求查询、更正或删除申请信息，或撤回同意。请勿在公开社区发布联系方式。
        </p>
      </main>
    </Layout>
  );
}
