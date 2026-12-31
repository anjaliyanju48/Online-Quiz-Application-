import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  clearAllAttempts,
  countQuestionsInCategory,
  deleteCategoryById,
  deleteQuestionById,
  findCategoryById,
  insertAttempt,
  insertCategory,
  insertQuestion,
  listAttempts,
  listAttemptsForUserUid,
  listCategories,
  listQuestions,
  listUsersWithStats,
  updateCategoryById,
  updateQuestionById,
} from './src/db/quiz.ts';
import { getOrCreateUser, updateUserProfile } from './src/db/users.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const JAVA_BACKEND_DIR = path.join(__dirname, 'java-backend');

function slugifyCategoryId(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getJavaConceptMeta(relativePath: string): { conceptTag: string; description: string; language: string } {
  if (relativePath.endsWith('QuizCategory.java')) {
    return { conceptTag: 'Enum', language: 'java', description: 'Represents quiz categories with display name, code, description, and default duration.' };
  }
  if (relativePath.endsWith('DifficultyLevel.java')) {
    return { conceptTag: 'Enum', language: 'java', description: 'Defines EASY, MEDIUM, and HARD levels with labels and weight multipliers.' };
  }
  if (relativePath.endsWith('QuestionType.java')) {
    return { conceptTag: 'Enum', language: 'java', description: 'Categorizes questions into MULTIPLE_CHOICE, CODE_OUTPUT, and CONCEPTUAL.' };
  }
  if (relativePath.endsWith('Question.java')) {
    return { conceptTag: 'Wrapper Classes', language: 'java', description: 'Models a single MCQ using Integer, Boolean, and Java Enums with input validation.' };
  }
  if (relativePath.endsWith('QuizSession.java')) {
    return { conceptTag: 'Wrapper Classes & Concurrency', language: 'java', description: 'Tracks live student state with ConcurrentHashMap<Integer, Integer>, Integer, Double, and Boolean.' };
  }
  if (relativePath.endsWith('QuizResult.java')) {
    return { conceptTag: 'Wrapper Classes', language: 'java', description: 'Stores evaluated scores, percentages, and flags using Integer, Double, and Boolean.' };
  }
  if (relativePath.endsWith('QuizTimerManager.java')) {
    return { conceptTag: 'Timer & TimerTask', language: 'java', description: 'Implements the 10-minute countdown timer and automatic quiz submission on expiry.' };
  }
  if (relativePath.endsWith('QuizSessionThread.java')) {
    return { conceptTag: 'Java Thread', language: 'java', description: 'Extends Thread to manage each independent quiz session lifecycle concurrently.' };
  }
  if (relativePath.endsWith('QuizEvaluatorTask.java')) {
    return { conceptTag: 'Runnable Thread', language: 'java', description: 'Evaluates submitted answers asynchronously on a worker thread using wrapper classes.' };
  }
  if (relativePath.endsWith('DatabaseConfig.java')) {
    return { conceptTag: 'JDBC & MySQL', language: 'java', description: 'Configures MySQL JDBC connections using environment variables with graceful fallback.' };
  }
  if (relativePath.endsWith('QuizRepository.java')) {
    return { conceptTag: 'JDBC & DAO', language: 'java', description: 'Performs CRUD operations with PreparedStatement and falls back to pre-seeded memory storage.' };
  }
  if (relativePath.endsWith('QuizHttpServer.java')) {
    return { conceptTag: 'HTTP Server', language: 'java', description: 'Built-in JDK HttpServer exposing REST API endpoints for categories, questions, and quiz submission.' };
  }
  if (relativePath.endsWith('Main.java')) {
    return { conceptTag: 'Entry Point', language: 'java', description: 'Launches the Java quiz HTTP server and demonstrates Threads, Timers, Enums, and Wrapper Classes.' };
  }
  if (relativePath.endsWith('.sql')) {
    return { conceptTag: 'MySQL Schema', language: 'sql', description: 'Relational MySQL schema and seed statements for categories, questions, and quiz attempts.' };
  }
  return { conceptTag: 'Setup Guide', language: 'markdown', description: 'Step-by-step instructions to compile and run the Java project in VS Code, IntelliJ, or terminal.' };
}

function collectFiles(baseDir: string, currentDir: string, results: Array<Record<string, string>>): void {
  if (!fs.existsSync(currentDir)) return;
  const entries = fs.readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(baseDir, fullPath, results);
    } else if (/\.(java|sql|md)$/i.test(entry.name)) {
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      const meta = getJavaConceptMeta(relPath);
      const folder = path.dirname(relPath) === '.' ? 'root' : path.dirname(relPath);
      results.push({
        path: relPath,
        name: entry.name,
        folder,
        language: meta.language,
        conceptTag: meta.conceptTag,
        description: meta.description,
        content: fs.readFileSync(fullPath, 'utf-8'),
      });
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Authenticated User Profile & Sync Routes
  app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const userRecord = await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? '',
        displayName: decoded.name ?? (req.body?.displayName ? String(req.body.displayName) : ''),
        photoUrl: decoded.picture ?? null,
      });
      const myAttempts = await listAttemptsForUserUid(decoded.uid);
      const bestPercentage = myAttempts.length
        ? Math.max(...myAttempts.map((a) => a.percentage))
        : null;

      res.json({
        user: {
          id: userRecord.id,
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName,
          photoUrl: userRecord.photoUrl,
          usn: userRecord.usn,
          role: userRecord.role,
          lastLoginAt: userRecord.lastLoginAt.toISOString(),
          createdAt: userRecord.createdAt.toISOString(),
          attemptCount: myAttempts.length,
          bestPercentage,
        },
        attempts: myAttempts,
      });
    } catch (error) {
      console.error('Failed to sync authenticated user:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to sync account.' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const userRecord = await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? '',
        displayName: decoded.name ?? '',
        photoUrl: decoded.picture ?? null,
      });
      const myAttempts = await listAttemptsForUserUid(decoded.uid);
      const bestPercentage = myAttempts.length
        ? Math.max(...myAttempts.map((a) => a.percentage))
        : null;

      res.json({
        user: {
          id: userRecord.id,
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName,
          photoUrl: userRecord.photoUrl,
          usn: userRecord.usn,
          role: userRecord.role,
          lastLoginAt: userRecord.lastLoginAt.toISOString(),
          createdAt: userRecord.createdAt.toISOString(),
          attemptCount: myAttempts.length,
          bestPercentage,
        },
        attempts: myAttempts,
      });
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load account details.' });
    }
  });

  app.put('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? '',
        displayName: decoded.name ?? '',
        photoUrl: decoded.picture ?? null,
      });

      const displayName = req.body?.displayName !== undefined ? String(req.body.displayName).trim() : undefined;
      const usn = req.body?.usn !== undefined ? String(req.body.usn).trim().toUpperCase() : undefined;

      if (displayName !== undefined && displayName.length < 2) {
        res.status(400).json({ error: 'Display name must be at least 2 characters.' });
        return;
      }
      if (usn !== undefined && usn.length > 0 && !/^[A-Z0-9-]{3,32}$/.test(usn)) {
        res.status(400).json({ error: 'USN / Student ID may only contain letters, numbers, and hyphens.' });
        return;
      }

      const updated = await updateUserProfile({ uid: decoded.uid, displayName, usn });
      if (!updated) {
        res.status(404).json({ error: 'User profile not found.' });
        return;
      }

      res.json({
        id: updated.id,
        uid: updated.uid,
        email: updated.email,
        displayName: updated.displayName,
        photoUrl: updated.photoUrl,
        usn: updated.usn,
        role: updated.role,
        lastLoginAt: updated.lastLoginAt.toISOString(),
        createdAt: updated.createdAt.toISOString(),
      });
    } catch (error) {
      console.error('Failed to update user profile:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to update profile.' });
    }
  });

  // Registered Users Directory (Protected)
  app.get('/api/users', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const directory = await listUsersWithStats();
      res.json(directory);
    } catch (error) {
      console.error('Failed to fetch users directory:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load users.' });
    }
  });

  // Categories API (Public Read, Protected Write)
  app.get('/api/categories', async (_req, res) => {
    try {
      const items = await listCategories();
      res.json(items);
    } catch (error) {
      console.error('GET /api/categories failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load categories.' });
    }
  });

  app.post('/api/categories', requireAuth, async (req: AuthRequest, res) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const code = String(req.body?.code ?? '').trim().toUpperCase().slice(0, 6);
      const description = String(req.body?.description ?? '').trim();
      const durationMinutes = Number(req.body?.durationMinutes ?? 10);
      const iconKey = String(req.body?.iconKey ?? 'book').trim();

      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Category name must be at least 2 characters.' });
        return;
      }
      if (!Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 120) {
        res.status(400).json({ error: 'Duration must be between 1 and 120 minutes.' });
        return;
      }

      const id = slugifyCategoryId(name);
      if (!id) {
        res.status(400).json({ error: 'Category name must contain letters or numbers.' });
        return;
      }
      const existing = await findCategoryById(id);
      if (existing) {
        res.status(409).json({ error: 'A category with that name already exists.' });
        return;
      }

      const created = await insertCategory({
        id,
        code: code || id.slice(0, 4),
        name,
        description: description || `Timed quiz questions covering ${name}.`,
        durationMinutes: Math.round(durationMinutes),
        iconKey,
      });
      res.status(201).json(created);
    } catch (error) {
      console.error('POST /api/categories failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to create category.' });
    }
  });

  app.put('/api/categories/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const existing = await findCategoryById(req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }
      const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
      const code = req.body?.code !== undefined ? String(req.body.code).trim().toUpperCase().slice(0, 6) : existing.code;
      const description = req.body?.description !== undefined ? String(req.body.description).trim() : existing.description;
      const durationMinutes = req.body?.durationMinutes !== undefined ? Number(req.body.durationMinutes) : existing.durationMinutes;

      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Category name must be at least 2 characters.' });
        return;
      }
      if (!Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 120) {
        res.status(400).json({ error: 'Duration must be between 1 and 120 minutes.' });
        return;
      }

      const updated = await updateCategoryById(req.params.id, {
        name,
        code: code || existing.code,
        description: description || existing.description,
        durationMinutes: Math.round(durationMinutes),
      });
      res.json(updated);
    } catch (error) {
      console.error('PUT /api/categories/:id failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to update category.' });
    }
  });

  app.delete('/api/categories/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const existing = await findCategoryById(req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }
      const removeQuestions = req.query.cascade === 'true';
      const linkedCount = await countQuestionsInCategory(req.params.id);
      if (linkedCount > 0 && !removeQuestions) {
        res.status(409).json({
          error: `This category contains ${linkedCount} question(s). Confirm deletion to remove them as well.`,
        });
        return;
      }
      await deleteCategoryById(req.params.id);
      res.json({ deleted: true, removedQuestions: removeQuestions ? linkedCount : 0 });
    } catch (error) {
      console.error('DELETE /api/categories/:id failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to delete category.' });
    }
  });

  // Questions API (Public Read, Protected Write)
  app.get('/api/questions', async (req, res) => {
    try {
      const categoryId = typeof req.query.categoryId === 'string' && req.query.categoryId.trim()
        ? req.query.categoryId.trim()
        : undefined;
      const items = await listQuestions(categoryId);
      res.json(items);
    } catch (error) {
      console.error('GET /api/questions failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load questions.' });
    }
  });

  app.post('/api/questions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const categoryId = String(req.body?.categoryId ?? '').trim();
      const questionText = String(req.body?.questionText ?? '').trim();
      const codeSnippet = req.body?.codeSnippet ? String(req.body.codeSnippet).trim() : undefined;
      const rawOptions = Array.isArray(req.body?.options) ? req.body.options.map((o: unknown) => String(o ?? '').trim()) : [];
      const correctAnswerIndex = Number(req.body?.correctAnswerIndex);
      const difficulty = String(req.body?.difficulty ?? 'MEDIUM').toUpperCase();
      const questionType = String(req.body?.questionType ?? 'MULTIPLE_CHOICE').toUpperCase();
      const marks = Math.max(1, Math.min(10, Math.round(Number(req.body?.marks ?? 1))));
      const explanation = String(req.body?.explanation ?? '').trim();

      const cat = await findCategoryById(categoryId);
      if (!cat) {
        res.status(400).json({ error: 'Select a valid quiz category.' });
        return;
      }
      if (questionText.length < 5) {
        res.status(400).json({ error: 'Question text must be at least 5 characters.' });
        return;
      }
      if (rawOptions.length !== 4 || rawOptions.some((o: string) => o.length === 0)) {
        res.status(400).json({ error: 'Provide all four non-empty answer options.' });
        return;
      }
      if (!Number.isInteger(correctAnswerIndex) || correctAnswerIndex < 0 || correctAnswerIndex > 3) {
        res.status(400).json({ error: 'Correct answer must be between Option A and Option D.' });
        return;
      }

      const created = await insertQuestion({
        categoryId,
        questionText,
        codeSnippet,
        options: [rawOptions[0], rawOptions[1], rawOptions[2], rawOptions[3]],
        correctAnswerIndex,
        difficulty: ['EASY', 'MEDIUM', 'HARD'].includes(difficulty) ? difficulty : 'MEDIUM',
        questionType: ['MULTIPLE_CHOICE', 'CODE_OUTPUT', 'CONCEPTUAL'].includes(questionType)
          ? questionType
          : 'MULTIPLE_CHOICE',
        marks,
        explanation: explanation || 'Correct option verified by the quiz administrator.',
      });
      res.status(201).json(created);
    } catch (error) {
      console.error('POST /api/questions failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to save question.' });
    }
  });

  app.put('/api/questions/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid question ID.' });
        return;
      }
      const categoryId = String(req.body?.categoryId ?? '').trim();
      const questionText = String(req.body?.questionText ?? '').trim();
      const codeSnippet = req.body?.codeSnippet ? String(req.body.codeSnippet).trim() : undefined;
      const rawOptions = Array.isArray(req.body?.options) ? req.body.options.map((o: unknown) => String(o ?? '').trim()) : [];
      const correctAnswerIndex = Number(req.body?.correctAnswerIndex);
      const difficulty = String(req.body?.difficulty ?? 'MEDIUM').toUpperCase();
      const questionType = String(req.body?.questionType ?? 'MULTIPLE_CHOICE').toUpperCase();
      const marks = Math.max(1, Math.min(10, Math.round(Number(req.body?.marks ?? 1))));
      const explanation = String(req.body?.explanation ?? '').trim();

      const cat = await findCategoryById(categoryId);
      if (!cat) {
        res.status(400).json({ error: 'Select a valid quiz category.' });
        return;
      }
      if (questionText.length < 5) {
        res.status(400).json({ error: 'Question text must be at least 5 characters.' });
        return;
      }
      if (rawOptions.length !== 4 || rawOptions.some((o: string) => o.length === 0)) {
        res.status(400).json({ error: 'Provide all four non-empty answer options.' });
        return;
      }
      if (!Number.isInteger(correctAnswerIndex) || correctAnswerIndex < 0 || correctAnswerIndex > 3) {
        res.status(400).json({ error: 'Correct answer must be between Option A and Option D.' });
        return;
      }

      const updated = await updateQuestionById(id, {
        categoryId,
        questionText,
        codeSnippet,
        options: [rawOptions[0], rawOptions[1], rawOptions[2], rawOptions[3]],
        correctAnswerIndex,
        difficulty: ['EASY', 'MEDIUM', 'HARD'].includes(difficulty) ? difficulty : 'MEDIUM',
        questionType: ['MULTIPLE_CHOICE', 'CODE_OUTPUT', 'CONCEPTUAL'].includes(questionType)
          ? questionType
          : 'MULTIPLE_CHOICE',
        marks,
        explanation: explanation || 'Correct option verified by the quiz administrator.',
      });
      if (!updated) {
        res.status(404).json({ error: 'Question not found.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('PUT /api/questions/:id failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to update question.' });
    }
  });

  app.delete('/api/questions/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid question ID.' });
        return;
      }
      const deleted = await deleteQuestionById(id);
      if (!deleted) {
        res.status(404).json({ error: 'Question not found.' });
        return;
      }
      res.json({ deleted: true });
    } catch (error) {
      console.error('DELETE /api/questions/:id failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to delete question.' });
    }
  });

  // Attempts API (Protected & linked to Firebase User in PostgreSQL)
  app.get('/api/attempts', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const items = await listAttempts(100);
      res.json(items);
    } catch (error) {
      console.error('GET /api/attempts failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load attempts.' });
    }
  });

  app.post('/api/attempts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const studentName = String(req.body?.studentName ?? '').trim();
      const usn = String(req.body?.usn ?? '').trim().toUpperCase();
      const categoryId = String(req.body?.categoryId ?? '').trim();
      const rawAnswers = (req.body?.answers && typeof req.body.answers === 'object')
        ? (req.body.answers as Record<string, number | null>)
        : {};
      const timeTakenSeconds = Math.max(0, Math.round(Number(req.body?.timeTakenSeconds ?? 0)));
      const durationLimitSeconds = Math.max(60, Math.round(Number(req.body?.durationLimitSeconds ?? 600)));
      const autoSubmitted = Boolean(req.body?.autoSubmitted);

      if (!studentName || !usn) {
        res.status(400).json({ error: 'Student name and USN are required.' });
        return;
      }

      const category = await findCategoryById(categoryId);
      const categoryQuestions = await listQuestions(categoryId);
      if (!category || categoryQuestions.length === 0) {
        res.status(400).json({ error: 'Selected category has no available questions.' });
        return;
      }

      // Ensure authenticated user exists in PostgreSQL and save latest USN/name if missing
      const userRecord = await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? '',
        displayName: decoded.name || studentName,
        photoUrl: decoded.picture ?? null,
      });
      await updateUserProfile({
        uid: decoded.uid,
        displayName: userRecord.displayName || studentName,
        usn,
      });

      let correctAnswers = 0;
      let wrongAnswers = 0;
      let unansweredQuestions = 0;
      let totalMarks = 0;
      let score = 0;

      const reviews = categoryQuestions.map((q) => {
        totalMarks += q.marks;
        const rawVal = rawAnswers[String(q.id)];
        const selectedAnswerIndex =
          typeof rawVal === 'number' && Number.isInteger(rawVal) && rawVal >= 0 && rawVal <= 3
            ? rawVal
            : null;

        let isCorrect = false;
        let earnedMarks = 0;

        if (selectedAnswerIndex === null) {
          unansweredQuestions += 1;
        } else if (selectedAnswerIndex === q.correctAnswerIndex) {
          correctAnswers += 1;
          isCorrect = true;
          earnedMarks = q.marks;
          score += q.marks;
        } else {
          wrongAnswers += 1;
        }

        return {
          questionId: q.id,
          questionText: q.questionText,
          ...(q.codeSnippet ? { codeSnippet: q.codeSnippet } : {}),
          options: q.options,
          correctAnswerIndex: q.correctAnswerIndex,
          selectedAnswerIndex,
          isCorrect,
          marks: q.marks,
          earnedMarks,
          explanation: q.explanation,
          difficulty: q.difficulty,
          questionType: q.questionType,
        };
      });

      const percentage = totalMarks > 0 ? Number(((score / totalMarks) * 100).toFixed(2)) : 0;
      let performanceMessage = 'Keep practicing. Review the explanations below and try again.';
      if (percentage >= 90) {
        performanceMessage = 'Outstanding mastery. You demonstrated strong command of this subject.';
      } else if (percentage >= 75) {
        performanceMessage = 'Strong performance. You have a solid grasp of the core concepts.';
      } else if (percentage >= 50) {
        performanceMessage = 'Good effort. A quick revision of missed topics will lift your score further.';
      }

      const saved = await insertAttempt({
        id: `ATT-${Date.now()}`,
        userId: userRecord.id,
        userUid: decoded.uid,
        studentName,
        studentEmail: decoded.email ?? '',
        usn,
        categoryId,
        categoryName: category.name,
        totalQuestions: categoryQuestions.length,
        correctAnswers,
        wrongAnswers,
        unansweredQuestions,
        totalMarks,
        score,
        percentage,
        timeTakenSeconds: Math.min(durationLimitSeconds, timeTakenSeconds),
        durationLimitSeconds,
        autoSubmitted,
        performanceMessage,
        reviews,
      });

      res.status(201).json(saved);
    } catch (error) {
      console.error('POST /api/attempts failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to evaluate quiz.' });
    }
  });

  app.delete('/api/attempts', requireAuth, async (_req: AuthRequest, res) => {
    try {
      await clearAllAttempts();
      res.json({ cleared: true });
    } catch (error) {
      console.error('DELETE /api/attempts failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to clear attempts.' });
    }
  });

  // Expose actual Java backend source code for the built-in Java Lab explorer
  app.get('/api/java-files', (_req, res) => {
    const files: Array<Record<string, string>> = [];
    collectFiles(JAVA_BACKEND_DIR, JAVA_BACKEND_DIR, files);
    res.json(files);
  });

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Online Quiz Application listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
