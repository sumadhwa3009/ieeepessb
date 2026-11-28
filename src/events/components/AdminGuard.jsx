import { useCallback } from "react";
import { LogOut, UserRound } from "lucide-react";
import { useEventAuth } from "../hooks/AuthContext.jsx";
import { useAsyncData } from "../hooks/useAsyncData.js";
import { useDocumentMeta } from "../hooks/useDocumentMeta.js";
import { isEventAdmin } from "../services/eventAdminService.js";
import Alert from "./Alert.jsx";
import ErrorState from "./ErrorState.jsx";
import IdentityPanel from "./IdentityPanel.jsx";
import LoadingState from "./LoadingState.jsx";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Admin.module.css";

/**
 * Admin authorisation boundary for every /admin/events screen.
 *
 * It checks the same allow-list document the Power Pulse admin uses
 * (admin_config/admins). This gate is for UX only; Firestore rules perform the
 * real check on every read/write, so bypassing this component grants nothing.
 */
export default function AdminGuard({ children }) {
  useDocumentMeta({ title: "Event admin", noindex: true });
  const { user, loading, signIn, signOut, signingIn, error } = useEventAuth();

  const check = useCallback(() => (user ? isEventAdmin(user) : Promise.resolve(null)), [user]);
  const { data: isAdmin, loading: checking, error: checkError, reload } = useAsyncData(check, [user?.uid]);

  if (loading || (user && checking)) {
    return <div className={commonStyles.page}><LoadingState label={loading ? "Checking sign-in…" : "Verifying admin access…"} /></div>;
  }

  if (!user) {
    return (
      <div className={commonStyles.pageNarrow}>
        <div className={commonStyles.card}>
          <h1 className={commonStyles.cardTitle}>Event admin</h1>
          <p className={commonStyles.cardSubtle} style={{ marginBottom: "1rem" }}>Sign in with an authorised admin account to manage events.</p>
          <IdentityPanel user={null} signingIn={signingIn} error={error} onSignIn={signIn} onSignOut={signOut} />
        </div>
      </div>
    );
  }

  if (checkError) {
    return <div className={commonStyles.pageNarrow}><ErrorState error={checkError} title="We couldn't verify admin access" onRetry={reload} /></div>;
  }

  if (!isAdmin) {
    return (
      <div className={commonStyles.pageNarrow}>
        <div className={commonStyles.card}>
          <Alert tone="danger" title="Not authorised">
            {user.email} is not an authorised event administrator.
          </Alert>
          <div className={commonStyles.btnRow} style={{ marginTop: "1rem" }}>
            <button type="button" className={commonStyles.btnOutline} onClick={signOut}>
              <LogOut size={16} aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${commonStyles.pageWide} ${styles.guardPage}`}>
      <div className={styles.userBar}>
        <div className={styles.userIdentity}>
          {user.photoURL ? <img className={styles.userAvatar} src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : <span className={styles.userAvatarFallback} aria-hidden="true"><UserRound size={20} /></span>}
          <div>
            <div className={styles.userName}>{user.displayName || "Administrator"}</div>
            <div className={styles.userEmail}>{user.email}</div>
          </div>
        </div>
        <button type="button" className={`${commonStyles.btnGhost} ${commonStyles.btnSmall}`} onClick={signOut}>
          <LogOut size={16} aria-hidden="true" /> Sign out
        </button>
      </div>
      {children}
    </div>
  );
}
