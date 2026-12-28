import { create } from 'zustand';
import {
  ANTI_IMBALANCE,
  LIMIT_BREAK_REWARDS,
  SP_REWARDS,
} from '../config/gameBalance';
import {
  createZeroCoreStats,
  createZeroLegacyCombatBonus,
} from '../config/realLifeRewards';
import { rollBossEquipmentDrop } from '../data/equipmentPool';
import { getArchivedSubjectIds } from '../data/subjects';
import { createDefaultDailyQuests, db, DEFAULT_HERO_PROFILE } from '../db/database';
import {
  computeDynamicTitle,
  expRequiredForLevel,
  getTodayDateString,
} from '../services/statCalculator';
import {
  calculateActivityExp,
  evaluateDailySpProgress,
  getSubjectDecayFogStatus,
  updateEmaStat,
} from '../utils/progressionEngine';
import type {
  BossDefeatRecord,
  CoreStats,
  DailyActivityLog,
  DailyQuest,
  EquipmentItem,
  HeroProfile,
} from '../types';
import { useSystemStore } from './useSystemStore';

export interface ActivityRewardInput {
  sp: number;
  subjectId?: string;
  mBloom?: number;
  mAntiBlunder?: number;
  minutesDelta?: number;
  questionsDelta?: number;
  emaTargets?: Partial<CoreStats>;
  reason?: string;
  isArchivedSubject?: boolean;
  /** Skip generic EXP toast (e.g. for silent card-by-card review) */
  silent?: boolean;
}

interface HeroState {
  profile: HeroProfile;
  dailyQuests: DailyQuest[];
  dailyActivityLogs: DailyActivityLog[];
  bossRecords: BossDefeatRecord[];

  hydrate: () => Promise<void>;
  updateHeroName: (name: string) => Promise<void>;
  updateTargets: (minutes: number, questions: number) => Promise<void>;
  setDailyTargetSp: (target: 80 | 100 | 150) => Promise<void>;
  awardStudyActivity: (input: ActivityRewardInput) => Promise<{ spAwarded: number; expAwarded: number }>;
  addExp: (rawAmount: number, statBoost?: Partial<CoreStats>, reason?: string, spAmount?: number) => Promise<void>;
  awardSp: (amount: number) => Promise<void>;
  claimMindPurgeReward: (score: number, total: number) => Promise<{ spAwarded: number; expAwarded: number; capped: boolean }>;
  claimOrtho3dLabReward: (subjectId: string) => Promise<{ spAwarded: number; expAwarded: number }>;
  recordFlashcardReviewReward: (subjectId: string, rating: 'again' | 'hard' | 'good' | 'easy') => Promise<void>;
  upgradeAcademicSkill: (skillId: string) => Promise<boolean>;
  equipItem: (itemId: string) => Promise<void>;
  activateGlorySeal: () => Promise<boolean>;
  consumeDungeonSeconds: (seconds: number) => Promise<void>;
  recordBossVictory: (input: {
    subjectId: string;
    bossId: string;
    tier: 1 | 2 | 3;
    isRaid: boolean;
    clearTimeSeconds: number;
    damageTaken: number;
    devPreview: boolean;
  }) => Promise<{ droppedItem: EquipmentItem; bonusExp: number; isDuplicate: boolean }>;
  recordStudyMinutes: (minutes: number) => Promise<void>;
  recordQuestionsCompleted: (count: number) => Promise<void>;
  advanceQuestType: (type: DailyQuest['type'], delta: number) => Promise<void>;
  claimQuest: (questId: string) => Promise<void>;
}

async function applyLevelUps(level: number, exp: number): Promise<{ level: number; exp: number; leveledUp: boolean }> {
  let nextLevel = level;
  let nextExp = exp;
  let leveledUp = false;
  while (nextExp >= expRequiredForLevel(nextLevel)) {
    nextExp -= expRequiredForLevel(nextLevel);
    nextLevel += 1;
    leveledUp = true;
  }
  return { level: nextLevel, exp: nextExp, leveledUp };
}

