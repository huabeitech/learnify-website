import { useLocation } from "@docusaurus/router";
import { TrialDialog } from "../components/leads/trial-dialog";
import { Attribution } from "../components/leads/attribution";
export default function Root({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  if (/^\/admin(?:\/|$)/.test(pathname)) return children;
  return (
    <>
      <Attribution />
      <TrialDialog />
      {children}
    </>
  );
}
