import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { auth, logOut, signInWithGoogle } from '../lib/firebase';
import { quizApi } from '../services/quizApi';
import type { QuizAttempt, UserProfile } from '../types/quiz';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  myAttempts: QuizAttempt[];
  authLoading: boolean;
  authError: string;
  signIn: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  saveProfile: (payload: { displayName?: string; usn?: string }) => Promise<UserProfile>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [myAttempts, setMyAttempts] = useState<QuizAttempt[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const syncWithServer = useCallback(async () => {
    try {
      const data = await quizApi.syncUser();
      setProfile(data.user);
      setMyAttempts(data.attempts);
      setAuthError('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load account details.');
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await syncWithServer();
      } else {
        setProfile(null);
        setMyAttempts([]);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, [syncWithServer]);

  const signIn = useCallback(async (): Promise<boolean> => {
    setAuthError('');
    try {
      await signInWithGoogle();
      await syncWithServer();
      return true;
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Sign-in cancelled. Click Sign In when ready.'
          : err instanceof Error
          ? err.message
          : 'Google sign-in failed. Please try again.';
      setAuthError(message);
      return false;
    }
  }, [syncWithServer]);

  const signOutUser = useCallback(async () => {
    setAuthError('');
    await logOut();
    setProfile(null);
    setMyAttempts([]);
  }, []);

  const refreshAccount = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const data = await quizApi.getMyAccount();
      setProfile(data.user);
      setMyAttempts(data.attempts);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to refresh account.');
    }
  }, []);

  const saveProfile = useCallback(async (payload: { displayName?: string; usn?: string }) => {
    const updated = await quizApi.updateMyProfile(payload);
    setProfile((prev) => ({
      ...updated,
      attemptCount: prev?.attemptCount,
      bestPercentage: prev?.bestPercentage,
    }));
    return updated;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        myAttempts,
        authLoading,
        authError,
        signIn,
        signOutUser,
        refreshAccount,
        saveProfile,
        clearAuthError: () => setAuthError(''),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
