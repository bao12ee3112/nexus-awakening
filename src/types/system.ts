import type { HeroProfile } from './learner';
import type { LegacyRelic, RealGradeEntry, SubjectGradeMeta } from './reality';
import type { SubjectDefinition } from './subject';
import type {
  AiDiagnosisReport,
  BlunderRecord,
  BossDefeatRecord,
  DailyActivityLog,
  DailyQuest,
  FeynmanRecord,
  FlashcardItem,
  GeneratedQuestionRecord,
  NodeProgressRecord,
  QuizAttemptRecord,
  RabbitHoleNote,
  StudySessionLog,
} from './study';

export type AppRoute = 'hub' | 'subject' | 'status' | 'reality' | 'dungeon' | 'settings';

export type SubjectTierTab = 'knowledge' | 'bloom' | 'feynman' | 'flashcards';

export interface AppSettings {
  id: 'app-settings';
  geminiApiKey: string;
  geminiModel: string;
  aiMode: 'auto' | 'demo';
  dailyTargetSp: 80 | 100 | 150;
  singleSubjectExamMode: boolean;
  dailyDungeonLimitMinutes: number;
  devPreview3D: boolean;
  soundEnabled: boolean;
  defaultPomodoroMinutes: number;
  autoFocusMode: boolean;
}

export type NotificationVariant =
  | 'info'
  | 'level_up'
  | 'limit_break'
  | 'warning'
  | 'quest';

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  variant: NotificationVariant;
  durationMs?: number;
  createdAt: number;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: 'NEXUS_AWAKENING';
  data: {
    heroProfile: HeroProfile[];
    settings: AppSettings[];
    nodeProgress: NodeProgressRecord[];
    customSubjects: SubjectDefinition[];
    rabbitHoles: RabbitHoleNote[];
    dailyQuests: DailyQuest[];
    studySessions: StudySessionLog[];
    blunderLogs: BlunderRecord[];
    feynmanLogs: FeynmanRecord[];
    flashcards: FlashcardItem[];
    bossRecords: BossDefeatRecord[];
    quizAttempts?: QuizAttemptRecord[];
    generatedQuestions?: GeneratedQuestionRecord[];
    dailyActivityLogs?: DailyActivityLog[];
    aiDiagnosisLogs?: AiDiagnosisReport[];
    realGradeEntries?: RealGradeEntry[];
    legacyRelics?: LegacyRelic[];
    subjectGradeMeta?: SubjectGradeMeta[];
  };
}
