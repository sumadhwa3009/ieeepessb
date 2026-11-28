import { useCallback } from "react";
import { Navigate } from "react-router-dom";
import { useEventAuth } from "../hooks/AuthContext.jsx";
import { useAsyncData } from "../hooks/useAsyncData.js";
import { useDocumentMeta } from "../hooks/useDocumentMeta.js";
import { isEventAdmin } from "../services/eventAdminService.js";
import AdminHero from "../components/AdminHero.jsx";
import Alert from "../components/Alert.jsx";
import ErrorState from "../components/ErrorState.jsx";
import IdentityPanel from "../components/IdentityPanel.jsx";
import LoadingState from "../components/LoadingState.jsx";
import commonStyles from "../styles/Common.module.css";

export default function AdminLoginPage() {
  useDocumentMeta({ title: "PES Administration", noindex: true });
  const { user, loading, signIn, signOut, signingIn, error } = useEventAuth();
  const check = useCallback(() => (user ? isEventAdmin(user) : Promise.resolve(null)), [user]);
  const { data: isAdmin, loading: checking, error: checkError, reload } = useAsyncData(check, [user?.uid]);

  if (loading || (user && checking)) return <><AdminHero title="PES Administration" subtitle="Secure access to administrative tools." /><div className={commonStyles.page}><LoadingState label="Checking administrator access…" /></div></>;
  if (isAdmin) return <Navigate to="/admin" replace />;

  return (
    <>
      <AdminHero title="PES Administration" subtitle="Secure access to administrative tools." />
      <div className={commonStyles.pageNarrow}>
        <div className={commonStyles.card}>
          <h2 className={commonStyles.cardTitle}>Administrator sign in</h2>
          {checkError ? <ErrorState error={checkError} title="We couldn't verify administrator access" onRetry={reload} /> : <>
            {user && <Alert tone="danger" title="Access denied">{user.email} is not an authorised administrator.</Alert>}
            <IdentityPanel user={user} signingIn={signingIn} error={error} onSignIn={signIn} onSignOut={signOut} />
          </>}
        </div>
      </div>
    </>
  );
}
