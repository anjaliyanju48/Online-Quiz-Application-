import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccountView } from './components/AccountView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { HomeView } from './components/HomeView';
import { JavaLabView } from './components/JavaLabView';
import { Navbar } from './components/Navbar';
import { QuizView } from './components/QuizView';
import { ResultView } from './components/ResultView';
import { StudentSetupView } from './components/StudentSetupView';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { quizApi } from './services/quizApi';
import type {
  AppView,
  JavaSourceFile,
  QuizAttempt,
  QuizCategory,
  QuizQuestion,
  StudentProfile,
  UserProfile,
} from './types/quiz';

function QuizAppShell() {
  const { firebaseUser, profile, refreshAccount } = useAuth();
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [javaFiles, setJavaFiles] = useState<JavaSourceFile[]>([]);

  const [isBootLoading, setIsBootLoading] = useState(true);
  const [bootError, setBootError] = useState('');
  const [javaLoading, setJavaLoading] = useState(false);

  const [preselectedCategoryId, setPreselectedCategoryId] = useState<string | undefined>(undefined);
  const [activeStudent, setActiveStudent] = useState<StudentProfile | null>(null);
  const [latestAttempt, setLatestAttempt] = useState<QuizAttempt | null>(null);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizSessionKey, setQuizSessionKey] = useState(0);

  const loadCatalog = useCallback(async () => {
    setIsBootLoading(true);
    setBootError('');
    try {
      const [cats, qs] = await Promise.all([
        quizApi.getCategories(),
        quizApi.getQuestions(),
      ]);
      setCategories(cats);
      setQuestions(qs);
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Unable to load quiz data.');
    } finally {
      setIsBootLoading(false);
    }
  }, []);

  const loadProtectedAdminData = useCallback(async () => {
    if (!firebaseUser) {
      setAttempts([]);
      setUsers([]);
      return;
    }
    try {
      const [atts, dir] = await Promise.all([
        quizApi.getAttempts(),
        quizApi.getUsers(),
      ]);
      setAttempts(atts);
      setUsers(dir);
    } catch (err) {
      console.error('Failed to load protected admin records:', err);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (firebaseUser && currentView === 'admin') {
      void loadProtectedAdminData();
    } else if (!firebaseUser) {
      setAttempts([]);
      setUsers([]);
    }
  }, [firebaseUser, currentView, loadProtectedAdminData]);

  useEffect(() => {
    if (currentView !== 'java-lab' || javaFiles.length > 0) return;
    setJavaLoading(true);
    quizApi
      .getJavaFiles()
      .then((files) => setJavaFiles(files))
      .catch(() => {})
      .finally(() => setJavaLoading(false));
  }, [currentView, javaFiles.length]);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setCurrentView(view);
    if (sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenSetup = (categoryId?: string) => {
    setPreselectedCategoryId(categoryId);
    handleNavigate('setup');
  };

  const handleStartQuiz = (student: StudentProfile) => {
    setActiveStudent(student);
    setQuizSessionKey((k) => k + 1);
    handleNavigate('quiz');
  };

  const handleSubmitQuiz = useCallback(
    async (payload: {
      answers: Record<number, number | null>;
      timeTakenSeconds: number;
      durationLimitSeconds: number;
      autoSubmitted: boolean;
    }) => {
      if (!activeStudent) return;
      setIsSubmittingQuiz(true);
      try {
        const result = await quizApi.submitAttempt({
          studentName: activeStudent.name,
          usn: activeStudent.usn,
          categoryId: activeStudent.categoryId,
          answers: payload.answers,
          timeTakenSeconds: payload.timeTakenSeconds,
          durationLimitSeconds: payload.durationLimitSeconds,
          autoSubmitted: payload.autoSubmitted,
        });
        setLatestAttempt(result);
        setAttempts((prev) => [result, ...prev]);
        void refreshAccount();
        handleNavigate('result');
      } catch (err) {
        setBootError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
      } finally {
        setIsSubmittingQuiz(false);
      }
    },
    [activeStudent, refreshAccount]
  );

  const handleRetake = () => {
    if (activeStudent) {
      setQuizSessionKey((k) => k + 1);
      handleNavigate('quiz');
    } else if (latestAttempt) {
      setActiveStudent({
        name: latestAttempt.studentName,
        usn: latestAttempt.usn,
        categoryId: latestAttempt.categoryId,
      });
      setQuizSessionKey((k) => k + 1);
      handleNavigate('quiz');
    } else {
      handleNavigate('setup');
    }
  };

  // Admin CRUD handlers
  const handleCreateQuestion = async (payload: Omit<QuizQuestion, 'id'>) => {
    const created = await quizApi.createQuestion(payload);
    setQuestions((prev) => [...prev, created]);
  };

  const handleUpdateQuestion = async (id: number, payload: Omit<QuizQuestion, 'id'>) => {
    const updated = await quizApi.updateQuestion(id, payload);
    setQuestions((prev) => prev.map((q) => (q.id === id ? updated : q)));
  };

  const handleDeleteQuestion = async (id: number) => {
    await quizApi.deleteQuestion(id);
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleCreateCategory = async (payload: Omit<QuizCategory, 'id' | 'isDefault'>) => {
    const created = await quizApi.createCategory(payload);
    setCategories((prev) => [...prev, created]);
  };

  const handleUpdateCategory = async (id: string, payload: Partial<Omit<QuizCategory, 'id'>>) => {
    const updated = await quizApi.updateCategory(id, payload);
    setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)));
  };

  const handleDeleteCategory = async (id: string, cascade: boolean) => {
    await quizApi.deleteCategory(id, cascade);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (cascade) {
      setQuestions((prev) => prev.filter((q) => q.categoryId !== id));
    }
  };

  const handleClearAttempts = async () => {
    await quizApi.clearAttempts();
    setAttempts([]);
    void refreshAccount();
    void loadProtectedAdminData();
  };

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === activeStudent?.categoryId),
    [categories, activeStudent]
  );

  const activeQuestions = useMemo(
    () => questions.filter((q) => q.categoryId === activeStudent?.categoryId),
    [questions, activeStudent]
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar currentView={currentView} onNavigate={handleNavigate} />

      <main className="flex-1">
        {isBootLoading ? (
          <div className="mx-auto max-w-6xl px-5 py-24 text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-violet-400/30 border-t-violet-400" />
            <p className="mt-4 text-sm text-slate-300">Loading quiz workspace...</p>
          </div>
        ) : bootError ? (
          <div className="mx-auto max-w-lg px-5 py-20 text-center">
            <div className="surface-card rounded-2xl p-8">
              <h2 className="font-display text-xl font-bold text-white">Unable to Load Quiz Data</h2>
              <p className="mt-2 text-sm text-slate-300">{bootError}</p>
              <button
                type="button"
                onClick={() => void loadCatalog()}
                className="btn-primary mt-5 cursor-pointer rounded-lg px-5 py-2.5 text-sm font-semibold"
              >
                Retry
              </button>
            </div>
          </div>
        ) : currentView === 'home' ? (
          <HomeView
            categories={categories}
            questions={questions}
            onStartQuiz={handleOpenSetup}
            onOpenJavaLab={() => handleNavigate('java-lab')}
          />
        ) : currentView === 'setup' ? (
          <StudentSetupView
            categories={categories}
            questions={questions}
            initialCategoryId={preselectedCategoryId ?? activeStudent?.categoryId}
            initialStudentName={activeStudent?.name ?? profile?.displayName}
            initialUsn={activeStudent?.usn ?? profile?.usn ?? ''}
            onStart={handleStartQuiz}
            onBack={() => handleNavigate('home')}
          />
        ) : currentView === 'quiz' && activeStudent && activeCategory ? (
          <QuizView
            key={quizSessionKey}
            student={activeStudent}
            category={activeCategory}
            questions={activeQuestions}
            isSubmitting={isSubmittingQuiz}
            onSubmitQuiz={handleSubmitQuiz}
            onExit={() => handleNavigate('home')}
          />
        ) : currentView === 'result' && latestAttempt ? (
          <ResultView
            attempt={latestAttempt}
            onRetake={handleRetake}
            onBackHome={() => handleNavigate('home')}
          />
        ) : currentView === 'admin' ? (
          <AdminDashboardView
            categories={categories}
            questions={questions}
            attempts={attempts}
            users={users}
            onCreateQuestion={handleCreateQuestion}
            onUpdateQuestion={handleUpdateQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onCreateCategory={handleCreateCategory}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={handleDeleteCategory}
            onClearAttempts={handleClearAttempts}
          />
        ) : currentView === 'account' ? (
          <AccountView
            onOpenAttempt={(attempt) => {
              setLatestAttempt(attempt);
              handleNavigate('result');
            }}
            onStartQuiz={() => handleOpenSetup()}
          />
        ) : currentView === 'java-lab' ? (
          <JavaLabView javaFiles={javaFiles} isLoading={javaLoading} />
        ) : (
          <HomeView
            categories={categories}
            questions={questions}
            onStartQuiz={handleOpenSetup}
            onOpenJavaLab={() => handleNavigate('java-lab')}
          />
        )}
      </main>

      <footer className="border-t border-slate-400/12 bg-[#070b1a]/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-slate-400 sm:flex-row sm:px-8">
          <p>Online Quiz Application · Java Programming, Data Structures & General Knowledge</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('java-lab')}
              className="cursor-pointer hover:text-white transition-colors"
            >
              Java Source
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="cursor-pointer hover:text-white transition-colors"
            >
              Admin Dashboard
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('account')}
              className="cursor-pointer hover:text-white transition-colors"
            >
              Account
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <QuizAppShell />
    </AuthProvider>
  );
}
