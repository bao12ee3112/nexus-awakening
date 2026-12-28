import type {
  AssessmentType,
  CoreStats,
  LegacyCombatFlatBonus,
  LegacyRelic,
  LetterGrade,
  RealGradeEntry,
  RealGradeRank,
} from '../types';

export const LEGACY_STAT_AXIS_CAP = 15;

export const ASSESSMENT_META: Record<
  AssessmentType,
  { label: string; shortLabel: string; multiplier: number; description: string }
> = {
  lab: {
    label: 'Thí nghiệm / Lab',
    shortLabel: 'Lab',
    multiplier: 0.7,
    description: 'Hệ số x0.7 · Thực hành & thí nghiệm phòng lab',
  },
  midterm: {
    label: 'Giữa kỳ',
    shortLabel: 'Giữa kỳ',
    multiplier: 1.0,
    description: 'Hệ số x1.0 · Cột điểm kiểm tra giữa học kỳ',
  },
  project: {
    label: 'Bài tập lớn / BTL',
    shortLabel: 'BTL',
    multiplier: 1.0,
    description: 'Hệ số x1.0 · Đồ án, mô phỏng hoặc bài tập lớn',
  },
  final_exam: {
    label: 'Cuối kỳ',
    shortLabel: 'Cuối kỳ',
    multiplier: 1.4,
    description: 'Hệ số x1.4 · Bài thi cuối học kỳ',
  },
  overall: {
    label: 'Tổng kết môn',
    shortLabel: 'Tổng kết',
    multiplier: 1.8,
    description: 'Hệ số x1.8 · Điểm tổng kết chính thức trên MyBK',
  },
};

export const ASSESSMENT_ORDER: AssessmentType[] = [
  'lab',
  'midterm',
  'project',
  'final_exam',
  'overall',
];

export interface RankRewardTier {
  rank: RealGradeRank;
  label: string;
  minScore: number;
  maxScore: number;
  baseExp: number;
  baseLegacyStats: number;
  sealShards: number;
  raidBossTickets: number;
  skillEvolutionPoints: number;
  glorySeals: number;
  weaponGlowUpgrade: boolean;
  badgeLabel?: string;
  colorClass: string;
  accentHex: string;
}

/**
 * Bảng xếp hạng thưởng điểm thật ngoài đời (Hệ 10).
 * Lưu ý: Phần thưởng tăng dần đơn điệu theo bậc để delta = max(0, new - awarded) luôn công bằng.
 */
export const REAL_GRADE_RANK_TIERS: RankRewardTier[] = [
  {
    rank: 'S',
    label: 'Hạng S (9.5 – 10.0)',
    minScore: 9.5,
    maxScore: 10.0,
    baseExp: 400,
    baseLegacyStats: 4,
    sealShards: 0,
    raidBossTickets: 1,
    skillEvolutionPoints: 1,
    glorySeals: 1,
    weaponGlowUpgrade: true,
    badgeLabel: 'Hạng S Hiện Thực',
    colorClass: 'text-amber-200 border-amber-400/60 bg-amber-500/20',
    accentHex: '#F59E0B',
  },
  {
    rank: 'A+',
    label: 'Hạng A+ (9.0 – 9.4)',
    minScore: 9.0,
    maxScore: 9.49,
    baseExp: 280,
    baseLegacyStats: 3,
    sealShards: 0,
    raidBossTickets: 1,
    skillEvolutionPoints: 1,
    glorySeals: 0,
    weaponGlowUpgrade: false,
    badgeLabel: 'Huy hiệu Vàng',
    colorClass: 'text-yellow-200 border-yellow-400/55 bg-yellow-500/15',
    accentHex: '#FACC15',
  },
  {
    rank: 'A',
    label: 'Hạng A (8.5 – 8.9)',
    minScore: 8.5,
    maxScore: 8.99,
    baseExp: 200,
    baseLegacyStats: 2,
    sealShards: 0,
    raidBossTickets: 1,
    skillEvolutionPoints: 0,
    glorySeals: 0,
    weaponGlowUpgrade: false,
    badgeLabel: 'Huy hiệu Bạc',
    colorClass: 'text-cyan-200 border-cyan-400/50 bg-cyan-500/15',
    accentHex: '#00F0FF',
  },
  {
    rank: 'B+',
    label: 'Hạng B+ (8.0 – 8.4)',
    minScore: 8.0,
    maxScore: 8.49,
    baseExp: 130,
    baseLegacyStats: 1,
    sealShards: 0,
    raidBossTickets: 0,
    skillEvolutionPoints: 0,
    glorySeals: 0,
    weaponGlowUpgrade: false,
    colorClass: 'text-violet-200 border-violet-400/45 bg-violet-500/15',
    accentHex: '#8B5CF6',
  },
  {
    rank: 'B',
    label: 'Hạng B (7.0 – 7.9)',
    minScore: 7.0,
    maxScore: 7.99,
    baseExp: 80,
    baseLegacyStats: 0,
    sealShards: 1,
    raidBossTickets: 0,
    skillEvolutionPoints: 0,
    glorySeals: 0,
    weaponGlowUpgrade: false,
    colorClass: 'text-emerald-200 border-emerald-400/45 bg-emerald-500/15',
    accentHex: '#10B981',
  },
];

