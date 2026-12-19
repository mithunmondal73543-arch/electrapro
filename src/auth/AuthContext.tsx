import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { AuthState, AuthUser } from '../types/index.ts';
import { auth } from '../firebase/client.ts';
import { getFirebaseConfigStatus } from '../database/firestoreSchema.ts';
import type { SupportedLanguageCode } from '../i18n/languages.ts';
import { LANGUAGE_STORAGE_KEY, readInitialLanguage } from '../i18n/index.ts';

const BOOTSTRAP_ADMIN_EMAIL = 'mithunmondal73543@gmail.com';

interface AuthContextValue extends AuthState {
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  missingConfigKeys: string[];
  preferredLanguage: SupportedLanguageCode;
  saveLanguagePreference: (code: SupportedLanguageCode) => void;
  signInWithGoogle: () => Promise<AuthUser | null>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguageCode>(
    readInitialLanguage
  );
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName,
          email: firebaseUser.email,
          emailVerified: firebaseUser.emailVerified,
          photoURL: firebaseUser.photoURL,
        });
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const saveLanguagePreference = useCallback((code: SupportedLanguageCode) => {
    setPreferredLanguage(code);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthUser | null> => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(auth, provider);
      const fbUser = credential.user;
      const mapped: AuthUser = {
        uid: fbUser.uid,
        displayName: fbUser.displayName,
        email: fbUser.email,
        emailVerified: fbUser.emailVerified,
        photoURL: fbUser.photoURL,
      };
      setUser(mapped);
      return mapped;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      setAuthError(msg);
      return null;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setUser(null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign out.');
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(() => {
    const config = getFirebaseConfigStatus();
    const status: AuthState['status'] = !config.isConfigured
      ? 'unconfigured'
      : !authReady
        ? 'loading'
        : user
          ? 'signed_in'
          : 'signed_out';

    const isAdmin = Boolean(
      user?.emailVerified && user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
    );

    const phaseNotice = !config.isConfigured
      ? 'Firebase configuration is missing.'
      : user
        ? `Signed in as ${user.displayName || user.email || user.uid}`
        : 'Firebase Authentication is ready. Sign in with Google to register as an electrician or post a review.';

    return {
      status,
      isConfigured: config.isConfigured,
      authReady,
      user,
      isAdmin,
      authError,
      providerName: 'Firebase Authentication (Google)',
      phaseNotice,
      missingConfigKeys: config.missingKeys,
      preferredLanguage,
      saveLanguagePreference,
      signInWithGoogle,
      signOutUser,
      clearAuthError,
    };
  }, [authError, authReady, clearAuthError, preferredLanguage, saveLanguagePreference, signInWithGoogle, signOutUser, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
