import { useState, useEffect } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import useBrokenLinks from "@docusaurus/useBrokenLinks";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  NotebookPen,
  ListChecks,
  GraduationCap,
  ChartColumn,
  FileCheck2,
  PackageOpen,
  Server,
  Terminal,
  Copy,
  Check,
  Plus,
  Database,
  Network,
  ScrollText,
  Power,
  Monitor,
  Box,
  BookMarked,
} from "lucide-react";
import TrainingBoard from "../components/TrainingBoard";
import { quickStart, scenarios, questions, commands } from "../content";
import "./home.css";

const modules = [
  [
    BookOpen,
    "课程学习",
    "reader",
    "按章节阅读图文和 PDF，回到课程时从上次的阅读位置继续。",
    "learner",
  ],
  [
    NotebookPen,
    "题库管理",
    "questions",
    "从 Excel 批量导入试题，按知识点整理题目、标准答案与解析。",
    "assessment",
  ],
  [
    ListChecks,
    "专项练习",
    "feedback",
    "根据岗位安排练习，学员可逐题作答或进入背题模式复习。",
    "learner",
  ],
  [
    GraduationCap,
    "在线考试",
    "exam-integrity-settings",
    "选择试卷和考生，设置考试时长、选项乱序与切屏检测。",
    "integrity",
  ],
  [
    FileCheck2,
    "智能阅卷",
    "preview",
    "按考试启用 AI 阅卷，评分依据不足时交给阅卷人复核。",
    "grading",
  ],
  [
    ChartColumn,
    "学习统计",
    "course-enrollments",
    "核对课程指派名单和个人学习进度，及时跟进未完成的任务。",
    "training",
  ],
  [
    BookMarked,
    "互动课件",
    "courseware/preview",
    "用参考材料生成互动课件，在制作台内试学后再发布。需要配置 Agent。",
    "courseware",
  ],
] as const;
const commandIcons = [Monitor, Network, Box, Database, ScrollText, Power];

function Section({ id, children }: { id: string; children: React.ReactNode }) {
  useBrokenLinks().collectAnchor(id);
  return (
    <section id={id}>
      <div className="frame">{children}</div>
    </section>
  );
}
function Heading({
  label,
  title,
  children,
}: {
  label?: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="sectionHead">
      <div>
        {label && <small>{label}</small>}
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  );
}
function CopyButton({
  value,
  compact = false,
}: {
  value: string;
  compact?: boolean;
}) {
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) return;
    const t = setTimeout(() => setStatus(""), 2000);
    return () => clearTimeout(t);
  }, [status]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("已复制");
    } catch {
      setStatus("请手动复制");
    }
  }
  return (
    <button
      className="copy"
      aria-label={status || "复制命令"}
      aria-live="polite"
      onClick={copy}
    >
      {status === "已复制" ? <Check size={16} /> : <Copy size={16} />}
      {status || (!compact && "复制命令")}
    </button>
  );
}
const startTabs = [
  {
    id: "organize",
    label: "创建组织",
    icon: Building2,
    action: { path: "/register", label: "免费创建组织" },
    steps: [
      [
        "创建免费组织",
        "验证邮箱，填写组织名称并设置密码。注册后直接使用免费版。",
      ],
      ["发布课程", "在管理后台添加学员，创建一门图文课程并发布上架。"],
      ["指派学习", "选择课程和学员。学员完成学习后，在学习记录中查看进度。"],
    ],
  },
  {
    id: "learn",
    label: "参加培训",
    icon: GraduationCap,
    action: { path: "/login", label: "登录学习" },
    steps: [
      ["获取账号", "使用组织管理员提供的网址和账号，无需创建新组织。"],
      ["登录学习", "进入学员端，打开组织指派的课程，按章节完成学习。"],
      ["查看进度", "在个人中心查看学习记录、考试成绩和获得的证书。"],
    ],
  },
  {
    id: "local",
    label: "本机体验",
    icon: Terminal,
    action: null,
    steps: quickStart,
  },
];

