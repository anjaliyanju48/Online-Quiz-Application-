import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  photoUrl: text('photo_url'),
  usn: text('usn'),
  role: text('role').notNull().default('STUDENT'),
  lastLoginAt: timestamp('last_login_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(10),
  iconKey: text('icon_key').notNull().default('book'),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const questions = pgTable('questions', {
  id: serial('id').primaryKey(),
  categoryId: text('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'cascade' }),
  questionText: text('question_text').notNull(),
  codeSnippet: text('code_snippet'),
  optionA: text('option_a').notNull(),
  optionB: text('option_b').notNull(),
  optionC: text('option_c').notNull(),
  optionD: text('option_d').notNull(),
  correctAnswerIndex: integer('correct_answer_index').notNull(),
  difficulty: text('difficulty').notNull().default('MEDIUM'),
  questionType: text('question_type').notNull().default('MULTIPLE_CHOICE'),
  marks: integer('marks').notNull().default(1),
  explanation: text('explanation').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const attempts = pgTable('attempts', {
  id: text('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  userUid: text('user_uid'),
  studentName: text('student_name').notNull(),
  studentEmail: text('student_email'),
  usn: text('usn').notNull(),
  categoryId: text('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'cascade' }),
  categoryName: text('category_name').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  correctAnswers: integer('correct_answers').notNull(),
  wrongAnswers: integer('wrong_answers').notNull(),
  unansweredQuestions: integer('unanswered_questions').notNull(),
  totalMarks: integer('total_marks').notNull(),
  score: integer('score').notNull(),
  percentage: doublePrecision('percentage').notNull(),
  timeTakenSeconds: integer('time_taken_seconds').notNull(),
  durationLimitSeconds: integer('duration_limit_seconds').notNull(),
  autoSubmitted: boolean('auto_submitted').notNull().default(false),
  performanceMessage: text('performance_message').notNull(),
  reviewsJson: jsonb('reviews_json').$type<unknown[]>().notNull(),
  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  attempts: many(attempts),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  questions: many(questions),
  attempts: many(attempts),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  category: one(categories, {
    fields: [questions.categoryId],
    references: [categories.id],
  }),
}));

export const attemptsRelations = relations(attempts, ({ one }) => ({
  user: one(users, {
    fields: [attempts.userId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [attempts.categoryId],
    references: [categories.id],
  }),
}));
