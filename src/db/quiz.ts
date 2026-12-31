import { desc, eq, sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './index.ts';
import { attempts, categories, questions, users } from './schema.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SEED_PATH = path.resolve(__dirname, '../../data/seed-questions.json');

interface SeedCategory {
  id: string;
  code: string;
  name: string;
  description: string;
  durationMinutes: number;
  iconKey: string;
  isDefault?: boolean;
}

interface SeedQuestion {
  id: number;
  categoryId: string;
  questionText: string;
  codeSnippet?: string;
  options: [string, string, string, string];
  correctAnswerIndex: number;
  difficulty: string;
  questionType: string;
  marks: number;
  explanation: string;
}

let seedPromise: Promise<void> | null = null;

function mapQuestionRow(row: typeof questions.$inferSelect) {
  return {
    id: row.id,
    categoryId: row.categoryId,
    questionText: row.questionText,
    ...(row.codeSnippet ? { codeSnippet: row.codeSnippet } : {}),
    options: [row.optionA, row.optionB, row.optionC, row.optionD] as [string, string, string, string],
    correctAnswerIndex: row.correctAnswerIndex,
    difficulty: row.difficulty,
    questionType: row.questionType,
    marks: row.marks,
    explanation: row.explanation,
  };
}

function mapAttemptRow(row: typeof attempts.$inferSelect) {
  return {
    id: row.id,
    userId: row.userId,
    userUid: row.userUid,
    studentName: row.studentName,
    studentEmail: row.studentEmail,
    usn: row.usn,
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    totalQuestions: row.totalQuestions,
    correctAnswers: row.correctAnswers,
    wrongAnswers: row.wrongAnswers,
    unansweredQuestions: row.unansweredQuestions,
    totalMarks: row.totalMarks,
    score: row.score,
    percentage: row.percentage,
    timeTakenSeconds: row.timeTakenSeconds,
    durationLimitSeconds: row.durationLimitSeconds,
    autoSubmitted: row.autoSubmitted,
    submittedAt: row.submittedAt.toISOString(),
    performanceMessage: row.performanceMessage,
    reviews: Array.isArray(row.reviewsJson) ? row.reviewsJson : [],
  };
}

/**
 * Lazily seeds the default 4 categories and 40 questions if the categories table is empty.
 * Runs at most once per empty DB state, never eagerly at module import time.
 */
export async function ensureSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }
  seedPromise = (async () => {
    try {
      const existingCats = await db.select({ id: categories.id }).from(categories).limit(1);
      if (existingCats.length > 0) {
        return;
      }

      if (!fs.existsSync(SEED_PATH)) {
        return;
      }

      const raw = JSON.parse(fs.readFileSync(SEED_PATH, 'utf-8')) as {
        categories: SeedCategory[];
        questions: SeedQuestion[];
      };

      for (const c of raw.categories) {
        await db
          .insert(categories)
          .values({
            id: c.id,
            code: c.code,
            name: c.name,
            description: c.description,
            durationMinutes: c.durationMinutes,
            iconKey: c.iconKey,
            isDefault: Boolean(c.isDefault),
          })
          .onConflictDoNothing();
      }

      const existingQs = await db.select({ id: questions.id }).from(questions).limit(1);
      if (existingQs.length === 0) {
        for (const q of raw.questions) {
          await db.insert(questions).values({
            categoryId: q.categoryId,
            questionText: q.questionText,
            codeSnippet: q.codeSnippet ?? null,
            optionA: q.options[0],
            optionB: q.options[1],
            optionC: q.options[2],
            optionD: q.options[3],
            correctAnswerIndex: q.correctAnswerIndex,
            difficulty: q.difficulty,
            questionType: q.questionType,
            marks: q.marks,
            explanation: q.explanation,
          });
        }
      }
    } catch (error) {
      seedPromise = null;
      console.error('Database seed failed:', error);
      throw new Error('Unable to initialize quiz catalog. Please try again later.', {
        cause: error,
      });
    }
  })();

  await seedPromise;
}

