import { PARTICIPANT_TYPE, PARTICIPANT_TYPE_LABELS } from "../constants.js";
import commonStyles from "../styles/Common.module.css";
import formStyles from "../styles/Form.module.css";
import styles from "../styles/Admin.module.css";

export default function RegistrationFilters({ filters, onChange, onReset }) {
  return (
    <form className={styles.filters} role="search" aria-label="Filter registrations" onSubmit={(e) => e.preventDefault()}>
      <div className={formStyles.field}>
        <label className={formStyles.label} htmlFor="reg-search">Search</label>
        <input id="reg-search" type="search" className={formStyles.input} placeholder="Name, email, USN, phone, reference…" value={filters.search} onChange={(e) => onChange({ ...filters, search: e.target.value })} />
      </div>
      <div className={formStyles.field}>
        <label className={formStyles.label} htmlFor="reg-type">Participant type</label>
        <select id="reg-type" className={formStyles.select} value={filters.participantType} onChange={(e) => onChange({ ...filters, participantType: e.target.value })}>
          <option value="">All</option>
          {Object.values(PARTICIPANT_TYPE).map((t) => <option key={t} value={t}>{PARTICIPANT_TYPE_LABELS[t]}</option>)}
        </select>
      </div>
      <div className={formStyles.field}>
        <label className={formStyles.label} htmlFor="reg-sort">Sort</label>
        <select id="reg-sort" className={formStyles.select} value={filters.sort} onChange={(e) => onChange({ ...filters, sort: e.target.value })}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>
      <button type="button" className={commonStyles.btnOutline} onClick={onReset}>Reset</button>
    </form>
  );
}
