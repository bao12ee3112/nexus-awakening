import { create } from 'zustand';
import {
  aggregateLegacyBonuses,
  ASSESSMENT_META,
  ASSESSMENT_ORDER,
  computeAssessmentReward,
  convertScore10ToMyBK,
  DEFAULT_HK1_RELICS,
  evaluateScholarshipStatus,
  getDefaultGpa4ForLetter,
  HK2_SUBJECT_GRADE_CONFIG,
} from '../config/realLifeRewards';
import { getActiveSubjects } from '../data/subjects';
import { db, ensureDefaultHk1Relics } from '../db/database';
import { playRealityHonorChime } from '../services/soundService';
import { expRequiredForLevel } from '../utils/progressionEngine';
import type {
  AssessmentType,
  CoreStats,
  HeroProfile,
  LegacyRelic,
  LetterGrade,
  RealGradeEntry,
  RealityHonorEvent,
  SemesterCode,
  SubjectDefinition,
  SubjectGradeMeta,
} from '../types';
import { useHeroStore } from './useHeroStore';
import { useStudyStore } from './useStudyStore';
import { useSystemStore } from './useSystemStore';

export function gradeEntryKey(
  semester: SemesterCode,
  subjectId: string,
  assessmentType: AssessmentType
): string {
  return `${semester}::${subjectId}::${assessmentType}`;
}

export function subjectMetaKey(semester: SemesterCode, subjectId: string): string {
  return `${semester}::${subjectId}`;
}

export interface SubjectGpaBreakdown {
  semester: SemesterCode;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  credits: number;
  effectiveScore10: number | null;
  isEstimatedFromComponents: boolean;
  letter: LetterGrade | null;
  gpa4: number | null;
  manualOverrideEnabled: boolean;
}

export interface GpaSummary {
  hk1Gpa4: number | null;
  hk1Credits: number;
  hk2Gpa4: number | null;
  hk2Credits: number;
  cumulativeGpa4: number | null;
  totalCredits: number;
  scholarshipTitle: 'Học Giả Xuất Sắc' | 'Ứng Viên Học Bổng' | null;
  scholarshipExpBonus: number;
  scholarshipLabel: string | null;
  perSubject: Record<string, SubjectGpaBreakdown>;
}

/**
 * Tính GPA có trọng số tín chỉ tách biệt HK1, HK2 và GPA tích lũy.
 * Hỗ trợ chỉnh sửa thủ công Điểm chữ / Hệ 4 cho từng môn để khớp chính xác MyBK.
 */
