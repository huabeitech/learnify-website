import Layout from "@theme/Layout";
import { useLocation } from "@docusaurus/router";
import { consultation } from "../../shared/leads";
import TrainingBoard from "../components/TrainingBoard";
import TrialForm from "../components/leads/trial-form";
import styles from "./apply.module.css";

export default function Apply() {
  const { search } = useLocation();
  const { title, description } = consultation(search);
  return (
    <Layout title={title}>
      <main className={styles.page}>
        <div className={styles.intro}>
          <h1>{title}</h1>
          <p>{description}</p>
          <TrainingBoard />
        </div>
        <TrialForm search={search} key={search} />
      </main>
    </Layout>
  );
}
