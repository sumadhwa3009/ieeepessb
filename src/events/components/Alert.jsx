import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import styles from "../styles/Common.module.css";

const ICONS = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  danger: XCircle,
  neutral: Info,
};

/** Inline message. `danger` alerts are announced to screen readers immediately. */
export default function Alert({ tone = "info", title, children, className = "" }) {
  const Icon = ICONS[tone] || Info;
  return (
    <div
      className={`${styles.alert} ${styles[`tone_${tone}`]} ${className}`}
      role={tone === "danger" ? "alert" : "status"}
    >
      <Icon className={styles.alertIcon} size={20} aria-hidden="true" />
      <div className={styles.alertBody}>
        {title && <div className={styles.alertTitle}>{title}</div>}
        {children}
      </div>
    </div>
  );
}
