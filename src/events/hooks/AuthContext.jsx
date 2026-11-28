import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { signInWithGoogle, signOutUser, subscribeToAuth } from "../services/authService.js";

const AuthContext = createContext(null);

/**
 * Wrap the event routes with <EventAuthProvider>. On the PES site the same
 * Firebase `auth` instance is shared with Power Pulse, so a user already signed
 * in with Google there is recognised here too (and vice-versa).
 */
export function EventAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signIn = useCallback(async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err.message);
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      await signOutUser();
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, signingIn, error, signIn, signOut }),
    [user, loading, signingIn, error, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useEventAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useEventAuth must be used inside <EventAuthProvider>.");
  return ctx;
}
