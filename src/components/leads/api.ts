export async function api<T>(
  path: string,
  body?: object,
  method = body ? "POST" : "GET",
): Promise<T> {
  const response = await fetch("/api/admin/" + path, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.redirected) throw Error("登录已失效，请刷新页面");
  const result = await response.json();
  if (!response.ok || result.code !== 0)
    throw Error(result.message || "操作失败，请重试");
  return result.data;
}
export function message(e: unknown) {
  return e instanceof Error && e.name === "Error"
    ? e.message
    : "网络异常，请重试或刷新登录";
}
export function time(ts: number) {
  return new Date(ts).toLocaleString("zh-CN", {
    hour12: false,
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
