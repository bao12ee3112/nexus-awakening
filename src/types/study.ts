import type { BloomLevel, BloomQuestion, NodeStatus } from './subject';

export type BlunderTag = 'concept_gap' | 'misread_prompt' | 'careless_error';

export const BLUNDER_TAG_META: Record<
  BlunderTag,
  { label: string; badge: string; color: string; actionHint: string }
> = {
  concept_gap: {
    label: 'Hổng Bản Chất',
    badge: '[Hổng Bản Chất]',
    color: '#EF4444',
    actionHint: 'Quay lại Tầng 1 đọc lại gốc rễ & liên tưởng trước khi luyện thêm.',
  },
  misread_prompt: {
    label: 'Đọc Lỗi Đề',
    badge: '[Đọc Lỗi Đề]',
    color: '#F59E0B',
    actionHint: 'Bật công cụ Bôi đậm từ khóa (Highlighter) và soát kỹ điều kiện đề bài.',
  },
  careless_error: {
    label: 'Sai Nhẩm / Đơ Não',
    badge: '[Sai Nhẩm / Đơ Não]',
    color: '#38BDF8',
    actionHint: 'Rèn mini-drill "Thanh Tẩy Tâm Trí" để tăng phản xạ chính xác.',
  },
};

export interface NodeProgressRecord {
  key: string; // `${subjectId}::${nodeId}`
  subjectId: string;
  nodeId: string;
  status: NodeStatus;
  masteryScore: number; // 0..100
  studyCount: number;
  lastStudiedAt: string;
  nextReviewAt?: string;
}

export interface RabbitHoleNote {
  id: string;
  title: string;
  detail: string;
  subjectId?: string;
  status: 'parked' | 'explored';
  createdAt: string;
  exploredAt?: string;
}

export interface DailyQuest {
  id: string;
  date: string;
  title: string;
  description: string;
  type: 'study_minutes' | 'questions' | 'node_mastery' | 'rabbit_hole_clear' | 'custom';
  target: number;
  progress: number;
  expReward: number;
  completed: boolean;
  claimed: boolean;
}

export interface StudySessionLog {
  id: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  mode: 'pomodoro' | 'flow' | 'manual';
  expEarned: number;
}

export interface BlunderRecord {
  id: string;
  subjectId: string;
  nodeId: string;
  questionId: string;
  promptMarkdown?: string;
  correctAnswer?: string;
  explanationMarkdown?: string;
  bloomLevel: BloomLevel;
  tag: BlunderTag;
  userAnswer: string;
  timeTakenSeconds: number;
  expectedSeconds: number;
  createdAt: string;
}

export interface QuizAttemptRecord {
  id: string;
  subjectId: string;
  nodeId?: string;
  totalQuestions: number;
  correctCount: number;
  accuracyPercent: number;
  durationSeconds: number;
  bloomBreakdown: Record<number, { correct: number; total: number }>;
  blunderCounts: Record<BlunderTag, number>;
  spEarned: number;
  expEarned: number;
  createdAt: string;
}

export interface GeneratedQuestionRecord extends BloomQuestion {
  subjectId: string;
  createdAt: string;
}

export interface FeynmanRecord {
  id: string;
  subjectId: string;
  nodeId: string;
  explanation: string;
  score: number;
  understoodWell: string[];
  gapsOrJargon: string[];
  followUpQuestions: string[];
  feedback?: string;
  modeUsed?: 'gemini' | 'demo';
  createdAt: string;
}

export type SM2Rating = 'again' | 'hard' | 'good' | 'easy';

export interface FlashcardItem {
  id: string;
  subjectId: string;
  nodeId: string;
  frontMarkdown: string;
  backMarkdown: string;
  source: 'blunder' | 'user' | 'ai';
  sourceQuestionId?: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string; // YYYY-MM-DD
  lastReviewedAt?: string;
  // Backward-compatible optional aliases for older v1 backups
  intervalDays?: number;
  dueDate?: string;
}

export interface BossDefeatRecord {
  id: string;
  subjectId: string;
  bossId: string;
  clearTimeSeconds: number;
  damageTaken: number;
  lootEarned: string[];
  defeatedAt: string;
}

export interface DailyActivityLog {
  date: string; // YYYY-MM-DD
  totalSp: number;
  expEarned: number;
  minutesStudied: number;
  questionsDone: number;
  limitBreak: boolean;
  spBySubject: Record<string, number>;
}

export interface AiDiagnosisReport {
  id: string;
  createdAt: string;
  modeUsed: 'gemini' | 'demo';
  overallSummary: string;
  strengths: string[];
  criticalWeaknesses: string[];
  antiBlunderStrategy: string[];
  weeklyPlan: Array<{
    day: string;
    focus: string;
    action: string;
  }>;
}