export const LETTER_GRADE_OPTIONS: Array<{ letter: LetterGrade; defaultGpa4: number; minScore10: number }> = [
  { letter: 'A+', defaultGpa4: 4.0, minScore10: 9.5 },
  { letter: 'A', defaultGpa4: 4.0, minScore10: 8.5 },
  { letter: 'B+', defaultGpa4: 3.5, minScore10: 8.0 },
  { letter: 'B', defaultGpa4: 3.0, minScore10: 7.0 },
  { letter: 'C+', defaultGpa4: 2.5, minScore10: 6.5 },
  { letter: 'C', defaultGpa4: 2.0, minScore10: 5.5 },
  { letter: 'D+', defaultGpa4: 1.5, minScore10: 5.0 },
  { letter: 'D', defaultGpa4: 1.0, minScore10: 4.0 },
  { letter: 'F', defaultGpa4: 0.0, minScore10: 0.0 },
];

export function convertScore10ToMyBK(score10: number): { letter: LetterGrade; gpa4: number } {
  const clamped = Math.max(0, Math.min(10, Number(score10.toFixed(2))));
  for (const row of LETTER_GRADE_OPTIONS) {
    if (clamped >= row.minScore10) {
      return { letter: row.letter, gpa4: row.defaultGpa4 };
    }
  }
  return { letter: 'F', gpa4: 0.0 };
}

export function getDefaultGpa4ForLetter(letter: LetterGrade): number {
  return LETTER_GRADE_OPTIONS.find((r) => r.letter === letter)?.defaultGpa4 ?? 0;
}

export function getRealGradeRankTier(score10: number): RankRewardTier | null {
  const safe = Math.max(0, Math.min(10, Number(score10.toFixed(2))));
  for (const tier of REAL_GRADE_RANK_TIERS) {
    if (safe >= tier.minScore) return tier;
  }
  return null;
}

export interface ComputedAssessmentReward {
  rank: RealGradeRank;
  exp: number;
  legacyStats: number;
  sealShards: number;
  raidBossTickets: number;
  skillEvolutionPoints: number;
  glorySeals: number;
  weaponGlowUpgrade: boolean;
  badges: string[];
}

export function computeAssessmentReward(
  score10: number,
  assessmentType: AssessmentType
): ComputedAssessmentReward {
  const tier = getRealGradeRankTier(score10);
  if (!tier) {
    return {
      rank: 'NONE',
      exp: 0,
      legacyStats: 0,
      sealShards: 0,
      raidBossTickets: 0,
      skillEvolutionPoints: 0,
      glorySeals: 0,
      weaponGlowUpgrade: false,
      badges: [],
    };
  }

  const mult = ASSESSMENT_META[assessmentType].multiplier;
  const exp = Math.floor(tier.baseExp * mult);
  const legacyStats =
    tier.baseLegacyStats > 0
      ? Math.max(1, Math.floor(tier.baseLegacyStats * mult))
      : 0;

  return {
    rank: tier.rank,
    exp,
    legacyStats,
    sealShards: tier.sealShards,
    raidBossTickets: tier.raidBossTickets,
    skillEvolutionPoints: tier.skillEvolutionPoints,
    glorySeals: tier.glorySeals,
    weaponGlowUpgrade: tier.weaponGlowUpgrade,
    badges: tier.badgeLabel ? [tier.badgeLabel] : [],
  };
}

