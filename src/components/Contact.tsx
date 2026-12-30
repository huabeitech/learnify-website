import { Mail, MessageCircleMore, X } from "lucide-react";
import styles from "./Contact.module.css";

const email = "support@huabei.pro";

export function Contact() {
  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        popoverTarget="contact"
        aria-label="联系我们"
      >
        <MessageCircleMore size={23} aria-hidden />
        <span>联系我们</span>
      </button>
      <aside
        id="contact"
        popover="auto"
        className={styles.panel}
        aria-label="联系我们"
      >
        <button
          type="button"
          className={styles.close}
          popoverTarget="contact"
          popoverTargetAction="hide"
          aria-label="关闭联系方式"
        >
          <X size={18} aria-hidden />
        </button>
        <strong>微信扫码咨询</strong>
        <img
          src="/img/contact-wechat.png"
          alt="微信咨询二维码"
          width="192"
          height="192"
        />
        <a href={`mailto:${email}`}>
          <Mail size={17} aria-hidden />
          {email}
        </a>
      </aside>
    </>
  );
}
