import { authFetch } from '../lib/firebase';
import type {
  JavaSourceFile,
  QuizAttempt,
  QuizCategory,
  QuizQuestion,
  UserProfile,
} from '../types/quiz';

async function parseJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

async function publicFetch<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
  });
  return parseJson<T>(response);
}

async function authedJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await authFetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  return parseJson<T>(response);
}

export const quizApi = {
  syncUser(): Promise<{ user: UserProfile; attempts: QuizAttempt[] }> {
    return authedJson<{ user: UserProfile; attempts: QuizAttempt[] }>('/api/auth/sync', {
      method: 'POST',
    });
  },

  getMyAccount(): Promise<{ user: UserProfile; attempts: QuizAttempt[] }> {
    return authedJson<{ user: UserProfile; attempts: QuizAttempt[] }>('/api/auth/me');
  },

  updateMyProfile(payload: { displayName?: string; usn?: string }): Promise<UserProfile> {
    return authedJson<UserProfile>('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getUsers(): Promise<UserProfile[]> {
    return authedJson<UserProfile[]>('/api/users');
  },

  getCategories(): Promise<QuizCategory[]> {
    return publicFetch<QuizCategory[]>('/api/categories');
  },

  createCategory(payload: Omit<QuizCategory, 'id' | 'isDefault'>): Promise<QuizCategory> {
    return authedJson<QuizCategory>('/api/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateCategory(id: string, payload: Partial<Omit<QuizCategory, 'id'>>): Promise<QuizCategory> {
    return authedJson<QuizCategory>(`/api/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteCategory(id: string, cascade = false): Promise<{ deleted: boolean; removedQuestions: number }> {
    return authedJson<{ deleted: boolean; removedQuestions: number }>(
      `/api/categories/${encodeURIComponent(id)}${cascade ? '?cascade=true' : ''}`,
      { method: 'DELETE' }
    );
  },

  getQuestions(categoryId?: string): Promise<QuizQuestion[]> {
    const query = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : '';
    return publicFetch<QuizQuestion[]>(`/api/questions${query}`);
  },

  createQuestion(payload: Omit<QuizQuestion, 'id'>): Promise<QuizQuestion> {
    return authedJson<QuizQuestion>('/api/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateQuestion(id: number, payload: Omit<QuizQuestion, 'id'>): Promise<QuizQuestion> {
    return authedJson<QuizQuestion>(`/api/questions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteQuestion(id: number): Promise<{ deleted: boolean }> {
    return authedJson<{ deleted: boolean }>(`/api/questions/${id}`, { method: 'DELETE' });
  },

  getAttempts(): Promise<QuizAttempt[]> {
    return authedJson<QuizAttempt[]>('/api/attempts');
  },

  submitAttempt(payload: {
    studentName: string;
    usn: string;
    categoryId: string;
    answers: Record<number, number | null>;
    timeTakenSeconds: number;
    durationLimitSeconds: number;
    autoSubmitted: boolean;
  }): Promise<QuizAttempt> {
    return authedJson<QuizAttempt>('/api/attempts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  clearAttempts(): Promise<{ cleared: boolean }> {
    return authedJson<{ cleared: boolean }>('/api/attempts', { method: 'DELETE' });
  },

  getJavaFiles(): Promise<JavaSourceFile[]> {
    return publicFetch<JavaSourceFile[]>('/api/java-files');
  },
};
