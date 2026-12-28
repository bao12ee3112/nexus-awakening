import type { FlashcardItem, SM2Rating } from '../types';
import { getTodayDateString } from './statCalculator';

const RATING_QUALITY: Record<SM2Rating, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

export function addDaysToDateString(baseDate: string, days: number): string {
  const dt = new Date(`${baseDate}T00:00:00`);
  dt.setDate(dt.getDate() + Math.max(0, Math.round(days)));
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface SM2CalculationResult {
  interval: number;
  easeFactor: number;
  repetitions: number;
  nextReviewDate: string;
}

/**
 * Thuật toán lặp lại ngắt quãng SuperMemo-2 (SM-2) chuẩn.
 */
export function computeSM2NextState(
  card: Pick<FlashcardItem, 'easeFactor' | 'interval' | 'repetitions'>,
  rating: SM2Rating,
  todayDate = getTodayDateString()
): SM2CalculationResult {
  const q = RATING_QUALITY[rating];
  const prevEase = typeof card.easeFactor === 'number' && card.easeFactor >= 1.3 ? card.easeFactor : 2.5;
  const prevInterval = typeof card.interval === 'number' && card.interval >= 1 ? card.interval : 1;
  const prevReps = typeof card.repetitions === 'number' && card.repetitions >= 0 ? card.repetitions : 0;

  // Công thức cập nhật ease factor gốc của SM-2
  const nextEaseRaw = prevEase + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  const easeFactor = Math.max(1.3, Math.round(nextEaseRaw * 100) / 100);

  let repetitions: number;
  let interval: number;

  if (q < 3) {
    // Quên sạch -> lặp lại từ đầu
    repetitions = 0;
    interval = 1;
  } else {
    repetitions = prevReps + 1;
    if (repetitions === 1) {
      interval = 1;
    } else if (repetitions === 2) {
      interval = 6;
    } else {
      interval = Math.max(1, Math.round(prevInterval * easeFactor));
    }

    if (rating === 'hard' && repetitions > 2) {
      interval = Math.max(1, Math.round(interval * 0.85));
    } else if (rating === 'easy' && repetitions >= 1) {
      interval = Math.max(2, Math.round(interval * 1.3));
    }
  }

  return {
    interval,
    easeFactor,
    repetitions,
    nextReviewDate: addDaysToDateString(todayDate, interval),
  };
}

export function reviewFlashcardSM2(
  card: FlashcardItem,
  rating: SM2Rating
): FlashcardItem {
  const next = computeSM2NextState(card, rating);
  return {
    ...card,
    ...next,
    intervalDays: next.interval,
    dueDate: next.nextReviewDate,
    lastReviewedAt: new Date().toISOString(),
  };
}

export function previewSM2Intervals(card: FlashcardItem): Record<SM2Rating, string> {
  const format = (days: number) => (days === 1 ? '1 ngày' : `${days} ngày`);
  return {
    again: format(computeSM2NextState(card, 'again').interval),
    hard: format(computeSM2NextState(card, 'hard').interval),
    good: format(computeSM2NextState(card, 'good').interval),
    easy: format(computeSM2NextState(card, 'easy').interval),
  };
}

export function isCardDueToday(card: FlashcardItem, todayDate = getTodayDateString()): boolean {
  const due = card.nextReviewDate || card.dueDate || todayDate;
  return due <= todayDate;
}

export function createNewFlashcard(input: {
  subjectId: string;
  nodeId: string;
  frontMarkdown: string;
  backMarkdown: string;
  source: 'blunder' | 'user' | 'ai';
  sourceQuestionId?: string;
}): FlashcardItem {
  const today = getTodayDateString();
  return {
    id: `fc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    subjectId: input.subjectId,
    nodeId: input.nodeId,
    frontMarkdown: input.frontMarkdown.trim(),
    backMarkdown: input.backMarkdown.trim(),
    source: input.source,
    sourceQuestionId: input.sourceQuestionId,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: today,
    intervalDays: 0,
    dueDate: today,
  };
}
