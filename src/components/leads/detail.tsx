import { useRef, useEffect, useState, type FormEvent } from "react";
import { X, Copy, ArrowUpRight, ChevronLeft, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  contactSchema,
  sources,
  states,
  channels,
  reasons,
  transitions,
  day,
  type Detail,
  type Contact,
} from "../../../shared/leads";
import { ContactFields } from "./contact";
import { api, message, time } from "./api";

type Props = {
  id: string;
  app: string;
  email: string;
  open: (id: string) => void;
  refresh: () => void;
};
export function Drawer(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<Detail>();
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [mode, change] = useState(props.id === "new" ? "new" : "");
  const [start, setStart] = useState(day());
  const [copied, setCopied] = useState("");
  const close = () => {
    if (!busy) props.open("");
  };
  const form = useForm<Contact>({ resolver: zodResolver(contactSchema) });
  const path = "leads/" + props.id;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (props.id === "new") return;
    let active = true;
    api<Detail>(path)
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [path, reload]);
  function show(action: string) {
    if (action === "edit" && data) form.reset(contactSchema.parse(data));
    change(action);
    setError("");
    dialog.current?.scrollTo(0, 0);
  }
  async function save(action: string, fields: object) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (action === "new") {
        const id = await api<string>("leads", fields);
        props.open(id);
      } else {
        await api(
          path + (action === "edit" ? "" : "/" + action),
          { ...fields, version: data?.version },
          action === "edit" ? "PATCH" : "POST",
        );
        setData(undefined);
        show("");
        setReload((n) => n + 1);
      }
      props.refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void save(
      mode || "activities",
      Object.fromEntries(new FormData(e.currentTarget)),
    );
  }
  const [source, setSource] = useState<string>(sources[0]);
  const actions = data ? transitions[data.status] : [];
  function info(label: string, value: string) {
    return (
      <div>
        <dt>{label}</dt>
        <dd>
          {value}
          <button
            aria-label={"复制" + label}
            className="icon"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(value);
                setCopied(label);
                setTimeout(() => setCopied(""), 1600);
              } catch {
                setError("复制失败，请手动选择文字");
              }
            }}
          >
            {copied === label ? "已复制" : <Copy size={15} />}
          </button>
        </dd>
      </div>
    );
  }
  return (
    <dialog
      ref={dialog}
      className="lead-drawer"
      aria-labelledby="drawer-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        {mode && data && (
          <button
            className="icon"
            onClick={() => show("")}
            aria-label="返回详情"
          >
            <ChevronLeft size={20} />
          </button>
        )}
        <h2 id="drawer-title">
          {(
            {
              new: "手动新增客户",
              edit: "编辑客户",
              assign: "分配负责人",
              trial: "登记试用开通结果",
              status: "关闭线索",
            } as Record<string, string>
          )[mode] || "客户详情"}
        </h2>
        {data && (
          <button
            className="icon"
            title="刷新详情"
            aria-label="刷新详情"
            disabled={busy}
            onClick={() => {
              setData(undefined);
              show("");
              setReload((n) => n + 1);
            }}
          >
            <RefreshCw size={16} />
          </button>
        )}
        <button
          aria-label="关闭详情"
          className="icon"
          disabled={busy}
          onClick={close}
        >
          <X size={20} />
        </button>
      </header>
      {error && (
        <div role="alert">
          {error}{" "}
          {!data && !mode && (
            <button
              onClick={() => {
                setError("");
                setReload((n) => n + 1);
              }}
            >
              重试
            </button>
          )}
        </div>
      )}
      <fieldset disabled={busy}>
        {mode === "edit" || mode === "new" ? (
          <form
            onSubmit={form.handleSubmit((v) => save(mode, { ...v, source }))}
          >
            <ContactFields form={form} />
            {mode === "new" && (
              <label>
                来源
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                >
                  {sources.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            )}
            <button className="primary">{busy ? "保存中…" : "保存客户"}</button>
          </form>
        ) : !data ? (
          !error && "正在加载…"
        ) : mode ? (
          <form onSubmit={submit}>
            <strong>{data.name}</strong>
            {mode === "assign" && (
              <label>
                负责人邮箱（留空取消分配）
                <input
                  name="owner"
                  type="email"
                  defaultValue={data.owner}
                  maxLength={128}
                />
              </label>
            )}
            {mode === "status" && (
              <>
                <input type="hidden" name="status" value="closed" />
                <label>
                  关闭原因
                  <select name="reason" required>
                    <option value="">请选择</option>
                    {reasons.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {mode === "trial" && (
              <>
                <p>
                  请先在平台核对组织和专业版试用权益，再根据实际结果登记。此操作不会创建组织或发送邮件。
                </p>
                <div className="pair">
                  <label>
                    平台组织 ID
                    <input
                      required
                      name="orgId"
                      type="number"
                      min={1}
                      defaultValue={data.orgId || ""}
                    />
                  </label>
                  <label>
                    组织编码
                    <input
                      required
                      name="orgCode"
                      pattern="[a-z0-9_\-]+"
                      maxLength={64}
                      defaultValue={data.orgCode}
                    />
                  </label>
                </div>
                <div className="pair">
                  <label>
                    开通日期
                    <input
                      required
                      type="date"
                      name="start"
                      value={start}
                      onChange={(e) => setStart(e.target.value)}
                    />
                  </label>
                  <label>
                    试用结束日期
                    <input
                      required
                      type="date"
                      name="end"
                      key={start}
                      min={start}
                      defaultValue={
                        start && Number.isFinite(Date.parse(start))
                          ? day(Date.parse(start) + 13 * 86400000)
                          : ""
                      }
                    />
                  </label>
                </div>
                <label>
                  备注
                  <textarea
                    name="note"
                    maxLength={500}
                    placeholder="请勿填写密码或激活链接"
                  />
                </label>
              </>
            )}
            <button className="primary">
              {busy
                ? "保存中…"
                : mode === "trial"
                  ? "确认已开通"
                  : mode === "status"
                    ? "确认关闭"
                    : "保存负责人"}
            </button>
          </form>
        ) : (
          <>
            <div className="lead-row">
              <h3>{data.name}</h3>
              <span className={"badge-state " + data.status}>
                {states[data.status]}
              </span>
              <button onClick={() => show("edit")}>编辑</button>
            </div>
            <dl>
              {info("联系人", data.contact)}
              {info("手机号", data.phone)}
              {info("工作邮箱", data.email)}
              <div>
                <dt>预计人数</dt>
                <dd>{data.size || "未填写"}</dd>
              </div>
              <div>
                <dt>来源</dt>
                <dd>
                  {[
                    data.source,
                    data.referrer,
                    data.utmSource,
                    data.utmMedium,
                    data.utmCampaign,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </dd>
              </div>
              <div>
                <dt>申请时间</dt>
                <dd>
                  {time(data.createdAt)} · 共 {data.submissionCount} 次
                </dd>
              </div>
              <div>
                <dt>负责人</dt>
                <dd>
                  {data.owner || "未分配"}{" "}
                  {!data.owner && (
                    <button
                      onClick={() => save("assign", { owner: props.email })}
                    >
                      认领
                    </button>
                  )}{" "}
                  <button onClick={() => show("assign")}>分配</button>
                </dd>
              </div>
            </dl>
            {data.description && <p className="note">{data.description}</p>}
            {data.related.length > 0 && (
              <aside>
                可能关联的客户{" "}
                {data.related.map((r) => (
                  <button key={r.id} onClick={() => props.open(r.id)}>
                    {r.name} · {states[r.status]}
                  </button>
                ))}
              </aside>
            )}
            {data.closeReason && <p>关闭原因 · {data.closeReason}</p>}
            {data.orgId && (
              <p>
                <a
                  href={props.app + "/admin/organizations/" + data.orgId}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  查看平台组织 {data.orgCode} ↗
                </a>
                <br />
                试用期 {data.start} 至 {data.end}
              </p>
            )}
            <div className="lead-row">
              {actions.includes("following") && (
                <button onClick={() => save("status", { status: "following" })}>
                  {data.status === "closed" ? "重新打开" : "开始跟进"}
                </button>
              )}
              {actions.includes("trial") && (
                <>
                  <a
                    className="action"
                    href={props.app + "/admin/organizations"}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    前往平台开通 <ArrowUpRight size={15} />
                  </a>
                  <button className="primary" onClick={() => show("trial")}>
                    登记试用结果
                  </button>
                </>
              )}
              {actions.includes("converted") && (
                <button
                  className="primary"
                  onClick={() => {
                    if (confirm("确认将「" + data.name + "」登记为正式客户？"))
                      void save("status", { status: "converted" });
                  }}
                >
                  标记已转正式
                </button>
              )}
              {actions.includes("closed") && (
                <button onClick={() => show("status")}>关闭线索</button>
              )}
            </div>
            {actions.includes("trial") && (
              <small>
                请先核对客户是否已有组织。直接成交可在确认线下付款并完成交付后标记已转正式，无需登记试用。
              </small>
            )}
            <h4>跟进记录</h4>
            {data.status !== "closed" && (
              <form onSubmit={submit}>
                <div className="pair">
                  <label>
                    沟通方式
                    <select name="channel">
                      {channels.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    下次跟进
                    <input
                      type="date"
                      name="nextFollow"
                      defaultValue={data.nextFollow}
                    />
                  </label>
                </div>
                <textarea
                  required
                  aria-label="沟通情况"
                  name="content"
                  maxLength={2000}
                  rows={3}
                  placeholder="记录本次沟通情况"
                />
                <button>{busy ? "保存中…" : "添加跟进记录"}</button>
              </form>
            )}
            <ol>
              {data.activities.map((a) => (
                <li key={a.id}>
                  <small>
                    {time(a.createdAt)} · {a.operator}
                  </small>
                  <div>{a.content}</div>
                </li>
              ))}
            </ol>
          </>
        )}
      </fieldset>
    </dialog>
  );
}
