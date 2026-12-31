import { AlertCircle, ArrowLeft, ArrowRight, Check, Clock, Hash, LogIn, User } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { QuizCategory, QuizQuestion, StudentProfile } from '../types/quiz';

interface StudentSetupViewProps {
  categories: QuizCategory[];
  questions: QuizQuestion[];
  initialCategoryId?: string;
  initialStudentName?: string;
  initialUsn?: string;
  onStart: (profile: StudentProfile) => void;
  onBack: () => void;
}

export function StudentSetupView({
  categories,
  questions,
  initialCategoryId,
  initialStudentName = '',
  initialUsn = '',
  onStart,
  onBack,
}: StudentSetupViewProps) {
  const { firebaseUser, profile, authError, signIn } = useAuth();

  const defaultCategory =
    categories.find((c) => c.id === initialCategoryId)?.id ??
    categories[0]?.id ??
    '';

  const [name, setName] = useState(initialStudentName || profile?.displayName || '');
  const [usn, setUsn] = useState(initialUsn || profile?.usn || '');
  const [categoryId, setCategoryId] = useState(defaultCategory);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!name && (profile?.displayName || firebaseUser?.displayName)) {
      setName(profile?.displayName || firebaseUser?.displayName || '');
    }
    if (!usn && profile?.usn) {
      setUsn(profile.usn);
    }
  }, [profile, firebaseUser, name, usn]);

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const selectedQuestionCount = questions.filter(
    (q) => q.categoryId === categoryId
  ).length;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanUsn = usn.trim().toUpperCase();

    if (!firebaseUser) {
      setError('Please sign in with Google above so your quiz result is saved to your account.');
      return;
    }
    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (cleanUsn.length < 3 || !/^[A-Z0-9-]+$/.test(cleanUsn)) {
      setError('Please enter a valid USN / Student ID using letters, numbers, or hyphens.');
      return;
    }
    if (!selectedCategory) {
      setError('Please select a quiz category.');
      return;
    }
    if (selectedQuestionCount === 0) {
      setError('The selected category has no questions yet. Add questions in Admin or choose another category.');
      return;
    }

    setError('');
    onStart({
      name: cleanName,
      usn: cleanUsn,
      categoryId: selectedCategory.id,
      email: firebaseUser.email ?? undefined,
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-10 sm:px-8 animate-fade-in">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </button>

      <div className="surface-card rounded-2xl p-6 sm:p-9">
        <div className="border-b border-slate-400/12 pb-6">
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Student Details
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            Confirm your identification details and select your quiz category before starting the countdown timer.
          </p>
        </div>

        {/* Sign-In Notice */}
        {!firebaseUser ? (
          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-violet-400/30 bg-violet-600/12 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-white">Sign in required to record results</p>
              <p className="mt-0.5 text-xs text-slate-300">
                Sign in with Google to link your USN and quiz score history to your account.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setError('');
                void signIn();
              }}
              className="btn-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Sign In with Google</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-400/25 bg-emerald-500/8 px-4 py-3 text-xs text-emerald-100">
            <Check className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
            <span>
              Signed in as <strong className="font-semibold">{firebaseUser.email}</strong>
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-6" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="student-name"
                className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-200"
              >
                <User className="h-4 w-4 text-violet-300" aria-hidden="true" />
                <span>Student Name</span>
              </label>
              <input
                id="student-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Anjali Rao"
                autoComplete="name"
                className="w-full rounded-lg border border-slate-400/22 bg-[#090d20]/80 px-4 py-3 text-sm text-white placeholder-slate-500 transition-colors focus:border-violet-400 focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="student-usn"
                className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-200"
              >
                <Hash className="h-4 w-4 text-violet-300" aria-hidden="true" />
                <span>USN / Student ID</span>
              </label>
              <input
                id="student-usn"
                type="text"
                value={usn}
                onChange={(e) => {
                  setUsn(e.target.value.toUpperCase());
                  if (error) setError('');
                }}
                placeholder="e.g. 1MS22CS014"
                className="w-full rounded-lg border border-slate-400/22 bg-[#090d20]/80 px-4 py-3 font-mono text-sm uppercase tracking-wide text-white placeholder-slate-500 transition-colors focus:border-violet-400 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm font-medium text-slate-200">
              Select Quiz Category
            </p>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Quiz categories">
              {categories.map((cat) => {
                const count = questions.filter((q) => q.categoryId === cat.id).length;
                const isSelected = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setCategoryId(cat.id);
                      if (error) setError('');
                    }}
                    className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-violet-400 bg-violet-600/18 text-white'
                        : 'border-slate-400/16 bg-[#090d20]/55 text-slate-200 hover:border-slate-300/35'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-display text-base font-semibold">
                        {cat.name}
                      </span>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-violet-300 bg-violet-500 text-white'
                            : 'border-slate-500'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                      {count} Questions · {cat.durationMinutes} Minutes
                      {isSelected ? ' · Selected' : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {(error || authError) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
              <span>{error || authError}</span>
            </div>
          )}

          <div className="flex flex-col gap-5 border-t border-slate-400/12 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-violet-300" aria-hidden="true" />
                <span>Duration: {selectedCategory?.durationMinutes ?? 10}:00</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Questions: {selectedQuestionCount}</span>
              <span aria-hidden="true">·</span>
              <span>Auto-submit on expiry</span>
            </div>

            <button
              type="submit"
              className="btn-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-7 py-3 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <span>Start Quiz</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
