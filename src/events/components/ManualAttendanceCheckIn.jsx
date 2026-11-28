import { useState } from "react";
import { CheckCircle2, Keyboard } from "lucide-react";
import { PARTICIPANT_TYPE_LABELS } from "../constants.js";
import { checkInRegistrationByReference } from "../services/attendanceService.js";
import Alert from "./Alert.jsx";
import { InlineSpinner } from "./LoadingState.jsx";
import commonStyles from "../styles/Common.module.css";
import formStyles from "../styles/Form.module.css";
import styles from "../styles/Admin.module.css";

const REFERENCE_RE = /^PES-[0-9A-Z]{4}-[0-9A-Z]{4}$/;

export default function ManualAttendanceCheckIn({ eventId, onCheckedIn }) {
  const [referenceNumber, setReferenceNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    const reference = referenceNumber.trim().toUpperCase();
    setError(null);
    setResult(null);
    if (!reference) return setError("Enter a registration reference.");
    if (!REFERENCE_RE.test(reference)) return setError("Enter a reference in the format PES-XXXX-XXXX.");

    setSubmitting(true);
    try {
      const confirmation = await checkInRegistrationByReference({ eventId, referenceNumber: reference });
      setResult(confirmation);
      if (!confirmation.alreadyCheckedIn) setReferenceNumber("");
      onCheckedIn?.(confirmation);
    } catch (checkInError) {
      setError(checkInError.message || "The registration could not be checked in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={`${commonStyles.card} ${styles.manualCheckIn}`} aria-labelledby="manual-check-in-heading">
      <div>
        <h2 className={commonStyles.cardTitle} id="manual-check-in-heading">Manual Attendance Check-in</h2>
        <p className={commonStyles.cardSubtle}>Use this backup when a participant’s QR pass cannot be scanned.</p>
      </div>
      <form className={styles.manualCheckInForm} onSubmit={submit} noValidate>
        <div className={formStyles.field}>
          <label className={formStyles.label} htmlFor="attendance-reference">Registration Reference ID</label>
          <input
            id="attendance-reference"
            className={formStyles.input}
            value={referenceNumber}
            onChange={(event) => setReferenceNumber(event.target.value.toUpperCase())}
            placeholder="PES-XXXX-XXXX"
            autoComplete="off"
            disabled={submitting}
          />
        </div>
        <button type="submit" className={commonStyles.btn} disabled={submitting} aria-busy={submitting}>
          {submitting ? <><InlineSpinner /> Verifying…</> : <><Keyboard size={17} /> Verify & Check In</>}
        </button>
      </form>
      {result && (
        <Alert tone={result.alreadyCheckedIn ? "info" : "success"} title={result.alreadyCheckedIn ? "Already checked in" : "Attendance recorded"}>
          <span className={styles.manualResult}><CheckCircle2 size={16} aria-hidden="true" /> {result.participantName} · {result.referenceNumber} · {PARTICIPANT_TYPE_LABELS[result.participantType] || result.participantType}</span>
        </Alert>
      )}
      {error && <Alert tone="danger" title="Manual check-in failed">{error}</Alert>}
    </section>
  );
}
