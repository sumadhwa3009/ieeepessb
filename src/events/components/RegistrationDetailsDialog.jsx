import { PARTICIPANT_TYPE_LABELS, PROFILE_FIELDS } from "../constants.js";
import { formatDateTime } from "../lib/dates.js";
import { formatResponse } from "../lib/csv.js";
import Dialog from "./Dialog.jsx";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Admin.module.css";

function Value({ column, value }) {
  const text = formatResponse(column, value);
  if (!text) return "—";
  // Only http(s) URLs become links (validated at submission); everything else is plain text.
  if (column.type === "url" && /^https?:\/\//i.test(text)) {
    return <a href={text} target="_blank" rel="noopener noreferrer">{text}</a>;
  }
  return text;
}

export default function RegistrationDetailsDialog({ registration, columns, onClose }) {
  const p = registration.profileSnapshot || {};
  return (
    <Dialog title={p.name || "Registration"} onClose={onClose} wide>
      <dl className={styles.answerList}>
        <div className={styles.answer}><dt>Reference</dt><dd>{registration.referenceNumber}</dd></div>
        <div className={styles.answer}><dt>Participant type</dt><dd>{PARTICIPANT_TYPE_LABELS[registration.participantType]}</dd></div>
        <div className={styles.answer}><dt>Status</dt><dd>{registration.status}</dd></div>
        <div className={styles.answer}><dt>Registered</dt><dd>{formatDateTime(registration.registeredAt)}</dd></div>
      </dl>
      {registration.team && <>
        <h3 className={styles.sectionLabel}>Team</h3>
        <dl className={styles.answerList}>
          <div className={styles.answer}><dt>Team name</dt><dd>{registration.team.name}</dd></div>
          <div className={styles.answer}><dt>Members</dt><dd>{registration.team.memberCount}</dd></div>
          {(registration.team.members || []).map((member, index) => <div key={index} className={styles.answer}><dt>{index === 0 ? "Team leader" : `Member ${index + 1}`}</dt><dd>{member.profile?.name || "—"}<br />{member.profile?.email || "—"}<br />{member.profile?.phone || "—"}<br />{member.profile?.usn || "—"}{member.ieeeMember ? ` · IEEE: ${member.ieeeMembershipId}` : ""}</dd></div>)}
          {registration.payment && <div className={styles.answer}><dt>Amount to pay</dt><dd>{registration.payment.currency} {registration.payment.total}</dd></div>}
        </dl>
      </>}
      <h3 className={styles.sectionLabel}>Profile</h3>
      <dl className={styles.answerList}>
        {PROFILE_FIELDS.filter((f) => p[f.key]).map((f) => (
          <div key={f.key} className={styles.answer}><dt>{f.label}</dt><dd>{p[f.key]}</dd></div>
        ))}
      </dl>
      {columns.length > 0 && (
        <>
          <h3 className={styles.sectionLabel}>Event responses</h3>
          <dl className={styles.answerList}>
            {columns.map((c) => (
              <div key={c.key} className={styles.answer}><dt>{c.label}</dt><dd><Value column={c} value={registration.responses?.[c.key]} /></dd></div>
            ))}
          </dl>
        </>
      )}
      <div className={commonStyles.dialogActions}>
        <button type="button" className={commonStyles.btn} onClick={onClose}>Close</button>
      </div>
    </Dialog>
  );
}
