import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Send,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { QuizCategory, QuizQuestion, StudentProfile } from '../types/quiz';
import {
  formatDifficultyLabel,
  formatQuestionTypeLabel,
  formatTimer,
  optionLetter,
} from '../utils/format';

interface QuizViewProps {
  student: StudentProfile;
  category: QuizCategory;
  questions: QuizQuestion[];
  isSubmitting: boolean;
  onSubmitQuiz: (payload: {
    answers: Record<number, number | null>;
    timeTakenSeconds: number;
    durationLimitSeconds: number;
    autoSubmitted: boolean;
  }) => void;
  onExit: () => void;
}

export function QuizView({
  student,
  category,
  questions,
  isSubmitting,
  onSubmitQuiz,
  onExit,
}: QuizViewProps) {
  const durationLimitSeconds = Math.max(60, (category.durationMinutes || 10) * 60);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(durationLimitSeconds);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Refs avoid stale closures inside the countdown interval
  const answersRef = useRef<Record<number, number | null>>({});
  const submittedRef = useRef(false);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const triggerSubmit = useCallback(
    (autoSubmitted: boolean) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setConfirmOpen(false);
      const elapsedSeconds = Math.min(
        durationLimitSeconds,
        Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
      );
      onSubmitQuiz({
        answers: answersRef.current,
        timeTakenSeconds: autoSubmitted ? durationLimitSeconds : elapsedSeconds,
        durationLimitSeconds,
        autoSubmitted,
      });
    },
    [durationLimitSeconds, onSubmitQuiz]
  );

  // Live 1-second countdown mirroring Java Timer & TimerTask auto-submit logic
  useEffect(() => {
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          window.setTimeout(() => triggerSubmit(true), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [triggerSubmit]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = useMemo(
    () => questions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== null).length,
    [answers, questions]
  );
  const unansweredCount = questions.length - answeredCount;
  const progressRatio = questions.length > 0 ? answeredCount / questions.length : 0;

  const selectAnswer = useCallback(
    (optionIdx: number) => {
      if (!currentQuestion || submittedRef.current) return;
      setAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: optionIdx,
      }));
    },
    [currentQuestion]
  );

  const clearAnswer = () => {
    if (!currentQuestion || submittedRef.current) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: null,
    }));
  };

  // Keyboard shortcuts (1-4 or A-D to select, ArrowLeft/ArrowRight to navigate)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmOpen || isSubmitting) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === '1' || key === 'a') selectAnswer(0);
      else if (key === '2' || key === 'b') selectAnswer(1);
      else if (key === '3' || key === 'c') selectAnswer(2);
      else if (key === '4' || key === 'd') selectAnswer(3);
      else if (e.key === 'ArrowRight' && currentIndex < questions.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmOpen, isSubmitting, currentIndex, questions.length, selectAnswer]);

  if (!currentQuestion) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20 text-center">
        <p className="text-base text-slate-300">No questions available for this category.</p>
        <button type="button" onClick={onExit} className="btn-secondary mt-5 cursor-pointer rounded-lg px-5 py-2.5 text-sm font-semibold">
          Back to Home
        </button>
      </div>
    );
  }

  const selectedOption = answers[currentQuestion.id] ?? null;
  const isCriticalTime = remainingSeconds <= 30;
  const isWarningTime = remainingSeconds <= 120 && !isCriticalTime;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:px-8 animate-fade-in">
      {/* Compact Quiz Header Strip */}
      <div className="surface-card rounded-2xl p-4 sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-violet-300">
              {category.name} · {student.name} ({student.usn})
            </p>
            <h1 className="mt-1 font-display text-lg font-bold text-white tabular-nums sm:text-xl">
              Question {currentIndex + 1} of {questions.length}
            </h1>
          </div>

          <div
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 ${
              isCriticalTime
                ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                : isWarningTime
                ? 'border-amber-400/45 bg-amber-500/12 text-amber-200'
                : 'border-violet-400/30 bg-violet-600/12 text-white'
            }`}
            aria-live="polite"
            aria-label={`Time remaining ${formatTimer(remainingSeconds)}`}
          >
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="leading-tight">
              <p className="font-mono text-lg font-semibold tabular-nums">
                {formatTimer(remainingSeconds)}
              </p>
              <p className="text-[11px] opacity-85 whitespace-nowrap">
                {isCriticalTime ? 'Ending soon' : isWarningTime ? 'Low time' : 'Time remaining'}
              </p>
            </div>
          </div>
        </div>

        {/* Completion Progress Bar (compositor scaleX animation) */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-slate-400 tabular-nums">
            <span>{answeredCount} of {questions.length} answered</span>
            <span>{Math.round(progressRatio * 100)}% complete</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-700/60">
            <div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-violet-500 to-indigo-400 transition-transform duration-200"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
        </div>
      </div>

      {/* Main Two-Column Quiz Workspace */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Active Question Card */}
        <section className="surface-card rounded-2xl p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>{formatDifficultyLabel(currentQuestion.difficulty)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatQuestionTypeLabel(currentQuestion.questionType)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {currentQuestion.marks} {currentQuestion.marks === 1 ? 'Mark' : 'Marks'}
            </span>
          </div>

          <h2 className="mt-4 font-display text-xl font-semibold leading-snug text-white sm:text-2xl">
            {currentQuestion.questionText}
          </h2>

          {currentQuestion.codeSnippet && (
            <pre className="custom-scroll mt-5 overflow-x-auto rounded-xl border border-slate-400/18 bg-[#070b1a] p-4 font-mono text-sm leading-relaxed text-violet-100">
              <code>{currentQuestion.codeSnippet}</code>
            </pre>
          )}

          {/* Four Multiple Choice Options */}
          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              return (
                <button
                  key={`${currentQuestion.id}-${idx}`}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => selectAnswer(idx)}
                  className={`group flex w-full cursor-pointer items-center gap-4 rounded-xl border px-4 py-3.5 text-left transition-all sm:px-5 sm:py-4 ${
                    isSelected
                      ? 'border-violet-400 bg-violet-600/22 text-white shadow-[0_0_0_1px_rgba(167,139,250,0.45)]'
                      : 'border-slate-400/16 bg-[#090d20]/55 text-slate-200 hover:border-violet-300/40 hover:bg-[#111936]'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-violet-300 bg-violet-500 text-white'
                        : 'border-slate-500/50 bg-[#0d132b] text-slate-300 group-hover:border-violet-300/60'
                    }`}
                  >
                    {isSelected ? <Check className="h-4 w-4" aria-hidden="true" /> : optionLetter(idx)}
                  </span>

                  <span className="flex-1 text-sm leading-snug sm:text-base">
                    {opt}
                  </span>

                  {isSelected && (
                    <span className="shrink-0 text-xs font-semibold text-violet-200 whitespace-nowrap">
                      Selected
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Tip: Press keys 1–4 (or A–D) to select an option, and Left/Right arrow keys to switch questions.
          </p>

          {/* Navigation Controls */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-400/12 pt-5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                disabled={currentIndex === 0}
                className="btn-secondary inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              {selectedOption !== null && (
                <button
                  type="button"
                  onClick={clearAnswer}
                  className="cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-white/6 hover:text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  Clear Choice
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={isSubmitting}
                  className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Submit Quiz</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: Question Navigator & Submit Panel */}
        <aside className="surface-card rounded-2xl p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              Question Navigator
            </h3>
            <span className="text-xs text-slate-400 tabular-nums">
              {questions.length} Total
            </span>
          </div>

          <div className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = answers[q.id] !== undefined && answers[q.id] !== null;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to question ${idx + 1}${isAnswered ? ' (answered)' : ' (unanswered)'}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`cursor-pointer rounded-lg border py-2.5 font-mono text-xs font-semibold tabular-nums transition-all ${
                    isCurrent
                      ? 'border-violet-300 bg-violet-600 text-white shadow-[0_0_0_2px_rgba(167,139,250,0.35)]'
                      : isAnswered
                      ? 'border-emerald-400/40 bg-emerald-500/18 text-emerald-200 hover:bg-emerald-500/28'
                      : 'border-slate-400/18 bg-[#090d20]/60 text-slate-300 hover:border-violet-300/40'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-2 border-t border-slate-400/12 pt-4 text-xs text-slate-300">
            <div className="flex items-center justify-between tabular-nums">
              <span>Answered</span>
              <span className="font-mono font-semibold text-emerald-300">{answeredCount}</span>
            </div>
            <div className="flex items-center justify-between tabular-nums">
              <span>Unanswered</span>
              <span className="font-mono font-semibold text-slate-300">{unansweredCount}</span>
            </div>
            <div className="flex items-center justify-between tabular-nums">
              <span>Total Questions</span>
              <span className="font-mono font-semibold text-white">{questions.length}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={isSubmitting}
            className="btn-primary mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? 'Submitting...' : 'Submit Quiz'}</span>
          </button>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040714]/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-modal-title"
        >
          <div className="surface-card w-full max-w-md rounded-2xl p-6 shadow-2xl animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600/20 text-violet-300">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="submit-modal-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Confirm Quiz Submission
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Once submitted, your answers will be evaluated automatically and you cannot change them.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x divide-slate-400/12 rounded-xl border border-slate-400/14 bg-[#090d20]/70 py-3 text-center tabular-nums">
              <div>
                <p className="font-mono text-lg font-bold text-emerald-300">{answeredCount}</p>
                <p className="text-[11px] text-slate-400">Answered</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-amber-300">{unansweredCount}</p>
                <p className="text-[11px] text-slate-400">Unanswered</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-white">{formatTimer(remainingSeconds)}</p>
                <p className="text-[11px] text-slate-400">Time Left</p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="btn-secondary cursor-pointer rounded-lg px-4 py-2.5 text-sm font-semibold"
              >
                Continue Quiz
              </button>
              <button
                type="button"
                onClick={() => triggerSubmit(false)}
                disabled={isSubmitting}
                className="btn-primary cursor-pointer rounded-lg px-5 py-2.5 text-sm font-semibold"
              >
                {isSubmitting ? 'Evaluating...' : 'Submit Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