/**
 * 3 Thánh Vật Di Sản HK1 cố định theo đặc tả.
 */
export const DEFAULT_HK1_RELICS: LegacyRelic[] = [
  {
    id: 'relic-hk1-calculus-1',
    semester: 'HK1',
    subjectId: 'hk1-calculus-1',
    subjectCode: 'MT1003',
    subjectName: 'Giải tích 1',
    defaultCredits: 4,
    relicName: 'Bút Lông Đạo Hàm',
    relicDescription:
      'Thánh vật ghi dấu nền tảng giới hạn, đạo hàm và tích phân một biến. Cộng thẳng INT & STR cho chiến đấu 3D.',
    primaryStats: ['int', 'str'],
    unlockFlatStats: { int: 2, str: 2 },
    accentColor: '#00F0FF',
    unlocked: false,
  },
  {
    id: 'relic-hk1-physics-1',
    semester: 'HK1',
    subjectId: 'hk1-physics-1',
    subjectCode: 'PH1003',
    subjectName: 'Vật lý 1',
    defaultCredits: 4,
    relicName: 'La Bàn Cơ Học',
    relicDescription:
      'Thánh vật cơ học cổ điển & nhiệt động lực học. Cộng VIT & +8 ATK; đạt BTL ≥ 9.0 mở huy hiệu Kỹ Sư Mô Phỏng (+12 DEF & ánh sáng phụ vũ khí 3D).',
    primaryStats: ['vit', 'str'],
    unlockFlatStats: { vit: 2 },
    unlockCombatBonus: { atk: 8 },
    accentColor: '#8B5CF6',
    unlocked: false,
  },
  {
    id: 'relic-hk1-general-chem',
    semester: 'HK1',
    subjectId: 'hk1-general-chem',
    subjectCode: 'CH1003',
    subjectName: 'Hóa đại cương',
    defaultCredits: 3,
    relicName: 'Bình Giả Kim',
    relicDescription:
      'Thánh vật cấu tạo chất & động hóa học. Cộng WIS & +20 MP; đạt Thí nghiệm = 10.0 mở huy hiệu Bàn Tay Vàng Phòng Lab (+4 DEX & ánh sáng phụ vũ khí 3D).',
    primaryStats: ['wis', 'dex'],
    unlockFlatStats: { wis: 2 },
    unlockCombatBonus: { mp: 20 },
    accentColor: '#10B981',
    unlocked: false,
  },
];

/**
 * Tín chỉ mặc định & cặp chỉ số Radar gắn với 4 môn HK2 đang hoạt động.
 */
export const HK2_SUBJECT_GRADE_CONFIG: Record<
  string,
  { defaultCredits: number; primaryStats: [keyof CoreStats, keyof CoreStats] }
> = {
  'physics-2': { defaultCredits: 4, primaryStats: ['int', 'vit'] },
  'calculus-2': { defaultCredits: 4, primaryStats: ['int', 'str'] },
  'linear-algebra': { defaultCredits: 3, primaryStats: ['agi', 'str'] },
  'engineering-drawing': { defaultCredits: 3, primaryStats: ['dex', 'wis'] },
};

export const SPECIAL_REAL_LIFE_BADGES = {
  simulationEngineer: {
    name: 'Kỹ Sư Mô Phỏng',
    description: 'Đạt điểm Bài tập lớn (BTL) Vật lý 1 ≥ 9.0.',
    bonusText: '+12 DEF & Ánh sáng phụ vũ khí 3D (Xanh Lượng Tử)',
    glowColor: '#38BDF8',
    defBonus: 12,
  },
  goldenLabHands: {
    name: 'Bàn Tay Vàng Phòng Lab',
    description: 'Đạt điểm tuyệt đối 10.0 Thí nghiệm Hóa đại cương.',
    bonusText: '+4 DEX Di Sản & Ánh sáng phụ vũ khí 3D (Ngọc Lục Bảo)',
    glowColor: '#34D399',
    dexBonus: 4,
  },
  sRankHonor: {
    name: 'Hạng S Hiện Thực',
    description: 'Đạt ít nhất 1 cột điểm thật từ 9.5 – 10.0.',
    bonusText: 'Hiệu ứng ánh sáng vũ khí 3D Quang Phổ Tinh Vân',
    glowColor: '#E879F9',
  },
} as const;

