import { useCallback, useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useEventAuth } from "../hooks/AuthContext.jsx";
import { useAsyncData } from "../hooks/useAsyncData.js";
import { useDocumentMeta } from "../hooks/useDocumentMeta.js";
import { getEventBySlug } from "../services/eventService.js";
import { getMyRegistration } from "../services/eventRegistrationService.js";
import { paths } from "../config.js";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import RegistrationSuccess from "../components/RegistrationSuccess.jsx";
import IdentityPanel from "../components/IdentityPanel.jsx";
import commonStyles from "../styles/Common.module.css";

/**
 * Confirmation screen. It reads the registration from Firestore rather than
 * trusting navigation state, so it survives a browser refresh and can be revisited.
 */
export default function RegistrationSuccessPage() {
  const { eventSlug } = useParams();
  const { user, loading: authLoading, signIn, signOut, signingIn, error: authError } = useEventAuth();
  useDocumentMeta({ title: "Registration confirmation", path: paths.success(eventSlug), noindex: true });

  const load = useCallback(async () => {
    if (!user) return null;
    const [event, registration] = await Promise.all([getEventBySlug(eventSlug), getMyRegistration(eventSlug, user.uid)]);
    return { event, registration };
  }, [eventSlug, user]);
  const { data, loading, error, reload } = useAsyncData(load, [user?.uid]);

  useEffect(() => {
    if (data?.registration) document.getElementById("registration-success-heading")?.focus();
  }, [data]);

  if (authLoading) return <div className={commonStyles.page}><LoadingState label="Checking sign-in…" /></div>;

  if (!user) {
    return (
      <div className={commonStyles.pageNarrow}>
        <div className={commonStyles.card}>
          <h2 className={commonStyles.cardTitle}>Sign in to view your registration</h2>
          <IdentityPanel user={null} signingIn={signingIn} error={authError} onSignIn={signIn} onSignOut={signOut} />
        </div>
      </div>
    );
  }

  if (loading) return <div className={commonStyles.page}><LoadingState label="Loading your registration…" /></div>;
  if (error) {
    return (
      <div className={commonStyles.pageNarrow}>
        <ErrorState error={error} title="We couldn't load your registration" onRetry={reload} />
      </div>
    );
  }
  if (!data?.event) {
    return (
      <div className={commonStyles.pageNarrow}>
        <ErrorState title="Event not found" error={{ message: "This event doesn't exist or isn't published." }}>
          <Link to={paths.list()} className={commonStyles.btnOutline}>Browse events</Link>
        </ErrorState>
      </div>
    );
  }
  if (!data.registration) return <Navigate to={paths.register(eventSlug)} replace />;

  return (
    <div>
      <section className="hero small-hero">
        <div className="hero-content">
          <h1>Registration</h1>
          <p>{data.event.title}</p>
        </div>
      </section>
      <div className={commonStyles.pageNarrow}>
        <RegistrationSuccess event={data.event} registration={data.registration} />
      </div>
    </div>
  );
}