export function computeGpaSummary(
  entries: Record<string, RealGradeEntry>,
  relics: LegacyRelic[],
  subjectMeta: Record<string, SubjectGradeMeta>,
  activeHk2Subjects: SubjectDefinition[]
): GpaSummary {
  const perSubject: Record<string, SubjectGpaBreakdown> = {};

  const subjectList: Array<{
    semester: SemesterCode;
    subjectId: string;
    subjectCode: string;
    subjectName: string;
    defaultCredits: number;
  }> = [
    ...relics.map((r) => ({
      semester: 'HK1' as const,
      subjectId: r.subjectId,
      subjectCode: r.subjectCode,
      subjectName: r.subjectName,
      defaultCredits: r.defaultCredits,
    })),
    ...activeHk2Subjects.map((s) => ({
      semester: 'HK2' as const,
      subjectId: s.id,
      subjectCode: s.code,
      subjectName: s.name,
      defaultCredits: HK2_SUBJECT_GRADE_CONFIG[s.id]?.defaultCredits ?? 3,
    })),
  ];

  let hk1Weighted = 0;
  let hk1Credits = 0;
  let hk2Weighted = 0;
  let hk2Credits = 0;

  for (const item of subjectList) {
    const mKey = subjectMetaKey(item.semester, item.subjectId);
    const meta = subjectMeta[mKey];
    const credits = meta?.credits ?? item.defaultCredits;

    const overallEntry = entries[gradeEntryKey(item.semester, item.subjectId, 'overall')];
    const componentEntries = (['lab', 'midterm', 'project', 'final_exam'] as AssessmentType[])
      .map((t) => entries[gradeEntryKey(item.semester, item.subjectId, t)])
      .filter((e): e is RealGradeEntry => Boolean(e));

    let effectiveScore10: number | null = null;
    let isEstimatedFromComponents = false;

    if (overallEntry) {
      effectiveScore10 = overallEntry.score10;
    } else if (componentEntries.length > 0) {
      const avg =
        componentEntries.reduce((acc, e) => acc + e.score10, 0) / componentEntries.length;
      effectiveScore10 = Number(avg.toFixed(2));
      isEstimatedFromComponents = true;
    }

    let letter: LetterGrade | null = null;
    let gpa4: number | null = null;

    if (meta?.manualOverrideEnabled && typeof meta.manualGpa4 === 'number') {
      gpa4 = Math.max(0, Math.min(4, Number(meta.manualGpa4.toFixed(2))));
      letter = meta.manualLetter || (effectiveScore10 !== null ? convertScore10ToMyBK(effectiveScore10).letter : 'A');
    } else if (meta?.manualOverrideEnabled && meta.manualLetter) {
      letter = meta.manualLetter;
      gpa4 = getDefaultGpa4ForLetter(meta.manualLetter);
    } else if (effectiveScore10 !== null) {
      const conv = convertScore10ToMyBK(effectiveScore10);
      letter = conv.letter;
      gpa4 = conv.gpa4;
    }

    perSubject[mKey] = {
      semester: item.semester,
      subjectId: item.subjectId,
      subjectCode: item.subjectCode,
      subjectName: item.subjectName,
      credits,
      effectiveScore10,
      isEstimatedFromComponents,
      letter,
      gpa4,
      manualOverrideEnabled: Boolean(meta?.manualOverrideEnabled),
    };

    if (gpa4 !== null && credits > 0) {
      if (item.semester === 'HK1') {
        hk1Weighted += gpa4 * credits;
        hk1Credits += credits;
      } else {
        hk2Weighted += gpa4 * credits;
        hk2Credits += credits;
      }
    }
  }

  const hk1Gpa4 = hk1Credits > 0 ? Number((hk1Weighted / hk1Credits).toFixed(2)) : null;
  const hk2Gpa4 = hk2Credits > 0 ? Number((hk2Weighted / hk2Credits).toFixed(2)) : null;
  const totalCredits = hk1Credits + hk2Credits;
  const cumulativeGpa4 =
    totalCredits > 0 ? Number(((hk1Weighted + hk2Weighted) / totalCredits).toFixed(2)) : null;

  const scholarship = evaluateScholarshipStatus(cumulativeGpa4 ?? 0);

  return {
    hk1Gpa4,
    hk1Credits,
    hk2Gpa4,
    hk2Credits,
    cumulativeGpa4,
    totalCredits,
    scholarshipTitle: scholarship.title,
    scholarshipExpBonus: scholarship.expBonus,
    scholarshipLabel: scholarship.label,
    perSubject,
  };
}

export interface SaveGradeInput {
  semester: SemesterCode;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  assessmentType: AssessmentType;
  score10: number;
}

export interface SaveGradeOutcome {
  entry: RealGradeEntry;
  expDelta: number;
  legacyStatDelta: number;
  sealShardsDelta: number;
  raidTicketsDelta: number;
  skillEvoDelta: number;
  glorySealsDelta: number;
  unlockedRelicName?: string;
  newlyUnlockedBadges: string[];
  idempotentNoChange: boolean;
}

interface RealityState {
  entries: Record<string, RealGradeEntry>;
  relics: LegacyRelic[];
  subjectMeta: Record<string, SubjectGradeMeta>;
  activeHonorEvent: RealityHonorEvent | null;

  hydrate: () => Promise<void>;
  dismissHonorEvent: () => void;
  saveSubjectMeta: (input: {
    semester: SemesterCode;
    subjectId: string;
    credits: number;
    manualOverrideEnabled: boolean;
    manualLetter?: LetterGrade;
    manualGpa4?: number;
  }) => Promise<void>;
  saveGradeEntry: (input: SaveGradeInput) => Promise<SaveGradeOutcome>;
  saveMultipleGrades: (inputs: SaveGradeInput[]) => Promise<{
    savedCount: number;
    totalExpDelta: number;
    totalLegacyStatDelta: number;
  }>;
  addCustomHk1Subject: (input: {
    subjectCode: string;
    subjectName: string;
    credits: number;
    relicName?: string;
    stat1: keyof CoreStats;
    stat2: keyof CoreStats;
  }) => Promise<LegacyRelic>;
  deleteCustomHk1Subject: (subjectId: string) => Promise<void>;
  setGpaTarget: (target: number) => Promise<void>;
}

