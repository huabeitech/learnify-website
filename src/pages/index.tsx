import { useEffect, useState } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { GraduationCap, LayoutDashboard, ChevronDown } from "lucide-react";
import { steps, features, plans, scenarios, questions } from "../content";
import useBrokenLinks from "@docusaurus/useBrokenLinks";
import "./home.css";

function Section(props: React.ComponentProps<"section">) {
  useBrokenLinks().collectAnchor(props.id);
  return <section {...props} />;
}

function Workbench() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % steps.length),
      5000,
    );
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <div
      className="workbench"
      onMouseEnter={() => setPaused(true)}
      onFocus={() => setPaused(true)}
    >
      <div className="bar">
        <span />
        <b>LEARNIFY WORKBENCH · 4-STEP FLOW</b>
      </div>
      <div className="switches" role="group" aria-label="培训流程示例">
        {steps.map(({ name, code }, i) => (
          <button
            key={name}
            aria-pressed={index === i}
            onClick={() => {
              setPaused(true);
              setIndex(i);
            }}
          >
            <small>
              0{i + 1} {code}
            </small>
            {name}
          </button>
        ))}
      </div>
      <div className="samples">
        {steps.map((step, i) => (
          <div className="sample" key={step.code} aria-hidden={i !== index}>
            <strong>
              STEP 0{i + 1} · {step.label}
            </strong>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            {step.rows.map(([title, value]) => (
              <div className="sampleRow" key={title}>
                {title}
                <span>{value}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
function Scenarios() {
  const [index, select] = useState(0);
  const [name, title, description, first, second, third, image, guide] =
    scenarios[index];
  return (
    <Section className="soft" id="scenarios">
      <div className="wrap">
        <Heading
          label="培训场景 · SCENARIOS"
          title="从入职到考核，按任务安排培训"
          description="选择一项培训任务，查看负责人要做的三件事和对应的操作界面。"
        />
        <div className="switches" role="group" aria-label="培训场景">
          {scenarios.map(([name], i) => (
            <button
              key={name}
              aria-pressed={index === i}
              onClick={() => select(i)}
            >
              <small>SCENE 0{i + 1}</small>
              {name}
            </button>
          ))}
        </div>
        <div className="case">
          <div>
            <small>
              场景 0{index + 1} · {name}
            </small>
            <h3>{title}</h3>
            <p className="highlight">{description}</p>
            {[first, second, third].map((line, i) => (
              <p className="line" key={line}>
                <b>STEP {i + 1}</b>
                {line}
              </p>
            ))}
            <div className="actions">
              <Link className="action" to={"/docs/" + guide}>
                查看操作指南 →
              </Link>
              <Link className="action outline" to="/docs/learner">
                查看学员指南 →
              </Link>
            </div>
          </div>
          <a
            href={"/img/screens/" + image + ".png"}
            target="_blank"
            rel="noreferrer"
          >
            <small>产品界面 · {name}</small>
            <img
              loading="lazy"
              src={"/img/screens/" + image + ".png"}
              alt={name + "界面，点击查看原图"}
            />
            <b>查看高清截图 ↗</b>
          </a>
        </div>
      </div>
    </Section>
  );
}
function Heading({
  label,
  title,
  description,
}: {
  label: string;
  title: string;
  description?: string;
}) {
  return (
    <header>
      <small>{label}</small>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </header>
  );
}
export default function Home() {
  const { app, github } = useDocusaurusContext().siteConfig.customFields as {
    app: string;
    github: string;
  };
  return (
    <Layout
      title="Learnify · 企业培训与在线考试系统"
      description="青禾学院支持课程学习、岗位练习、在线考试与阅卷，可在单位自有服务器上部署。"
    >
      <main className="home">
        <Section className="mast gridpaper">
          <div className="wrap">
            <div className="intro">
              <div>
                <Link className="notice" to="/docs/courseware">
                  ✨ 青禾学院支持 AI 生成互动课件，在线试学后即可发布 · 了解详情
                  →
                </Link>
                <h1>
                  <span>从一份入职手册，</span>
                  <span>到全员在线学习、</span>练习与考试
                </h1>
                <p>
                  青禾学院是可自部署的企业培训平台。把现有图文和 PDF
                  编成分章课程，从题库选题发布专项练习，再组织限时考试、阅卷和查成绩。学员用一个账号就能完成培训，随时查看个人学习进度。课程、题库和学习记录都可以保存在自有服务器上。
                </p>
                <div className="actions">
                  <a className="action" href={app + "/learn"}>
                    <GraduationCap size={20} />
                    进入青禾学院学员端
                  </a>
                  <a className="action outline" href={app + "/dashboard"}>
                    <LayoutDashboard size={18} />
                    进入单位管理后台
                  </a>
                </div>
                <div className="more">
                  第一次使用青禾学院？{" "}
                  <Link to="/docs/start">本机快速体验</Link> ·{" "}
                  <Link to="/docs/deployment">查看部署文档</Link> ·{" "}
                  <a href={github}>在 GitHub 查看项目源码</a>
                </div>
              </div>
              <Workbench />
            </div>
            <div className="facts">
              {[
                ["分章课程", "图文、PDF 与 SCORM 互动课件"],
                ["专项练习", "逐题作答、背题复习与答案解析"],
                ["在线考试", "限时作答、自动保存与人工阅卷"],
                ["私有部署", "自主管理培训资料与学员数据"],
              ].map(([title, text]) => (
                <div key={title}>
                  <b>{title}</b>
                  {text}
                </div>
              ))}
            </div>
          </div>
        </Section>
        <Section id="products">
          <div className="wrap">
            <Heading
              label="产品体系 · PRODUCTS"
              title="一套工作台，管好课程、练习与考试"
              description="把已有的 PDF 手册做成课程，用 Excel 题库安排练习和考试。培训负责人可以随时查看学习进度、作答记录和成绩。"
            />
            <div className="catalog">
              {features.map(([name, en, desc, slug, badge], i) => (
                <Link key={name} to={"/docs/" + slug}>
                  <small>
                    0{i + 1} / {en}
                    <span>{badge}</span>
                  </small>
                  <h3>{name}</h3>
                  <p>{desc}</p>
                  <b>了解{name} →</b>
                </Link>
              ))}
            </div>
          </div>
        </Section>
        <Scenarios />
        <Section id="deployment">
          <div className="wrap">
            <Heading
              label="部署方案 · DEPLOYMENT"
              title="从本机体验到单位内网部署"
              description="先用演示账号走一遍培训流程，再根据现有环境和团队需要选择部署方式。"
            />
            <div className="plans">
              {plans.map(([name, code, items, desc, cta, path]) => (
                <div key={name}>
                  <small>{code}</small>
                  <h3>{name}</h3>
                  <p>{desc}</p>
                  <ul>
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <Link className="action" to={"/docs/" + path}>
                    {cta} →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </Section>
        <Section id="faq" className="gridpaper">
          <div className="wrap">
            <Heading label="FAQ" title="常见问题解答" />
            {questions.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>
                  {q}
                  <ChevronDown size={20} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </Section>
        <Section className="final">
          <div className="wrap">
            <div>
              <small>立即开始 · GET STARTED</small>
              <h2>从一门入职课程开始，体验完整的培训流程</h2>
              <p>
                用演示账号阅读课件、完成练习，再进入管理后台查看学员的参与情况。整个过程都可以在本机完成。
              </p>
            </div>
            <div className="actions">
              <Link className="action" to="/docs/start">
                本机快速体验 →
              </Link>
              <Link className="action outline" to="/docs/deployment">
                查看部署文档
              </Link>
              <Link className="action outline" to="/docs/services">
                咨询商业服务
              </Link>
            </div>
          </div>
        </Section>
      </main>
    </Layout>
  );
}
