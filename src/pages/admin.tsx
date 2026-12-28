import Layout from "@theme/Layout";
import Head from "@docusaurus/Head";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { useState, useEffect, useRef } from "react";
import { Plus, LogOut, Search, Inbox, RefreshCw } from "lucide-react";
import { Drawer } from "../components/leads/detail";
import { api, message, time } from "../components/leads/api";
import {
  states,
  sources,
  day,
  type Listing,
  type Status,
} from "../../shared/leads";
import "./admin.css";
const initial = {
  owner: "",
  source: "",
  from: "",
  to: "",
  keyword: "",
  status: "",
  page: 1,
};
function expiry(end: string) {
  const days = (Date.parse(end) - Date.parse(day())) / 86400000;
  return days < 0
    ? "已到期 " + -days + " 天"
    : days === 0
      ? "今日到期"
      : "还剩 " + days + " 天";
}
export default function Admin() {
  const { app } = useDocusaurusContext().siteConfig.customFields as {
    app: string;
  };
  const [email, user] = useState("");
  const [query, set] = useState(initial);
  const [data, load] = useState<Listing>();
  const [error, fail] = useState("");
  const [id, open] = useState("");
  const [revision, bump] = useState(0);
  const refresh = () => bump((v) => v + 1);
  const [ready, init] = useState(false);
  const [busy, pending] = useState(true);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const target = new URLSearchParams(location.search).get("lead");
    if (
      target &&
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(target)
    ) {
      open(target);
      history.replaceState(history.state, "", location.pathname);
    }
    try {
      const saved = sessionStorage.getItem("leadFilters");
      if (saved) set({ ...initial, ...JSON.parse(saved) });
    } catch {
      // Filtering still works when storage is disabled.
    }
    init(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v) params.set(k, String(v));
    try {
      sessionStorage.setItem(
        "leadFilters",
        JSON.stringify({
          ...query,
          keyword: "",
          owner: query.owner === "me" ? "me" : "",
        }),
      );
    } catch {}
    pending(true);
    fail("");
    Promise.all([
      api<{ email: string }>("me"),
      api<Listing>("search", Object.fromEntries(params)),
    ])
      .then(([actor, list]) => {
        if (!live) return;
        if (!list.items.length && query.page > 1) {
          set({ ...query, page: Math.max(1, Math.ceil(list.total / 20)) });
          return;
        }
        user(actor.email);
        load(list);
      })
      .catch((e) => {
        if (live) fail(message(e));
      })
      .finally(() => {
        if (live) pending(false);
      });
    return () => {
      live = false;
    };
  }, [ready, revision, query]);
  function filter(p: Partial<typeof initial>) {
    set({ ...query, ...p, page: 1 });
  }
  const counts = data?.counts;
  return (
    <Layout title="客户管理" noFooter>
      <Head>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main className="lead-admin">
        <div className="lead-row top">
          <h1>客户线索</h1>
          <small>{email}</small>
          <a
            className="icon"
            href="/cdn-cgi/access/logout"
            aria-label="退出登录"
          >
            <LogOut size={18} />
          </a>
          <button
            className="primary"
            disabled={!email}
            onClick={() => open("new")}
          >
            <Plus size={17} />
            手动新增
          </button>
        </div>
        <nav aria-label="客户状态">
          {["", ...Object.keys(states)].map((s) => (
            <button
              key={s}
              aria-pressed={s === query.status}
              onClick={() => filter({ status: s })}
            >
              {states[s as Status] || "全部"}{" "}
              <b>
                {counts
                  ? s
                    ? counts[s as Status] || 0
                    : Object.values(counts).reduce((a, b) => a + b, 0)
                  : "–"}
              </b>
            </button>
          ))}
        </nav>
        <form
          className="filters"
          onSubmit={(e) => {
            e.preventDefault();
            filter({ keyword: search.current?.value.trim() || "" });
          }}
        >
          <div className="find">
            <input
              ref={search}
              aria-label="搜索客户"
              placeholder="组织、联系人、完整手机号或邮箱"
              maxLength={128}
            />
            <button className="icon" aria-label="搜索">
              <Search size={18} />
            </button>
          </div>
          <select
            aria-label="来源"
            value={query.source}
            onChange={(e) => filter({ source: e.target.value })}
          >
            <option value="">全部来源</option>
            {["官网申请", ...sources].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="负责人"
            value={query.owner}
            onChange={(e) => filter({ owner: e.target.value })}
          >
            <option value="">全部负责人</option>
            <option value="me">我负责的</option>
            {Array.from(new Set([...(data?.owners || []), query.owner]))
              .filter((o) => o && o !== "me")
              .map((o) => (
                <option key={o}>{o}</option>
              ))}
          </select>
          <label>
            申请时间{" "}
            <input
              aria-label="开始日期"
              type="date"
              max={query.to}
              value={query.from}
              onChange={(e) => filter({ from: e.target.value })}
            />{" "}
            至{" "}
            <input
              aria-label="结束日期"
              type="date"
              min={query.from}
              value={query.to}
              onChange={(e) => filter({ to: e.target.value })}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              set(initial);
              if (search.current) search.current.value = "";
              refresh();
            }}
          >
            重置
          </button>
          <button
            type="button"
            className="icon"
            aria-label="刷新"
            onClick={refresh}
          >
            <RefreshCw size={17} />
          </button>
        </form>
        {error ? (
          <div role="alert">
            {error} <button onClick={refresh}>重试</button>
          </div>
        ) : busy ? (
          <p role="status">正在加载客户…</p>
        ) : (
          data && (
            <>
              {!data.items.length ? (
                <div className="empty">
                  <Inbox size={36} />
                  <p>
                    {Object.values(query).some(
                      (v) => typeof v === "string" && v,
                    )
                      ? "没有符合筛选条件的客户"
                      : "暂无客户线索"}
                  </p>
                </div>
              ) : (
                <div className="grid-scroll" tabIndex={0} aria-label="客户表格">
                  <table>
                    <thead>
                      <tr>
                        {[
                          "组织名称",
                          "联系人",
                          "手机号",
                          "预计人数",
                          "来源",
                          "状态",
                          "负责人",
                          "最近跟进",
                          "申请时间",
                          "操作",
                        ].map((k) => (
                          <th key={k}>{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((r) => (
                        <tr key={r.id}>
                          <td>
                            <button className="link" onClick={() => open(r.id)}>
                              {r.name}
                            </button>
                            {r.submissionCount > 1 && (
                              <small>申请 {r.submissionCount} 次</small>
                            )}
                          </td>
                          <td>{r.contact}</td>
                          <td>{r.phone}</td>
                          <td>{r.size || "—"}</td>
                          <td>{r.source}</td>
                          <td>
                            <span className={"badge-state " + r.status}>
                              {states[r.status]}
                            </span>
                            {r.status === "trial" && (
                              <small>{expiry(r.end)}</small>
                            )}
                          </td>
                          <td>{r.owner || "未分配"}</td>
                          <td>
                            {r.lastFollowedAt ? time(r.lastFollowedAt) : "—"}
                            {r.nextFollow && <small>下次 {r.nextFollow}</small>}
                          </td>
                          <td>{time(r.createdAt)}</td>
                          <td>
                            <button className="link" onClick={() => open(r.id)}>
                              查看
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="lead-row pager">
                <small>共 {data.total} 条</small>
                <button
                  disabled={query.page === 1}
                  onClick={() => set({ ...query, page: query.page - 1 })}
                >
                  上一页
                </button>
                {query.page} / {Math.max(1, Math.ceil(data.total / 20))}
                <button
                  disabled={query.page * 20 >= data.total}
                  onClick={() => set({ ...query, page: query.page + 1 })}
                >
                  下一页
                </button>
              </div>
            </>
          )
        )}
        {id && <Drawer key={id} {...{ id, open, app, email, refresh }} />}
      </main>
    </Layout>
  );
}
