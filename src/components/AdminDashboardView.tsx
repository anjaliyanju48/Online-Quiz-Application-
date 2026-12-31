import {
  AlertCircle,
  Edit3,
  FolderPlus,
  LogIn,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  DifficultyLevel,
  QuestionType,
  type QuizAttempt,
  type QuizCategory,
  type QuizQuestion,
  type UserProfile,
} from '../types/quiz';
import {
  formatDifficultyLabel,
  formatDurationReadable,
  formatQuestionTypeLabel,
  formatRelativeDate,
  optionLetter,
} from '../utils/format';

interface AdminDashboardViewProps {
  categories: QuizCategory[];
  questions: QuizQuestion[];
  attempts: QuizAttempt[];
  users: UserProfile[];
  onCreateQuestion: (payload: Omit<QuizQuestion, 'id'>) => Promise<void>;
  onUpdateQuestion: (id: number, payload: Omit<QuizQuestion, 'id'>) => Promise<void>;
  onDeleteQuestion: (id: number) => Promise<void>;
  onCreateCategory: (payload: Omit<QuizCategory, 'id' | 'isDefault'>) => Promise<void>;
  onUpdateCategory: (id: string, payload: Partial<Omit<QuizCategory, 'id'>>) => Promise<void>;
  onDeleteCategory: (id: string, cascade: boolean) => Promise<void>;
  onClearAttempts: () => Promise<void>;
}

type AdminTab = 'questions' | 'categories' | 'attempts' | 'users';

interface QuestionFormState {
  categoryId: string;
  questionText: string;
  codeSnippet: string;
  options: [string, string, string, string];
  correctAnswerIndex: number;
  difficulty: DifficultyLevel;
  questionType: QuestionType;
  marks: number;
  explanation: string;
}

function emptyQuestionForm(defaultCategoryId: string): QuestionFormState {
  return {
    categoryId: defaultCategoryId,
    questionText: '',
    codeSnippet: '',
    options: ['', '', '', ''],
    correctAnswerIndex: 0,
    difficulty: DifficultyLevel.MEDIUM,
    questionType: QuestionType.MULTIPLE_CHOICE,
    marks: 1,
    explanation: '',
  };
}

