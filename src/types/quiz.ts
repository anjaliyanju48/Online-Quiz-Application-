export enum DifficultyLevel {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
}

export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  CODE_OUTPUT = 'CODE_OUTPUT',
  CONCEPTUAL = 'CONCEPTUAL',
}

export type AppView = 'home' | 'setup' | 'quiz' | 'result' | 'admin' | 'java-lab' | 'account';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string | null;
  usn: string | null;
  role: string;
  lastLoginAt: string;
  createdAt: string;
  attemptCount?: number;
  bestPercentage?: number | null;
}

export interface QuizCategory {
  id: string;
  code: string;
  name: string;
  description: string;
  durationMinutes: number;
  iconKey: string;
  isDefault?: boolean;
}

export interface QuizQuestion {
  id: number;
  categoryId: string;
  questionText: string;
  codeSnippet?: string;
  options: [string, string, string, string];
  correctAnswerIndex: number;
  difficulty: DifficultyLevel;
  questionType: QuestionType;
  marks: number;
  explanation: string;
}

export interface StudentProfile {
  name: string;
  usn: string;
  categoryId: string;
  email?: string;
}

export interface QuizAttemptQuestionReview {
  questionId: number;
  questionText: string;
  codeSnippet?: string;
  options: [string, string, string, string];
  correctAnswerIndex: number;
  selectedAnswerIndex: number | null;
  isCorrect: boolean;
  marks: number;
  earnedMarks: number;
  explanation: string;
  difficulty: DifficultyLevel;
  questionType: QuestionType;
}

export interface QuizAttempt {
  id: string;
  userId?: number | null;
  userUid?: string | null;
  studentName: string;
  studentEmail?: string | null;
  usn: string;
  categoryId: string;
  categoryName: string;
  totalQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  unansweredQuestions: number;
  totalMarks: number;
  score: number;
  percentage: number;
  timeTakenSeconds: number;
  durationLimitSeconds: number;
  autoSubmitted: boolean;
  submittedAt: string;
  performanceMessage: string;
  reviews: QuizAttemptQuestionReview[];
}

export interface JavaSourceFile {
  path: string;
  name: string;
  folder: string;
  language: string;
  conceptTag: string;
  description: string;
  content: string;
}
