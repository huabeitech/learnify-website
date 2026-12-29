import { useLocation } from "@docusaurus/router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { consultation } from "../../../shared/leads";
import { X } from "lucide-react";
import "./trial-dialog.css";

const TrialForm = lazy(() => import("./trial-form"));

export function TrialDialog() {
  const { pathname } = useLocation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    dialog.current?.close();
    if (/^\/apply\/?$/.test(pathname)) return;

    function show(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (
        !link ||
        link.target ||
        link.origin !== location.origin ||
        !/^\/apply\/?$/.test(link.pathname) ||
        link.hash
      )
        return;
      event.preventDefault();
      const trigger = link.closest(".navbar-sidebar")
        ? document.querySelector<HTMLElement>(".navbar__toggle")
        : link;
      trigger?.focus({ preventScroll: true });
      setSearch(link.search);
      setOpen(true);
    }
    document.addEventListener("click", show, true);
    return () => document.removeEventListener("click", show, true);
  }, [pathname]);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="trial-dialog"
      aria-label={consultation(search).title}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>(
          "button:enabled, a[href], input:enabled:not([type=hidden]), select:enabled, textarea:enabled, iframe:not([tabindex='-1'])",
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.target === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }}
      onClose={() => setOpen(false)}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      {open && (
        <div className="trial-panel">
          <button
            type="button"
            className="trial-close"
            aria-label="关闭申请表"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
          <Suspense fallback={<p role="status">正在加载申请表…</p>}>
            <TrialForm modal search={search} />
          </Suspense>
        </div>
      )}
    </dialog>
  );
}
