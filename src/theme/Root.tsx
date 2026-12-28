import { TrialDialog } from "../components/leads/trial-dialog";
import { Attribution } from "../components/leads/attribution";
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Attribution />
      <TrialDialog />
      {children}
    </>
  );
}
