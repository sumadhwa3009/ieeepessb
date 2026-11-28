import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Download, FileDown } from "lucide-react";
import { paths } from "../config.js";
import { formatDateRange, formatDateTime } from "../lib/dates.js";
import { createPassQrDataUrl, downloadDigitalPass } from "../lib/digitalPass.js";
import commonStyles from "../styles/Common.module.css";
import formStyles from "../styles/Form.module.css";
import styles from "../styles/Public.module.css";
import Alert from "./Alert.jsx";

export default function RegistrationSuccess({ event, registration, alreadyRegistered = false }) {
  const [qrDataUrl, setQrDataUrl] = useState(null);
  const [passError, setPassError] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    createPassQrDataUrl(registration.attendanceToken)
      .then((value) => active && setQrDataUrl(value))
      .catch(() => active && setPassError("Your pass could not be prepared. Please try downloading it again."));
    return () => { active = false; };
  }, [registration.attendanceToken]);

  const download = async () => {
    setPassError(null);
    setDownloading(true);
    try {
      await downloadDigitalPass(event, registration);
    } catch (error) {
      setPassError(error.message || "Your pass could not be downloaded. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className={`${commonStyles.card} ${styles.ticket}`}>
      <div className={styles.tick} aria-hidden="true">
        <CheckCircle2 size={36} />
      </div>
      <h2 className={styles.ticketTitle} tabIndex={-1} id="registration-success-heading">
        {alreadyRegistered ? "You're already registered" : "Registration confirmed!"}
      </h2>
      <p className={commonStyles.cardSubtle}>
        See you at <strong>{event.title}</strong>
        {registration.profileSnapshot?.name ? `, ${registration.profileSnapshot.name}` : ""}.
      </p>

      <div className={styles.referenceBlock}>
        <div className={commonStyles.visuallyHidden}>Registration reference</div>
        <div className={styles.reference}>{registration.referenceNumber}</div>
      </div>

      {qrDataUrl ? (
        <div className={styles.passQr}>
          <img src={qrDataUrl} alt="Attendance check-in QR code" />
          <p>Show this code at the event check-in desk.</p>
        </div>
      ) : !registration.attendanceToken ? (
        <p className={styles.passPending}>A digital event pass is not available for this earlier registration.</p>
      ) : (
        <p className={styles.passPending}>Your QR event pass is being prepared.</p>
      )}

      <dl className={`${formStyles.detailsList} ${styles.ticketDetails}`}>
        <div className={formStyles.detailsItem}>
          <dt>Status</dt>
          <dd>{registration.status === "REGISTERED" ? "Registered" : registration.status}</dd>
        </div>
        <div className={formStyles.detailsItem}>
          <dt>Participant</dt>
          <dd>{registration.profileSnapshot?.name}</dd>
        </div>
        <div className={formStyles.detailsItem}>
          <dt>Date</dt>
          <dd>{formatDateRange(event.startDate, event.endDate)}</dd>
        </div>
        <div className={formStyles.detailsItem}>
          <dt>Venue</dt>
          <dd>{event.venue}</dd>
        </div>
        {registration.team && <div className={formStyles.detailsItem}><dt>Team</dt><dd>{registration.team.name} ({registration.team.memberCount} members)</dd></div>}
        {registration.payment && <div className={formStyles.detailsItem}><dt>Amount to pay</dt><dd>{registration.payment.currency} {registration.payment.total}</dd></div>}
        <div className={formStyles.detailsItem}>
          <dt>Registered on</dt>
          <dd>{registration.registeredAt ? formatDateTime(registration.registeredAt) : "—"}</dd>
        </div>
      </dl>

      {event.instructions && (
        <div className={styles.instructions}>
          <Alert tone="info" title="Important instructions">
            <span style={{ whiteSpace: "pre-line" }}>{event.instructions}</span>
          </Alert>
        </div>
      )}

      {passError && <div className={styles.passError}><Alert tone="danger">{passError}</Alert></div>}

      <div className={commonStyles.btnRow} style={{ justifyContent: "center" }}>
        <button type="button" className={commonStyles.btn} onClick={download} disabled={downloading || !registration.attendanceToken}>
          {downloading ? <Download size={18} aria-hidden="true" /> : <FileDown size={18} aria-hidden="true" />}
          {downloading ? "Preparing pass…" : "Download PDF pass"}
        </button>
        <Link to={paths.event(event.id)} className={commonStyles.btnOutline}>
          Back to event
        </Link>
      </div>
    </div>
  );
}
