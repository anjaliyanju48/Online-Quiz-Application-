import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Hash,
  LogOut,
  Mail,
  Save,
  User,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { QuizAttempt } from '../types/quiz';
import { formatDurationReadable, formatRelativeDate } from '../utils/format';

interface AccountViewProps {
  onOpenAttempt: (attempt: QuizAttempt) => void;
  onStartQuiz: () => void;
}

export function AccountView({ onOpenAttempt, onStartQuiz }: AccountViewProps) {
  const {
    firebaseUser,
    profile,
    myAttempts,
    authLoading,
    authError,
    signIn,
    signOutUser,
    saveProfile,
    refreshAccount,
  } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [usn, setUsn] = useState(profile?.usn ?? '');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName ?? firebaseUser?.displayName ?? '');
    setUsn(profile?.usn ?? '');
  }, [profile, firebaseUser]);

  useEffect(() => {
    if (firebaseUser) {
      void refreshAccount();
    }
  }, [firebaseUser, refreshAccount]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-24 text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-violet-400/30 border-t-violet-400" />
        <p className="mt-4 text-sm text-slate-300">Loading your account...</p>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 animate-fade-in">
        <div className="surface-card rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600/20 text-violet-300">
            <User className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Sign In to Your Account
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Sign in with Google to save your Student ID, record every quiz attempt, and review your past results anytime.
          </p>

          {authError && (
            <div className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void signIn()}
            className="btn-primary mt-6 inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold"
          >
            <span>Sign In with Google</span>
          </button>
        </div>
      </div>
    );
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    const cleanUsn = usn.trim().toUpperCase();

    if (cleanName.length < 2) {
      setNotice({ type: 'error', text: 'Display name must be at least 2 characters.' });
      return;
    }
    if (cleanUsn && !/^[A-Z0-9-]{3,32}$/.test(cleanUsn)) {
      setNotice({
        type: 'error',
        text: 'USN / Student ID may only contain letters, numbers, and hyphens.',
      });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      await saveProfile({ displayName: cleanName, usn: cleanUsn });
      setNotice({ type: 'success', text: 'Profile details saved.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const bestScore = myAttempts.length
    ? Math.max(...myAttempts.map((a) => a.percentage)).toFixed(0)
    : '—';
  const avgScore = myAttempts.length
    ? (myAttempts.reduce((sum, a) => sum + a.percentage, 0) / myAttempts.length).toFixed(0)
    : '—';

  return (
    <div className="mx-auto max-w-5xl px-5 pb-20 pt-10 sm:px-8 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {profile?.photoUrl || firebaseUser.photoURL ? (
            <img
              src={profile?.photoUrl ?? firebaseUser.photoURL ?? ''}
              alt={profile?.displayName || firebaseUser.email || 'User avatar'}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-2xl border border-violet-400/35 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-600/20 font-display text-xl font-bold text-violet-200">
              {(profile?.displayName || firebaseUser.email || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {profile?.displayName || firebaseUser.displayName || 'Student Account'}
            </h1>
            <p className="mt-0.5 text-sm text-slate-300">
              {profile?.email ?? firebaseUser.email} · {profile?.role ?? 'STUDENT'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onStartQuiz}
            className="btn-primary cursor-pointer rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Start Quiz
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="btn-secondary inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Account Stats */}
      <div className="mt-7 grid grid-cols-2 divide-y divide-slate-400/12 rounded-2xl surface-card sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-6 py-4">
          <p className="text-xs text-slate-400">Quizzes Taken</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
            {myAttempts.length}
          </p>
        </div>
        <div className="px-6 py-4">
          <p className="text-xs text-slate-400">Best Score</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
            {bestScore === '—' ? '—' : `${bestScore}%`}
          </p>
        </div>
        <div className="px-6 py-4">
          <p className="text-xs text-slate-400">Average Score</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
            {avgScore === '—' ? '—' : `${avgScore}%`}
          </p>
        </div>
        <div className="px-6 py-4">
          <p className="text-xs text-slate-400">Last Login</p>
          <p className="mt-1 text-sm font-semibold text-white tabular-nums">
            {profile?.lastLoginAt ? formatRelativeDate(profile.lastLoginAt) : 'Now'}
          </p>
        </div>
      </div>

      {/* Profile Form */}
      <section className="mt-7 surface-card rounded-2xl p-6 sm:p-7">
        <h2 className="font-display text-lg font-bold text-white">Login User Details</h2>
        <p className="mt-1 text-xs text-slate-400">
          Your saved name and USN / Student ID are automatically filled when you begin a new quiz.
        </p>

        <form onSubmit={handleSave} className="mt-5 grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <User className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span>Full Name</span>
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-slate-400/20 bg-[#090d20]/80 px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
              required
            />
          </div>

          <div>
            <label htmlFor="profile-usn" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Hash className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span>USN / Student ID</span>
            </label>
            <input
              id="profile-usn"
              type="text"
              value={usn}
              onChange={(e) => setUsn(e.target.value.toUpperCase())}
              placeholder="e.g. 4JD25CS017"
              className="w-full rounded-lg border border-slate-400/20 bg-[#090d20]/80 px-3.5 py-2.5 font-mono text-sm uppercase text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Mail className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span>Email Address</span>
            </label>
            <input
              type="email"
              value={profile?.email ?? firebaseUser.email ?? ''}
              disabled
              className="w-full rounded-lg border border-slate-400/12 bg-[#090d20]/45 px-3.5 py-2.5 text-sm text-slate-400"
            />
          </div>

          <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
            {notice ? (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  notice.type === 'success' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {notice.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{notice.text}</span>
              </span>
            ) : (
              <span className="text-xs text-slate-400">
                Member since {profile?.createdAt ? formatRelativeDate(profile.createdAt) : 'Today'}
              </span>
            )}

            <button
              type="submit"
              disabled={saving}
              className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Details'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Personal Quiz History */}
      <section className="mt-7 surface-card rounded-2xl p-6 sm:p-7">
        <h2 className="font-display text-lg font-bold text-white">Your Quiz History</h2>
        <div className="mt-4 overflow-x-auto custom-scroll">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-400/15 text-xs font-medium text-slate-400">
                <th className="pb-3 pr-4">Category</th>
                <th className="pb-3 pr-4">USN</th>
                <th className="pb-3 pr-4">Score</th>
                <th className="pb-3 pr-4">Time</th>
                <th className="pb-3 pr-4">Submitted</th>
                <th className="pb-3 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/10">
              {myAttempts.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 pr-4 font-medium text-white">{a.categoryName}</td>
                  <td className="py-3.5 pr-4 font-mono text-xs text-slate-300">{a.usn}</td>
                  <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-violet-200 tabular-nums">
                    {a.score}/{a.totalMarks} ({a.percentage.toFixed(0)}%)
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-xs text-slate-300 tabular-nums">
                    {formatDurationReadable(a.timeTakenSeconds)}
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-slate-400 whitespace-nowrap tabular-nums">
                    {formatRelativeDate(a.submittedAt)}
                  </td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenAttempt(a)}
                      className="btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View</span>
                    </button>
                  </td>
                </tr>
              ))}
              {myAttempts.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-400">
                    You have not completed any quizzes yet. Start a quiz to see your score history here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
