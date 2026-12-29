import { useState } from "react";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import { Check, ChevronDown, Minus, Plus } from "lucide-react";
import styles from "./pricing.module.css";

const tiers = [
  { members: 100, storage: 50, credits: 1000, price: 1999 },
  { members: 300, storage: 100, credits: 2000, price: 3999 },
  { members: 500, storage: 200, credits: 3000, price: 5999 },
  { members: 1000, storage: 500, credits: 5000, price: 9999 },
];
const formatNumber = (value: number) => value.toLocaleString("zh-CN");
const names = ["免费版", "专业版", "私有化部署版"];

function Plant({ level }: { level: number }) {
  return (
    <svg aria-hidden="true" className={styles.plant} viewBox="0 0 100 90">
      <ellipse
        cx="50"
        cy="78"
        rx="29"
        ry="5"
        fill="currentColor"
        opacity=".09"
      />
      <path
        d="M50 77Q48 59 52 42"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {Array.from({ length: level + 1 }, (_, i) => (
        <g
          key={i}
          transform={`translate(50 ${63 - i * 12}) scale(${1 - i * 0.13})`}
        >
          <path
            d="M0 0Q-35 3 -37 -26Q-7 -26 0 0"
            fill={i % 2 ? "#86c83f" : "#2ba569"}
          />
          <path
            d="M0 -5Q4 -34 36 -34Q35 -5 0 -5"
            fill={i % 2 ? "#38b573" : "#90cd45"}
          />
          <path
            d="M-24 -17L0 0V-5L23 -24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  );
}

const faq = [
  [
    "免费版和 14 天试用有什么区别？",
    "注册后默认开通长期有效的免费版。组织管理员可单独申请专业版试用，审核通过后可体验 SCORM 课件等功能 14 天，到期恢复免费版。购买专业版无需先试用。",
  ],
  [
    "学员人数怎么计算？",
    "按启用的学员账号计算，兼有管理权限的学员也占名额。停用后释放名额，历史学习记录保留。待激活账号和纯平台管理员不占名额。超过 1,000 人的团队可以咨询扩容方案。",
  ],
  [
    "AI 积分怎么用？",
    "AI 出题、试卷导入、课件生成和阅卷共享组织额度，消耗随资料长度和任务规模变化。专业版积分按服务月发放，当期有效，不结转。增购积分有效期为 12 个月。额度用完后可增购或等待下月发放，学习和考试可继续进行，待批改的主观题可转人工阅卷。",
  ],
  [
    "服务到期后，已有的数据怎么办？",
    "试用到期后转为免费版。专业版到期后有 7 天宽限期，未续费将转为免费版。历史数据保留，学员超额时按账号创建顺序保留名额，管理员可停用不再使用的账号。存储超额时暂停新增上传。",
  ],
  [
    "私有化部署如何使用 AI？",
    "我们可协助接入贵组织已有的模型服务。具体接入方式和可用额度取决于所用模型，调用费用按您与模型服务商的约定结算。",
  ],
  [
    "自己部署也要付费吗？",
    <>
      可以按<Link to="/docs/deployment">部署指南</Link>
      免费自行部署。私有化部署版的报价涵盖官方实施服务，迁移、系统对接和后续维护按需求另行约定。
    </>,
  ],
] as const;

export default function Pricing() {
  const [index, setIndex] = useState(0);
  const [diff, setDiff] = useState(false);
  const { app } = useDocusaurusContext().siteConfig.customFields as {
    app: string;
  };
  const tier = tiers[index];
  const members = formatNumber(tier.members) + " 人";
  const space = tier.storage + " GB";
  const credits = formatNumber(tier.credits) + " 积分 / 月";
  const plans = [
    {
      tag: "长期有效",
      desc: "适合个人和小团队开展培训",
      price: "0",
      unit: "永久免费",
      action: "免费创建组织",
      to: app + "/register",
      items: [
        "最多 10 人，1 GB 存储空间",
        "课程、题库、练习与考试",
        "人工阅卷、证书与学习统计",
        "一次性赠送 100 AI 积分",
      ],
    },
    {
      tag: "推荐",
      desc: "适合定期组织培训和考试的团队",
      price: formatNumber(tier.price),
      unit: "/ 年",
      action: "咨询购买",
      to: "/apply/?intent=purchase&tier=" + tier.members,
      items: [
        members + "，" + space + " 存储空间",
        "免费版全部功能及 SCORM 课件",
        "AI 额度 " + credits + "，支持增购",
        "在线技术支持",
      ],
    },
    {
      desc: "适合有内网部署或系统集成需求的组织",
      action: "咨询实施服务",
      to: "/apply/?intent=private",
      items: [
        "部署在自有服务器，数据自主管理",
        "协助接入企业现有的 AI 模型",
        "按需迁移数据、对接登录系统",
        "官方实施与专属技术支持",
      ],
    },
  ];
  const rows = [
    ["学员人数", "10 人", members, "按需约定"],
    ["存储空间", "1 GB", space, "自有存储"],
    ["课程学习与进度统计", true, true, true],
    ["题库、练习与考试", true, true, true],
    ["人工阅卷与证书", true, true, true],
    ["SCORM 课件", false, true, true],
    ["AI 出题与试卷导入", true, true, true],
    ["AI 课件与智能阅卷", true, true, true],
    ["AI 额度", "100 积分（一次性）", credits, "依模型服务而定"],
    ["AI 积分增购", false, true, "使用自有模型时无需增购"],
    ["部署环境", "官方云", "官方云", "自有服务器"],
    ["数据迁移与系统集成", false, false, "按需定制"],
    ["技术支持", "自助文档", "在线支持", "专属支持"],
  ] as const;
  return (
    <Layout
      title="版本对比"
      description="对比青禾学院免费版、专业版和私有化部署版的价格、学员人数、存储空间、AI 额度和技术支持。"
    >
      <main className={styles.page}>
        <header className={styles.intro}>
          <h1>选择适合团队的版本</h1>
          <p>从小团队的第一次培训，到企业内网的独立部署。</p>
        </header>
        <div className={styles.cards}>
          {plans.map((plan, i) => (
            <article
              key={plan.desc}
              className={i === 1 ? styles.pro : undefined}
            >
              <Plant level={i} />
              <h2>
                {names[i]}
                {plan.tag && <span>{plan.tag}</span>}
              </h2>
              <p>{plan.desc}</p>
              <div className={styles.price} aria-live="polite">
                {plan.price ? (
                  <>
                    <span>¥</span>
                    {plan.price}
                    <small>{plan.unit}</small>
                  </>
                ) : (
                  "按需报价"
                )}
              </div>
              <div className={styles.spec}>
                {i === 1 ? (
                  <label>
                    学员人数
                    <select
                      aria-label="专业版学员人数"
                      value={index}
                      onChange={(e) => setIndex(Number(e.target.value))}
                    >
                      {tiers.map((t, j) => (
                        <option key={t.members} value={j}>
                          {formatNumber(t.members)} 人
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} />
                  </label>
                ) : i === 0 ? (
                  "10 个启用账号，含管理员"
                ) : (
                  "根据您的部署环境和需求定制方案"
                )}
              </div>
              <a
                className={styles.action}
                href={plan.to}
                {...(i === 0
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {plan.action}
              </a>
              <div className={styles.secondary}>
                {i === 0 ? (
                  "注册即可使用，无需申请"
                ) : i === 1 ? (
                  <a
                    href={app + "/register?trial=" + tier.members}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    申请专业版试用 14 天
                  </a>
                ) : (
                  <Link to="/docs/deployment">查看免费部署指南</Link>
                )}
              </div>
              <ul>
                {plan.items.map((item) => (
                  <li key={item}>
                    <Check size={17} />
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <p className={styles.note}>
          以上为参考价格和权益，购买请联系工作人员线下办理。专业版试用自审核通过起
          14 天，含 10 个账号、1 GB 存储、100 AI 积分和 SCORM，到期恢复免费版。
        </p>
        <section>
          <div className={styles.heading}>
            <h2>详细功能对比</h2>
            <label>
              <input
                type="checkbox"
                checked={diff}
                onChange={(e) => setDiff(e.target.checked)}
              />
              只看差异
            </label>
          </div>
          <table aria-label="各版本功能对比">
            <thead>
              <tr>
                <th scope="col">功能与服务</th>
                {names.map((name) => (
                  <th scope="col" key={name}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows
                .filter(([, a, b, c]) => !diff || a !== b || b !== c)
                .map(([name, ...values]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {values.map((value, i) => (
                      <td key={names[i]}>
                        {typeof value === "boolean" ? (
                          value ? (
                            <Check role="img" aria-label="支持" size={19} />
                          ) : (
                            <Minus role="img" aria-label="不支持" size={16} />
                          )
                        ) : (
                          value
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
        <section className={styles.faq}>
          <h2>常见问题</h2>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={18} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
    </Layout>
  );
}
