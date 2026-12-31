import {
  Check,
  Copy,
  Download,
  FileCode2,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { JavaSourceFile } from '../types/quiz';

interface JavaLabViewProps {
  javaFiles: JavaSourceFile[];
  isLoading: boolean;
}

const JAVA_CONCEPTS = [
  {
    title: 'Java Threads',
    classes: 'QuizSessionThread · QuizEvaluatorTask',
    summary:
      'Independent threads manage each active student quiz session lifecycle and execute answer evaluation asynchronously using Runnable.',
  },
  {
    title: 'Timer & TimerTask',
    classes: 'QuizTimerManager',
    summary:
      'Uses java.util.Timer and TimerTask scheduled every 1000ms to drive the 10-minute countdown and auto-submit on expiry.',
  },
  {
    title: 'Java Enums',
    classes: 'QuizCategory · DifficultyLevel · QuestionType',
    summary:
      'Type-safe enums encapsulate display names, codes, descriptions, default durations, and difficulty weight multipliers.',
  },
  {
    title: 'Wrapper Classes',
    classes: 'Integer · Double · Boolean',
    summary:
      'Manages marks, remaining seconds, percentages, pass/fail flags, and thread-safe ConcurrentHashMap<Integer, Integer> answer maps.',
  },
];

export function JavaLabView({ javaFiles, isLoading }: JavaLabViewProps) {
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // Interactive TimerTask + Thread lifecycle preview (client-side simulation of Java Main --demo)
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoSeconds, setDemoSeconds] = useState(5);
  const [demoLog, setDemoLog] = useState<string[]>([
    'Ready. Press "Run 5s Demo" to watch QuizSessionThread and TimerTask execute step-by-step.',
  ]);

  useEffect(() => {
    if (!selectedPath && javaFiles.length > 0) {
      const preferred = javaFiles.find((f) => f.name === 'QuizTimerManager.java') ?? javaFiles[0];
      setSelectedPath(preferred.path);
    }
  }, [javaFiles, selectedPath]);

  useEffect(() => {
    if (!demoRunning) return;
    const id = window.setInterval(() => {
      setDemoSeconds((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          window.clearInterval(id);
          setDemoRunning(false);
          setDemoLog((logs) => [
            ...logs,
            '[TimerTask] Countdown: 00:00 — Time expired. Calling session.markSubmitted(Boolean.TRUE).',
            '[EvaluatorThread] Running QuizEvaluatorTask with Integer, Double, and Boolean wrappers...',
            '[EvaluatorThread] Score: 1/1 (100.0%) · Passed: Boolean.TRUE',
            '[QuizSessionThread] timerManager.stopCountdown() invoked. Session closed cleanly.',
          ]);
          return 0;
        }
        setDemoLog((logs) => [
          ...logs,
          `[TimerTask] Countdown: 00:0${next} (Integer remainingSeconds = ${next})`,
        ]);
        return next;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [demoRunning]);

  const startDemo = () => {
    setDemoSeconds(5);
    setDemoLog([
      '[QuizSessionThread-1MS22CS014] Started for QuizCategory.JAVA_PROGRAMMING (Duration: 00:05)',
      '[QuizTimerManager] Timer.scheduleAtFixedRate(countdownTask, 1000L, 1000L) active.',
    ]);
    setDemoRunning(true);
  };

  const stopDemo = () => {
    setDemoRunning(false);
    setDemoLog((logs) => [...logs, '[QuizSessionThread] Interrupted manually. Timer cancelled.']);
  };

  const resetDemo = () => {
    setDemoRunning(false);
    setDemoSeconds(5);
    setDemoLog(['Ready. Press "Run 5s Demo" to watch QuizSessionThread and TimerTask execute step-by-step.']);
  };

  const activeFile = javaFiles.find((f) => f.path === selectedPath) ?? javaFiles[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in some sandboxed contexts
    }
  };

  const handleDownload = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 animate-fade-in">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-violet-300">
          Java Backend Architecture · JDBC & MySQL Ready
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Java Concepts & Source Code
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
          Browse the complete object-oriented Java backend included in this project under{' '}
          <code className="font-mono text-violet-200">java-backend/</code>. Every class can be
          compiled directly in VS Code, IntelliJ IDEA, or terminal with JDK 17+.
        </p>
      </div>

      {/* 4 Core Java Concepts Grid */}
      <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {JAVA_CONCEPTS.map((item) => (
          <article key={item.title} className="surface-card rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold text-white">{item.title}</h2>
            <p className="mt-1 font-mono text-xs text-violet-300">{item.classes}</p>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">{item.summary}</p>
          </article>
        ))}
      </section>

      {/* Interactive TimerTask & Thread Simulator */}
      <section className="mt-8 surface-card rounded-2xl p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Interactive TimerTask & Thread Trace
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Preview the exact console execution sequence produced by running{' '}
              <code className="font-mono text-violet-200">java -cp out com.quiz.Main --demo</code>.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {!demoRunning ? (
              <button
                type="button"
                onClick={startDemo}
                className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Run 5s Demo</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopDemo}
                className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 whitespace-nowrap shrink-0"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Interrupt</span>
              </button>
            )}
            <button
              type="button"
              onClick={resetDemo}
              className="btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-400/15 bg-[#070b1a] p-4 font-mono text-xs leading-relaxed text-slate-200">
          <div className="mb-2 flex items-center justify-between border-b border-slate-400/12 pb-2 text-[11px] text-slate-400 tabular-nums">
            <span>Remaining: 00:0{demoSeconds}</span>
            <span>{demoRunning ? 'Running' : 'Idle'}</span>
          </div>
          <div className="max-h-40 space-y-1 overflow-y-auto custom-scroll">
            {demoLog.map((line, i) => (
              <p key={`${i}-${line}`} className={line.includes('Score:') ? 'text-emerald-300' : line.includes('expired') ? 'text-amber-300' : 'text-slate-200'}>
                {line}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Java Source Code Explorer */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <aside className="surface-card rounded-2xl p-4 lg:col-span-4">
          <h2 className="px-2 pb-3 font-display text-sm font-semibold text-white">
            Java Project Files ({javaFiles.length})
          </h2>
          {isLoading ? (
            <p className="px-2 py-4 text-xs text-slate-400">Loading source files...</p>
          ) : (
            <div className="max-h-[480px] space-y-1 overflow-y-auto custom-scroll pr-1">
              {javaFiles.map((file) => {
                const isSelected = activeFile?.path === file.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-violet-600/25 text-white border border-violet-400/35'
                        : 'text-slate-300 hover:bg-white/6 border border-transparent'
                    }`}
                  >
                    <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-medium">{file.name}</p>
                      <p className="truncate text-[11px] text-slate-400">{file.conceptTag}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <div className="surface-card flex flex-col overflow-hidden rounded-2xl lg:col-span-8">
          {activeFile ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-400/12 px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-semibold text-white">
                    java-backend/{activeFile.path}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{activeFile.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              </div>

              <pre className="custom-scroll max-h-[480px] flex-1 overflow-auto bg-[#070b1a] p-5 font-mono text-xs leading-relaxed text-slate-200">
                <code>{activeFile.content}</code>
              </pre>
            </>
          ) : (
            <div className="p-10 text-center text-sm text-slate-400">
              Select a Java file from the left panel to inspect its source code.
            </div>
          )}
        </div>
      </section>

      {/* Run Guide */}
      <section className="mt-8 surface-card rounded-2xl p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-white">
          How to Run the Java Project in VS Code
        </h2>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-violet-200">
              Option 1: Quick Run (In-Memory Mode)
            </h3>
            <pre className="custom-scroll mt-2.5 overflow-x-auto rounded-lg border border-slate-400/15 bg-[#070b1a] p-4 font-mono text-xs text-slate-200">
{`cd java-backend
mkdir -p out
javac -d out $(find src -name "*.java")
java -cp out com.quiz.Main --demo`}
            </pre>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-violet-200">
              Option 2: With MySQL & JDBC
            </h3>
            <pre className="custom-scroll mt-2.5 overflow-x-auto rounded-lg border border-slate-400/15 bg-[#070b1a] p-4 font-mono text-xs text-slate-200">
{`mysql -u root -p < sql/schema.sql
export QUIZ_DB_USER="root"
export QUIZ_DB_PASSWORD="your_password"
java -cp "out:lib/*" com.quiz.Main`}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
