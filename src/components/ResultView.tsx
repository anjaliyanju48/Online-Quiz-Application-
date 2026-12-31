import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { QuizAttempt } from '../types/quiz';
import { formatDurationReadable, optionLetter } from '../utils/format';

interface ResultViewProps {
  attempt: QuizAttempt;
  onRetake: () => void;
  onBackHome: () => void;
}

export function ResultView({ attempt, onRetake, onBackHome }: ResultViewProps) {
  const [showReview, setShowReview] = useState(true);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.max(0, Math.min(100, attempt.percentage));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;
  const passed = attempt.percentage >= 50;

  return (
    <div className="mx-auto max-w-5xl px-5 pb-20 pt-10 sm:px-8 animate-fade-in">
      {/* Main Score Summary Card */}
      <section className="surface-card rounded-2xl p-6 sm:p-9">
        <div className="flex flex-col items-center gap-8 border-b border-slate-400/12 pb-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-center sm:text-left">
            <p className="text-xs font-medium text-violet-300">
              {attempt.categoryName} · {attempt.autoSubmitted ? 'Auto-submitted on timeout' : 'Submitted by student'}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {attempt.studentName}
            </h1>
            <p className="mt-1 font-mono text-sm text-slate-400">
              USN / ID: {attempt.usn}
              {attempt.studentEmail ? ` · ${attempt.studentEmail}` : ''}
            </p>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200">
              {attempt.performanceMessage}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
              <button
                type="button"
                onClick={onRetake}
                className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retake Quiz</span>
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="btn-secondary inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Back to Home</span>
              </button>
            </div>
          </div>

          {/* SVG Circular Percentage Gauge */}
          <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
            <svg className="h-40 w-40 -rotate-90" viewBox="0 0 140 140" aria-hidden="true">
              <circle
                cx="70"
                cy="70"
                r={radius}
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="10"
                fill="none"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                stroke={passed ? '#8b5cf6' : '#f43f5e'}
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-3xl font-bold text-white tabular-nums">
                {attempt.percentage.toFixed(0)}%
              </span>
              <span className="mt-0.5 text-xs font-medium text-slate-300 tabular-nums">
                {attempt.score} / {attempt.totalMarks} pts
              </span>
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-400/12 bg-[#090d20]/55 p-4">
            <p className="text-xs text-slate-400">Total Questions</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              {attempt.totalQuestions}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/8 p-4">
            <p className="text-xs text-emerald-200">Correct</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-300 tabular-nums">
              {attempt.correctAnswers}
            </p>
          </div>
          <div className="rounded-xl border border-rose-400/20 bg-rose-500/8 p-4">
            <p className="text-xs text-rose-200">Wrong</p>
            <p className="mt-1 font-display text-2xl font-bold text-rose-300 tabular-nums">
              {attempt.wrongAnswers}
            </p>
          </div>
          <div className="rounded-xl border border-slate-400/16 bg-slate-500/8 p-4">
            <p className="text-xs text-slate-300">Unanswered</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-200 tabular-nums">
              {attempt.unansweredQuestions}
            </p>
          </div>
          <div className="rounded-xl border border-violet-400/22 bg-violet-500/10 p-4">
            <p className="text-xs text-violet-200">Final Score</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              {attempt.score}/{attempt.totalMarks}
            </p>
          </div>
          <div className="rounded-xl border border-slate-400/12 bg-[#090d20]/55 p-4">
            <p className="text-xs text-slate-400">Time Taken</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              {formatDurationReadable(attempt.timeTakenSeconds)}
            </p>
          </div>
        </div>
      </section>

      {/* Answer Review Section */}
      <section className="mt-8 surface-card rounded-2xl p-6 sm:p-8">
        <button
          type="button"
          onClick={() => setShowReview((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between text-left"
        >
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Detailed Answer Review
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Compare your selections against the correct answers with explanations.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-300 whitespace-nowrap shrink-0">
            <span>{showReview ? 'Hide' : 'Show'}</span>
            {showReview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        {showReview && (
          <div className="mt-6 divide-y divide-slate-400/12">
            {attempt.reviews.map((item, idx) => {
              const isUnanswered = item.selectedAnswerIndex === null;
              return (
                <article key={item.questionId} className="py-5 first:pt-2 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                      Question {idx + 1} · {item.marks} {item.marks === 1 ? 'Mark' : 'Marks'}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        isUnanswered
                          ? 'text-slate-300'
                          : item.isCorrect
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {isUnanswered ? (
                        <MinusCircle className="h-4 w-4" aria-hidden="true" />
                      ) : item.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {isUnanswered ? 'Unanswered' : item.isCorrect ? 'Correct' : 'Wrong'}
                      </span>
                    </span>
                  </div>

                  <p className="mt-2 font-display text-base font-semibold text-white">
                    {item.questionText}
                  </p>

                  {item.codeSnippet && (
                    <pre className="custom-scroll mt-3 overflow-x-auto rounded-lg border border-slate-400/15 bg-[#070b1a] p-3 font-mono text-xs text-violet-100">
                      <code>{item.codeSnippet}</code>
                    </pre>
                  )}

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-400/12 bg-[#090d20]/60 px-3.5 py-2.5 text-xs">
                      <span className="text-slate-400">Your Answer: </span>
                      <span className={item.isCorrect ? 'font-semibold text-emerald-300' : isUnanswered ? 'text-slate-300' : 'font-semibold text-rose-300'}>
                        {isUnanswered
                          ? 'Not answered'
                          : `${optionLetter(item.selectedAnswerIndex!)} — ${item.options[item.selectedAnswerIndex!]}`}
                      </span>
                    </div>
                    <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/8 px-3.5 py-2.5 text-xs">
                      <span className="text-emerald-200/80">Correct Answer: </span>
                      <span className="font-semibold text-emerald-200">
                        {optionLetter(item.correctAnswerIndex)} — {item.options[item.correctAnswerIndex]}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                    {item.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
