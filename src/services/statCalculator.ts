import type { CombatStats, CoreStats, HeroProfile, LegacyCombatFlatBonus } from '../types';
import {
  calculateCombatStats3D,
  evaluateDailySpProgress,
  expRequiredForLevel as engineExpReq,
  isGoldenAuraActive,
} from '../utils/progressionEngine';

export const TITLE_LADDER: Array<{
  minLevel: number;
  title: string;
  minMastered?: number;
  minLimitBreak?: number;
}> = [
  { minLevel: 1, title: 'Người Tập Sự' },
  { minLevel: 3, title: 'Học Giả Thức Tỉnh' },
  { minLevel: 6, title: 'Kiến Trúc Sư Tri Thức', minMastered: 3 },
  { minLevel: 10, title: 'Học Giả Tinh Anh', minMastered: 6 },
  { minLevel: 15, title: 'Kẻ Phá Giới Hạn', minLimitBreak: 1 },
  { minLevel: 25, title: 'Chủ Nhân Hệ Thống', minLimitBreak: 3 },
];

export function expRequiredForLevel(level: number): number {
  return engineExpReq(level);
}

export function calculateCombatStats(
  coreStats: CoreStats,
  level: number,
  goldenAuraActive = false,
  legacyCombatBonus?: Partial<LegacyCombatFlatBonus>
): CombatStats {
  return calculateCombatStats3D(coreStats, level, goldenAuraActive, legacyCombatBonus);
}

export function computeDynamicTitle(
  level: number,
  limitBreakCount: number,
  masteredCount: number
): string {
  let title = TITLE_LADDER[0].title;
  for (const tier of TITLE_LADDER) {
    const levelOk = level >= tier.minLevel;
    const masteredOk = tier.minMastered ? masteredCount >= tier.minMastered : true;
    const lbOk = tier.minLimitBreak ? limitBreakCount >= tier.minLimitBreak : true;
    if (levelOk && masteredOk && lbOk) {
      title = tier.title;
    }
  }
  return title;
}

export function calculateDailyProgressPercent(
  profile: HeroProfile,
  archivedSubjectIds: Set<string> = new Set(),
  singleSubjectExamMode = false
): number {
  const res = evaluateDailySpProgress({
    todaySpBySubject: profile.todaySpBySubject || {},
    dailyTargetSp: profile.dailyTargetSp || 100,
    singleSubjectExamMode,
    archivedSubjectIds,
    fallbackTotalSp: profile.todaySp || 0,
  });
  return res.progressPercent;
}

export function checkProfileGoldenAura(profile: HeroProfile): boolean {
  return isGoldenAuraActive(profile.goldenAuraUntil) || profile.limitBreakTriggeredToday;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isYesterday(prevDate: string, todayDate: string): boolean {
  if (!prevDate) return false;
  const prev = new Date(`${prevDate}T00:00:00`);
  const today = new Date(`${todayDate}T00:00:00`);
  const diffDays = Math.round((today.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays === 1;
}
