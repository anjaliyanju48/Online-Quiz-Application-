import type { DifficultyLevel, QuestionType } from '../types/quiz';

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationReadable(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${secs}s`;
}

export function optionLetter(index: number): string {
  return ['A', 'B', 'C', 'D'][index] ?? String(index + 1);
}

export function formatDifficultyLabel(difficulty: DifficultyLevel | string): string {
  switch (difficulty) {
    case 'EASY':
      return 'Easy';
    case 'HARD':
      return 'Hard';
    default:
      return 'Medium';
  }
}

export function formatQuestionTypeLabel(questionType: QuestionType | string): string {
  switch (questionType) {
    case 'CODE_OUTPUT':
      return 'Code Output';
    case 'CONCEPTUAL':
      return 'Conceptual';
    default:
      return 'Multiple Choice';
  }
}

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