export async function listCategories() {
  try {
    await ensureSeeded();
    const rows = await db.select().from(categories).orderBy(categories.createdAt, categories.name);
    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      durationMinutes: r.durationMinutes,
      iconKey: r.iconKey,
      isDefault: r.isDefault,
    }));
  } catch (error) {
    console.error('Failed to list categories:', error);
    throw new Error('Unable to load quiz categories right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function findCategoryById(id: string) {
  try {
    await ensureSeeded();
    const rows = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to find category:', error);
    throw new Error('Unable to load quiz category right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function insertCategory(input: {
  id: string;
  code: string;
  name: string;
  description: string;
  durationMinutes: number;
  iconKey: string;
}) {
  try {
    const rows = await db
      .insert(categories)
      .values({
        id: input.id,
        code: input.code,
        name: input.name,
        description: input.description,
        durationMinutes: input.durationMinutes,
        iconKey: input.iconKey,
        isDefault: false,
      })
      .returning();
    const r = rows[0];
    return {
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      durationMinutes: r.durationMinutes,
      iconKey: r.iconKey,
      isDefault: r.isDefault,
    };
  } catch (error) {
    console.error('Failed to insert category:', error);
    throw new Error('Unable to save category right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function updateCategoryById(
  id: string,
  input: {
    name: string;
    code: string;
    description: string;
    durationMinutes: number;
  },
) {
  try {
    const rows = await db
      .update(categories)
      .set(input)
      .where(eq(categories.id, id))
      .returning();
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      durationMinutes: r.durationMinutes,
      iconKey: r.iconKey,
      isDefault: r.isDefault,
    };
  } catch (error) {
    console.error('Failed to update category:', error);
    throw new Error('Unable to update category right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function deleteCategoryById(id: string) {
  try {
    const deleted = await db.delete(categories).where(eq(categories.id, id)).returning({ id: categories.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Failed to delete category:', error);
    throw new Error('Unable to delete category right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function countQuestionsInCategory(categoryId: string): Promise<number> {
  try {
    const rows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(questions)
      .where(eq(questions.categoryId, categoryId));
    return rows[0]?.count ?? 0;
  } catch (error) {
    console.error('Failed to count questions:', error);
    throw new Error('Unable to inspect category questions right now.', { cause: error });
  }
}

export async function listQuestions(categoryId?: string) {
  try {
    await ensureSeeded();
    const rows = categoryId
      ? await db
          .select()
          .from(questions)
          .where(eq(questions.categoryId, categoryId))
          .orderBy(questions.id)
      : await db.select().from(questions).orderBy(questions.id);
    return rows.map(mapQuestionRow);
  } catch (error) {
    console.error('Failed to list questions:', error);
    throw new Error('Unable to load quiz questions right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function insertQuestion(input: {
  categoryId: string;
  questionText: string;
  codeSnippet?: string;
  options: [string, string, string, string];
  correctAnswerIndex: number;
  difficulty: string;
  questionType: string;
  marks: number;
  explanation: string;
}) {
  try {
    const rows = await db
      .insert(questions)
      .values({
        categoryId: input.categoryId,
        questionText: input.questionText,
        codeSnippet: input.codeSnippet ?? null,
        optionA: input.options[0],
        optionB: input.options[1],
        optionC: input.options[2],
        optionD: input.options[3],
        correctAnswerIndex: input.correctAnswerIndex,
        difficulty: input.difficulty,
        questionType: input.questionType,
        marks: input.marks,
        explanation: input.explanation,
      })
      .returning();
    return mapQuestionRow(rows[0]);
  } catch (error) {
    console.error('Failed to insert question:', error);
    throw new Error('Unable to save question right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function updateQuestionById(
  id: number,
  input: {
    categoryId: string;
    questionText: string;
    codeSnippet?: string;
    options: [string, string, string, string];
    correctAnswerIndex: number;
    difficulty: string;
    questionType: string;
    marks: number;
    explanation: string;
  },
) {
  try {
    const rows = await db
      .update(questions)
      .set({
        categoryId: input.categoryId,
        questionText: input.questionText,
        codeSnippet: input.codeSnippet ?? null,
        optionA: input.options[0],
        optionB: input.options[1],
        optionC: input.options[2],
        optionD: input.options[3],
        correctAnswerIndex: input.correctAnswerIndex,
        difficulty: input.difficulty,
        questionType: input.questionType,
        marks: input.marks,
        explanation: input.explanation,
      })
      .where(eq(questions.id, id))
      .returning();
    return rows[0] ? mapQuestionRow(rows[0]) : null;
  } catch (error) {
    console.error('Failed to update question:', error);
    throw new Error('Unable to update question right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function deleteQuestionById(id: number): Promise<boolean> {
  try {
    const rows = await db.delete(questions).where(eq(questions.id, id)).returning({ id: questions.id });
    return rows.length > 0;
  } catch (error) {
    console.error('Failed to delete question:', error);
    throw new Error('Unable to delete question right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function listAttempts(limitCount = 100) {
  try {
    const rows = await db
      .select()
      .from(attempts)
      .orderBy(desc(attempts.submittedAt))
      .limit(limitCount);
    return rows.map(mapAttemptRow);
  } catch (error) {
    console.error('Failed to list attempts:', error);
    throw new Error('Unable to load quiz attempts right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function listAttemptsForUserUid(uid: string) {
  try {
    const rows = await db
      .select({
        id: attempts.id,
        userId: attempts.userId,
        userUid: attempts.userUid,
        studentName: attempts.studentName,
        studentEmail: attempts.studentEmail,
        usn: attempts.usn,
        categoryId: attempts.categoryId,
        categoryName: attempts.categoryName,
        totalQuestions: attempts.totalQuestions,
        correctAnswers: attempts.correctAnswers,
        wrongAnswers: attempts.wrongAnswers,
        unansweredQuestions: attempts.unansweredQuestions,
        totalMarks: attempts.totalMarks,
        score: attempts.score,
        percentage: attempts.percentage,
        timeTakenSeconds: attempts.timeTakenSeconds,
        durationLimitSeconds: attempts.durationLimitSeconds,
        autoSubmitted: attempts.autoSubmitted,
        performanceMessage: attempts.performanceMessage,
        reviewsJson: attempts.reviewsJson,
        submittedAt: attempts.submittedAt,
      })
      .from(attempts)
      .innerJoin(users, eq(attempts.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(attempts.submittedAt))
      .limit(50);
    return rows.map(mapAttemptRow);
  } catch (error) {
    console.error('Failed to list user attempts:', error);
    throw new Error('Unable to load your quiz history right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function insertAttempt(input: {
  id: string;
  userId: number;
  userUid: string;
  studentName: string;
  studentEmail: string;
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
  performanceMessage: string;
  reviews: unknown[];
}) {
  try {
    const rows = await db
      .insert(attempts)
      .values({
        id: input.id,
        userId: input.userId,
        userUid: input.userUid,
        studentName: input.studentName,
        studentEmail: input.studentEmail,
        usn: input.usn,
        categoryId: input.categoryId,
        categoryName: input.categoryName,
        totalQuestions: input.totalQuestions,
        correctAnswers: input.correctAnswers,
        wrongAnswers: input.wrongAnswers,
        unansweredQuestions: input.unansweredQuestions,
        totalMarks: input.totalMarks,
        score: input.score,
        percentage: input.percentage,
        timeTakenSeconds: input.timeTakenSeconds,
        durationLimitSeconds: input.durationLimitSeconds,
        autoSubmitted: input.autoSubmitted,
        performanceMessage: input.performanceMessage,
        reviewsJson: input.reviews,
      })
      .returning();
    return mapAttemptRow(rows[0]);
  } catch (error) {
    console.error('Failed to save attempt:', error);
    throw new Error('Unable to save your quiz result right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function clearAllAttempts(): Promise<void> {
  try {
    await db.delete(attempts);
  } catch (error) {
    console.error('Failed to clear attempts:', error);
    throw new Error('Unable to clear attempt records right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function listUsersWithStats() {
  try {
    const userRows = await db.select().from(users).orderBy(desc(users.lastLoginAt));
    const statRows = await db
      .select({
        userId: attempts.userId,
        attemptCount: sql<number>`count(*)::int`,
        bestPercentage: sql<number | null>`max(${attempts.percentage})`,
      })
      .from(attempts)
      .groupBy(attempts.userId);

    const statsMap = new Map<number, { attemptCount: number; bestPercentage: number | null }>();
    for (const s of statRows) {
      if (s.userId !== null) {
        statsMap.set(s.userId, {
          attemptCount: s.attemptCount,
          bestPercentage: s.bestPercentage,
        });
      }
    }

    return userRows.map((u) => {
      const stats = statsMap.get(u.id);
      return {
        id: u.id,
        uid: u.uid,
        email: u.email,
        displayName: u.displayName,
        photoUrl: u.photoUrl,
        usn: u.usn,
        role: u.role,
        lastLoginAt: u.lastLoginAt.toISOString(),
        createdAt: u.createdAt.toISOString(),
        attemptCount: stats?.attemptCount ?? 0,
        bestPercentage: stats?.bestPercentage ?? null,
      };
    });
  } catch (error) {
    console.error('Failed to list users with stats:', error);
    throw new Error('Unable to load user directory right now. Please try again later.', {
      cause: error,
    });
  }
}
