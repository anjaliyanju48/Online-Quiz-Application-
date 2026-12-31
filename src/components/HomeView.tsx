import {
  ArrowRight,
  BookOpen,
  Code2,
  Coffee,
  Globe2,
  Network,
  Terminal,
} from 'lucide-react';
import { useState } from 'react';
import type { QuizCategory, QuizQuestion } from '../types/quiz';

interface HomeViewProps {
  categories: QuizCategory[];
  questions: QuizQuestion[];
  onStartQuiz: (categoryId?: string) => void;
  onOpenJavaLab: () => void;
}

function CategoryGlyph({ iconKey }: { iconKey: string }) {
  const cls = 'h-5 w-5 text-violet-300';
  switch (iconKey) {
    case 'coffee':
      return <Coffee className={cls} aria-hidden="true" />;
    case 'code':
      return <Code2 className={cls} aria-hidden="true" />;
    case 'network':
      return <Network className={cls} aria-hidden="true" />;
    case 'globe':
      return <Globe2 className={cls} aria-hidden="true" />;
    case 'terminal':
      return <Terminal className={cls} aria-hidden="true" />;
    default:
      return <BookOpen className={cls} aria-hidden="true" />;
  }
}

export function HomeView({
  categories,
  questions,
  onStartQuiz,
  onOpenJavaLab,
}: HomeViewProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  const countByCategory = (catId: string) =>
    questions.filter((q) => q.categoryId === catId).length;

  const totalQuestions = questions.length;
  const defaultDuration = categories[0]?.durationMinutes ?? 10;

  const instructions = [
    {
      num: '01.',
      title: 'Enter Student Details',
      body: 'Provide your full name, USN or Student ID, and select a subject category before starting the session.',
    },
    {
      num: '02.',
      title: 'Answer One Question at a Time',
      body: 'Each question offers four multiple-choice options. Use Previous, Next, or the navigator grid to revisit any answer.',
    },
    {
      num: '03.',
      title: 'Watch the 10-Minute Countdown',
      body: 'A live countdown timer runs continuously during the exam and automatically submits your responses when it reaches 00:00.',
    },
    {
      num: '04.',
      title: 'Instant Automated Evaluation',
      body: 'Review your score, percentage, unanswered count, and detailed explanations immediately after submission.',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
      {/* Hero Section */}
      <section className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="mb-3 text-sm font-medium text-violet-300">
            Academic Assessment Platform · Timed MCQ Evaluation
          </p>
          <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
            Online Quiz Application
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Test your fundamentals in Java Programming, Data Structures, and
            General Knowledge with live countdown timing, instant scoring, and
            full Java OOP backend source code.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onStartQuiz()}
              className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <span>Start Quiz</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenJavaLab}
              className="btn-secondary inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <span>Explore Java Source</span>
            </button>
          </div>
        </div>

        {/* Hero Visual */}
        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[260px] overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0d132b]">
            {!heroImgError ? (
              <img
                src="/src/assets/images/quiz_hero_visual_1798711963488.jpg"
                alt="Geometric educational architecture illustrating timed assessment and structured knowledge"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-[#0d132b] via-[#1b1546] to-[#090d20] p-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15">
                  <Code2 className="h-8 w-8 text-violet-300" aria-hidden="true" />
                </div>
                <p className="font-display text-lg font-semibold text-white">
                  Structured Timed Testing
                </p>
                <p className="mt-1 max-w-xs text-sm text-slate-300">
                  Java Threads · TimerTask · Enums · Wrapper Classes
                </p>
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d20]/55 via-transparent to-transparent"
            />
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Summary Strip */}
      <section
        aria-label="Quiz overview"
        className="mt-12 grid grid-cols-2 divide-y divide-slate-400/12 rounded-2xl surface-card sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-slate-400">Total Questions</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums sm:text-3xl">
            {totalQuestions}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-slate-400">Quiz Categories</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums sm:text-3xl">
            {categories.length}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-slate-400">Quiz Duration</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums sm:text-3xl">
            {defaultDuration} min
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-slate-400">Evaluation Mode</p>
          <p className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Instant
          </p>
        </div>
      </section>

      {/* Available Quiz Categories */}
      <section id="categories-section" className="mt-16 scroll-mt-24">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Available Quiz Categories
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Choose a category below to enter your student details and begin a timed session.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-400 tabular-nums">
            {categories.length} Active Subjects · {totalQuestions} Total Questions
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {categories.map((cat) => {
            const qCount = countByCategory(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onStartQuiz(cat.id)}
                className="group surface-card cursor-pointer rounded-2xl p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-400/45"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600/15 border border-violet-400/20">
                    <CategoryGlyph iconKey={cat.iconKey} />
                  </div>
                  <span className="text-xs font-mono font-medium text-slate-400 tabular-nums">
                    {cat.code}
                  </span>
                </div>

                <h3 className="mt-5 font-display text-xl font-semibold text-white group-hover:text-violet-200 transition-colors">
                  {cat.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {cat.description}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-slate-400/12 pt-4">
                  <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                    <span>{qCount} Questions</span>
                    <span aria-hidden="true">·</span>
                    <span>{cat.durationMinutes} min duration</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 group-hover:text-violet-200 whitespace-nowrap shrink-0">
                    <span>Select</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Instructions Section */}
      <section className="mt-16 border-t border-slate-400/12 pt-14">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Quiz Instructions
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Please review these guidelines before starting your attempt. Every
              quiz session enforces the configured countdown timer and automatic
              grading.
            </p>
            <button
              type="button"
              onClick={() => onStartQuiz()}
              className="btn-primary mt-6 inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <span>Begin Assessment</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:col-span-8">
            {instructions.map((item) => (
              <div
                key={item.num}
                className="border-b border-slate-400/12 pb-5"
              >
                <p className="font-mono text-xs font-semibold text-violet-300 tabular-nums">
                  {item.num}
                </p>
                <h3 className="mt-2 font-display text-base font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
