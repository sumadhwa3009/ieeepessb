import { PARTICIPANT_TYPE_LABELS } from "../constants.js";
import { formatDateTime } from "../lib/dates.js";
import { formatResponse } from "../lib/csv.js";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Admin.module.css";

function typeBadge(r) {
  return (
    <span className={`${commonStyles.badge} ${r.participantType === "PES_MEMBER" ? commonStyles.tone_success : commonStyles.tone_info}`}>
      {PARTICIPANT_TYPE_LABELS[r.participantType] || r.participantType}
    </span>
  );
}

/**
 * Desktop: scrollable table. Mobile (<=760px): the same data as stacked cards,
 * so nothing is a shrunken, unusable table. Row actions open the details dialog.
 */
export default function RegistrationTable({ registrations, columns, onSelect }) {
  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className={commonStyles.visuallyHidden}>Event registrations</caption>
          <thead>
            <tr>
              <th scope="col">Reference</th>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Type</th>
              <th scope="col">Attendance</th>
              <th scope="col">Registered</th>
              {columns.map((c) => <th scope="col" key={c.key}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {registrations.map((r) => (
              <tr key={r.id}>
                <td>{r.referenceNumber}</td>
                <td className={styles.cellWrap}>
                  <button type="button" className={styles.rowBtn} onClick={() => onSelect(r)} aria-label={`View details for ${r.profileSnapshot?.name}`}>{r.profileSnapshot?.name}</button>
                </td>
                <td className={styles.cellWrap}>{r.profileSnapshot?.email}</td>
                <td>{typeBadge(r)}</td>
                <td><span className={`${commonStyles.badge} ${r.attendanceStatus === "PRESENT" ? commonStyles.tone_success : commonStyles.tone_info}`}>{r.attendanceStatus === "PRESENT" ? "Present" : "Not checked in"}</span></td>
                <td>{formatDateTime(r.registeredAt)}</td>
                {columns.map((c) => <td key={c.key} className={styles.cellWrap}>{formatResponse(c, r.responses?.[c.key]) || "—"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className={styles.cards} style={{ listStyle: "none", padding: 0 }} aria-label="Event registrations">
        {registrations.map((r) => (
          <li key={r.id} className={styles.regCard}>
            <div className={styles.regCardTop}>
              <button type="button" className={styles.rowBtn} onClick={() => onSelect(r)}>{r.profileSnapshot?.name}</button>
              {typeBadge(r)}
            </div>
            <div className={styles.regCardMeta}>{r.profileSnapshot?.email}</div>
            <div className={styles.regCardMeta}>Attendance: {r.attendanceStatus === "PRESENT" ? "Present" : "Not checked in"}</div>
            <div className={styles.regCardMeta}>{r.referenceNumber} · {formatDateTime(r.registeredAt)}</div>
          </li>
        ))}
      </ul>
    </>
  );
}
