function escape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" aria-hidden="true" style="vertical-align:middle" viewBox="0 0 64 64">
  <title>青禾学院</title>
  <path class="ring" fill="#007567" fill-rule="evenodd" d="M36 60.6A30 30 0 1 1 58.4 43.2Q54 39 48.2 36.4A18 18 0 1 0 31 49Q32 56 36 60.6Z"/>
  <path class="bud" fill="#2FA865" fill-rule="evenodd" d="M30 36C30 27 35 21 43 21C43 29 39 35 30 36Z"/>
  <path class="leaf" fill="#89C836" fill-rule="evenodd" d="M33 40C49 37 61 46 63 62C46 63 36 55 33 40Z"/>
  <path class="ring" fill="#007567" fill-rule="evenodd" d="M28 43C20 43 17 37 17 29C25 29 28 34 28 43Z"/>
</svg>`;

type EmailContent = {
  title: string;
  intro: string;
  highlight?: { label: string; value: string };
  fields?: [string, string][];
  action?: { label: string; url: string };
  note?: string;
};

export function renderEmail({
  title,
  intro,
  highlight,
  fields = [],
  action,
  note,
}: EmailContent) {
  const footer = "此邮件由青禾学院自动发送。";
  const text = [
    title,
    intro,
    highlight && highlight.label + "：" + highlight.value,
    ...fields.map(([label, value]) => label + "：" + value),
    action && action.label + " " + action.url,
    note,
    footer,
  ]
    .filter(Boolean)
    .join("\n");
  const rows: string[] = [];
  for (let i = 0; i < fields.length; i += 2) {
    const cells = fields.slice(i, i + 2).map(
      ([label, value]) =>
        `<td width="50%" valign="top" style="padding:16px 8px 0 0">
<div style="color:#65727b;font-size:13px">${escape(label)}</div>
<div style="margin-top:3px;font-weight:500;word-break:break-all">${escape(value)}</div></td>`,
    );
    rows.push("<tr>" + cells.join("") + "</tr>");
  }
  if (action && new URL(action.url).protocol !== "https:")
    throw Error("E_MAIL_URL");
  const html = `<!doctype html><html lang="zh-CN"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f1f5f7">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed;max-width:646px;background:#fff;border-radius:16px">
<tr><td style="padding:36px 6.8% 28px;color:#192c36;font:16px/1.6 Arial,'PingFang SC','Microsoft YaHei',sans-serif;overflow-wrap:anywhere">
<div style="color:#113e39;font-size:18px;font-weight:bold;letter-spacing:1px">${logo} <span style="vertical-align:middle">青禾学院</span></div>
<h1 style="font-size:26px;line-height:1.35;margin:36px 0 8px">${escape(title)}</h1>
<div style="color:#65727b;font-size:14px">${escape(intro)}</div>
${
  highlight
    ? `<div style="margin:28px 0 10px;padding:18px 20px;border-radius:10px;background:#eff8f6">
<div style="color:#006e62;font-size:13px;font-weight:bold;margin-bottom:7px">${escape(highlight.label)}</div>
<div style="font-size:15px;line-height:1.85">${escape(highlight.value).replace(/\r?\n/g, "<br>")}</div></div>`
    : ""
}
${rows.length ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed;color:#192c36;font-size:16px">${rows.join("")}</table>` : ""}
${action ? `<div style="margin-top:30px"><a style="display:inline-block;background:#007567;color:#fff;padding:11px 22px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:bold" href="${escape(action.url)}">${escape(action.label)}</a></div>` : ""}
${note ? `<div style="margin-top:13px;color:#65727b;font-size:13px">${escape(note)}</div>` : ""}
<div style="margin-top:32px;font-size:12px;color:#65727b">${footer}</div>
</td></tr></table></td></tr></table></body></html>`;
  return { text, html };
}
