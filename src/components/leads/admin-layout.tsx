import Head from "@docusaurus/Head";
import LayoutProvider from "@theme/Layout/Provider";
import ColorModeToggle from "@theme/Navbar/ColorModeToggle";
import SkipToContent from "@theme/SkipToContent";
import { LogOut } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./admin-layout.module.css";

export function AdminLayout({
  email,
  children,
}: {
  email: string;
  children: ReactNode;
}) {
  return (
    <LayoutProvider>
      <Head>
        <title>客户管理 · Learnify 管理后台</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <SkipToContent />
      <div className={styles.workspace}>
        <header className={styles.header}>
          <div className={styles.container}>
            <span className={styles.brand}>
              <img src="/img/logo.svg" width="28" height="28" alt="" />
              Learnify 管理后台
            </span>
            <div className={styles.account}>
              {email && <span className={styles.email}>{email}</span>}
              <ColorModeToggle className={styles.themeToggle} />
              <a
                href="/cdn-cgi/access/logout"
                aria-label="退出登录"
                title="退出登录"
              >
                <LogOut size={18} />
              </a>
            </div>
          </div>
        </header>
        <main
          id="__docusaurus_skipToContent_fallback"
          className={styles.container}
        >
          {children}
        </main>
      </div>
    </LayoutProvider>
  );
}