function QuickStart({ app }: { app: string }) {
  const [active, setActive] = useState(0);

  function navigate(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const count = startTabs.length;
    let next: number;
    switch (event.key) {
      case "ArrowLeft":
        next = (index + count - 1) % count;
        break;
      case "ArrowRight":
        next = (index + 1) % count;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = count - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setActive(next);
    document.getElementById("start-tab-" + startTabs[next].id)?.focus();
  }

  return (
    <Section id="quick-start">
      <Heading label="快速上手" title="三步开启企业培训" />
      <div className="start-tabs" role="tablist" aria-label="选择上手方式">
        {startTabs.map(({ id, label, icon: Icon }, i) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={"start-tab-" + id}
            aria-controls={"start-panel-" + id}
            aria-selected={active === i}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(event) => navigate(event, i)}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      {startTabs.map(({ id, steps, action }, index) => (
        <div
          key={id}
          role="tabpanel"
          id={"start-panel-" + id}
          aria-labelledby={"start-tab-" + id}
          hidden={active !== index}
        >
          <div className="three">
            {steps.map(([title, text, cmd], i) => (
              <article key={title}>
                <h3>
                  <span>0{i + 1}</span>
                  {title}
                </h3>
                <p>{text}</p>
                {cmd && (
                  <div className="shell">
                    <code>{cmd}</code>
                    <CopyButton value={cmd} compact />
                  </div>
                )}
                {i === 0 && action && (
                  <a
                    className="cta"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={app + action.path}
                  >
                    {action.label} <ArrowRight size={15} />
                  </a>
                )}
              </article>
            ))}
          </div>
        </div>
      ))}
      <div className="guide">
        <div>
          <small>青禾学院 · Learnify</small>
          <h3>从一门入职课程开始，体验完整培训流程</h3>
          <p>先登录学员端读课件、做练习，再用管理员账号查看参与进度。</p>
          <Link className="cta" to="/docs/start">
            查看体验指南 <ArrowRight size={15} />
          </Link>
        </div>
        <div>
          {(
            [
              ["学员指南", "课程与练习", "learner", BookOpen],
              ["培训管理", "指派与考试", "training", GraduationCap],
              ["AI 课件", "互动教学", "courseware", BookMarked],
              ["开发与部署", "自有服务器", "deployment", Server],
            ] as const
          ).map(([label, tag, path, Icon]) => {
            return (
              <Link key={path} to={"/docs/" + path}>
                <Icon size={19} />
                {label}
                <span>{tag}</span>
                <ArrowUpRight size={14} />
              </Link>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
function Features() {
  const [selected, setSelected] = useState(0);
  const [, name, image, text, doc] = modules[selected];
  return (
    <Section id="features">
      <Heading title="覆盖培训全流程">
        <p>
          培训负责人在管理后台安排任务，学员用同一个账号学习、练习和查成绩。
        </p>
      </Heading>
      <div className="showcase">
        <div role="group" aria-label="平台功能">
          {modules.map(([Icon, title], i) => (
            <button
              key={title}
              aria-pressed={i === selected}
              onClick={() => setSelected(i)}
            >
              <Icon size={20} />
              {title}
            </button>
          ))}
        </div>
        <article>
          <a
            className="preview"
            href={"/img/screens/" + image + ".png"}
            target="_blank"
            rel="noreferrer"
          >
            <img
              key={image}
              src={"/img/screens/" + image + ".png"}
              loading="lazy"
              alt={name + "界面，点击查看大图"}
            />
          </a>
          <div>
            <h3>{name}</h3>
            <p>{text}</p>
            <Link to={"/docs/" + doc}>
              查看指南 <ArrowRight size={15} />
            </Link>
          </div>
        </article>
      </div>
    </Section>
  );
}
function Demo() {
  const [index, setIndex] = useState(0);
  const [name, label, , command] = commands[index];
  return (
    <Section id="routing">
      <Heading label="本机部署" title="快速部署 Learnify">
        <p>
          按需切换命令。首次体验可在终端直接运行，其余命令在 Learnify
          仓库根目录执行。
        </p>
      </Heading>
      <div className="pills" role="group" aria-label="部署命令">
        {commands.map(([title], i) => (
          <button
            key={title}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="choice">
        本机演示 · Docker Compose <b>{name}</b>
        <strong>{label}</strong>
      </div>
      <div className="console">
        <div>
          <i />
          终端命令
          <CopyButton key={name} value={command} />
        </div>
        <pre aria-live="polite">{command}</pre>
      </div>
      <div className="three">
        {commands.map(([title, tag, desc], i) => {
          const Icon = commandIcons[i];
          return (
            <button
              key={title}
              onClick={() => {
                setIndex(i);
                document.querySelector("#routing")?.scrollIntoView();
              }}
            >
              <Icon />
              <strong>{title}</strong>
              <p>{desc}</p>
              <span>{tag} · 选择命令</span>
            </button>
          );
        })}
      </div>
    </Section>
  );
}
function Scenarios() {
  return (
    <Section id="scenarios">
      <Heading title="适用于多种培训场景">
        <p>按培训目标选择课程、练习和考核方式。</p>
      </Heading>
      <div className="three">
        {scenarios.map(([name, title, desc, a, b, c, slug], i) => {
          const Icon = [GraduationCap, NotebookPen, FileCheck2][i];
          return (
            <article key={name}>
              <small>
                <Icon size={18} />
                {name}
              </small>
              <h3>{title}</h3>
              <p>{desc}</p>
              <ol>
                {[a, b, c].map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <Link to={"/docs/" + slug}>
                操作指南 <ArrowRight size={14} />
              </Link>
            </article>
          );
        })}
      </div>
    </Section>
  );
}
export default function Home() {
  const { app, github } = useDocusaurusContext().siteConfig.customFields as {
    app: string;
    github: string;
  };
  useBrokenLinks().collectAnchor("hero");
  return (
    <Layout
      title="Learnify · 企业培训与在线考试系统"
      description="可自部署的开源企业培训平台，支持课程学习、练习、在线考试与阅卷。"
    >
      <main className="om">
        <section id="hero">
          <div className="frame opening">
            <div className="pitch">
              <Link className="pill" to="/docs/courseware">
                <i />用 AI 将培训资料做成可试学的互动课件{" "}
                <b>
                  查看指南 <ArrowUpRight size={13} />
                </b>
              </Link>
              <h1>
                <span>开源</span>企业培训平台
              </h1>
              <p>
                在线发布课程、组织考试、跟进学习进度。10
                人以内的团队可永久免费使用，也能部署到自己的服务器。
              </p>
              <div className="actions">
                <a
                  className="cta"
                  href={app + "/register"}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  免费使用 <ArrowRight size={16} />
                </a>
                <Link className="cta secondary" to="/docs/deployment">
                  <Server size={16} /> 私有部署
                </Link>
              </div>
              <div className="trust">
                <Link to="/pricing">
                  <ListChecks size={15} />
                  版本对比
                </Link>
                <a href={github}>
                  <PackageOpen size={15} />
                  免费且开源
                </a>
                <Link to="/docs/start">
                  <Terminal size={15} />
                  本机体验
                </Link>
              </div>
            </div>
            <TrainingBoard />
          </div>
          <div className="strip">
            <div className="frame">
              <Link to="/#features">
                平台功能 <ArrowRight size={15} />
              </Link>
              {modules.slice(0, 6).map(([Icon, title, , , doc]) => (
                <Link key={title} to={"/docs/" + doc}>
                  <Icon />
                  {title}
                </Link>
              ))}
            </div>
          </div>
        </section>
        <QuickStart app={app} />
        <Features />
        <Scenarios />
        <Demo />
        <Section id="deploy">
          <Heading title="灵活的部署方式">
            <p>支持私有部署，也可按需咨询数据迁移、定制开发和维护服务。</p>
          </Heading>
          <div className="three">
            {[
              [
                "本机体验",
                "使用独立的演示数据库与附件卷，无需配置 AI 密钥。",
                "start",
              ],
              [
                "私有部署",
                "使用预构建镜像，配置数据库、附件存储与组织账号。",
                "deployment",
              ],
              [
                "商业服务",
                "评估内网部署、题库迁移、账号对接和运维需求。",
                "services",
              ],
            ].map(([name, text, path]) => (
              <Link key={name} to={"/docs/" + path}>
                <h3>{name}</h3>
                <p>{text}</p>了解详情 <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        </Section>
        <Section id="faq">
          <Heading title="常见问题" />
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={18} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </Section>
      </main>
    </Layout>
  );
}
