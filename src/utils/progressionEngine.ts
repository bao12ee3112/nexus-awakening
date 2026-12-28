import {
  ANTI_BLUNDER_MULTIPLIERS,
  ANTI_IMBALANCE,
  BLOOM_MULTIPLIERS,
  EMA_ALPHA,
  LIMIT_BREAK_MULTIPLIER,
  LIMIT_BREAK_REWARDS,
  RADAR_MAX,
  RADAR_MIN,
  STREAK_MAX_BONUS,
  STREAK_STEP,
} from '../config/gameBalance';
import { LEGACY_STAT_AXIS_CAP } from '../config/realLifeRewards';
import type { CombatStats, CoreStats, LegacyCombatFlatBonus } from '../types';

export function getLimitBreakSp(dailyTargetSp: number): number {
  return Math.round(Math.max(1, dailyTargetSp) * LIMIT_BREAK_MULTIPLIER);
}

/**
 * EXP_req(L) = floor(120 * L^1.45 + 80)
 */
export function expRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor(120 * Math.pow(safeLevel, 1.45) + 80);
}

/**
 * M_streak = 1 + min(streak * 0.03, 0.30)
 */
export function getStreakMultiplier(streakDays: number): number {
  const safe = Math.max(0, Math.floor(streakDays));
  return Number((1 + Math.min(safe * STREAK_STEP, STREAK_MAX_BONUS)).toFixed(2));
}

export function getBloomMultiplier(bloomLevel: number): number {
  if (bloomLevel >= 5) return BLOOM_MULTIPLIERS.high;
  if (bloomLevel >= 3) return BLOOM_MULTIPLIERS.mid;
  return BLOOM_MULTIPLIERS.low;
}

export function getAntiBlunderMultiplier(
  accuracyPercent: number,
  carelessRatio = 0
): number {
  if (accuracyPercent >= 85 && carelessRatio === 0) return ANTI_BLUNDER_MULTIPLIERS.clean;
  if (carelessRatio >= 0.5) return ANTI_BLUNDER_MULTIPLIERS.sloppy;
  return ANTI_BLUNDER_MULTIPLIERS.normal;
}

/**
 * EXP = floor((SP * 2) * M_bloom * M_antiBlunder * M_streak * M_state)
 */
export function calculateActivityExp(input: {
  sp: number;
  mBloom?: number;
  mAntiBlunder?: number;
  streakDays: number;
  mState?: number;
}): number {
  const sp = Math.max(0, input.sp);
  const mBloom = input.mBloom ?? 1.0;
  const mAntiBlunder = input.mAntiBlunder ?? 1.0;
  const mStreak = getStreakMultiplier(input.streakDays);
  const mState = input.mState ?? 1.0;
  return Math.floor(sp * 2 * mBloom * mAntiBlunder * mStreak * mState);
}

export interface DailySpEvaluation {
  dailyTargetSp: number;
  limitBreakSp: number;
  capPerSubject: number;
  rawActiveSp: number;
  cappedUnlockSp: number;
  effectiveSp: number;
  progressPercent: number;
  unlockedDungeon: boolean;
  limitBreakReached: boolean;
  cappedSubjectIds: string[];
  multiSubjectExpMultiplier: number;
  multiSubjectBonusLabel: string | null;
  activeSubjectsWith20Plus: number;
  activeSubjectsWith25Plus: number;
}

