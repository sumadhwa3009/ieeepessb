import { AlertCircle } from "lucide-react";
import styles from "../styles/Form.module.css";

export default function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className={styles.error}>
      <AlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
      <span>{message}</span>
    </p>
  );
}
