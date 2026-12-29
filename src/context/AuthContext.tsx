import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import { isBootstrappedAdminEmail, UserProfile, UserRole } from '../types/cbr';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/operation-not-allowed' || rawMessage.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is disabled in Firebase Console (auth/operation-not-allowed). Please use "Continue with Google Sign-In" above, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Invalid email or password. If you signed up using Google, please use "Continue with Google Sign-In" above.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in instead, or use Google Sign-In.';
  }
  if (code === 'auth/weak-password') {
    return 'Password is too weak. Please use at least 6 characters.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google Sign-In popup was closed before finishing. Please try again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Google Sign-In popup was blocked by your browser. Please allow popups for this site and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This app domain is not authorized in Firebase Authentication. Add it in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Firebase Authentication. Please check your connection and try again.';
  }
  return rawMessage || 'Authentication failed. Please try again.';
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  profileLoading: boolean;
  effectiveRole: UserRole;
  isRealAdmin: boolean;
  rolePreview: UserRole | null;
  setRolePreview: (role: UserRole | null) => void;
  isApproved: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  toasts: ToastItem[];
  pushToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [rolePreview, setRolePreview] = useState<UserRole | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('cbr_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('cbr_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const pushToast = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const ensureProfileDoc = useCallback(async (u: User) => {
    const ref = doc(db, 'users', u.uid);
    const isBootAdmin = isBootstrappedAdminEmail(u.email);
    const newProfile = {
      uid: u.uid,
      email: (u.email || '').slice(0, 200),
      displayName: (u.displayName || u.email?.split('@')[0] || 'Workshop User').slice(0, 120),
      role: (isBootAdmin ? 'Administrator' : 'Staff') as UserRole,
      approved: isBootAdmin,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return {
      ...newProfile,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as UserProfile;
  }, []);

  // Auth state observer
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setRolePreview(null);
      if (u) {
        setProfile(null);
        setProfileLoading(u.emailVerified);
        void testConnection();
      } else {
        setProfile(null);
        setProfileLoading(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Live profile listener so admin approvals/role changes reflect immediately without reload
  useEffect(() => {
    if (!user) return;
    if (!user.emailVerified) {
      setProfile({
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email || 'User',
        role: 'Staff',
        approved: false,
        active: true,
      });
      setProfileLoading(false);
      return;
    }

    let cancelled = false;
    let creating = false;
    setProfileLoading(true);
    const ref = doc(db, 'users', user.uid);

    const unsub = onSnapshot(
      ref,
      async (snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
          setProfileLoading(false);
        } else if (!creating) {
          creating = true;
          try {
            const created = await ensureProfileDoc(user);
            if (!cancelled) setProfile(created);
          } catch (error) {
            console.error('Profile create error:', error);
            if (!cancelled) {
              try {
                handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
              } catch {
                // Logged with context above
              }
            }
          } finally {
            if (!cancelled) setProfileLoading(false);
          }
        }
      },
      (error) => {
        console.error('Profile listener error:', error);
        if (!cancelled) {
          setProfileLoading(false);
          const msg = error instanceof Error ? error.message : String(error);
          pushToast(`Unable to read profile (users/${user.uid}): ${msg}`, 'error');
        }
      },
    );

    return () => {
      cancelled = true;
      unsub();
    };
  }, [user, ensureProfileDoc, pushToast]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    try {
      await user.reload();
      const freshUser = auth.currentUser || user;
      await freshUser.getIdToken(true);
      setUser(freshUser);
      if (!freshUser.emailVerified) {
        pushToast('Email is not verified yet. Please click the verification link in your inbox.', 'warning');
        return;
      }
      const ref = doc(db, 'users', freshUser.uid);
      const snap = await getDocFromServer(ref);
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile(data);
        if ((data.approved && data.active) || isBootstrappedAdminEmail(freshUser.email)) {
          pushToast('Access approved! Opening workshop...', 'success');
        } else if (!data.active) {
          pushToast('Your account is currently deactivated by the Administrator.', 'warning');
        } else {
          pushToast('Still awaiting Administrator approval.', 'info');
        }
      } else {
        const created = await ensureProfileDoc(freshUser);
        setProfile(created);
        pushToast(
          created.approved ? 'Access approved!' : 'Profile registered. Awaiting Administrator approval.',
          created.approved ? 'success' : 'info',
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to refresh account status.';
      console.error('Refresh profile error:', err);
      pushToast(`Failed to check status: ${msg}`, 'error');
      throw err;
    }
  }, [user, ensureProfileDoc, pushToast]);

  const signInGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('Signed in successfully', 'success');
    } catch (err: unknown) {
      const msg = formatAuthError(err);
      pushToast(msg, 'error');
      throw new Error(msg);
    }
  }, [pushToast]);

  const signInEmail = useCallback(
    async (email: string, password: string) => {
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        pushToast('Signed in successfully', 'success');
      } catch (err: unknown) {
        const msg = formatAuthError(err);
        pushToast(msg, 'error');
        throw new Error(msg);
      }
    },
    [pushToast],
  );

  const registerEmail = useCallback(
    async (name: string, email: string, password: string) => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
        await sendEmailVerification(cred.user);
        pushToast('Account created. Please verify your email, then await Administrator approval.', 'info');
      } catch (err: unknown) {
        const msg = formatAuthError(err);
        pushToast(msg, 'error');
        throw new Error(msg);
      }
    },
    [pushToast],
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setRolePreview(null);
    pushToast('Signed out', 'info');
  }, [pushToast]);

  const isBootAdmin = Boolean(user?.emailVerified && isBootstrappedAdminEmail(user.email));
  const isRealAdmin = isBootAdmin || (Boolean(profile?.approved) && profile?.role === 'Administrator');
  const isApproved = isBootAdmin || Boolean(user?.emailVerified && profile?.approved && profile?.active);
  const effectiveRole: UserRole =
    isRealAdmin && rolePreview ? rolePreview : isBootAdmin ? 'Administrator' : profile?.role || 'Staff';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        profileLoading,
        effectiveRole,
        isRealAdmin,
        rolePreview,
        setRolePreview,
        isApproved,
        theme,
        toggleTheme,
        signInGoogle,
        signInEmail,
        registerEmail,
        logout,
        refreshProfile,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