export function evaluateDailySpProgress(input: {
  todaySpBySubject: Record<string, number>;
  dailyTargetSp: number;
  singleSubjectExamMode: boolean;
  archivedSubjectIds: Set<string>;
  fallbackTotalSp?: number;
}): DailySpEvaluation {
  const target = Math.max(1, input.dailyTargetSp);
  const limitBreakSp = getLimitBreakSp(target);
  const capPerSubject = input.singleSubjectExamMode
    ? Number.POSITIVE_INFINITY
    : Math.floor(target * ANTI_IMBALANCE.subjectCapRatio);

  const entries = Object.entries(input.todaySpBySubject || {}).filter(
    ([subjectId, sp]) => !input.archivedSubjectIds.has(subjectId) && sp > 0
  );

  let rawActiveSp = 0;
  let cappedUnlockSp = 0;
  const cappedSubjectIds: string[] = [];
  let activeSubjectsWith20Plus = 0;
  let activeSubjectsWith25Plus = 0;

  for (const [subjectId, sp] of entries) {
    rawActiveSp += sp;
    if (sp >= ANTI_IMBALANCE.threePlusSubjectsMinSp) activeSubjectsWith20Plus += 1;
    if (sp >= ANTI_IMBALANCE.twoSubjectsMinSp) activeSubjectsWith25Plus += 1;

    if (sp > capPerSubject) {
      cappedUnlockSp += capPerSubject;
      cappedSubjectIds.push(subjectId);
    } else {
      cappedUnlockSp += sp;
    }
  }

  // Fallback for general/non-subject SP (e.g., Mind Purge)
  if (input.fallbackTotalSp && input.fallbackTotalSp > rawActiveSp) {
    const diff = input.fallbackTotalSp - rawActiveSp;
    rawActiveSp += diff;
    cappedUnlockSp += diff;
  }

  const unlockedDungeon = cappedUnlockSp >= target;
  const effectiveSp = unlockedDungeon ? rawActiveSp : cappedUnlockSp;
  const progressPercent = Math.min(200, Math.round((effectiveSp / target) * 100));
  const limitBreakReached = unlockedDungeon && rawActiveSp >= limitBreakSp;

  let multiSubjectExpMultiplier = 1.0;
  let multiSubjectBonusLabel: string | null = null;
  if (activeSubjectsWith20Plus >= 3) {
    multiSubjectExpMultiplier = ANTI_IMBALANCE.threePlusSubjectsExpBonus;
    multiSubjectBonusLabel = '+25% EXP (3+ môn ≥ 20 SP)';
  } else if (activeSubjectsWith25Plus >= 2) {
    multiSubjectExpMultiplier = ANTI_IMBALANCE.twoSubjectsExpBonus;
    multiSubjectBonusLabel = '+15% EXP (2+ môn ≥ 25 SP)';
  }

  return {
    dailyTargetSp: target,
    limitBreakSp,
    capPerSubject,
    rawActiveSp,
    cappedUnlockSp,
    effectiveSp,
    progressPercent,
    unlockedDungeon,
    limitBreakReached,
    cappedSubjectIds,
    multiSubjectExpMultiplier,
    multiSubjectBonusLabel,
    activeSubjectsWith20Plus,
    activeSubjectsWith25Plus,
  };
}

/**
 * EMA Radar stat update bounded strictly in [10, 100]
 */
export function updateEmaStat(
  current: number,
  targetScore: number,
  alpha = EMA_ALPHA
): number {
  const safeCur = Math.min(RADAR_MAX, Math.max(RADAR_MIN, current || RADAR_MIN));
  const safeTarget = Math.min(RADAR_MAX, Math.max(RADAR_MIN, targetScore));
  const next = safeCur * (1 - alpha) + safeTarget * alpha;
  return Math.min(RADAR_MAX, Math.max(RADAR_MIN, Math.round(next * 10) / 10));
}

export function isGoldenAuraActive(goldenAuraUntil?: string): boolean {
  if (!goldenAuraUntil) return false;
  return new Date(goldenAuraUntil).getTime() > Date.now();
}

/**
 * Quy đổi 6 chỉ số Radar (10–100 EMA + tối đa +15 Di Sản + trang bị) sang chỉ số chiến đấu 3D.
 */
export function calculateCombatStats3D(
  coreStats: CoreStats,
  level: number,
  goldenAuraActive = false,
  legacyCombatBonus?: Partial<LegacyCombatFlatBonus>
): CombatStats {
  const L = Math.max(1, level);
  const maxAllowed = RADAR_MAX + LEGACY_STAT_AXIS_CAP + 25;
  const vit = Math.min(maxAllowed, Math.max(RADAR_MIN, coreStats.vit));
  const wis = Math.min(maxAllowed, Math.max(RADAR_MIN, coreStats.wis));
  const str = Math.min(maxAllowed, Math.max(RADAR_MIN, coreStats.str));
  const intel = Math.min(maxAllowed, Math.max(RADAR_MIN, coreStats.int));
  const dex = Math.min(maxAllowed, Math.max(RADAR_MIN, coreStats.dex));
  const agi = Math.min(maxAllowed, Math.max(RADAR_MIN, coreStats.agi));

  const flatHp = legacyCombatBonus?.hp || 0;
  const flatMp = legacyCombatBonus?.mp || 0;
  const flatAtk = legacyCombatBonus?.atk || 0;
  const flatMatk = legacyCombatBonus?.matk || 0;
  const flatDef = legacyCombatBonus?.def || 0;

  const mult = goldenAuraActive ? 1 + LIMIT_BREAK_REWARDS.goldenAuraBonus : 1;

  const maxHp = Math.round((500 + 25 * L + 12 * vit + flatHp) * mult);
  const maxMp = Math.round((100 + 5 * L + 3 * wis + flatMp) * mult);
  const atk = Math.round((20 + 3 * L + 1.5 * str + flatAtk) * mult);
  const matk = Math.round((25 + 3.5 * L + 1.8 * intel + flatMatk) * mult);
  const def = Math.round((10 + 1.5 * L + 0.8 * vit + 0.4 * wis + flatDef) * mult);
  const critRate = Number(Math.min(100, (5 + 0.45 * dex) * mult).toFixed(1));
  const cdr = Number(Math.min(35, 0.35 * agi * mult).toFixed(1));
  const combatPower = Math.floor(
    0.15 * maxHp +
      0.5 * maxMp +
      4 * atk +
      4.5 * matk +
      3 * def +
      12 * critRate +
      8 * agi
  );

  return { maxHp, maxMp, atk, matk, def, critRate, cdr, combatPower };
}

