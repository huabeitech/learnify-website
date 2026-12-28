import { useEffect } from "react";
import { useLocation } from "@docusaurus/router";
export function Attribution() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    try {
      if (!pathname.startsWith("/apply"))
        sessionStorage.setItem("leadOrigin", pathname.slice(0, 256));
      const query = new URLSearchParams(search);
      if (["source", "medium", "campaign"].some((k) => query.has("utm_" + k))) {
        for (const key of ["utm_source", "utm_medium", "utm_campaign"])
          sessionStorage.setItem(key, query.get(key)?.slice(0, 100) || "");
      }
    } catch {
      /* Optional attribution must not block the application. */
    }
  }, [pathname, search]);
  return null;
}
export function attribution() {
  try {
    return {
      referrer: sessionStorage.getItem("leadOrigin") || "",
      utmSource: sessionStorage.getItem("utm_source") || "",
      utmMedium: sessionStorage.getItem("utm_medium") || "",
      utmCampaign: sessionStorage.getItem("utm_campaign") || "",
    };
  } catch {
    return {};
  }
}
