import type { CoreStats } from './learner';

export type SemesterCode = 'HK1' | 'HK2';

export type AssessmentType =
  | 'lab'
  | 'midterm'
  | 'project'
  | 'final_exam'
  | 'overall';

export type RealGradeRank = 'NONE' | 'B' | 'B+' | 'A' | 'A+' | 'S';

export type LetterGrade = 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D+' | 'D' | 'F';

export interface AwardedPerks {
  sealShards: number;
  raidBossTickets: number;
  skillEvolutionPoints: number;
  glorySeals: number;
  weaponGlowUpgrade: boolean;
  badges: string[];
}

/**
 * Bản ghi điểm thật ngoài đời, khóa duy nhất: `${semester}::${subjectId}::${assessmentType}`
 * Đảm bảo Idempotent & Delta Payout (chỉ trao phần chênh lệch khi nâng điểm).
 */
export interface RealGradeEntry {
  /** Unique key: `${semester}::${subjectId}::${assessmentType}` */
  id: string;
  semester: SemesterCode;
  subjectId: string;
  assessmentType: AssessmentType;
  /** Điểm thang 10 (cho phép số thập phân, 0–10) */
  score10: number;
  rank: RealGradeRank;
  /** High-water mark các phần thưởng đã trao để chống cộng trùng */
  awardedExp: number;
  awardedLegacyStats: number;
  awardedPerks: AwardedPerks;
  updatedAt: string;
}

/**
 * Thông tin tín chỉ & tùy chỉnh quy đổi MyBK (điểm chữ / hệ 4 thủ công) cho từng môn.
 */
export interface SubjectGradeMeta {
  /** Unique key: `${semester}::${subjectId}` */
  id: string;
  semester: SemesterCode;
  subjectId: string;
  credits: number;
  manualOverrideEnabled: boolean;
  manualLetter?: LetterGrade;
  manualGpa4?: number;
  updatedAt: string;
}

export interface LegacyCombatFlatBonus {
  hp: number;
  mp: number;
  atk: number;
  matk: number;
  def: number;
}

/**
 * Thánh Vật Di Sản (HK1 cố định & HK1 tự thêm mới).
 */
export interface LegacyRelic {
  id: string;
  semester: 'HK1';
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  defaultCredits: number;
  relicName: string;
  relicDescription: string;
  /** 2 trục chỉ số Radar chính nhận Legacy Stat (trần +15/trục) */
  primaryStats: [keyof CoreStats, keyof CoreStats];
  /** Bonus phẳng khi mở khóa Thánh Vật (tách riêng EMA) */
  unlockFlatStats: Partial<CoreStats>;
  unlockCombatBonus?: Partial<LegacyCombatFlatBonus>;
  accentColor: string;
  unlocked: boolean;
  unlockedAt?: string;
  isCustom?: boolean;
}

export interface RealLifeBadgeInfo {
  id: string;
  name: string;
  description: string;
  color: string;
  bonusText: string;
  unlockedAt: string;
}

export interface RealityHonorEvent {
  id: string;
  subjectName: string;
  subjectCode: string;
  semester: SemesterCode;
  assessmentLabel: string;
  score10: number;
  letterGrade: LetterGrade;
  gpa4: number;
  rank: RealGradeRank;
  expDelta: number;
  legacyStatDelta: number;
  sealShardsDelta: number;
  raidTicketsDelta: number;
  skillEvoDelta: number;
  glorySealsDelta: number;
  unlockedRelicName?: string;
  newlyUnlockedBadges: string[];
  weaponGlowUnlocked: boolean;
  leveledUp: boolean;
  oldLevel: number;
  newLevel: number;
}
