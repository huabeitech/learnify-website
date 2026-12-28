import Layout from "@theme/Layout";
import { CalendarDays, Users } from "lucide-react";
import TrainingBoard from "../components/TrainingBoard";
import TrialForm from "../components/leads/trial-form";
import styles from "./apply.module.css";

export default function Apply() {
  return (
    <Layout title="申请免费试用">
      <main className={styles.page}>
        <div className={styles.intro}>
          <h1>
            <span>免费试用</span>青禾学院
          </h1>
          <div className={styles.terms}>
            <span>
              <CalendarDays size={19} />
              开通后试用 14 天
            </span>
            <span>
              <Users size={19} />
              最多 10 人
            </span>
          </div>
          <p>提交申请后，工作人员会与您联系，确认培训需求并协助开通试用。</p>
          <TrainingBoard />
        </div>
        <TrialForm />
      </main>
    </Layout>
  );
}
