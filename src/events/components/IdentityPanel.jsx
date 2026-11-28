import { LogOut } from "lucide-react";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Public.module.css";
import Alert from "./Alert.jsx";
import { InlineSpinner } from "./LoadingState.jsx";

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

/**
 * Step 1 of registration: identify the participant.
 * Signed out -> Google sign-in. Signed in -> shows who they are and whether they
 * were recognised as a PES member.
 */
export default function IdentityPanel({ user, signingIn, error, onSignIn, onSignOut }) {
  if (!user) {
    return (
      <div className={styles.identity}>
        <p className={commonStyles.cardSubtle}>
          Sign in with Google to register. PES members are recognised automatically from their registered email, so
          you won&rsquo;t have to re-enter details we already have.
        </p>
        {error && <Alert tone="danger">{error}</Alert>}
        <button type="button" className={`${commonStyles.btn} ${styles.googleBtn}`} onClick={onSignIn} disabled={signingIn}>
          {signingIn ? <InlineSpinner /> : <GoogleMark />}
          {signingIn ? "Signing in…" : "Continue with Google"}
        </button>
      </div>
    );
  }

  return (
    <div className={styles.identity}>
      <div className={styles.signedIn}>
        <div className={styles.account}>
          <span className={styles.accountName}>{user.displayName || "Signed in"}</span>
          <span className={styles.accountEmail}>{user.email}</span>
        </div>
        <button type="button" className={`${commonStyles.btnGhost} ${commonStyles.btnSmall}`} onClick={onSignOut}>
          <LogOut size={16} aria-hidden="true" /> Use a different account
        </button>
      </div>
    </div>
  );
}