/**
 * Quỹ thời gian Hầm Ngục 3D: 0 / 15 / 20 phút (không cộng dồn sang ngày sau).
 */
export function getDungeonBudgetMinutes(
  unlocked: boolean,
  limitBreakTriggeredToday: boolean
): number {
  if (!unlocked) return 0;
  return limitBreakTriggeredToday
    ? Math.min(
        LIMIT_BREAK_REWARDS.maxDungeonMinutes,
        LIMIT_BREAK_REWARDS.baseDungeonMinutes + LIMIT_BREAK_REWARDS.bonusDungeonMinutes
      )
    : LIMIT_BREAK_REWARDS.baseDungeonMinutes;
}

/**
 * Trạng thái "Sương Mù Suy Giảm" (nghỉ > 3 ngày không học môn Active -> x1.25 EXP khi quay lại).
 */
export function getSubjectDecayFogStatus(
  lastStudiedIso?: string,
  archived = false
): { inFog: boolean; daysIdle: number } {
  if (archived || !lastStudiedIso) {
    return { inFog: false, daysIdle: 0 };
  }
  const diffMs = Date.now() - new Date(lastStudiedIso).getTime();
  const daysIdle = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  return {
    inFog: daysIdle > ANTI_IMBALANCE.decayFogDays,
    daysIdle,
  };
}

export function getEffectiveCoreStats(profile: {
  coreStats: CoreStats;
  legacyFlatBonus?: Partial<CoreStats>;
  unlockedEquipment: Array<{ id: string; bonusStat: keyof CoreStats; bonusValue: number }>;
  equippedWeapon: string;
  equippedArmor?: string;
  equippedRelic?: string;
}): CoreStats {
  const eff: CoreStats = { ...profile.coreStats };
  const equippedIds = new Set(
    [profile.equippedWeapon, profile.equippedArmor, profile.equippedRelic].filter(Boolean)
  );
  for (const item of profile.unlockedEquipment || []) {
    if (equippedIds.has(item.id)) {
      eff[item.bonusStat] = Math.round((eff[item.bonusStat] + item.bonusValue) * 10) / 10;
    }
  }
  if (profile.legacyFlatBonus) {
    for (const axis of ['int', 'str', 'dex', 'agi', 'vit', 'wis'] as Array<keyof CoreStats>) {
      const legacyVal = Math.min(
        LEGACY_STAT_AXIS_CAP,
        Math.max(0, profile.legacyFlatBonus[axis] || 0)
      );
      if (legacyVal > 0) {
        eff[axis] = Math.round((eff[axis] + legacyVal) * 10) / 10;
      }
    }
  }
  return eff;
}

export function computePlayerNormalDamage(
  atk: number,
  comboStep: 1 | 2 | 3,
  critRate: number
): { damage: number; isCrit: boolean } {
  const comboMult = comboStep === 3 ? 1.45 : comboStep === 2 ? 1.15 : 1.0;
  const variance = 0.94 + Math.random() * 0.14;
  const isCrit = Math.random() * 100 < critRate;
  const raw = atk * 2.2 * comboMult * variance * (isCrit ? 1.75 : 1.0);
  return { damage: Math.max(12, Math.round(raw)), isCrit };
}

export function computePlayerSkillDamage(
  matk: number,
  skillMultiplier: number,
  skillRank: number,
  critRate: number
): { damage: number; isCrit: boolean } {
  const rankMult = 1 + Math.max(0, skillRank - 1) * 0.18;
  const variance = 0.95 + Math.random() * 0.12;
  const isCrit = Math.random() * 100 < critRate;
  const raw = matk * 2.0 * skillMultiplier * rankMult * variance * (isCrit ? 1.75 : 1.0);
  return { damage: Math.max(25, Math.round(raw)), isCrit };
}

/**
 * Sát thương nhận vào giảm theo DEF / (DEF + 150)
 */
export function computeMitigatedIncomingDamage(rawDamage: number, def: number): number {
  const safeDef = Math.max(0, def);
  const reduction = safeDef / (safeDef + 150);
  return Math.max(5, Math.round(rawDamage * (1 - reduction)));
}

export function computeEffectiveCooldown(baseCooldownSec: number, cdrPercent: number): number {
  const safeCdr = Math.min(35, Math.max(0, cdrPercent));
  return Math.max(0.6, Number((baseCooldownSec * (1 - safeCdr / 100)).toFixed(2)));
}
