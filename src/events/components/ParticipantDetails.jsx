import { ShieldCheck } from "lucide-react";
import styles from "../styles/Form.module.css";

/** Read-only definition list of profile values already known for the participant. */
export default function ParticipantDetails({ items, note }) {
  if (!items.length) return null;
  return (
    <div>
      <dl className={styles.detailsList}>
        {items.map((item) => (
          <div key={item.key} className={styles.detailsItem}>
            <dt>{item.label}</dt>
            <dd>{item.value || "—"}</dd>
          </div>
        ))}
      </dl>
      {note && (
        <p className={styles.hint} style={{ display: "flex", gap: "0.4rem", alignItems: "center", marginTop: "0.9rem" }}>
          <ShieldCheck size={16} aria-hidden="true" /> {note}
        </p>
      )}
    </div>
  );
}