export const SCHOLARSHIP_TIERS = {
  candidate: {
    minGpa: 3.8,
    title: 'Ứng Viên Học Bổng' as const,
    expBonus: 0.05,
    label: '+5% EXP toàn kỳ',
  },
  excellent: {
    minGpa: 3.6,
    title: 'Học Giả Xuất Sắc' as const,
    expBonus: 0.03,
    label: '+3% EXP toàn kỳ',
  },
} as const;

/**
 * Đánh giá danh hiệu Học Bổng & thưởng EXP toàn kỳ từ GPA tích lũy.
 */
export function evaluateScholarshipStatus(cumulativeGpa4: number): {
  title: 'Học Giả Xuất Sắc' | 'Ứng Viên Học Bổng' | null;
  expBonus: number;
  label: string | null;
} {
  if (cumulativeGpa4 >= SCHOLARSHIP_TIERS.candidate.minGpa) {
    return {
      title: SCHOLARSHIP_TIERS.candidate.title,
      expBonus: SCHOLARSHIP_TIERS.candidate.expBonus,
      label: SCHOLARSHIP_TIERS.candidate.label,
    };
  }
  if (cumulativeGpa4 >= SCHOLARSHIP_TIERS.excellent.minGpa) {
    return {
      title: SCHOLARSHIP_TIERS.excellent.title,
      expBonus: SCHOLARSHIP_TIERS.excellent.expBonus,
      label: SCHOLARSHIP_TIERS.excellent.label,
    };
  }
  return { title: null, expBonus: 0, label: null };
}

export function createZeroCoreStats(): CoreStats {
  return { int: 0, str: 0, dex: 0, agi: 0, vit: 0, wis: 0 };
}

export function createZeroLegacyCombatBonus(): LegacyCombatFlatBonus {
  return { hp: 0, mp: 0, atk: 0, matk: 0, def: 0 };
}

/**
 * Tổng hợp deterministically:
 * - legacyFlatBonus (mỗi trục Radar trần tối đa +15)
 * - legacyCombatFlatBonus (ATK / DEF / MP phẳng từ Thánh Vật & Huy hiệu)
 * - realLifeBadges (Kỹ Sư Mô Phỏng, Bàn Tay Vàng Phòng Lab, Hạng S Hiện Thực)
 * - weaponHonorGlow (màu ánh sáng phụ vũ khí 3D)
 */