function applyExpToLevel(level: number, exp: number): { level: number; exp: number; leveledUp: boolean } {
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

export const useRealityStore = create<RealityState>((set, get) => ({
  entries: {},
  relics: DEFAULT_HK1_RELICS,
  subjectMeta: {},
  activeHonorEvent: null,

  hydrate: async () => {
    await ensureDefaultHk1Relics();
    const [entryList, relicList, metaList] = await Promise.all([
      db.realGradeEntries.toArray(),
      db.legacyRelics.toArray(),
      db.subjectGradeMeta.toArray(),
    ]);

    const entries: Record<string, RealGradeEntry> = {};
    for (const e of entryList) entries[e.id] = e;

    const subjectMeta: Record<string, SubjectGradeMeta> = {};
    for (const m of metaList) subjectMeta[m.id] = m;

    // Giữ thứ tự 3 môn HK1 mặc định lên đầu, sau đó đến môn tự thêm
    const defaultOrder = new Map(DEFAULT_HK1_RELICS.map((r, i) => [r.id, i]));
    const sortedRelics = [...relicList].sort((a, b) => {
      const ia = defaultOrder.has(a.id) ? defaultOrder.get(a.id)! : 99;
      const ib = defaultOrder.has(b.id) ? defaultOrder.get(b.id)! : 99;
      if (ia !== ib) return ia - ib;
      return a.subjectName.localeCompare(b.subjectName, 'vi');
    });

    set({ entries, relics: sortedRelics, subjectMeta });
  },

  dismissHonorEvent: () => set({ activeHonorEvent: null }),

  saveSubjectMeta: async (input) => {
    const id = subjectMetaKey(input.semester, input.subjectId);
    const nextMeta: SubjectGradeMeta = {
      id,
      semester: input.semester,
      subjectId: input.subjectId,
      credits: Math.max(1, Math.min(10, Math.round(input.credits))),
      manualOverrideEnabled: input.manualOverrideEnabled,
      manualLetter: input.manualLetter,
      manualGpa4:
        typeof input.manualGpa4 === 'number' && !Number.isNaN(input.manualGpa4)
          ? Math.max(0, Math.min(4, Number(input.manualGpa4.toFixed(2))))
          : undefined,
      updatedAt: new Date().toISOString(),
    };

    await db.subjectGradeMeta.put(nextMeta);
    const nextMetaMap = { ...get().subjectMeta, [id]: nextMeta };
    set({ subjectMeta: nextMetaMap });

    // Đồng bộ lại danh hiệu Học Bổng & +3%/+5% EXP toàn kỳ lên HeroProfile
    const activeHk2 = getActiveSubjects(useStudyStore.getState().customSubjects);
    const gpa = computeGpaSummary(get().entries, get().relics, nextMetaMap, activeHk2);
    const hero = useHeroStore.getState().profile;
    const unlockedTitles =
      gpa.scholarshipTitle && !hero.unlockedTitles.includes(gpa.scholarshipTitle)
        ? [...hero.unlockedTitles, gpa.scholarshipTitle]
        : hero.unlockedTitles;

    const updatedHero: HeroProfile = {
      ...hero,
      scholarshipTitle: gpa.scholarshipTitle,
      scholarshipExpBonus: gpa.scholarshipExpBonus,
      unlockedTitles,
    };
    await db.heroProfile.put(updatedHero);
    useHeroStore.setState({ profile: updatedHero });
  },

  saveGradeEntry: async (input) => {
    const score10 = Math.max(0, Math.min(10, Number(Number(input.score10).toFixed(2))));
    const id = gradeEntryKey(input.semester, input.subjectId, input.assessmentType);
    const existing = get().entries[id];
    const computed = computeAssessmentReward(score10, input.assessmentType);

    // Idempotent & Delta Payout (high-water mark)
    const prevExp = existing?.awardedExp ?? 0;
    const prevLegacy = existing?.awardedLegacyStats ?? 0;
    const prevPerks = existing?.awardedPerks ?? {
      sealShards: 0,
      raidBossTickets: 0,
      skillEvolutionPoints: 0,
      glorySeals: 0,
      weaponGlowUpgrade: false,
      badges: [],
    };

    const expDelta = Math.max(0, computed.exp - prevExp);
    const legacyStatDelta = Math.max(0, computed.legacyStats - prevLegacy);
    const sealShardsDelta = Math.max(0, computed.sealShards - prevPerks.sealShards);
    const raidTicketsDelta = Math.max(0, computed.raidBossTickets - prevPerks.raidBossTickets);
    const skillEvoDelta = Math.max(0, computed.skillEvolutionPoints - prevPerks.skillEvolutionPoints);
    const glorySealsDelta = Math.max(0, computed.glorySeals - prevPerks.glorySeals);
    const weaponGlowDelta = computed.weaponGlowUpgrade && !prevPerks.weaponGlowUpgrade;

    const mergedBadges = Array.from(new Set([...prevPerks.badges, ...computed.badges]));
    const nowIso = new Date().toISOString();

    const nextEntry: RealGradeEntry = {
      id,
      semester: input.semester,
      subjectId: input.subjectId,
      assessmentType: input.assessmentType,
      score10,
      rank: computed.rank,
      awardedExp: Math.max(prevExp, computed.exp),
      awardedLegacyStats: Math.max(prevLegacy, computed.legacyStats),
      awardedPerks: {
        sealShards: Math.max(prevPerks.sealShards, computed.sealShards),
        raidBossTickets: Math.max(prevPerks.raidBossTickets, computed.raidBossTickets),
        skillEvolutionPoints: Math.max(
          prevPerks.skillEvolutionPoints,
          computed.skillEvolutionPoints
        ),
        glorySeals: Math.max(prevPerks.glorySeals, computed.glorySeals),
        weaponGlowUpgrade: prevPerks.weaponGlowUpgrade || computed.weaponGlowUpgrade,
        badges: mergedBadges,
      },
      updatedAt: nowIso,
    };

    // Mở khóa Thánh Vật HK1 tương ứng nếu chưa mở
    let unlockedRelicName: string | undefined;
    let updatedRelic: LegacyRelic | null = null;
    const nextRelics = get().relics.map((r) => {
      if (input.semester === 'HK1' && r.subjectId === input.subjectId && !r.unlocked) {
        unlockedRelicName = r.relicName;
        updatedRelic = { ...r, unlocked: true, unlockedAt: nowIso };
        return updatedRelic;
      }
      return r;
    });

    const nextEntries = { ...get().entries, [id]: nextEntry };

    // Tổng hợp lại legacyFlatBonus (trần +15/trục), legacyCombatFlatBonus, huy hiệu đặc biệt & GPA
    const heroBefore = useHeroStore.getState().profile;
    const agg = aggregateLegacyBonuses(Object.values(nextEntries), nextRelics);
    const prevBadgeSet = new Set(heroBefore.realLifeBadges || []);
    const newlyUnlockedBadges = agg.realLifeBadges.filter((b) => !prevBadgeSet.has(b));

    const activeHk2 = getActiveSubjects(useStudyStore.getState().customSubjects);
    const gpa = computeGpaSummary(nextEntries, nextRelics, get().subjectMeta, activeHk2);

    const lvl = applyExpToLevel(heroBefore.level, heroBefore.exp + expDelta);
    const nextTitles = [...heroBefore.unlockedTitles];
    if (gpa.scholarshipTitle && !nextTitles.includes(gpa.scholarshipTitle)) {
      nextTitles.push(gpa.scholarshipTitle);
    }

    // TUYỆT ĐỐI KHÔNG CỘNG VÀO todaySp (giữ kỷ luật tự học hằng ngày)
    const nextHero: HeroProfile = {
      ...heroBefore,
      level: lvl.level,
      exp: lvl.exp,
      sealShards: (heroBefore.sealShards || 0) + sealShardsDelta,
      raidBossTickets: (heroBefore.raidBossTickets || 0) + raidTicketsDelta,
      skillEvolutionPoints: (heroBefore.skillEvolutionPoints || 0) + skillEvoDelta,
      glorySeals: (heroBefore.glorySeals || 0) + glorySealsDelta,
      legacyFlatBonus: agg.legacyFlatBonus,
      legacyCombatFlatBonus: agg.legacyCombatFlatBonus,
      realLifeBadges: agg.realLifeBadges,
      weaponHonorGlow: agg.weaponHonorGlow,
      scholarshipTitle: gpa.scholarshipTitle,
      scholarshipExpBonus: gpa.scholarshipExpBonus,
      unlockedTitles: nextTitles,
    };

    await db.transaction(
      'rw',
      [db.realGradeEntries, db.legacyRelics, db.heroProfile],
      async () => {
        await db.realGradeEntries.put(nextEntry);
        if (updatedRelic) {
          await db.legacyRelics.put(updatedRelic);
        }
        await db.heroProfile.put(nextHero);
      }
    );

    set({ entries: nextEntries, relics: nextRelics });
    useHeroStore.setState({ profile: nextHero });

    const hasAnyNewReward =
      expDelta > 0 ||
      legacyStatDelta > 0 ||
      sealShardsDelta > 0 ||
      raidTicketsDelta > 0 ||
      skillEvoDelta > 0 ||
      glorySealsDelta > 0 ||
      Boolean(unlockedRelicName) ||
      newlyUnlockedBadges.length > 0 ||
      weaponGlowDelta;

    const idempotentNoChange = !hasAnyNewReward && existing !== undefined;

    const sys = useSystemStore.getState();
    const conv = convertScore10ToMyBK(score10);

    // Modal Vinh Danh khi đạt Hạng A (>= 8.5) và có phần thưởng mới (hoặc mới mở khóa)
    if (score10 >= 8.5 && (hasAnyNewReward || !existing)) {
      playRealityHonorChime(sys.settings.soundEnabled, score10 >= 9.5);
      set({
        activeHonorEvent: {
          id: `honor-${Date.now()}`,
          subjectName: input.subjectName,
          subjectCode: input.subjectCode,
          semester: input.semester,
          assessmentLabel: ASSESSMENT_META[input.assessmentType].label,
          score10,
          letterGrade: conv.letter,
          gpa4: conv.gpa4,
          rank: computed.rank,
          expDelta,
          legacyStatDelta,
          sealShardsDelta,
          raidTicketsDelta,
          skillEvoDelta,
          glorySealsDelta,
          unlockedRelicName,
          newlyUnlockedBadges,
          weaponGlowUnlocked: weaponGlowDelta,
          leveledUp: lvl.leveledUp,
          oldLevel: heroBefore.level,
          newLevel: lvl.level,
        },
      });
    } else if (hasAnyNewReward) {
      const parts: string[] = [];
      if (expDelta > 0) parts.push(`+${expDelta} EXP`);
      if (legacyStatDelta > 0) parts.push(`+${legacyStatDelta} Legacy Stat`);
      if (sealShardsDelta > 0) parts.push(`+${sealShardsDelta} Mảnh ấn ký`);
      if (unlockedRelicName) parts.push(`Mở Thánh Vật "${unlockedRelicName}"`);
      if (newlyUnlockedBadges.length > 0) parts.push(`Mở ${newlyUnlockedBadges.join(', ')}`);
      sys.pushNotification(
        `GHI NHẬN ĐIỂM ${input.subjectCode} (${ASSESSMENT_META[input.assessmentType].shortLabel}: ${score10})`,
        parts.join(' · ') || 'Đã cập nhật bảng điểm hiện thực.',
        lvl.leveledUp ? 'level_up' : 'quest',
        4800
      );
    } else if (idempotentNoChange) {
      sys.pushNotification(
        'ĐÃ CẬP NHẬT ĐIỂM (CHỐNG CỘNG TRÙNG)',
        `${input.subjectCode} · ${ASSESSMENT_META[input.assessmentType].shortLabel} (${score10}): Đã nhận tối đa phần thưởng của mốc điểm này, không cộng thưởng trùng lặp.`,
        'info',
        3600
      );
    } else {
      sys.pushNotification(
        `ĐÃ LƯU ĐIỂM ${input.subjectCode}`,
        `Ghi nhận ${ASSESSMENT_META[input.assessmentType].shortLabel}: ${score10}/10 vào bảng tính GPA.`,
        'info',
        3000
      );
    }

    return {
      entry: nextEntry,
      expDelta,
      legacyStatDelta,
      sealShardsDelta,
      raidTicketsDelta,
      skillEvoDelta,
      glorySealsDelta,
      unlockedRelicName,
      newlyUnlockedBadges,
      idempotentNoChange,
    };
  },

  saveMultipleGrades: async (inputs) => {
    if (inputs.length === 0) {
      return { savedCount: 0, totalExpDelta: 0, totalLegacyStatDelta: 0 };
    }

    // Sắp xếp theo thứ tự cột điểm chuẩn
    const orderMap = new Map(ASSESSMENT_ORDER.map((t, i) => [t, i]));
    const sorted = [...inputs].sort(
      (a, b) => (orderMap.get(a.assessmentType) ?? 9) - (orderMap.get(b.assessmentType) ?? 9)
    );

    const heroStartLevel = useHeroStore.getState().profile.level;
    let totalExpDelta = 0;
    let totalLegacyStatDelta = 0;
    let totalSealShardsDelta = 0;
    let totalRaidTicketsDelta = 0;
    let totalSkillEvoDelta = 0;
    let totalGlorySealsDelta = 0;
    const unlockedRelics: string[] = [];
    const newBadges: string[] = [];
    let bestHighInput: SaveGradeInput | null = null;
    let bestScore = -1;
    let weaponGlowUnlocked = false;

    for (const item of sorted) {
      // Tạm lưu từng bản ghi nhưng gom modal vinh danh sau cùng để không chồng đè
      const res = await get().saveGradeEntry(item);
      totalExpDelta += res.expDelta;
      totalLegacyStatDelta += res.legacyStatDelta;
      totalSealShardsDelta += res.sealShardsDelta;
      totalRaidTicketsDelta += res.raidTicketsDelta;
      totalSkillEvoDelta += res.skillEvoDelta;
      totalGlorySealsDelta += res.glorySealsDelta;
      if (res.unlockedRelicName) unlockedRelics.push(res.unlockedRelicName);
      for (const b of res.newlyUnlockedBadges) {
        if (!newBadges.includes(b)) newBadges.push(b);
      }
      if (res.entry.awardedPerks.weaponGlowUpgrade && item.score10 >= 9.5) {
        weaponGlowUnlocked = true;
      }
      if (item.score10 >= 8.5 && item.score10 >= bestScore) {
        bestScore = item.score10;
        bestHighInput = item;
      }
    }

    const heroEndLevel = useHeroStore.getState().profile.level;
    if (
      bestHighInput &&
      (totalExpDelta > 0 ||
        totalLegacyStatDelta > 0 ||
        unlockedRelics.length > 0 ||
        newBadges.length > 0)
    ) {
      const conv = convertScore10ToMyBK(bestHighInput.score10);
      const rewardInfo = computeAssessmentReward(bestHighInput.score10, bestHighInput.assessmentType);
      set({
        activeHonorEvent: {
          id: `honor-batch-${Date.now()}`,
          subjectName:
            sorted.length > 1
              ? `${bestHighInput.subjectName} (+${sorted.length - 1} cột khác)`
              : bestHighInput.subjectName,
          subjectCode: bestHighInput.subjectCode,
          semester: bestHighInput.semester,
          assessmentLabel: `Tổng hợp ${sorted.length} cột điểm`,
          score10: bestHighInput.score10,
          letterGrade: conv.letter,
          gpa4: conv.gpa4,
          rank: rewardInfo.rank,
          expDelta: totalExpDelta,
          legacyStatDelta: totalLegacyStatDelta,
          sealShardsDelta: totalSealShardsDelta,
          raidTicketsDelta: totalRaidTicketsDelta,
          skillEvoDelta: totalSkillEvoDelta,
          glorySealsDelta: totalGlorySealsDelta,
          unlockedRelicName: unlockedRelics.join(', ') || undefined,
          newlyUnlockedBadges: newBadges,
          weaponGlowUnlocked,
          leveledUp: heroEndLevel > heroStartLevel,
          oldLevel: heroStartLevel,
          newLevel: heroEndLevel,
        },
      });
    }

    return { savedCount: sorted.length, totalExpDelta, totalLegacyStatDelta };
  },

  addCustomHk1Subject: async (input) => {
    const slug = input.subjectName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const subjectId = `hk1-custom-${slug || Date.now()}-${Date.now().toString(36).slice(-4)}`;
    const code = input.subjectCode.trim().toUpperCase() || 'HK1-DC';
    const name = input.subjectName.trim();
    const statPair: [keyof CoreStats, keyof CoreStats] =
      input.stat1 === input.stat2
        ? [input.stat1, input.stat1 === 'int' ? 'str' : 'int']
        : [input.stat1, input.stat2];

    const relicName = input.relicName?.trim() || `Ấn Ký ${name}`;
    const relic: LegacyRelic = {
      id: `relic-${subjectId}`,
      semester: 'HK1',
      subjectId,
      subjectCode: code,
      subjectName: name,
      defaultCredits: Math.max(1, Math.min(8, Math.round(input.credits || 3))),
      relicName,
      relicDescription: `Thánh vật Di Sản HK1 từ môn ${name} (${code}). Cộng thẳng ${statPair[0].toUpperCase()} & ${statPair[1].toUpperCase()} khi ghi nhận điểm.`,
      primaryStats: statPair,
      unlockFlatStats: { [statPair[0]]: 2, [statPair[1]]: 2 },
      accentColor: '#38BDF8',
      unlocked: false,
      isCustom: true,
    };

    const meta: SubjectGradeMeta = {
      id: subjectMetaKey('HK1', subjectId),
      semester: 'HK1',
      subjectId,
      credits: relic.defaultCredits,
      manualOverrideEnabled: false,
      updatedAt: new Date().toISOString(),
    };

    await db.transaction('rw', [db.legacyRelics, db.subjectGradeMeta], async () => {
      await db.legacyRelics.put(relic);
      await db.subjectGradeMeta.put(meta);
    });

    set((s) => ({
      relics: [...s.relics, relic],
      subjectMeta: { ...s.subjectMeta, [meta.id]: meta },
    }));

    useSystemStore.getState().pushNotification(
      'ĐÃ THÊM MÔN DI SẢN HK1',
      `Tạo môn ${code} — ${name} cùng Thánh Vật "${relicName}" (+${statPair[0].toUpperCase()}/${statPair[1].toUpperCase()}).`,
      'quest',
      3800
    );

    return relic;
  },

  deleteCustomHk1Subject: async (subjectId) => {
    const relic = get().relics.find((r) => r.subjectId === subjectId && r.isCustom);
    if (!relic) return;

    const entryIdsToDelete = Object.values(get().entries)
      .filter((e) => e.semester === 'HK1' && e.subjectId === subjectId)
      .map((e) => e.id);
    const mKey = subjectMetaKey('HK1', subjectId);

    const nextEntries = { ...get().entries };
    for (const eid of entryIdsToDelete) delete nextEntries[eid];
    const nextRelics = get().relics.filter((r) => r.subjectId !== subjectId);
    const nextMeta = { ...get().subjectMeta };
    delete nextMeta[mKey];

    const agg = aggregateLegacyBonuses(Object.values(nextEntries), nextRelics);
    const activeHk2 = getActiveSubjects(useStudyStore.getState().customSubjects);
    const gpa = computeGpaSummary(nextEntries, nextRelics, nextMeta, activeHk2);
    const hero = useHeroStore.getState().profile;
    const nextHero: HeroProfile = {
      ...hero,
      legacyFlatBonus: agg.legacyFlatBonus,
      legacyCombatFlatBonus: agg.legacyCombatFlatBonus,
      realLifeBadges: agg.realLifeBadges,
      weaponHonorGlow: agg.weaponHonorGlow,
      scholarshipTitle: gpa.scholarshipTitle,
      scholarshipExpBonus: gpa.scholarshipExpBonus,
    };

    await db.transaction(
      'rw',
      [db.legacyRelics, db.realGradeEntries, db.subjectGradeMeta, db.heroProfile],
      async () => {
        await db.legacyRelics.delete(relic.id);
        await db.subjectGradeMeta.delete(mKey);
        if (entryIdsToDelete.length > 0) {
          await db.realGradeEntries.bulkDelete(entryIdsToDelete);
        }
        await db.heroProfile.put(nextHero);
      }
    );

    set({ entries: nextEntries, relics: nextRelics, subjectMeta: nextMeta });
    useHeroStore.setState({ profile: nextHero });
  },

  setGpaTarget: async (target) => {
    const clamped = Math.max(3.0, Math.min(4.0, Number(target.toFixed(2))));
    const hero = useHeroStore.getState().profile;
    const next: HeroProfile = { ...hero, gpaTarget: clamped };
    await db.heroProfile.put(next);
    useHeroStore.setState({ profile: next });
  },
}));