async function upsertDailyLog(
  date: string,
  delta: { sp: number; exp: number; minutes: number; questions: number; subjectId?: string; limitBreak: boolean }
): Promise<DailyActivityLog> {
  const existing = await db.dailyActivityLogs.get(date);
  const spBySubject = { ...(existing?.spBySubject || {}) };
  if (delta.subjectId && delta.sp > 0) {
    spBySubject[delta.subjectId] = (spBySubject[delta.subjectId] || 0) + delta.sp;
  }

  const next: DailyActivityLog = {
    date,
    totalSp: (existing?.totalSp || 0) + delta.sp,
    expEarned: (existing?.expEarned || 0) + delta.exp,
    minutesStudied: (existing?.minutesStudied || 0) + delta.minutes,
    questionsDone: (existing?.questionsDone || 0) + delta.questions,
    limitBreak: Boolean(existing?.limitBreak || delta.limitBreak),
    spBySubject,
  };
  await db.dailyActivityLogs.put(next);
  return next;
}

export const useHeroStore = create<HeroState>((set, get) => ({
  profile: DEFAULT_HERO_PROFILE(getTodayDateString()),
  dailyQuests: [],
  dailyActivityLogs: [],
  bossRecords: [],

  hydrate: async () => {
    const today = getTodayDateString();
    let profile = await db.heroProfile.get('hero');
    const defaults = DEFAULT_HERO_PROFILE(today);
    if (!profile) {
      profile = defaults;
      await db.heroProfile.put(profile);
    } else {
      profile = {
        ...defaults,
        ...profile,
        todaySpBySubject: profile.todaySpBySubject || {},
        subjectLastStudied: profile.subjectLastStudied || {},
        skillLevels: profile.skillLevels || {},
        raidBossTickets: profile.raidBossTickets ?? 0,
        legacyFlatBonus: {
          ...createZeroCoreStats(),
          ...(profile.legacyFlatBonus || {}),
        },
        legacyCombatFlatBonus: {
          ...createZeroLegacyCombatBonus(),
          ...(profile.legacyCombatFlatBonus || {}),
        },
        sealShards: profile.sealShards ?? 0,
        glorySeals: profile.glorySeals ?? 0,
        realLifeBadges: Array.isArray(profile.realLifeBadges) ? profile.realLifeBadges : [],
        scholarshipTitle: profile.scholarshipTitle ?? null,
        scholarshipExpBonus: profile.scholarshipExpBonus ?? 0,
        gpaTarget: profile.gpaTarget ?? 3.8,
        weaponHonorGlow: profile.weaponHonorGlow ?? null,
      };
    }

    let quests = await db.dailyQuests.where('date').equals(today).toArray();
    if (quests.length === 0) {
      quests = createDefaultDailyQuests(today);
      await db.dailyQuests.bulkPut(quests);
    }

    const [dailyActivityLogs, bossRecords] = await Promise.all([
      db.dailyActivityLogs.toArray(),
      db.bossRecords.orderBy('defeatedAt').reverse().toArray(),
    ]);
    set({ profile, dailyQuests: quests, dailyActivityLogs, bossRecords });
  },

  updateHeroName: async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const next = { ...get().profile, name: trimmed };
    await db.heroProfile.put(next);
    set({ profile: next });
  },

  updateTargets: async (minutes, questions) => {
    const next: HeroProfile = {
      ...get().profile,
      dailyTargetMinutes: Math.max(15, Math.min(300, Math.round(minutes))),
      dailyTargetQuestions: Math.max(1, Math.min(60, Math.round(questions))),
    };
    await db.heroProfile.put(next);
    set({ profile: next });
  },

  setDailyTargetSp: async (target) => {
    const next: HeroProfile = { ...get().profile, dailyTargetSp: target };
    await db.heroProfile.put(next);
    set({ profile: next });
    await useSystemStore.getState().updateSettings({ dailyTargetSp: target });
  },

  awardStudyActivity: async (input) => {
    const prev = get().profile;
    const sys = useSystemStore.getState();
    const today = getTodayDateString();
    const archivedIds = getArchivedSubjectIds();
    const isArchived =
      Boolean(input.isArchivedSubject) ||
      Boolean(input.subjectId && archivedIds.has(input.subjectId));

    const spAwarded = isArchived ? 0 : Math.max(0, Math.round(input.sp));
    const nextTodaySpBySubject = { ...(prev.todaySpBySubject || {}) };
    if (input.subjectId && !isArchived && spAwarded > 0) {
      nextTodaySpBySubject[input.subjectId] =
        (nextTodaySpBySubject[input.subjectId] || 0) + spAwarded;
    }

    const nextTodaySp = (prev.todaySp || 0) + spAwarded;
    const dailyTargetSp = sys.settings.dailyTargetSp || prev.dailyTargetSp || 100;

    // Evaluate pre & post daily anti-imbalance progress
    const preEval = evaluateDailySpProgress({
      todaySpBySubject: prev.todaySpBySubject || {},
      dailyTargetSp,
      singleSubjectExamMode: sys.settings.singleSubjectExamMode,
      archivedSubjectIds: archivedIds,
      fallbackTotalSp: prev.todaySp || 0,
    });
    const postEval = evaluateDailySpProgress({
      todaySpBySubject: nextTodaySpBySubject,
      dailyTargetSp,
      singleSubjectExamMode: sys.settings.singleSubjectExamMode,
      archivedSubjectIds: archivedIds,
      fallbackTotalSp: nextTodaySp,
    });

    // State multiplier: Limit Break x2.0, Sương Mù Suy Giảm x1.25, Multi-subject bonus (+15% / +25%), Học bổng GPA (+3% / +5%)
    const fogStatus =
      input.subjectId && !isArchived
        ? getSubjectDecayFogStatus(prev.subjectLastStudied?.[input.subjectId], false)
        : { inFog: false, daysIdle: 0 };

    const limitBreakMult = prev.limitBreakTriggeredToday ? LIMIT_BREAK_REWARDS.expMultiplier : 1.0;
    const fogMult = fogStatus.inFog ? ANTI_IMBALANCE.decayFogExpMultiplier : 1.0;
    const multiMult = postEval.multiSubjectExpMultiplier;
    const scholarshipMult = 1 + Math.max(0, prev.scholarshipExpBonus || 0);
    const mState = limitBreakMult * fogMult * multiMult * scholarshipMult;

    const expAwarded = calculateActivityExp({
      sp: Math.max(1, input.sp),
      mBloom: input.mBloom ?? 1.0,
      mAntiBlunder: input.mAntiBlunder ?? 1.0,
      streakDays: prev.streakDays,
      mState,
    });

    let totalExpGain = expAwarded;
    let triggeredLimitBreakNow = false;
    let goldenAuraUntil = prev.goldenAuraUntil;
    let skillEvolutionPoints = prev.skillEvolutionPoints;
    let limitBreakCount = prev.limitBreakCount;
    let raidBossTickets = prev.raidBossTickets ?? 0;

    if (!prev.limitBreakTriggeredToday && postEval.limitBreakReached) {
      triggeredLimitBreakNow = true;
      totalExpGain += LIMIT_BREAK_REWARDS.bonusExp;
      goldenAuraUntil = new Date(
        Date.now() + LIMIT_BREAK_REWARDS.goldenAuraHours * 60 * 60 * 1000
      ).toISOString();
      skillEvolutionPoints += LIMIT_BREAK_REWARDS.skillEvolutionPoints;
      raidBossTickets += 1;
      limitBreakCount += 1;
    }

    const lvl = await applyLevelUps(prev.level, prev.exp + totalExpGain);

    // Update 6 Radar stats using EMA bounded in [10, 100]
    const nextCore: CoreStats = { ...prev.coreStats };
    if (input.emaTargets) {
      for (const k of Object.keys(input.emaTargets) as Array<keyof CoreStats>) {
        const target = input.emaTargets[k];
        if (typeof target === 'number') {
          nextCore[k] = updateEmaStat(nextCore[k], target);
        }
      }
    }

    const nextLastStudied = { ...(prev.subjectLastStudied || {}) };
    if (input.subjectId && !isArchived) {
      nextLastStudied[input.subjectId] = new Date().toISOString();
    }

    const masteredCount = await db.nodeProgress.where('status').equals('mastered').count();
    const nextTitle = computeDynamicTitle(lvl.level, limitBreakCount, masteredCount);
    const unlockedTitles = prev.unlockedTitles.includes(nextTitle)
      ? prev.unlockedTitles
      : [...prev.unlockedTitles, nextTitle];

    const updated: HeroProfile = {
      ...prev,
      level: lvl.level,
      exp: lvl.exp,
      sp: (prev.sp ?? 0) + spAwarded,
      todaySp: nextTodaySp,
      todaySpBySubject: nextTodaySpBySubject,
      todayMinutes: prev.todayMinutes + (input.minutesDelta || 0),
      todayQuestions: prev.todayQuestions + (input.questionsDelta || 0),
      streakDays: Math.max(1, prev.streakDays),
      lastStudyDate: today,
      coreStats: nextCore,
      subjectLastStudied: nextLastStudied,
      limitBreakTriggeredToday: prev.limitBreakTriggeredToday || triggeredLimitBreakNow,
      limitBreakCount,
      goldenAuraUntil,
      skillEvolutionPoints,
      raidBossTickets,
      activeTitle: nextTitle,
      unlockedTitles,
    };

    await db.heroProfile.put(updated);
    const log = await upsertDailyLog(today, {
      sp: spAwarded,
      exp: totalExpGain,
      minutes: input.minutesDelta || 0,
      questions: input.questionsDelta || 0,
      subjectId: input.subjectId && !isArchived ? input.subjectId : undefined,
      limitBreak: triggeredLimitBreakNow || prev.limitBreakTriggeredToday,
    });

    set((s) => ({
      profile: updated,
      dailyActivityLogs: [...s.dailyActivityLogs.filter((l) => l.date !== log.date), log],
    }));

    if (!preEval.unlockedDungeon && postEval.unlockedDungeon) {
      sys.pushNotification(
        'CHÌA KHÓA HẦM NGỤC ĐÃ MỞ (100% SP)',
        `Đạt ${dailyTargetSp} SP mục tiêu! Quỹ Hầm Ngục 3D hôm nay: 15 phút.`,
        'quest',
        6000
      );
    }

    if (triggeredLimitBreakNow) {
      sys.setLimitBreakOverlayOpen(true);
      sys.pushNotification(
        'LIMIT BREAK — ĐỘT PHÁ GIỚI HẠN!',
        `Vượt 160% (${postEval.limitBreakSp} SP)! +250 EXP, x2.0 EXP cả ngày, +5p Hầm Ngục 3D (20p max), Golden Aura +15% (24h) & +1 Điểm Tiến Hóa Kỹ Năng.`,
        'limit_break',
        8000
      );
    } else if (lvl.leveledUp) {
      sys.pushNotification(
        `THĂNG CẤP! LEVEL ${lvl.level}`,
        `+${expAwarded} EXP${spAwarded > 0 ? ` · +${spAwarded} SP` : ''}${input.reason ? ` từ ${input.reason}` : ''}.`,
        'level_up',
        5600
      );
    } else if (!input.silent && input.reason) {
      const bonusNote = fogStatus.inFog ? ' (Sương Mù x1.25)' : '';
      sys.pushNotification(
        `+${expAwarded} EXP${spAwarded > 0 ? ` · +${spAwarded} SP` : ''}${bonusNote}`,
        input.reason,
        'info',
        3400
      );
    }

    return { spAwarded, expAwarded: totalExpGain };
  },

  addExp: async (rawAmount, statBoost, reason, spAmount = 0) => {
    const prev = get().profile;
    const emaTargets: Partial<CoreStats> = {};
    if (statBoost) {
      for (const k of Object.keys(statBoost) as Array<keyof CoreStats>) {
        emaTargets[k] = Math.min(100, prev.coreStats[k] + (statBoost[k] || 0) * 6);
      }
    }
    await get().awardStudyActivity({
      sp: spAmount,
      emaTargets,
      reason,
      mBloom: 1.0,
      mAntiBlunder: 1.0,
      silent: !reason,
    });
    if (rawAmount > 0 && spAmount === 0) {
      const current = get().profile;
      const lvl = await applyLevelUps(current.level, current.exp + rawAmount);
      const next = { ...current, level: lvl.level, exp: lvl.exp };
      await db.heroProfile.put(next);
      set({ profile: next });
    }
  },

  awardSp: async (amount) => {
    if (amount <= 0) return;
    await get().awardStudyActivity({ sp: amount, silent: true });
  },

  claimMindPurgeReward: async (score, total) => {
    const prev = get().profile;
    if ((prev.todayMindPurgeCount || 0) >= SP_REWARDS.mindPurgeDailyCap) {
      useSystemStore.getState().pushNotification(
        'ĐÃ ĐẠT TRẦN THANH TẨY HÔM NAY',
        `Hoàn thành ${score}/${total}. Bạn đã nhận tối đa ${SP_REWARDS.mindPurgeDailyCap}/2 lần thưởng Thanh Tẩy Tâm Trí trong ngày.`,
        'info',
        4000
      );
      return { spAwarded: 0, expAwarded: 0, capped: true };
    }

    const updatedCount = { ...prev, todayMindPurgeCount: (prev.todayMindPurgeCount || 0) + 1 };
    await db.heroProfile.put(updatedCount);
    set({ profile: updatedCount });

    const acc = Math.round((score / Math.max(1, total)) * 100);
    const res = await get().awardStudyActivity({
      sp: SP_REWARDS.mindPurge,
      mAntiBlunder: acc >= 80 ? 1.3 : 1.0,
      emaTargets: { dex: Math.max(50, acc), agi: Math.max(50, acc - 5) },
      reason: `Hoàn thành Thanh Tẩy Tâm Trí (${score}/${total}) [${updatedCount.todayMindPurgeCount}/${SP_REWARDS.mindPurgeDailyCap}]`,
    });
    return { ...res, capped: false };
  },

  claimOrtho3dLabReward: async (subjectId) => {
    const prev = get().profile;
    const sp = prev.todayOrtho3dClaimed ? 0 : SP_REWARDS.ortho3dLab;
    const nextPre = { ...prev, todayOrtho3dClaimed: true };
    await db.heroProfile.put(nextPre);
    set({ profile: nextPre });

    if (sp === 0) {
      useSystemStore.getState().pushNotification(
        'ĐÃ NHẬN +20 SP LAB 3D HÔM NAY',
        'Bạn vẫn có thể tự do soi khối 3D, X-Ray và mặt cắt để rèn tư duy không gian!',
        'info',
        3600
      );
      return { spAwarded: 0, expAwarded: 0 };
    }

    return get().awardStudyActivity({
      sp,
      subjectId,
      mBloom: 1.35,
      emaTargets: { int: 78, dex: 75 },
      reason: 'Hoàn thành Phiên Soi Hình Chiếu 3D (ME1007)',
    });
  },

  recordFlashcardReviewReward: async (subjectId, rating) => {
    const prev = get().profile;
    const nextCount = (prev.todayFlashcardCount || 0) + 1;
    const isBatchComplete = nextCount % 10 === 0;
    const canAwardSp = (prev.todayFlashcardSp || 0) < SP_REWARDS.flashcardDailySpCap;

    const spGain =
      isBatchComplete && canAwardSp
        ? Math.min(SP_REWARDS.flashcardBatch10, SP_REWARDS.flashcardDailySpCap - (prev.todayFlashcardSp || 0))
        : 0;

    const nextPre: HeroProfile = {
      ...prev,
      todayFlashcardCount: nextCount,
      todayFlashcardSp: (prev.todayFlashcardSp || 0) + spGain,
    };
    await db.heroProfile.put(nextPre);
    set({ profile: nextPre });

    const targetWis = rating === 'easy' ? 92 : rating === 'good' ? 80 : rating === 'hard' ? 60 : 40;
    await get().awardStudyActivity({
      sp: spGain,
      subjectId,
      emaTargets: { wis: targetWis },
      reason: spGain > 0 ? `Hoàn thành 10 Flashcard SM-2 (+${spGain} SP)` : undefined,
      silent: spGain === 0,
    });
  },

  recordStudyMinutes: async (minutes) => {
    if (minutes <= 0) return;
    await get().advanceQuestType('study_minutes', minutes);
  },

  recordQuestionsCompleted: async (count) => {
    if (count <= 0) return;
    await get().advanceQuestType('questions', count);
  },

  advanceQuestType: async (type, delta) => {
    const quests = get().dailyQuests;
    let changed = false;
    const updated = quests.map((q) => {
      if (q.type !== type || q.completed) return q;
      const nextProgress = Math.min(q.target, q.progress + delta);
      const completed = nextProgress >= q.target;
      changed = true;
      return { ...q, progress: nextProgress, completed };
    });

    if (changed) {
      await db.dailyQuests.bulkPut(updated);
      set({ dailyQuests: updated });
    }
  },

  claimQuest: async (questId) => {
    const quest = get().dailyQuests.find((q) => q.id === questId);
    if (!quest || !quest.completed || quest.claimed) return;
    const nextQuest: DailyQuest = { ...quest, claimed: true };
    await db.dailyQuests.put(nextQuest);
    set((s) => ({
      dailyQuests: s.dailyQuests.map((q) => (q.id === questId ? nextQuest : q)),
    }));
    const current = get().profile;
    const lvl = await applyLevelUps(current.level, current.exp + quest.expReward);
    const next: HeroProfile = {
      ...current,
      level: lvl.level,
      exp: lvl.exp,
      coreStats: {
        ...current.coreStats,
        vit: updateEmaStat(current.coreStats.vit, 75),
      },
    };
    await db.heroProfile.put(next);
    set({ profile: next });
    useSystemStore.getState().pushNotification(
      `+${quest.expReward} EXP`,
      `Hoàn thành nhiệm vụ "${quest.title}"`,
      'quest',
      3800
    );
  },

  upgradeAcademicSkill: async (skillId) => {
    const prev = get().profile;
    if ((prev.skillEvolutionPoints || 0) < 1) return false;
    const curRank = prev.skillLevels?.[skillId] || 1;
    if (curRank >= 5) return false;

    const next: HeroProfile = {
      ...prev,
      skillEvolutionPoints: prev.skillEvolutionPoints - 1,
      skillLevels: {
        ...(prev.skillLevels || {}),
        [skillId]: curRank + 1,
      },
    };
    await db.heroProfile.put(next);
    set({ profile: next });
    useSystemStore.getState().pushNotification(
      `TIẾN HÓA KỸ NĂNG CẤP ${curRank + 1}`,
      'Sát thương kỹ năng tăng thêm +18% trong Đấu Trường Boss 3D!',
      'level_up',
      4200
    );
    return true;
  },

  equipItem: async (itemId) => {
    const prev = get().profile;
    const item = prev.unlockedEquipment.find((e) => e.id === itemId);
    if (!item) return;

    const next: HeroProfile = { ...prev };
    if (item.slot === 'weapon') next.equippedWeapon = item.id;
    else if (item.slot === 'cloak') next.equippedArmor = item.id;
    else next.equippedRelic = item.id;

    await db.heroProfile.put(next);
    set({ profile: next });
    useSystemStore.getState().pushNotification(
      'ĐÃ TRANG BỊ',
      `Đang mặc "${item.name}" (+${item.bonusValue} ${item.bonusStat.toUpperCase()}).`,
      'info',
      3000
    );
  },

  activateGlorySeal: async () => {
    const prev = get().profile;
    const today = getTodayDateString();
    if ((prev.glorySeals || 0) < 1) return false;
    if (prev.gloryPassDate === today) return false;

    const next: HeroProfile = {
      ...prev,
      glorySeals: prev.glorySeals - 1,
      gloryPassDate: today,
    };
    await db.heroProfile.put(next);
    set({ profile: next });
    useSystemStore.getState().pushNotification(
      'KÍCH HOẠT ẤN KÝ VINH QUANG!',
      'Đã mở 1 lượt Hầm Ngục ăn mừng 15 phút hôm nay mà không cần chờ SP (thanh SP vẫn giữ nguyên để rèn kỷ luật).',
      'limit_break',
      5200
    );
    return true;
  },

  consumeDungeonSeconds: async (seconds) => {
    if (seconds <= 0) return;
    const prev = get().profile;
    const next: HeroProfile = {
      ...prev,
      dungeonSecondsUsedToday: Math.min(20 * 60, (prev.dungeonSecondsUsedToday || 0) + Math.round(seconds)),
    };
    await db.heroProfile.put(next);
    set({ profile: next });
  },

  recordBossVictory: async (input) => {
    const prev = get().profile;
    const ownedIds = prev.unlockedEquipment.map((e) => e.id);
    const droppedItem = rollBossEquipmentDrop(input.subjectId, input.tier, input.isRaid, ownedIds);
    const isDuplicate = ownedIds.includes(droppedItem.id);

    const bonusExp = input.isRaid ? 220 : input.tier === 3 ? 160 : input.tier === 2 ? 95 : 45;
    const lvl = await applyLevelUps(prev.level, prev.exp + bonusExp);

    const nextEquipment = isDuplicate
      ? prev.unlockedEquipment
      : [...prev.unlockedEquipment, droppedItem];

    const nextTickets =
      input.isRaid && !input.devPreview
        ? Math.max(0, (prev.raidBossTickets || 0) - 1)
        : prev.raidBossTickets || 0;

    const nextProfile: HeroProfile = {
      ...prev,
      level: lvl.level,
      exp: lvl.exp,
      unlockedEquipment: nextEquipment,
      raidBossTickets: nextTickets,
    };

    const record: BossDefeatRecord = {
      id: `boss-win-${Date.now()}`,
      subjectId: input.subjectId,
      bossId: input.bossId,
      clearTimeSeconds: Math.round(input.clearTimeSeconds),
      damageTaken: Math.round(input.damageTaken),
      lootEarned: [droppedItem.name],
      defeatedAt: new Date().toISOString(),
    };

    await db.transaction('rw', [db.heroProfile, db.bossRecords], async () => {
      await db.heroProfile.put(nextProfile);
      await db.bossRecords.put(record);
    });

    set((s) => ({
      profile: nextProfile,
      bossRecords: [record, ...s.bossRecords],
    }));

    return { droppedItem, bonusExp, isDuplicate };
  },
}));