export function aggregateLegacyBonuses(
  entries: RealGradeEntry[],
  relics: LegacyRelic[]
): {
  legacyFlatBonus: CoreStats;
  legacyCombatFlatBonus: LegacyCombatFlatBonus;
  realLifeBadges: string[];
  weaponHonorGlow: string | null;
} {
  const flat = createZeroCoreStats();
  const combat = createZeroLegacyCombatBonus();
  const badgeSet = new Set<string>();

  const relicBySubject = new Map<string, LegacyRelic>();
  for (const r of relics) {
    relicBySubject.set(r.subjectId, r);
    if (r.unlocked) {
      for (const axis of Object.keys(r.unlockFlatStats) as Array<keyof CoreStats>) {
        const val = r.unlockFlatStats[axis] || 0;
        flat[axis] += val;
      }
      if (r.unlockCombatBonus) {
        combat.hp += r.unlockCombatBonus.hp || 0;
        combat.mp += r.unlockCombatBonus.mp || 0;
        combat.atk += r.unlockCombatBonus.atk || 0;
        combat.matk += r.unlockCombatBonus.matk || 0;
        combat.def += r.unlockCombatBonus.def || 0;
      }
    }
  }

  let hasSRank = false;
  let hasSimEngineer = false;
  let hasGoldenLab = false;

  for (const entry of entries) {
    if (entry.score10 >= 9.5 || entry.awardedPerks?.weaponGlowUpgrade) {
      hasSRank = true;
    }
    if (
      entry.semester === 'HK1' &&
      entry.subjectId === 'hk1-physics-1' &&
      entry.assessmentType === 'project' &&
      entry.score10 >= 9.0
    ) {
      hasSimEngineer = true;
    }
    if (
      entry.semester === 'HK1' &&
      entry.subjectId === 'hk1-general-chem' &&
      entry.assessmentType === 'lab' &&
      entry.score10 >= 10.0
    ) {
      hasGoldenLab = true;
    }

    const earnedStat = entry.awardedLegacyStats || 0;
    if (earnedStat > 0) {
      const relic = relicBySubject.get(entry.subjectId);
      const hk2Cfg = HK2_SUBJECT_GRADE_CONFIG[entry.subjectId];
      const pair: [keyof CoreStats, keyof CoreStats] =
        relic?.primaryStats || hk2Cfg?.primaryStats || ['int', 'str'];

      const firstHalf = Math.ceil(earnedStat / 2);
      const secondHalf = Math.floor(earnedStat / 2);
      flat[pair[0]] += firstHalf;
      flat[pair[1]] += secondHalf;
    }
  }

  if (hasSimEngineer) {
    badgeSet.add(SPECIAL_REAL_LIFE_BADGES.simulationEngineer.name);
    combat.def += SPECIAL_REAL_LIFE_BADGES.simulationEngineer.defBonus;
  }
  if (hasGoldenLab) {
    badgeSet.add(SPECIAL_REAL_LIFE_BADGES.goldenLabHands.name);
    flat.dex += SPECIAL_REAL_LIFE_BADGES.goldenLabHands.dexBonus;
  }
  if (hasSRank) {
    badgeSet.add(SPECIAL_REAL_LIFE_BADGES.sRankHonor.name);
  }

  // Áp trần nghiêm ngặt +15 mỗi trục Radar
  const cappedFlat: CoreStats = {
    int: Math.min(LEGACY_STAT_AXIS_CAP, flat.int),
    str: Math.min(LEGACY_STAT_AXIS_CAP, flat.str),
    dex: Math.min(LEGACY_STAT_AXIS_CAP, flat.dex),
    agi: Math.min(LEGACY_STAT_AXIS_CAP, flat.agi),
    vit: Math.min(LEGACY_STAT_AXIS_CAP, flat.vit),
    wis: Math.min(LEGACY_STAT_AXIS_CAP, flat.wis),
  };

  let weaponHonorGlow: string | null = null;
  if (hasSRank) weaponHonorGlow = SPECIAL_REAL_LIFE_BADGES.sRankHonor.glowColor;
  else if (hasSimEngineer) weaponHonorGlow = SPECIAL_REAL_LIFE_BADGES.simulationEngineer.glowColor;
  else if (hasGoldenLab) weaponHonorGlow = SPECIAL_REAL_LIFE_BADGES.goldenLabHands.glowColor;

  return {
    legacyFlatBonus: cappedFlat,
    legacyCombatFlatBonus: combat,
    realLifeBadges: Array.from(badgeSet),
    weaponHonorGlow,
  };
}

/**
 * Gợi ý điểm mẫu cho nút "Nhập thử nhanh điểm thành phần HK1" (chỉ điền bản nháp, chưa lưu cho đến khi người dùng xác nhận).
 */
export const QUICK_DRAFT_HK1_SCORES: Record<
  string,
  Partial<Record<AssessmentType, number>>
> = {
  'hk1-calculus-1': { midterm: 8.5, project: 9.0, final_exam: 8.8, overall: 8.8 },
  'hk1-physics-1': { lab: 9.0, midterm: 8.5, project: 9.2, final_exam: 8.6, overall: 8.9 },
  'hk1-general-chem': { lab: 10.0, midterm: 8.2, final_exam: 9.0, overall: 9.1 },
};