export function AdminDashboardView({
  categories,
  questions,
  attempts,
  users,
  onCreateQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onClearAttempts,
}: AdminDashboardViewProps) {
  const { firebaseUser, signIn } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('questions');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Question Modal State
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
  const [questionForm, setQuestionForm] = useState<QuestionFormState>(() =>
    emptyQuestionForm(categories[0]?.id ?? '')
  );
  const [questionFormError, setQuestionFormError] = useState('');
  const [isSavingQuestion, setIsSavingQuestion] = useState(false);

  // Delete Question Confirmation State
  const [deleteQuestionTarget, setDeleteQuestionTarget] = useState<QuizQuestion | null>(null);

  // Category Form Modal State
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catCode, setCatCode] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catDuration, setCatDuration] = useState(10);
  const [catError, setCatError] = useState('');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Delete Category Confirmation State
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<QuizCategory | null>(null);
  const [clearAttemptsConfirm, setClearAttemptsConfirm] = useState(false);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setStatusNotice({ type, text });
    window.setTimeout(() => {
      setStatusNotice((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  };

  const categoryMap = useMemo(() => {
    const map = new Map<string, QuizCategory>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return questions.filter((item) => {
      if (filterCategory !== 'ALL' && item.categoryId !== filterCategory) return false;
      if (!q) return true;
      return (
        item.questionText.toLowerCase().includes(q) ||
        item.options.some((opt) => opt.toLowerCase().includes(q)) ||
        (categoryMap.get(item.categoryId)?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [questions, searchQuery, filterCategory, categoryMap]);

  if (!firebaseUser) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 animate-fade-in">
        <div className="surface-card rounded-2xl p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-white">
            Admin Dashboard
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Sign in with Google to manage quiz questions, categories, student attempt records, and registered login users.
          </p>
          <button
            type="button"
            onClick={() => void signIn()}
            className="btn-primary mt-6 inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Sign In with Google</span>
          </button>
        </div>
      </div>
    );
  }

  const openAddQuestion = () => {
    setEditingQuestionId(null);
    setQuestionForm(emptyQuestionForm(filterCategory !== 'ALL' ? filterCategory : categories[0]?.id ?? ''));
    setQuestionFormError('');
    setQuestionModalOpen(true);
  };

  const openEditQuestion = (item: QuizQuestion) => {
    setEditingQuestionId(item.id);
    setQuestionForm({
      categoryId: item.categoryId,
      questionText: item.questionText,
      codeSnippet: item.codeSnippet ?? '',
      options: [...item.options] as [string, string, string, string],
      correctAnswerIndex: item.correctAnswerIndex,
      difficulty: item.difficulty,
      questionType: item.questionType,
      marks: item.marks,
      explanation: item.explanation,
    });
    setQuestionFormError('');
    setQuestionModalOpen(true);
  };

  const handleSaveQuestion = async (e: FormEvent) => {
    e.preventDefault();
    if (!questionForm.categoryId) {
      setQuestionFormError('Please select a category.');
      return;
    }
    if (questionForm.questionText.trim().length < 5) {
      setQuestionFormError('Question text must be at least 5 characters.');
      return;
    }
    if (questionForm.options.some((opt) => opt.trim().length === 0)) {
      setQuestionFormError('All four multiple-choice options are required.');
      return;
    }

    setIsSavingQuestion(true);
    setQuestionFormError('');
    try {
      const payload: Omit<QuizQuestion, 'id'> = {
        categoryId: questionForm.categoryId,
        questionText: questionForm.questionText.trim(),
        ...(questionForm.codeSnippet.trim() ? { codeSnippet: questionForm.codeSnippet.trim() } : {}),
        options: [
          questionForm.options[0].trim(),
          questionForm.options[1].trim(),
          questionForm.options[2].trim(),
          questionForm.options[3].trim(),
        ],
        correctAnswerIndex: questionForm.correctAnswerIndex,
        difficulty: questionForm.difficulty,
        questionType: questionForm.questionType,
        marks: Math.max(1, Math.min(10, Math.round(questionForm.marks || 1))),
        explanation: questionForm.explanation.trim() || 'Verified correct option.',
      };

      if (editingQuestionId !== null) {
        await onUpdateQuestion(editingQuestionId, payload);
        showNotice('success', 'Question updated successfully.');
      } else {
        await onCreateQuestion(payload);
        showNotice('success', 'New question added successfully.');
      }
      setQuestionModalOpen(false);
    } catch (err) {
      setQuestionFormError(err instanceof Error ? err.message : 'Unable to save question.');
    } finally {
      setIsSavingQuestion(false);
    }
  };

  const confirmDeleteQuestion = async () => {
    if (!deleteQuestionTarget) return;
    try {
      await onDeleteQuestion(deleteQuestionTarget.id);
      showNotice('success', 'Question deleted.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to delete question.');
    } finally {
      setDeleteQuestionTarget(null);
    }
  };

  const openAddCategory = () => {
    setEditingCategoryId(null);
    setCatName('');
    setCatCode('');
    setCatDescription('');
    setCatDuration(10);
    setCatError('');
    setCategoryModalOpen(true);
  };

  const openEditCategory = (cat: QuizCategory) => {
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatCode(cat.code);
    setCatDescription(cat.description);
    setCatDuration(cat.durationMinutes);
    setCatError('');
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (catName.trim().length < 2) {
      setCatError('Category name must be at least 2 characters.');
      return;
    }
    if (catDuration < 1 || catDuration > 120) {
      setCatError('Duration must be between 1 and 120 minutes.');
      return;
    }
    setIsSavingCategory(true);
    setCatError('');
    try {
      if (editingCategoryId) {
        await onUpdateCategory(editingCategoryId, {
          name: catName.trim(),
          code: catCode.trim().toUpperCase().slice(0, 6) || catName.trim().slice(0, 4).toUpperCase(),
          description: catDescription.trim(),
          durationMinutes: Math.round(catDuration),
        });
        showNotice('success', 'Category updated.');
      } else {
        await onCreateCategory({
          name: catName.trim(),
          code: catCode.trim().toUpperCase().slice(0, 6) || catName.trim().slice(0, 4).toUpperCase(),
          description: catDescription.trim() || `Timed quiz questions covering ${catName.trim()}.`,
          durationMinutes: Math.round(catDuration),
          iconKey: 'book',
        });
        showNotice('success', 'New category created.');
      }
      setCategoryModalOpen(false);
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setIsSavingCategory(false);
    }
  };

  const confirmDeleteCategory = async () => {
    if (!deleteCategoryTarget) return;
    const count = questions.filter((q) => q.categoryId === deleteCategoryTarget.id).length;
    try {
      await onDeleteCategory(deleteCategoryTarget.id, count > 0);
      showNotice('success', `Category "${deleteCategoryTarget.name}" removed.`);
      if (filterCategory === deleteCategoryTarget.id) setFilterCategory('ALL');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to delete category.');
    } finally {
      setDeleteCategoryTarget(null);
    }
  };

  const confirmClearAttempts = async () => {
    try {
      await onClearAttempts();
      showNotice('success', 'Attempt history cleared.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to clear attempts.');
    } finally {
      setClearAttemptsConfirm(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Manage questions, multiple-choice options, categories, submitted attempts, and logged-in user accounts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {activeTab === 'categories' ? (
            <button
              type="button"
              onClick={openAddCategory}
              className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              <span>Add Category</span>
            </button>
          ) : activeTab === 'questions' ? (
            <button
              type="button"
              onClick={openAddQuestion}
              className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Question</span>
            </button>
          ) : activeTab === 'attempts' && attempts.length > 0 ? (
            <button
              type="button"
              onClick={() => setClearAttemptsConfirm(true)}
              className="btn-secondary inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 text-rose-200 hover:border-rose-400/50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear Attempts</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Overview Metric Strip */}
      <div className="mt-7 grid grid-cols-2 divide-y divide-slate-400/12 rounded-2xl surface-card sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-6 py-4">
          <p className="text-xs text-slate-400">Questions</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
            {questions.length}
          </p>
        </div>
        <div className="px-6 py-4">
          <p className="text-xs text-slate-400">Categories</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
            {categories.length}
          </p>
        </div>
        <div className="px-6 py-4">
          <p className="text-xs text-slate-400">Submitted Attempts</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
            {attempts.length}
          </p>
        </div>
        <div className="px-6 py-4">
          <p className="text-xs text-slate-400">Registered Users</p>
          <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
            {users.length}
          </p>
        </div>
      </div>

      {statusNotice && (
        <div
          role="status"
          className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
            statusNotice.type === 'success'
              ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
              : 'border-rose-400/35 bg-rose-500/12 text-rose-200'
          }`}
        >
          {statusNotice.text}
        </div>
      )}

      {/* Interactive Segmented Control Tabs */}
      <div className="mt-7 inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-400/15 bg-[#090d20]/80 p-1">
        {(
          [
            { id: 'questions', label: `Questions (${questions.length})` },
            { id: 'categories', label: `Categories (${categories.length})` },
            { id: 'attempts', label: `Attempts (${attempts.length})` },
            { id: 'users', label: `Users (${users.length})` },
          ] as Array<{ id: AdminTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.id
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* QUESTIONS TAB */}
      {activeTab === 'questions' && (
        <section className="mt-5 surface-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search questions or options..."
                className="w-full rounded-lg border border-slate-400/20 bg-[#090d20]/80 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              aria-label="Filter questions by category"
              className="rounded-lg border border-slate-400/20 bg-[#090d20]/90 px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-5 overflow-x-auto custom-scroll">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-400/15 text-xs font-medium text-slate-400">
                  <th className="pb-3 pr-4">ID</th>
                  <th className="pb-3 pr-4">Question</th>
                  <th className="pb-3 pr-4">Category</th>
                  <th className="pb-3 pr-4">Answer</th>
                  <th className="pb-3 pr-4">Difficulty</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {filteredQuestions.map((q) => (
                  <tr key={q.id} className="align-top hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-4 font-mono text-xs text-slate-400 tabular-nums">
                      #{q.id}
                    </td>
                    <td className="py-3.5 pr-4 max-w-md">
                      <p className="font-medium text-white leading-snug">{q.questionText}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatQuestionTypeLabel(q.questionType)} · {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-300 whitespace-nowrap">
                      {categoryMap.get(q.categoryId)?.name ?? q.categoryId}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-emerald-300">
                      <span className="font-mono font-semibold">{optionLetter(q.correctAnswerIndex)}:</span>{' '}
                      <span className="text-slate-200">{q.options[q.correctAnswerIndex]}</span>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-300 whitespace-nowrap">
                      {formatDifficultyLabel(q.difficulty)}
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditQuestion(q)}
                          className="cursor-pointer rounded-lg p-2 text-slate-300 hover:bg-violet-500/20 hover:text-violet-200 transition-colors"
                          aria-label={`Edit question ${q.id}`}
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteQuestionTarget(q)}
                          className="cursor-pointer rounded-lg p-2 text-slate-300 hover:bg-rose-500/20 hover:text-rose-200 transition-colors"
                          aria-label={`Delete question ${q.id}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredQuestions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-400">
                      No matching questions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categories' && (
        <section className="mt-5 grid gap-5 sm:grid-cols-2">
          {categories.map((cat) => {
            const qCount = questions.filter((q) => q.categoryId === cat.id).length;
            return (
              <article key={cat.id} className="surface-card rounded-2xl p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-violet-300">{cat.code}</p>
                    <h2 className="mt-1 font-display text-lg font-semibold text-white">
                      {cat.name}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      className="cursor-pointer rounded-lg p-2 text-slate-300 hover:bg-violet-500/20 hover:text-violet-200"
                      aria-label={`Edit category ${cat.name}`}
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteCategoryTarget(cat)}
                      className="cursor-pointer rounded-lg p-2 text-slate-300 hover:bg-rose-500/20 hover:text-rose-200"
                      aria-label={`Delete category ${cat.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">{cat.description}</p>
                <div className="mt-4 flex items-center gap-2 border-t border-slate-400/12 pt-3 text-xs text-slate-400 tabular-nums">
                  <span>{qCount} Questions</span>
                  <span aria-hidden="true">·</span>
                  <span>{cat.durationMinutes} min duration</span>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* ATTEMPTS TAB */}
      {activeTab === 'attempts' && (
        <section className="mt-5 surface-card rounded-2xl p-5 sm:p-6">
          <div className="overflow-x-auto custom-scroll">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-400/15 text-xs font-medium text-slate-400">
                  <th className="pb-3 pr-4">Student</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">USN</th>
                  <th className="pb-3 pr-4">Category</th>
                  <th className="pb-3 pr-4">Score</th>
                  <th className="pb-3 pr-4">Time</th>
                  <th className="pb-3 text-right">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-4 font-medium text-white">{a.studentName}</td>
                    <td className="py-3.5 pr-4 text-xs text-slate-300">{a.studentEmail || '—'}</td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-slate-300">{a.usn}</td>
                    <td className="py-3.5 pr-4 text-xs text-slate-300">{a.categoryName}</td>
                    <td className="py-3.5 pr-4 font-mono text-xs font-semibold tabular-nums text-violet-200">
                      {a.score}/{a.totalMarks} ({a.percentage.toFixed(0)}%)
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs tabular-nums text-slate-300">
                      {formatDurationReadable(a.timeTakenSeconds)}
                    </td>
                    <td className="py-3.5 text-right text-xs text-slate-400 whitespace-nowrap tabular-nums">
                      {formatRelativeDate(a.submittedAt)}
                    </td>
                  </tr>
                ))}
                {attempts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                      No quiz submissions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* USERS TAB */}
      {activeTab === 'users' && (
        <section className="mt-5 surface-card rounded-2xl p-5 sm:p-6">
          <div className="overflow-x-auto custom-scroll">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-400/15 text-xs font-medium text-slate-400">
                  <th className="pb-3 pr-4">User</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">USN / ID</th>
                  <th className="pb-3 pr-4">Role</th>
                  <th className="pb-3 pr-4">Attempts</th>
                  <th className="pb-3 pr-4">Best Score</th>
                  <th className="pb-3 text-right">Last Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {users.map((u) => (
                  <tr key={u.uid} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        {u.photoUrl ? (
                          <img
                            src={u.photoUrl}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-7 w-7 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-600/25 font-mono text-xs font-semibold text-violet-200">
                            {(u.displayName || u.email || 'U').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="font-medium text-white">
                          {u.displayName || 'Unnamed User'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-300">{u.email}</td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-slate-300">
                      {u.usn || '—'}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-300">{u.role}</td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-slate-200 tabular-nums">
                      {u.attemptCount ?? 0}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-violet-200 tabular-nums">
                      {u.bestPercentage !== null && u.bestPercentage !== undefined
                        ? `${u.bestPercentage.toFixed(0)}%`
                        : '—'}
                    </td>
                    <td className="py-3.5 text-right text-xs text-slate-400 whitespace-nowrap tabular-nums">
                      {formatRelativeDate(u.lastLoginAt)}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                      No registered users found yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ADD / EDIT QUESTION MODAL */}
      {questionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040714]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="question-modal-title"
        >
          <div className="surface-card custom-scroll max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-400/12 pb-4">
              <h2 id="question-modal-title" className="font-display text-xl font-bold text-white">
                {editingQuestionId !== null ? `Edit Question #${editingQuestionId}` : 'Add New Question'}
              </h2>
              <button
                type="button"
                onClick={() => setQuestionModalOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Category</label>
                  <select
                    value={questionForm.categoryId}
                    onChange={(e) => setQuestionForm((f) => ({ ...f, categoryId: e.target.value }))}
                    className="w-full rounded-lg border border-slate-400/20 bg-[#090d20] px-3 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Difficulty (Enum)</label>
                  <select
                    value={questionForm.difficulty}
                    onChange={(e) => setQuestionForm((f) => ({ ...f, difficulty: e.target.value as DifficultyLevel }))}
                    className="w-full rounded-lg border border-slate-400/20 bg-[#090d20] px-3 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                  >
                    <option value={DifficultyLevel.EASY}>Easy</option>
                    <option value={DifficultyLevel.MEDIUM}>Medium</option>
                    <option value={DifficultyLevel.HARD}>Hard</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Type (Enum)</label>
                  <select
                    value={questionForm.questionType}
                    onChange={(e) => setQuestionForm((f) => ({ ...f, questionType: e.target.value as QuestionType }))}
                    className="w-full rounded-lg border border-slate-400/20 bg-[#090d20] px-3 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                  >
                    <option value={QuestionType.MULTIPLE_CHOICE}>Multiple Choice</option>
                    <option value={QuestionType.CONCEPTUAL}>Conceptual</option>
                    <option value={QuestionType.CODE_OUTPUT}>Code Output</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Question Text</label>
                <textarea
                  rows={2}
                  value={questionForm.questionText}
                  onChange={(e) => setQuestionForm((f) => ({ ...f, questionText: e.target.value }))}
                  placeholder="Enter the question prompt..."
                  className="w-full rounded-lg border border-slate-400/20 bg-[#090d20] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Optional Code Snippet</label>
                <textarea
                  rows={3}
                  value={questionForm.codeSnippet}
                  onChange={(e) => setQuestionForm((f) => ({ ...f, codeSnippet: e.target.value }))}
                  placeholder="Paste Java code snippet if needed..."
                  className="w-full rounded-lg border border-slate-400/20 bg-[#070b1a] px-3.5 py-2.5 font-mono text-xs text-violet-100 placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-slate-300">
                  Multiple-Choice Options (Select the radio button for the correct answer)
                </p>
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="correct-option"
                      checked={questionForm.correctAnswerIndex === idx}
                      onChange={() => setQuestionForm((f) => ({ ...f, correctAnswerIndex: idx }))}
                      aria-label={`Mark option ${optionLetter(idx)} as correct`}
                      className="h-4 w-4 accent-violet-500 cursor-pointer"
                    />
                    <span className="w-6 font-mono text-xs font-semibold text-violet-300">
                      {optionLetter(idx)}
                    </span>
                    <input
                      type="text"
                      value={questionForm.options[idx]}
                      onChange={(e) => {
                        const next = [...questionForm.options] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setQuestionForm((f) => ({ ...f, options: next }));
                      }}
                      placeholder={`Option ${optionLetter(idx)}`}
                      className="flex-1 rounded-lg border border-slate-400/20 bg-[#090d20] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                      required
                    />
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="sm:col-span-3">
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Explanation</label>
                  <input
                    type="text"
                    value={questionForm.explanation}
                    onChange={(e) => setQuestionForm((f) => ({ ...f, explanation: e.target.value }))}
                    placeholder="Brief explanation shown on the Result Review page"
                    className="w-full rounded-lg border border-slate-400/20 bg-[#090d20] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Marks</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={questionForm.marks}
                    onChange={(e) => setQuestionForm((f) => ({ ...f, marks: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-slate-400/20 bg-[#090d20] px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-violet-400 focus:outline-none"
                  />
                </div>
              </div>

              {questionFormError && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{questionFormError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-slate-400/12 pt-4">
                <button type="button" onClick={() => setQuestionModalOpen(false)} className="btn-secondary cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold">
                  Cancel
                </button>
                <button type="submit" disabled={isSavingQuestion} className="btn-primary cursor-pointer rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-60">
                  {isSavingQuestion ? 'Saving...' : editingQuestionId !== null ? 'Update Question' : 'Save Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT CATEGORY MODAL */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040714]/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="surface-card w-full max-w-lg rounded-2xl p-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-400/12 pb-4">
              <h2 className="font-display text-xl font-bold text-white">
                {editingCategoryId ? 'Edit Category' : 'Add Quiz Category'}
              </h2>
              <button type="button" onClick={() => setCategoryModalOpen(false)} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Close modal">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Category Name</label>
                  <input
                    type="text"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="e.g. Database Systems"
                    className="w-full rounded-lg border border-slate-400/20 bg-[#090d20] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Code</label>
                  <input
                    type="text"
                    value={catCode}
                    onChange={(e) => setCatCode(e.target.value.toUpperCase())}
                    placeholder="DBMS"
                    maxLength={6}
                    className="w-full rounded-lg border border-slate-400/20 bg-[#090d20] px-3.5 py-2.5 font-mono text-sm uppercase text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  placeholder="Short summary of the topics covered..."
                  className="w-full rounded-lg border border-slate-400/20 bg-[#090d20] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Duration (minutes)</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={catDuration}
                  onChange={(e) => setCatDuration(Number(e.target.value))}
                  className="w-32 rounded-lg border border-slate-400/20 bg-[#090d20] px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-violet-400 focus:outline-none"
                />
              </div>

              {catError && <p className="text-xs text-rose-300">{catError}</p>}

              <div className="flex items-center justify-end gap-3 border-t border-slate-400/12 pt-4">
                <button type="button" onClick={() => setCategoryModalOpen(false)} className="btn-secondary cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold">
                  Cancel
                </button>
                <button type="submit" disabled={isSavingCategory} className="btn-primary cursor-pointer rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-60">
                  {isSavingCategory ? 'Saving...' : editingCategoryId ? 'Update Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Question Modal */}
      {deleteQuestionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040714]/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="surface-card w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-white">Delete Question #{deleteQuestionTarget.id}?</h3>
            <p className="mt-2 text-sm text-slate-300">
              "{deleteQuestionTarget.questionText}" will be permanently removed.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setDeleteQuestionTarget(null)} className="btn-secondary cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold">Cancel</button>
              <button type="button" onClick={confirmDeleteQuestion} className="cursor-pointer rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Category Modal */}
      {deleteCategoryTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040714]/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="surface-card w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-white">Delete "{deleteCategoryTarget.name}"?</h3>
            <p className="mt-2 text-sm text-slate-300">
              {(() => {
                const cnt = questions.filter((q) => q.categoryId === deleteCategoryTarget.id).length;
                return cnt > 0
                  ? `This category contains ${cnt} question(s). Deleting it will also remove those questions.`
                  : 'This category is currently empty and can be safely removed.';
              })()}
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setDeleteCategoryTarget(null)} className="btn-secondary cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold">Cancel</button>
              <button type="button" onClick={confirmDeleteCategory} className="cursor-pointer rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500">Delete Category</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear Attempts Modal */}
      {clearAttemptsConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040714]/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="surface-card w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-white">Clear All Attempt Records?</h3>
            <p className="mt-2 text-sm text-slate-300">
              This will permanently clear all {attempts.length} recorded student quiz submissions.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setClearAttemptsConfirm(false)} className="btn-secondary cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold">Cancel</button>
              <button type="button" onClick={confirmClearAttempts} className="cursor-pointer rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500">Clear All</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
