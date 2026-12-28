import { Attribution } from "../components/leads/attribution";
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Attribution />
      {children}
    </>
  );
}
