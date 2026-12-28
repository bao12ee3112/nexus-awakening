export const DAILY_TARGET_SP_OPTIONS = [80, 100, 150] as const;
export type DailyTargetSpOption = (typeof DAILY_TARGET_SP_OPTIONS)[number];

export const DEFAULT_DAILY_TARGET_SP: DailyTargetSpOption = 100;
export const LIMIT_BREAK_MULTIPLIER = 1.6;

export const SP_REWARDS = {
  pomodoro25: 30,
  flowPer10Min: 10,
  bloom12: 3,
  bloomWrongTagged: 1,
  bloom34: 6,
  bloom56: 12,
  ortho3dLab: 20,
  feynmanPass75: 25,
  feynmanEffort: 8,
  mindPurge: 15,
  mindPurgeDailyCap: 2,
  flashcardBatch10: 10,
  flashcardDailySpCap: 30,
  nodeLearning: 5,
  nodeMastered: 15,
} as const;

export const ANTI_IMBALANCE = {
  subjectCapRatio: 0.7,
  decayFogDays: 3,
  decayFogExpMultiplier: 1.25,
  twoSubjectsMinSp: 25,
  twoSubjectsExpBonus: 1.15,
  threePlusSubjectsMinSp: 20,
  threePlusSubjectsExpBonus: 1.25,
} as const;

export const BLOOM_MULTIPLIERS = {
  low: 1.0, // Bloom 1-2
  mid: 1.35, // Bloom 3-4
  high: 1.8, // Bloom 5-6
} as const;

export const ANTI_BLUNDER_MULTIPLIERS = {
  clean: 1.3, // Độ chính xác >= 90% / không lỗi sai ngu
  normal: 1.0, // Trung bình
  sloppy: 0.75, // Tỷ lệ lỗi đọc đề/sai nhẩm cao
} as const;

export const STREAK_STEP = 0.03;
export const STREAK_MAX_BONUS = 0.3;

export const LIMIT_BREAK_REWARDS = {
  bonusExp: 250,
  expMultiplier: 2.0,
  baseDungeonMinutes: 15,
  bonusDungeonMinutes: 5,
  maxDungeonMinutes: 20,
  goldenAuraBonus: 0.15,
  goldenAuraHours: 24,
  skillEvolutionPoints: 1,
} as const;

export const RADAR_MIN = 10;
export const RADAR_MAX = 100;
export const EMA_ALPHA = 0.25;
